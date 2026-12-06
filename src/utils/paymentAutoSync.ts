import { FundRecord, Member, PendingPayment } from '../types';
import { normalizeBengaliName, sanitizePhone } from './helpers';
import { autoSyncMembersToFunds } from './memberFundLinker';
import {
  loadAppliedPaymentKeys,
  loadFunds,
  loadManualTotalBalance,
  loadPendingPayments,
  markPaymentKeyApplied,
  saveFunds,
  saveManualTotalBalance,
  savePendingPayments
} from './storage';
import {
  fetchNetBalanceFromSupabase,
  fetchSupabaseCollection,
  normalizeTrxId,
  safeSyncToSupabase,
  supabase,
  syncNetBalanceToSupabase
} from './supabaseClient';
import { logActivityNotification } from './activityNotifications';

let isReconcilingPayments = false;

/**
 * Finds or constructs the updated Paid FundRecord for an approved payment.
 */
function buildUpdatedFundRecordForPayment(
  payment: PendingPayment,
  allFunds: FundRecord[],
  members: Member[],
  reviewerLabel: string
): { updatedList: FundRecord[]; changedRecord: FundRecord } {
  const numAmount = Number(payment.amount) || 500;
  const cleanTrx = normalizeTrxId(payment.trxId || payment.transactionId);
  const nowIso = payment.reviewedAt || payment.reviewed_at || new Date().toISOString();
  const todayStr = nowIso.split('T')[0] || new Date().toISOString().split('T')[0];

  // Ensure every member has an auto-linked fund record first
  const syncedList = autoSyncMembersToFunds(members, allFunds);

  let targetIdx = -1;
  if (payment.memberId) {
    targetIdx = syncedList.findIndex(
      f => f.memberId === payment.memberId || f.id === `fund-member-${payment.memberId}`
    );
  }
  if (targetIdx === -1 && (payment.userName || payment.memberName)) {
    const cleanName = normalizeBengaliName(payment.userName || payment.memberName || '');
    targetIdx = syncedList.findIndex(
      f => f.memberName && normalizeBengaliName(f.memberName) === cleanName
    );
  }
  if (targetIdx === -1 && payment.senderPhone) {
    const cleanP = sanitizePhone(payment.senderPhone);
    if (cleanP.length >= 8) {
      targetIdx = syncedList.findIndex(f => f.phone && sanitizePhone(f.phone) === cleanP);
    }
  }

  const nextList = [...syncedList];
  let changedRecord: FundRecord;

  if (targetIdx !== -1) {
    const target = nextList[targetIdx];
    const existingTrx = normalizeTrxId(target.transactionId || target.voucherNo);
    const existingAppliedIds = Array.isArray(target.appliedPaymentIds) ? target.appliedPaymentIds : [];

    // If this exact payment/TrxID was already written on the record, preserve paidAmount without adding twice
    const alreadyOnTarget =
      (cleanTrx && existingTrx === cleanTrx && target.status === 'Paid') ||
      existingAppliedIds.includes(payment.id);

    let nextPaidAmount = numAmount;
    if (alreadyOnTarget) {
      nextPaidAmount = Number(target.paidAmount) || numAmount;
    } else if (target.status === 'Paid' && (Number(target.paidAmount) || 0) > 0) {
      nextPaidAmount = (Number(target.paidAmount) || 0) + numAmount;
    }

    const updatedIds = existingAppliedIds.includes(payment.id)
      ? existingAppliedIds
      : [...existingAppliedIds, payment.id];

    changedRecord = {
      ...target,
      status: 'Paid',
      paidAmount: nextPaidAmount,
      dueAmount: 0,
      paymentMethod: payment.gateway || target.paymentMethod || 'bKash',
      transactionId: cleanTrx || target.transactionId,
      voucherNo: cleanTrx || target.voucherNo,
      appliedPaymentIds: updatedIds,
      paidMonths: target.paidMonths || target.month || 'রানিং মাস',
      dueMonths: '',
      notes: `${payment.gateway || 'অনলাইন'} পেমেন্ট TrxID: ${cleanTrx} (${reviewerLabel})`,
      approvedAt: target.approvedAt || nowIso
    };
    nextList[targetIdx] = changedRecord;
  } else {
    changedRecord = {
      id: `fund_appr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      memberId: payment.memberId,
      memberName: payment.userName || payment.memberName || 'সদস্য',
      designation: payment.designation || 'সাধারণ সদস্য',
      phone: payment.senderPhone,
      senderPhone: payment.senderPhone,
      amount: numAmount,
      paidAmount: numAmount,
      dueAmount: 0,
      status: 'Paid',
      paymentMethod: payment.gateway || 'bKash',
      transactionId: cleanTrx,
      date: todayStr,
      month: 'রানিং মাস',
      paidMonths: 'রানিং মাস',
      dueMonths: '',
      category: 'মাসিক চাঁদা',
      type: 'income',
      description: `${payment.gateway || 'অনলাইন'} TrxID: ${cleanTrx} (${payment.senderPhone})`,
      notes: `${payment.gateway || 'অনলাইন'} পেমেন্ট অনুমোদিত | TrxID: ${cleanTrx}`,
      voucherNo: cleanTrx,
      appliedPaymentIds: [payment.id],
      approvedAt: nowIso
    };
    nextList.unshift(changedRecord);
  }

  return { updatedList: nextList, changedRecord };
}

/**
 * Checks whether a payment has already been credited to funds or applied keys.
 */
function isPaymentAlreadyApplied(
  payment: PendingPayment,
  funds: FundRecord[],
  appliedKeys: Set<string>
): boolean {
  if (payment.fundsApplied === true || payment.funds_applied === true) {
    return true;
  }

  const idKey = normalizeTrxId(payment.id);
  const cleanTrx = normalizeTrxId(payment.trxId || payment.transactionId);

  if (idKey && appliedKeys.has(idKey)) return true;
  if (cleanTrx && appliedKeys.has(`TRX:${cleanTrx}`)) return true;

  const alreadyInFunds = funds.some(f => {
    if (!f) return false;
    if (Array.isArray(f.appliedPaymentIds) && f.appliedPaymentIds.includes(payment.id)) {
      return true;
    }
    if (cleanTrx && f.status === 'Paid') {
      const fundTrx = normalizeTrxId(f.transactionId || f.voucherNo);
      if (fundTrx && fundTrx === cleanTrx) return true;
    }
    return false;
  });

  return alreadyInFunds;
}

/**
 * Idempotently attempts to claim a pending_payments row in Supabase before incrementing balance
 * so concurrent browser tabs or the PostgreSQL trigger never double-credit.
 */
async function tryClaimApprovedPaymentInSupabase(payment: PendingPayment, amount: number): Promise<boolean> {
  const nowIso = payment.reviewedAt || payment.reviewed_at || new Date().toISOString();
  const reviewer = payment.reviewedBy || payment.reviewed_by || 'SMS Payment Gateway';
  const isSms = payment.smsVerified ?? payment.sms_verified ?? !reviewer.toLowerCase().includes('admin');

  try {
    const { data, error } = await supabase
      .from('pending_payments')
      .update({
        funds_applied: true,
        fundsApplied: true,
        credited_amount: amount,
        creditedAmount: amount,
        reviewed_at: nowIso,
        reviewedAt: nowIso,
        reviewed_by: reviewer,
        reviewedBy: reviewer,
        sms_verified: isSms,
        smsVerified: isSms
      })
      .eq('id', payment.id)
      .or('funds_applied.is.null,funds_applied.eq.false')
      .select('id');

    if (!error) {
      // Only proceed to increment if we actually claimed the unclaimed row
      return Array.isArray(data) && data.length > 0;
    }

    // Fallback when funds_applied column has not been added to Supabase yet:
    // Claim via data JSONB column if present
    const existingData = (payment as any).data && typeof (payment as any).data === 'object' ? (payment as any).data : {};
    if (existingData.fundsApplied === true) {
      return false;
    }
    await supabase
      .from('pending_payments')
      .update({
        reviewed_at: nowIso,
        reviewed_by: reviewer,
        data: {
          ...existingData,
          ...payment,
          status: 'approved',
          fundsApplied: true,
          creditedAmount: amount,
          reviewedAt: nowIso,
          reviewedBy: reviewer,
          smsVerified: isSms
        }
      })
      .eq('id', payment.id);
  } catch {
    // Table may use app_collections fallback
  }

  return true;
}

export interface ReconcileResult {
  funds: FundRecord[];
  manualTotalBalance: number | null;
  pendingPayments: PendingPayment[];
  newlyAppliedCount: number;
  changedFromCloud: boolean;
}

/**
 * Automatic Payment Verification & Card View Balance Synchronization Engine.
 * Runs when:
 *  - App mounts / loads Supabase data
 *  - Supabase Realtime detects an UPDATE/INSERT on `pending_payments`, `funds`, or `settings`
 *  - Background WebView polling checks for SMS Payment Gateway updates
 *
 * Ensures that whenever the external SMS Payment Gateway updates `pending_payments.status`
 * from 'pending' -> 'approved', the member's FundRecord becomes 'Paid' and the Card View
 * Net Balance (`manualTotalBalance`) + Total Collected (`totalIncome`) update immediately
 * without any manual admin intervention and with zero double-counting.
 */
export async function reconcileApprovedPaymentsWithSupabase(options?: {
  members?: Member[];
  currentFunds?: FundRecord[];
  currentManualBalance?: number | null;
}): Promise<ReconcileResult | null> {
  if (isReconcilingPayments) return null;
  isReconcilingPayments = true;

  try {
    const [cloudPending, cloudFunds, cloudNetBalance] = await Promise.all([
      fetchSupabaseCollection<PendingPayment>('pendingPayments'),
      fetchSupabaseCollection<FundRecord>('funds'),
      fetchNetBalanceFromSupabase()
    ]);

    const localPending = loadPendingPayments();
    const paymentList: PendingPayment[] = Array.isArray(cloudPending) && cloudPending.length > 0
      ? cloudPending
      : localPending;

    const baseFunds: FundRecord[] = Array.isArray(cloudFunds) && cloudFunds.length > 0
      ? cloudFunds
      : (options?.currentFunds && options.currentFunds.length > 0 ? options.currentFunds : loadFunds());

    let workingFunds = [...baseFunds];
    let workingBalance: number | null =
      cloudNetBalance !== null && !isNaN(cloudNetBalance)
        ? cloudNetBalance
        : (options?.currentManualBalance !== undefined ? options.currentManualBalance : loadManualTotalBalance());

    const members = options?.members || [];
    const appliedKeys = new Set(loadAppliedPaymentKeys());
    let newlyAppliedCount = 0;
    let workingPayments = [...paymentList];

    for (let i = 0; i < workingPayments.length; i++) {
      const p = workingPayments[i];
      if (!p || p.status !== 'approved') continue;

      const cleanTrx = normalizeTrxId(p.trxId || p.transactionId);
      const idKey = normalizeTrxId(p.id);

      // If DB trigger already set fundsApplied = true, just record local idempotency keys & continue
      if (p.fundsApplied === true || p.funds_applied === true) {
        if (idKey) markPaymentKeyApplied(idKey);
        if (cleanTrx) markPaymentKeyApplied(`TRX:${cleanTrx}`);
        continue;
      }

      if (isPaymentAlreadyApplied(p, workingFunds, appliedKeys)) {
        if (idKey) markPaymentKeyApplied(idKey);
        if (cleanTrx) markPaymentKeyApplied(`TRX:${cleanTrx}`);
        // Ensure fundsApplied flag is also persisted on pending_payments
        const flagged: PendingPayment = {
          ...p,
          fundsApplied: true,
          funds_applied: true,
          reviewedAt: p.reviewedAt || p.reviewed_at || new Date().toISOString(),
          reviewedBy: p.reviewedBy || p.reviewed_by || 'SMS Payment Gateway'
        };
        workingPayments[i] = flagged;
        await safeSyncToSupabase('pendingPayments', flagged);
        continue;
      }

      const numAmount = Number(p.amount) || 0;
      if (numAmount <= 0) continue;

      // Claim atomically in Supabase so DB trigger or sibling tabs don't double-credit
      const claimed = await tryClaimApprovedPaymentInSupabase(p, numAmount);
      if (!claimed) {
        // Already claimed by DB trigger or another tab — re-fetch fresh funds & balance
        const [freshFunds, freshBalance] = await Promise.all([
          fetchSupabaseCollection<FundRecord>('funds'),
          fetchNetBalanceFromSupabase()
        ]);
        if (Array.isArray(freshFunds) && freshFunds.length > 0) workingFunds = freshFunds;
        if (freshBalance !== null && !isNaN(freshBalance)) workingBalance = freshBalance;
        if (idKey) markPaymentKeyApplied(idKey);
        if (cleanTrx) markPaymentKeyApplied(`TRX:${cleanTrx}`);
        continue;
      }

      const reviewer = p.reviewedBy || p.reviewed_by || 'SMS Payment Gateway';
      const { updatedList, changedRecord } = buildUpdatedFundRecordForPayment(
        p,
        workingFunds,
        members,
        'স্বয়ংক্রিয় অনুমোদিত'
      );
      workingFunds = updatedList;

      // Sync updated FundRecord to Supabase
      await safeSyncToSupabase('funds', changedRecord);

      // Increment Card View Net Balance
      const latestRemoteBal = await fetchNetBalanceFromSupabase();
      const baseBal =
        latestRemoteBal !== null && !isNaN(latestRemoteBal)
          ? latestRemoteBal
          : (workingBalance ?? 0);
      const nextBal = baseBal + numAmount;
      workingBalance = nextBal;
      await syncNetBalanceToSupabase(nextBal);

      const finalizedPayment: PendingPayment = {
        ...p,
        status: 'approved',
        fundsApplied: true,
        funds_applied: true,
        creditedAmount: numAmount,
        credited_amount: numAmount,
        reviewedAt: p.reviewedAt || p.reviewed_at || new Date().toISOString(),
        reviewedBy: reviewer,
        smsVerified: p.smsVerified ?? p.sms_verified ?? !reviewer.toLowerCase().includes('admin')
      };
      workingPayments[i] = finalizedPayment;
      await safeSyncToSupabase('pendingPayments', finalizedPayment);

      if (idKey) {
        appliedKeys.add(idKey);
        markPaymentKeyApplied(idKey);
      }
      if (cleanTrx) {
        appliedKeys.add(`TRX:${cleanTrx}`);
        markPaymentKeyApplied(`TRX:${cleanTrx}`);
      }
      newlyAppliedCount++;

      // Log activity notification for paid subscription (deterministic ID matches DB trigger)
      const memberLabel = p.userName || p.memberName || changedRecord.memberName || 'সদস্য';
      const desigLabel = changedRecord.designation ? ` (${changedRecord.designation})` : '';
      const monthLabel = changedRecord.paidMonths || changedRecord.month || 'চলতি';
      await logActivityNotification({
        id: `notif_pay_${p.id}`,
        title: 'মাসিক চাঁদা পরিশোধ সফল',
        message: `${memberLabel}${desigLabel} ${monthLabel} মাসের মাসিক চাঁদা মোট ৳${numAmount} টাকা পরিশোধ করেছেন (${reviewer})।`,
        actionType: 'payment',
        sectionKey: 'fund',
        targetScreen: 'fund',
        actorName: reviewer,
        referenceId: p.id
      });
    }

    // Persist synchronized state locally
    if (workingFunds.length > 0) {
      saveFunds(workingFunds);
    }
    if (workingPayments.length > 0) {
      savePendingPayments(workingPayments);
    }
    if (workingBalance !== null && !isNaN(workingBalance)) {
      saveManualTotalBalance(workingBalance);
    }

    return {
      funds: workingFunds,
      manualTotalBalance: workingBalance,
      pendingPayments: workingPayments,
      newlyAppliedCount,
      changedFromCloud: Boolean(cloudFunds || cloudNetBalance !== null || newlyAppliedCount > 0)
    };
  } catch (err) {
    console.warn('reconcileApprovedPaymentsWithSupabase error:', err);
    return null;
  } finally {
    isReconcilingPayments = false;
  }
}

/**
 * Unified Manual Fallback Approval helper for Admin Panel edge cases.
 * Marks the payment as approved (manual fallback), updates FundRecord,
 * increments Net Balance idempotently, and prevents double-counting by
 * triggers or auto-reconciliation.
 */
export async function approvePendingPaymentManually(
  payment: PendingPayment,
  currentFunds: FundRecord[],
  members: Member[],
  currentManualBalance: number | null
): Promise<{
  updatedPayment: PendingPayment;
  updatedFunds: FundRecord[];
  changedFundRecord: FundRecord;
  nextNetBalance: number | null;
}> {
  const numAmount = Number(payment.amount) || 0;
  const cleanTrx = normalizeTrxId(payment.trxId || payment.transactionId);
  const idKey = normalizeTrxId(payment.id);
  const appliedKeys = new Set(loadAppliedPaymentKeys());
  const alreadyCredited = isPaymentAlreadyApplied(payment, currentFunds, appliedKeys);

  const { updatedList, changedRecord } = buildUpdatedFundRecordForPayment(
    payment,
    currentFunds,
    members,
    'অ্যাডমিন ফলব্যাক অনুমোদিত'
  );

  let nextNetBalance = currentManualBalance;
  if (!alreadyCredited && numAmount > 0) {
    const latestRemoteBal = await fetchNetBalanceFromSupabase();
    const baseBal =
      latestRemoteBal !== null && !isNaN(latestRemoteBal)
        ? latestRemoteBal
        : (currentManualBalance ?? 0);
    nextNetBalance = baseBal + numAmount;
    saveManualTotalBalance(nextNetBalance);
    await syncNetBalanceToSupabase(nextNetBalance);
  }

  saveFunds(updatedList);
  await safeSyncToSupabase('funds', changedRecord);

  const updatedPayment: PendingPayment = {
    ...payment,
    status: 'approved',
    fundsApplied: true,
    funds_applied: true,
    smsVerified: false,
    sms_verified: false,
    creditedAmount: numAmount,
    credited_amount: numAmount,
    reviewedAt: new Date().toISOString(),
    reviewedBy: 'Admin (Manual Fallback)'
  };

  await safeSyncToSupabase('pendingPayments', updatedPayment);

  const currentPending = loadPendingPayments();
  const nextPending = currentPending.some(p => p.id === updatedPayment.id)
    ? currentPending.map(p => (p.id === updatedPayment.id ? updatedPayment : p))
    : [updatedPayment, ...currentPending];
  savePendingPayments(nextPending);

  if (idKey) markPaymentKeyApplied(idKey);
  if (cleanTrx) markPaymentKeyApplied(`TRX:${cleanTrx}`);

  const memberLabel = payment.userName || payment.memberName || changedRecord.memberName || 'সদস্য';
  const desigLabel = changedRecord.designation ? ` (${changedRecord.designation})` : '';
  const monthLabel = changedRecord.paidMonths || changedRecord.month || 'চলতি';
  await logActivityNotification({
    id: `notif_pay_${payment.id}`,
    title: 'মাসিক চাঁদা পরিশোধ সফল',
    message: `${memberLabel}${desigLabel} ${monthLabel} মাসের মাসিক চাঁদা মোট ৳${numAmount} টাকা পরিশোধ করেছেন (অ্যাডমিন অনুমোদিত)।`,
    actionType: 'payment',
    sectionKey: 'fund',
    targetScreen: 'fund',
    actorName: 'অ্যাডমিন',
    referenceId: payment.id
  });

  return {
    updatedPayment,
    updatedFunds: updatedList,
    changedFundRecord: changedRecord,
    nextNetBalance
  };
}
