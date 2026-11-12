import React, { useState, useMemo } from 'react';
import { 
  Wallet, 
  Search, 
  CheckCircle2, 
  Clock, 
  Phone, 
  Copy, 
  Check, 
  TrendingUp, 
  TrendingDown, 
  Receipt,
  Coins,
  Sparkles,
  LayoutGrid,
  User,
  Calendar,
  AlertCircle,
  Download,
  Loader2,
  FileCheck,
  ShieldCheck,
  Lock
} from 'lucide-react';
import { FundRecord, Member, PaymentStatus, PaymentGatewayConfig, OrganizationProfile, MonthlyExpenseRecord } from '../types';
import { 
  toBengaliNumber, 
  formatBengaliCurrency, 
  sanitizePhone 
} from '../utils/helpers';
import { autoSyncMembersToFunds } from '../utils/memberFundLinker';
import { PaymentGatewaySection } from './PaymentGatewaySection';
import { generateReceiptDataUrl } from '../utils/receiptGenerator';
import { ReceiptPreviewModal } from './ReceiptPreviewModal';

interface FundScreenProps {
  fundRecords: FundRecord[];
  members: Member[];
  manualTotalBalance: number | null;
  monthlyExpense?: number;
  monthlyExpenses?: MonthlyExpenseRecord[];
  extraMoney?: number;
  paymentConfig: PaymentGatewayConfig;
  profile?: OrganizationProfile;
  isAdmin?: boolean;
  onBack?: () => void;
}

export const FundScreen: React.FC<FundScreenProps> = ({
  fundRecords,
  members,
  manualTotalBalance,
  monthlyExpense = 0,
  monthlyExpenses = [],
  extraMoney = 0,
  paymentConfig,
  profile,
  isAdmin
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [downloadingReceiptId, setDownloadingReceiptId] = useState<string | null>(null);
  const [receiptToast, setReceiptToast] = useState<string | null>(null);
  const [previewReceiptUrl, setPreviewReceiptUrl] = useState<string | null>(null);
  const [previewReceiptRecord, setPreviewReceiptRecord] = useState<FundRecord | null>(null);

  // 1. 100% COMPLETE AUTO-SYNC: All members are automatically populated into Fund Management
  // Name, Mobile Number, and Designation are strictly auto-synced from Member list
  const effectiveFundRecords = useMemo(() => {
    return autoSyncMembersToFunds(members, fundRecords);
  }, [members, fundRecords]);

  // Fast Member Lookup Map for photoUrl & real-time live designation sync
  const memberMap = useMemo(() => {
    const map = new Map<string, Member>();
    members.forEach(m => {
      if (m.id) map.set(m.id, m);
      if (m.phone) map.set(sanitizePhone(m.phone), m);
    });
    return map;
  }, [members]);

  // Financial Statistics
  const totalIncome = useMemo(() => {
    return effectiveFundRecords
      .reduce((sum, f) => {
        if (f.paidAmount !== undefined && !isNaN(Number(f.paidAmount))) {
          return sum + Number(f.paidAmount);
        }
        return f.status === 'Paid' ? sum + (Number(f.amount) || 0) : sum;
      }, 0);
  }, [effectiveFundRecords]);

  const totalDue = useMemo(() => {
    return effectiveFundRecords
      .reduce((sum, f) => {
        if (f.dueAmount !== undefined && !isNaN(Number(f.dueAmount))) {
          return sum + Number(f.dueAmount);
        }
        return f.status === 'Due' ? sum + (Number(f.amount) || 0) : sum;
      }, 0);
  }, [effectiveFundRecords]);

  // Requirement 1: Current Net Balance is strictly manualTotalBalance (never auto-calculated from entries)
  const netBalance = manualTotalBalance !== null && manualTotalBalance !== undefined ? manualTotalBalance : 0;

  // Filtered Records
  const filteredRecords = useMemo(() => {
    return effectiveFundRecords.filter(f => {
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const matchesName = (f.memberName || '').toLowerCase().includes(q);
        const matchesPhone = (f.phone || '').includes(q);
        const matchesDesc = (f.description || '').toLowerCase().includes(q);
        const matchesMonth = (f.month || '').toLowerCase().includes(q);
        const matchesPaidMonths = (f.paidMonths || '').toLowerCase().includes(q);
        const matchesDueMonths = (f.dueMonths || '').toLowerCase().includes(q);
        const matchesDesignation = (f.designation || '').toLowerCase().includes(q);
        return matchesName || matchesPhone || matchesDesc || matchesMonth || matchesPaidMonths || matchesDueMonths || matchesDesignation;
      }
      return true;
    });
  }, [effectiveFundRecords, statusFilter, searchTerm]);

  const handleDownloadReceipt = async (record: FundRecord) => {
    try {
      setDownloadingReceiptId(record.id);
      const member = (record.memberId ? memberMap.get(record.memberId) : undefined) || (record.phone ? memberMap.get(sanitizePhone(record.phone)) : undefined);
      const dataUrl = await generateReceiptDataUrl(record, member, profile);
      setPreviewReceiptUrl(dataUrl);
      setPreviewReceiptRecord(record);
      // Push history state so Android hardware back button closes the modal instead of exiting the app
      window.history.pushState({ screen: 'fund', modal: 'receipt', timestamp: Date.now() }, '', '#receipt-preview');
    } catch (err) {
      console.error('Failed to generate receipt:', err);
      setReceiptToast('রসিদ তৈরিতে সমস্যা হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।');
      setTimeout(() => setReceiptToast(null), 3500);
    } finally {
      setDownloadingReceiptId(null);
    }
  };

  const handleCloseReceiptPreview = () => {
    setPreviewReceiptUrl(null);
    setPreviewReceiptRecord(null);
    if (window.history.state?.modal === 'receipt') {
      window.history.back();
    }
  };

  // Listen to popstate so Android back button cleanly closes the receipt modal
  React.useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if (previewReceiptUrl) {
        setPreviewReceiptUrl(null);
        setPreviewReceiptRecord(null);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [previewReceiptUrl]);

  return (
    <div className="space-y-6 pb-20 sm:pb-8">
      {/* Toast Notice for Receipt Download */}
      {receiptToast && (
        <div className="fixed top-20 right-4 z-50 bg-emerald-900 text-white px-4 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 border border-emerald-500/50 animate-in fade-in slide-in-from-top-2 max-w-sm">
          <div className="w-8 h-8 rounded-xl bg-emerald-700/80 flex items-center justify-center shrink-0">
            <FileCheck className="w-4 h-4 text-emerald-200" />
          </div>
          <div>
            <p className="text-xs sm:text-sm font-bold leading-snug">{receiptToast}</p>
            <p className="text-[10px] text-emerald-300 mt-0.5">ডিভাইসের ডাউনলোড ফোল্ডারে সংরক্ষিত হয়েছে</p>
          </div>
        </div>
      )}

      {/* 1. Header & Summary Bar */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shrink-0 shadow-md">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                    তহবিল ও চাঁদা ডিরেক্টরি
                  </h2>
                  <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                    স্বয়ংক্রিয় সিঙ্ক সক্রিয়
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  সদস্য তালিকা থেকে সরাসরি সিঙ্ককৃত চাঁদা আদায়, বকেয়া হিসাব ও সংগঠনের সামগ্রিক আর্থিক বিবরণী
                </p>
              </div>
            </div>
          </div>

          {isAdmin ? (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>ব্যালেন্স ও চাঁদা পরিবর্তনের জন্য অ্যাডমিন প্যানেল ব্যবহার করুন</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-600 text-xs font-medium">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>পাবলিক ভিউ: শুধুমাত্র প্রদর্শনযোগ্য</span>
            </div>
          )}
        </div>

        {/* Requirements 1 & 2: Financial Summary Cards in Bangla
            1. বর্তমান নেট ব্যালেন্স (Editable from Admin Panel)
            2. মাসিক খরচ (Monthly Expense - Editable from Admin Panel)
            3. এক্সট্রা টাকা (Extra Money - Editable from Admin Panel)
            4. মোট আদায়কৃত চাঁদা (Total Income)
            5. মোট বকেয়া চাঁদা (Total Due)
        */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 pt-2 border-t border-slate-100">
          {/* Card 1: বর্তমান নেট ব্যালেন্স (Hero Card) */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-teal-900 via-emerald-950 to-slate-900 text-white relative flex flex-col justify-between shadow-md border border-teal-700/40">
            <div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-teal-200 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-teal-300" />
                  <span>বর্তমান নেট ব্যালেন্স</span>
                </span>
                <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full text-teal-100 font-bold backdrop-blur-xs">
                  অফিসিয়াল
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black mt-2 text-white tracking-tight">
                {formatBengaliCurrency(netBalance)}
              </div>
            </div>
            <span className="text-[10px] text-teal-200/90 mt-2.5 block font-medium">
              সংগঠনের অনুমোদিত মূল তহবিল স্থিতি
            </span>
          </div>

          {/* Card 2: মাসিক খরচ (Monthly Expense - Fully Editable) */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-rose-50 to-red-50/80 border border-rose-200 text-rose-950 relative flex flex-col justify-between shadow-2xs">
            <div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-rose-600" />
                  <span>মাসিক খরচ</span>
                </span>
                <span className="text-[10px] bg-rose-200/70 text-rose-800 px-2 py-0.5 rounded-full font-bold">
                  বাজেট / ব্যয়
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-black mt-2 text-rose-900 tracking-tight">
                {formatBengaliCurrency(monthlyExpense)}
              </div>
            </div>
            <span className="text-[10px] text-rose-700 mt-2.5 block font-medium">
              চলতি মাসের অনুমোদিত সার্বিক ব্যয়
            </span>
          </div>

          {/* Card 3: এক্সট্রা টাকা (Extra Money - Fully Editable) */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50/80 border border-indigo-200 text-indigo-950 relative flex flex-col justify-between shadow-2xs">
            <div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-indigo-800 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-indigo-600" />
                  <span>এক্সট্রা টাকা</span>
                </span>
                <span className="text-[10px] bg-indigo-200/70 text-indigo-800 px-2 py-0.5 rounded-full font-bold">
                  সংরক্ষিত
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-black mt-2 text-indigo-900 tracking-tight">
                {formatBengaliCurrency(extraMoney)}
              </div>
            </div>
            <span className="text-[10px] text-indigo-700 mt-2.5 block font-medium">
              আপৎকালীন ও অতিরিক্ত সংরক্ষিত তহবিল
            </span>
          </div>

          {/* Card 4: মোট আদায়কৃত চাঁদা */}
          <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-emerald-950 flex flex-col justify-between shadow-2xs">
            <div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                  <span>মোট আদায়কৃত চাঁদা</span>
                </span>
                <span className="text-[10px] bg-emerald-200/70 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                  আদায়
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-black mt-2 text-emerald-900 tracking-tight">
                {formatBengaliCurrency(totalIncome)}
              </div>
            </div>
            <span className="text-[10px] text-emerald-700 mt-2.5 block font-medium">
              পরিশোধকারী: {toBengaliNumber(effectiveFundRecords.filter(f => f.status === 'Paid').length)} জন
            </span>
          </div>

          {/* Card 5: মোট বকেয়া চাঁদা */}
          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 text-amber-950 flex flex-col justify-between shadow-2xs">
            <div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>মোট বকেয়া চাঁদা</span>
                </span>
                <span className="text-[10px] bg-amber-200/70 text-amber-800 px-2 py-0.5 rounded-full font-bold">
                  বকেয়া
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-black mt-2 text-amber-900 tracking-tight">
                {formatBengaliCurrency(totalDue)}
              </div>
            </div>
            <span className="text-[10px] text-amber-700 mt-2.5 block font-medium">
              বকেয়া সদস্য: {toBengaliNumber(effectiveFundRecords.filter(f => f.status === 'Due').length)} জন
            </span>
          </div>
        </div>
      </div>

      {/* 2. Search, Status Filter & View Mode Switcher */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="সদস্যের নাম, পদবি, মোবাইল নম্বর বা মাস দিয়ে খুঁজুন..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-2 justify-between md:justify-end flex-wrap">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                statusFilter === 'all' 
                  ? 'bg-emerald-700 text-white shadow-xs' 
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              সকল ({toBengaliNumber(effectiveFundRecords.length)})
            </button>
            <button
              onClick={() => setStatusFilter('Paid')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                statusFilter === 'Paid' 
                  ? 'bg-emerald-700 text-white shadow-xs' 
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
              <span>পরিশোধিত ({toBengaliNumber(effectiveFundRecords.filter(f => f.status === 'Paid').length)})</span>
            </button>
            <button
              onClick={() => setStatusFilter('Due')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1 ${
                statusFilter === 'Due' 
                  ? 'bg-amber-600 text-white shadow-xs' 
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-200" />
              <span>বকেয়া ({toBengaliNumber(effectiveFundRecords.filter(f => f.status === 'Due').length)})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Requirement 2: Auto-Synced Member Fund Cards (Strictly Card View Only, Prominent & Larger) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredRecords.map((record) => {
            const isPaid = record.status === 'Paid';
            const matchedMember = record.memberId 
              ? memberMap.get(record.memberId) 
              : (record.phone ? memberMap.get(sanitizePhone(record.phone)) : null);

            // Auto-synced details from Member list:
            const memberName = matchedMember ? matchedMember.name : record.memberName;
            const memberPhone = matchedMember?.phone || record.phone || '';
            const memberDesignation = matchedMember?.designation || record.designation || 'সাধারণ সদস্য';
            const memberPhoto = matchedMember?.photoUrl;

            return (
              <div 
                key={record.id}
                className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-4 relative flex flex-col justify-between"
              >
                <div>
                  {/* Top Header: Avatar, Name, Designation & Status Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {memberPhoto ? (
                        <img 
                          src={memberPhoto} 
                          alt={memberName} 
                          className="w-13 h-13 rounded-2xl object-cover border-2 border-emerald-500/20 shrink-0 shadow-xs" 
                        />
                      ) : (
                        <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-800 font-black text-base flex items-center justify-center shrink-0 border border-emerald-200/60 shadow-2xs">
                          {memberName.charAt(0) || <User className="w-6 h-6 text-emerald-700" />}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-black text-slate-900 truncate leading-snug">
                          {memberName}
                        </h3>
                        {/* Auto-synced Designation (পদবি) */}
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/70 inline-flex items-center gap-1">
                            <span>{memberDesignation}</span>
                          </span>
                          <span className="text-[10px] text-slate-400 font-medium">
                            স্বয়ংক্রিয় সিঙ্ক
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-black inline-flex items-center gap-1.5 shrink-0 select-none border shadow-2xs ${
                        isPaid
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                          : 'bg-amber-100 text-amber-900 border-amber-300'
                      }`}
                    >
                      {isPaid ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                          <span>পরিশোধিত</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5 text-amber-700" />
                          <span>বকেয়া</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Financial Details Box */}
                  <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">চাঁদার পরিমাণ:</span>
                      <span className={`text-xl sm:text-2xl font-black ${isPaid ? 'text-emerald-700' : 'text-amber-600'}`}>
                        {formatBengaliCurrency(record.amount)}
                      </span>
                    </div>

                    {/* Dynamic Amount Display (Requirement 3: Do not show Paid and Due side-by-side; show only Due if due, only Paid if paid) */}
                    {isPaid ? (
                      <div className="pt-2 border-t border-slate-200">
                        <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-100 flex items-center justify-between">
                          <span className="text-xs text-emerald-800 font-bold">পরিশোধিত টাকা:</span>
                          <span className="font-mono font-black text-emerald-900 text-sm">
                            {formatBengaliCurrency(record.paidAmount ?? record.amount)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-slate-200">
                        <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-100 flex items-center justify-between">
                          <span className="text-xs text-amber-800 font-bold">বকেয়া টাকা:</span>
                          <span className="font-mono font-black text-amber-900 text-sm">
                            {formatBengaliCurrency(record.dueAmount ?? record.amount)}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Month Details & Month breakdown */}
                    <div className="pt-2 border-t border-slate-200/80 text-xs space-y-1.5">
                      <div className="flex items-center justify-between text-slate-700">
                        <span className="text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>নির্ধারিত মাস:</span>
                        </span>
                        <span className="font-bold text-slate-800">{record.month || 'চলতি মাস'}</span>
                      </div>

                      {/* Specific Paid Months (পরিশোধিত মাসসমূহ) */}
                      {record.paidMonths && (
                        <div className="flex items-start justify-between gap-2 text-[11px]">
                          <span className="text-emerald-700 font-bold shrink-0">পরিশোধিত মাস:</span>
                          <span className="font-bold text-emerald-900 text-right bg-emerald-100/70 px-2 py-0.5 rounded-lg border border-emerald-200">
                            {record.paidMonths}
                          </span>
                        </div>
                      )}

                      {/* Specific Due Months (বকেয়া মাসসমূহ) */}
                      {record.dueMonths && (
                        <div className="flex items-start justify-between gap-2 text-[11px]">
                          <span className="text-amber-700 font-bold shrink-0">বকেয়া মাস:</span>
                          <span className="font-bold text-amber-900 text-right bg-amber-100/70 px-2 py-0.5 rounded-lg border border-amber-200">
                            {record.dueMonths}
                          </span>
                        </div>
                      )}

                      {record.notes && (
                        <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                          <strong>বিবরণ:</strong> {record.notes}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Actions: Auto-synced Mobile Number & Receipt Actions */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 flex-wrap">
                  {/* Phone with copy */}
                  {memberPhone ? (
                    <div className="flex items-center gap-2">
                      <a 
                        href={`tel:${memberPhone}`}
                        className="flex items-center gap-1.5 font-mono text-xs font-bold text-slate-800 hover:text-emerald-700 transition"
                      >
                        <Phone className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{memberPhone}</span>
                      </a>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(memberPhone);
                          setCopiedPhone(memberPhone);
                          setTimeout(() => setCopiedPhone(null), 2000);
                        }}
                        className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100 cursor-pointer transition"
                        title="নম্বর কপি করুন"
                      >
                        {copiedPhone === memberPhone ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400 italic">নম্বর সংযুক্ত নেই</span>
                  )}

                  {/* Action: Clean "রসিদ" Download Button - Only for Paid members; completely hidden for Due */}
                  {isPaid && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadReceipt(record)}
                        disabled={downloadingReceiptId === record.id}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs transition cursor-pointer border border-emerald-800 active:scale-95 disabled:opacity-50"
                        title="ডিজিটাল পেমেন্ট রসিদ সরাসরি ফোনে ডাউনলোড করুন"
                      >
                        {downloadingReceiptId === record.id ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>রসিদ প্রস্তুত হচ্ছে...</span>
                          </>
                        ) : (
                          <>
                            <Download className="w-3.5 h-3.5" />
                            <span>রসিদ</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

      {filteredRecords.length === 0 && (
        <div className="p-12 text-center text-slate-500 bg-white rounded-3xl border border-slate-200">
          <Wallet className="w-12 h-12 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-700">কোনো চাঁদা রেকর্ড পাওয়া যায়নি</p>
          <p className="text-xs text-slate-400 mt-0.5">সদস্য তালিকা থেকে নতুন সদস্য যুক্ত হলে তা স্বয়ংক্রিয়ভাবে এখানে প্রদর্শিত হবে</p>
        </div>
      )}

      {/* 3.5. Monthly Expense Records & Vouchers (Public Financial Transparency) */}
      {monthlyExpenses && monthlyExpenses.length > 0 && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0 border border-rose-200 shadow-2xs">
                <Receipt className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                  মাসিক প্রাতিষ্ঠানিক ব্যয়ের রেকর্ড
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  সংগঠনের সার্বিক পরিচালনা ব্যয় ও ভাউচারের উন্মুক্ত স্বচ্ছ বিবরণী
                </p>
              </div>
            </div>

            <div className="bg-rose-50 border border-rose-200 px-3 py-1 rounded-xl text-xs">
              <span className="text-slate-600 font-medium">মোট ব্যয়: </span>
              <strong className="text-rose-700 font-black">
                {formatBengaliCurrency(monthlyExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0))}
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {monthlyExpenses.map((exp) => (
              <div
                key={exp.id}
                className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 flex flex-col justify-between space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0">
                    {exp.imageUrl || exp.image_url ? (
                      <img src={exp.imageUrl || exp.image_url} alt={exp.itemName || exp.item_name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400">
                        <Receipt className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="text-sm font-bold text-slate-900 truncate">
                        {exp.itemName || exp.item_name}
                      </h4>
                      <span className="text-xs font-black text-rose-700 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200 shrink-0">
                        {formatBengaliCurrency(exp.amount)}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      <span className="text-slate-400">খরচকারী: </span>
                      <strong className="text-slate-800">{exp.expenseHandlerName || exp.expense_handler_name || 'প্রতিনিধি'}</strong>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>{exp.date}</span>
                    </div>
                  </div>
                </div>

                {exp.description && (
                  <p className="text-xs text-slate-600 line-clamp-2 bg-white p-2 rounded-xl border border-slate-200/70">
                    {exp.description}
                  </p>
                )}

                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-mono">ID: {exp.id.slice(0, 10)}</span>
                  <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    স্বচ্ছ প্রাতিষ্ঠানিক ব্যয়
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Digital Payment Gateway Section (Official bKash, Nagad, Rocket) */}
      <PaymentGatewaySection 
        paymentConfig={paymentConfig} 
        members={members} 
      />

      {/* 5. Safe Modal Preview for Digital Payment Receipt (Crash-Free for AppCreator24 & Android WebViews) */}
      <ReceiptPreviewModal
        isOpen={!!previewReceiptUrl}
        receiptUrl={previewReceiptUrl}
        record={previewReceiptRecord}
        onClose={handleCloseReceiptPreview}
      />
    </div>
  );
};
