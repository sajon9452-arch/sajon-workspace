import { 
  Member, 
  BloodDonor, 
  Notice, 
  FundRecord, 
  OrganizationProfile, 
  SupportReportItem, 
  SupportTeamMember,
  HomeSlide, 
  HumanitarianActivity, 
  OrganizationRule,
  PaymentGatewayConfig,
  AidDonationRecord,
  ExtraContributionRecord,
  PaymentGatewayItem,
  MonthlyExpenseRecord,
  PendingPayment
} from '../types';
import { 
  INITIAL_ORG_PROFILE, 
  INITIAL_MEMBERS, 
  INITIAL_DONORS, 
  INITIAL_NOTICES, 
  INITIAL_FUNDS, 
  INITIAL_HOME_SLIDES, 
  INITIAL_AID_DONATIONS,
  INITIAL_EXTRA_CONTRIBUTIONS,
  INITIAL_HUMANITARIAN_ACTIVITIES, 
  INITIAL_ORGANIZATION_RULES, 
  INITIAL_SUPPORT_REPORTS, 
  INITIAL_SUPPORT_MEMBERS,
  INITIAL_PAYMENT_CONFIG,
  INITIAL_PAYMENT_GATEWAYS
} from '../data/initialData';
import { sortMembersOldestFirst } from './helpers';

const STORAGE_KEYS = {
  PROFILE: 'pms_org_profile',
  MEMBERS: 'pms_members_list',
  DONORS: 'pms_blood_donors',
  NOTICES: 'pms_notices',
  FUNDS: 'pms_fund_records',
  HOME_SLIDES: 'pms_home_slides',
  AID_DONATIONS: 'pms_aid_donations',
  EXTRA_CONTRIBUTIONS: 'pms_extra_contributions',
  HUMANITARIAN_ACTIVITIES: 'pms_humanitarian_activities',
  ORGANIZATION_RULES: 'pms_organization_rules',
  SUPPORT_REPORTS: 'pms_support_reports',
  SUPPORT_MEMBERS: 'pms_support_team_members',
  PAYMENT_SETTINGS: 'pms_payment_settings',
  PAYMENT_GATEWAYS: 'pms_payment_gateways_list',
  MANUAL_TOTAL_BALANCE: 'pms_manual_total_balance',
  MONTHLY_EXPENSE: 'pms_monthly_expense',
  MONTHLY_EXPENSES_LIST: 'pms_monthly_expenses_table_records',
  EXTRA_MONEY: 'pms_extra_money',
  ADMIN_PIN: 'pms_admin_pin',
  REGISTRATION_QUEUE: 'pms_registration_queue',
  PENDING_PAYMENTS: 'pms_pending_payments',
  APPLIED_PAYMENT_TRANSACTIONS: 'pms_applied_payment_transactions',
  PERMANENTLY_DELETED: 'pms_permanently_deleted_records'
};

export const PMS_SYNC_EVENT = 'pms_local_sync';

export function notifyStorageChange(key: string, data?: any) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(PMS_SYNC_EVENT, { detail: { key, data } }));
  } catch (e) {
    // ignore
  }

  // Push to server so changes are instantly reflected across all connected member devices
  try {
    import('./liveSync').then(({ pushLiveUpdate }) => {
      pushLiveUpdate(key, data);
    }).catch(() => {});
  } catch {
    // fallback
  }
}

// Permanent Deletion Registry: Guarantees deleted items can NEVER be revived under any circumstance
export function getPermanentlyDeletedIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PERMANENTLY_DELETED);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error(e);
  }
  return [];
}

export function markIdAsPermanentlyDeleted(id: string, collection?: string) {
  if (!id) return;
  try {
    const current = getPermanentlyDeletedIds();
    if (!current.includes(id)) {
      current.push(id);
      localStorage.setItem(STORAGE_KEYS.PERMANENTLY_DELETED, JSON.stringify(current));
    }
    // Also broadcast to server explicit deletion endpoint
    import('./liveSync').then(({ pushRecordDeletion }) => {
      pushRecordDeletion(id, collection);
    }).catch(() => {});
  } catch (e) {
    console.error(e);
  }
}

export function isIdPermanentlyDeleted(id: string): boolean {
  if (!id) return false;
  return getPermanentlyDeletedIds().includes(id);
}

// 1. Organization Profile
export function loadOrgProfile(): OrganizationProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (raw) return { ...INITIAL_ORG_PROFILE, ...JSON.parse(raw) };
  } catch (e) {
    console.error(e);
  }
  return INITIAL_ORG_PROFILE;
}

export function saveOrgProfile(profile: OrganizationProfile) {
  try {
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    notifyStorageChange(STORAGE_KEYS.PROFILE, profile);
  } catch (e) {
    console.error(e);
  }
}

// 2. Members (Strictly dynamic: Never restores dummy records)
export function loadMembers(): Member[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MEMBERS);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return sortMembersOldestFirst(parsed.filter(m => !isIdPermanentlyDeleted(m.id)));
      }
    }
  } catch (e) {
    console.error(e);
  }
  return [];
}

export function saveMembers(members: Member[]) {
  try {
    const sorted = sortMembersOldestFirst(members.filter(m => !isIdPermanentlyDeleted(m.id)));
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(sorted));
    notifyStorageChange(STORAGE_KEYS.MEMBERS, sorted);
  } catch (e) {
    console.error(e);
  }
}

// 3. Blood Donors (Strictly dynamic: Never restores dummy records)
export function loadDonors(): BloodDonor[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DONORS);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(d => !isIdPermanentlyDeleted(d.id));
      }
    }
  } catch (e) {
    console.error(e);
  }
  return [];
}

export function saveDonors(donors: BloodDonor[]) {
  try {
    const filtered = donors.filter(d => !isIdPermanentlyDeleted(d.id));
    localStorage.setItem(STORAGE_KEYS.DONORS, JSON.stringify(filtered));
    notifyStorageChange(STORAGE_KEYS.DONORS, filtered);
  } catch (e) {
    console.error(e);
  }
}

// 4. Funds (Strictly dynamic: Never restores dummy records)
export function loadFunds(): FundRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FUNDS);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(f => !isIdPermanentlyDeleted(f.id));
      }
    }
  } catch (e) {
    console.error(e);
  }
  return [];
}

export function saveFunds(funds: FundRecord[]) {
  try {
    const filtered = funds.filter(f => !isIdPermanentlyDeleted(f.id));
    localStorage.setItem(STORAGE_KEYS.FUNDS, JSON.stringify(filtered));
    notifyStorageChange(STORAGE_KEYS.FUNDS, filtered);
  } catch (e) {
    console.error(e);
  }
}

// 5. Notices (Strictly dynamic: Never restores dummy records)
export function loadNotices(): Notice[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.NOTICES);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(n => !isIdPermanentlyDeleted(n.id));
      }
    }
  } catch (e) {
    console.error(e);
  }
  return [];
}

export function saveNotices(notices: Notice[]) {
  try {
    const filtered = notices.filter(n => !isIdPermanentlyDeleted(n.id));
    localStorage.setItem(STORAGE_KEYS.NOTICES, JSON.stringify(filtered));
    notifyStorageChange(STORAGE_KEYS.NOTICES, filtered);
  } catch (e) {
    console.error(e);
  }
}

// 6. Home Slides (Dynamic banner photos)
export function loadHomeSlides(): HomeSlide[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HOME_SLIDES);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(s => !isIdPermanentlyDeleted(s.id));
      }
    }
  } catch (e) {
    console.error(e);
  }
  return INITIAL_HOME_SLIDES.filter(s => !isIdPermanentlyDeleted(s.id));
}

export function saveHomeSlides(slides: HomeSlide[]) {
  try {
    const filtered = slides.filter(s => !isIdPermanentlyDeleted(s.id));
    localStorage.setItem(STORAGE_KEYS.HOME_SLIDES, JSON.stringify(filtered));
    notifyStorageChange(STORAGE_KEYS.HOME_SLIDES, filtered);
  } catch (e) {
    console.error(e);
  }
}

// 6.1 Aid & Donation Recipients (Multiple Records Support)
export function loadAidDonations(): AidDonationRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AID_DONATIONS);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(d => !isIdPermanentlyDeleted(d.id));
      }
    }
  } catch (e) {
    console.error(e);
  }
  return INITIAL_AID_DONATIONS.filter(d => !isIdPermanentlyDeleted(d.id));
}

export function saveAidDonations(records: AidDonationRecord[]) {
  try {
    const filtered = records.filter(d => !isIdPermanentlyDeleted(d.id));
    localStorage.setItem(STORAGE_KEYS.AID_DONATIONS, JSON.stringify(filtered));
    notifyStorageChange(STORAGE_KEYS.AID_DONATIONS, filtered);
  } catch (e) {
    console.error(e);
  }
}

// 6.2 Extra Contributions / Additional Funds
export function loadExtraContributions(): ExtraContributionRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EXTRA_CONTRIBUTIONS);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(c => !isIdPermanentlyDeleted(c.id));
      }
    }
  } catch (e) {
    console.error(e);
  }
  return INITIAL_EXTRA_CONTRIBUTIONS.filter(c => !isIdPermanentlyDeleted(c.id));
}

export function saveExtraContributions(records: ExtraContributionRecord[]) {
  try {
    const filtered = records.filter(c => !isIdPermanentlyDeleted(c.id));
    localStorage.setItem(STORAGE_KEYS.EXTRA_CONTRIBUTIONS, JSON.stringify(filtered));
    notifyStorageChange(STORAGE_KEYS.EXTRA_CONTRIBUTIONS, filtered);
  } catch (e) {
    console.error(e);
  }
}

// 7. Humanitarian Activities (Strictly dynamic: Never restores dummy records)
export function loadHumanitarianActivities(): HumanitarianActivity[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HUMANITARIAN_ACTIVITIES);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(a => !isIdPermanentlyDeleted(a.id));
      }
    }
  } catch (e) {
    console.error(e);
  }
  return [];
}

export function saveHumanitarianActivities(activities: HumanitarianActivity[]) {
  try {
    const filtered = activities.filter(a => !isIdPermanentlyDeleted(a.id));
    localStorage.setItem(STORAGE_KEYS.HUMANITARIAN_ACTIVITIES, JSON.stringify(filtered));
    notifyStorageChange(STORAGE_KEYS.HUMANITARIAN_ACTIVITIES, filtered);
  } catch (e) {
    console.error(e);
  }
}

// 8. Organization Rules (Strictly dynamic: Never restores dummy records)
export function loadOrganizationRules(): OrganizationRule[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ORGANIZATION_RULES);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(r => !isIdPermanentlyDeleted(r.id));
      }
    }
  } catch (e) {
    console.error(e);
  }
  return INITIAL_ORGANIZATION_RULES.filter(r => !isIdPermanentlyDeleted(r.id));
}

export function saveOrganizationRules(rules: OrganizationRule[]) {
  try {
    const filtered = rules.filter(r => !isIdPermanentlyDeleted(r.id));
    localStorage.setItem(STORAGE_KEYS.ORGANIZATION_RULES, JSON.stringify(filtered));
    notifyStorageChange(STORAGE_KEYS.ORGANIZATION_RULES, filtered);
  } catch (e) {
    console.error(e);
  }
}

// 9. Support Reports (Strictly dynamic: Never restores dummy records)
export function loadSupportReports(): SupportReportItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SUPPORT_REPORTS);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(s => !isIdPermanentlyDeleted(s.id));
      }
    }
  } catch (e) {
    console.error(e);
  }
  return [];
}

export function saveSupportReports(reports: SupportReportItem[]) {
  try {
    const filtered = reports.filter(s => !isIdPermanentlyDeleted(s.id));
    localStorage.setItem(STORAGE_KEYS.SUPPORT_REPORTS, JSON.stringify(filtered));
    notifyStorageChange(STORAGE_KEYS.SUPPORT_REPORTS, filtered);
  } catch (e) {
    console.error(e);
  }
}

// 9.1 Support Team Directory Members
export function loadSupportMembers(): SupportTeamMember[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SUPPORT_MEMBERS);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(s => !isIdPermanentlyDeleted(s.id));
      }
    }
  } catch (e) {
    console.error(e);
  }
  return [];
}

export function saveSupportMembers(members: SupportTeamMember[]) {
  try {
    const filtered = members.filter(s => !isIdPermanentlyDeleted(s.id));
    localStorage.setItem(STORAGE_KEYS.SUPPORT_MEMBERS, JSON.stringify(filtered));
    notifyStorageChange(STORAGE_KEYS.SUPPORT_MEMBERS, filtered);
  } catch (e) {
    console.error(e);
  }
}

// 10. Payment Gateway Settings
export function loadPaymentGateways(): PaymentGatewayItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PAYMENT_GATEWAYS);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter(g => !isIdPermanentlyDeleted(g.id));
      }
    }
  } catch (e) {
    console.error(e);
  }
  return INITIAL_PAYMENT_GATEWAYS.filter(g => !isIdPermanentlyDeleted(g.id));
}

export function savePaymentGateways(gateways: PaymentGatewayItem[]) {
  try {
    const filtered = gateways.filter(g => !isIdPermanentlyDeleted(g.id));
    localStorage.setItem(STORAGE_KEYS.PAYMENT_GATEWAYS, JSON.stringify(filtered));
    notifyStorageChange(STORAGE_KEYS.PAYMENT_GATEWAYS, filtered);
  } catch (e) {
    console.error(e);
  }
}

export function loadPaymentSettings(): PaymentGatewayConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PAYMENT_SETTINGS);
    const gateways = loadPaymentGateways();
    if (raw) {
      const parsed = JSON.parse(raw);
      return { 
        ...INITIAL_PAYMENT_CONFIG, 
        ...parsed,
        gateways: (parsed.gateways && Array.isArray(parsed.gateways) && parsed.gateways.length > 0) ? parsed.gateways : gateways
      };
    }
    return { ...INITIAL_PAYMENT_CONFIG, gateways };
  } catch (e) {
    console.error(e);
  }
  return INITIAL_PAYMENT_CONFIG;
}

export function savePaymentSettings(settings: PaymentGatewayConfig) {
  try {
    localStorage.setItem(STORAGE_KEYS.PAYMENT_SETTINGS, JSON.stringify(settings));
    if (settings.gateways && Array.isArray(settings.gateways)) {
      savePaymentGateways(settings.gateways);
    }
    notifyStorageChange(STORAGE_KEYS.PAYMENT_SETTINGS, settings);
  } catch (e) {
    console.error(e);
  }
}

// 11. Manual Total Balance Override
export function loadManualTotalBalance(): number | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MANUAL_TOTAL_BALANCE);
    if (raw !== null) {
      const parsed = parseFloat(raw);
      return isNaN(parsed) ? null : parsed;
    }
  } catch (e) {
    console.error(e);
  }
  return null;
}

export function saveManualTotalBalance(amount: number | null) {
  try {
    if (amount === null) {
      localStorage.removeItem(STORAGE_KEYS.MANUAL_TOTAL_BALANCE);
    } else {
      localStorage.setItem(STORAGE_KEYS.MANUAL_TOTAL_BALANCE, amount.toString());
    }
    notifyStorageChange(STORAGE_KEYS.MANUAL_TOTAL_BALANCE, amount);
  } catch (e) {
    console.error(e);
  }
}

// 12. Monthly Expense (মাসিক খরচ)
export function loadMonthlyExpense(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MONTHLY_EXPENSE);
    if (raw !== null) {
      const parsed = parseFloat(raw);
      return isNaN(parsed) ? 0 : parsed;
    }
  } catch (e) {
    console.error(e);
  }
  return 0;
}

export function saveMonthlyExpense(amount: number) {
  try {
    localStorage.setItem(STORAGE_KEYS.MONTHLY_EXPENSE, amount.toString());
    notifyStorageChange(STORAGE_KEYS.MONTHLY_EXPENSE, amount);
  } catch (e) {
    console.error(e);
  }
}

// 12b. Dedicated 18th Table Records: Monthly Expenses (মাসিক খরচের রেকর্ড)
export function loadMonthlyExpenses(): MonthlyExpenseRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MONTHLY_EXPENSES_LIST);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(item => item && item.id && !isIdPermanentlyDeleted(item.id));
      }
    }
  } catch (e) {
    console.error('loadMonthlyExpenses error:', e);
  }
  return [];
}

export function saveMonthlyExpenses(expenses: MonthlyExpenseRecord[]) {
  try {
    const clean = expenses.filter(item => item && item.id && !isIdPermanentlyDeleted(item.id));
    localStorage.setItem(STORAGE_KEYS.MONTHLY_EXPENSES_LIST, JSON.stringify(clean));
    notifyStorageChange(STORAGE_KEYS.MONTHLY_EXPENSES_LIST, clean);
  } catch (e) {
    console.error('saveMonthlyExpenses error:', e);
  }
}

// 13. Extra Money (এক্সট্রা টাকা)
export function loadExtraMoney(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EXTRA_MONEY);
    if (raw !== null) {
      const parsed = parseFloat(raw);
      return isNaN(parsed) ? 0 : parsed;
    }
  } catch (e) {
    console.error(e);
  }
  return 0;
}

export function saveExtraMoney(amount: number) {
  try {
    localStorage.setItem(STORAGE_KEYS.EXTRA_MONEY, amount.toString());
    notifyStorageChange(STORAGE_KEYS.EXTRA_MONEY, amount);
  } catch (e) {
    console.error(e);
  }
}

// 14. Admin PIN
export function loadAdminPin(): string {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ADMIN_PIN);
    if (raw) return raw;
  } catch (e) {
    console.error(e);
  }
  return '1234';
}

export function saveAdminPin(pin: string) {
  try {
    localStorage.setItem(STORAGE_KEYS.ADMIN_PIN, pin);
  } catch (e) {
    console.error(e);
  }
}

// 15. Pending Payments & Idempotent Applied Transaction Tracking
export function loadPendingPayments(): PendingPayment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PENDING_PAYMENTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(item => item && item.id && !isIdPermanentlyDeleted(item.id));
      }
    }
  } catch (e) {
    console.error('loadPendingPayments error:', e);
  }
  return [];
}

export function savePendingPayments(payments: PendingPayment[]) {
  try {
    const clean = payments.filter(item => item && item.id && !isIdPermanentlyDeleted(item.id));
    localStorage.setItem(STORAGE_KEYS.PENDING_PAYMENTS, JSON.stringify(clean));
    notifyStorageChange(STORAGE_KEYS.PENDING_PAYMENTS, clean);
  } catch (e) {
    console.error('savePendingPayments error:', e);
  }
}

export function loadAppliedPaymentKeys(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.APPLIED_PAYMENT_TRANSACTIONS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function markPaymentKeyApplied(key: string) {
  if (!key) return;
  try {
    const norm = key.trim().toUpperCase();
    const current = loadAppliedPaymentKeys();
    if (!current.includes(norm)) {
      const next = [...current, norm];
      localStorage.setItem(STORAGE_KEYS.APPLIED_PAYMENT_TRANSACTIONS, JSON.stringify(next));
    }
  } catch {
    // ignore
  }
}
