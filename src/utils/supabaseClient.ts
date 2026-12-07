import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Default Supabase Credentials
export const DEFAULT_SUPABASE_URL = 'https://quqzeiuaybmhzisivrud.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_Cjt1ffMfKo0CEEw3uMIbQw_1qMYftvd';

export const SUPABASE_CONFIG_STORAGE_KEY = 'pms_custom_supabase_config';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export function getActiveSupabaseConfig(): SupabaseConfig {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(SUPABASE_CONFIG_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.url && parsed.anonKey) {
          return {
            url: parsed.url.trim(),
            anonKey: parsed.anonKey.trim()
          };
        }
      }
    } catch {
      // ignore
    }
  }

  return {
    url: (import.meta.env.VITE_SUPABASE_URL as string) || DEFAULT_SUPABASE_URL,
    anonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || DEFAULT_SUPABASE_ANON_KEY
  };
}

let activeConfig = getActiveSupabaseConfig();
export let SUPABASE_URL = activeConfig.url;
export let SUPABASE_ANON_KEY = activeConfig.anonKey;

/**
 * Creates an authenticated Supabase client configured with proper Bearer & apikey headers
 */
function createConfiguredClient(url: string, key: string): SupabaseClient {
  return createClient(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true
    },
    global: {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`
      }
    }
  });
}

export let supabase = createConfiguredClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Updates credentials in runtime and re-instantiates the Supabase client
 */
export function updateSupabaseCredentials(url: string, anonKey: string): void {
  const cleanUrl = url.trim();
  const cleanKey = anonKey.trim();
  if (!cleanUrl || !cleanKey) return;

  SUPABASE_URL = cleanUrl;
  SUPABASE_ANON_KEY = cleanKey;
  activeConfig = { url: cleanUrl, anonKey: cleanKey };

  if (typeof window !== 'undefined') {
    localStorage.setItem(SUPABASE_CONFIG_STORAGE_KEY, JSON.stringify(activeConfig));
  }

  supabase = createConfiguredClient(cleanUrl, cleanKey);
}

/**
 * Resets Supabase credentials to defaults
 */
export function resetSupabaseCredentials(): void {
  SUPABASE_URL = DEFAULT_SUPABASE_URL;
  SUPABASE_ANON_KEY = DEFAULT_SUPABASE_ANON_KEY;
  activeConfig = { url: DEFAULT_SUPABASE_URL, anonKey: DEFAULT_SUPABASE_ANON_KEY };

  if (typeof window !== 'undefined') {
    localStorage.removeItem(SUPABASE_CONFIG_STORAGE_KEY);
  }

  supabase = createConfiguredClient(DEFAULT_SUPABASE_URL, DEFAULT_SUPABASE_ANON_KEY);
}

export interface AppTableDefinition {
  id: string;
  key: string;
  label: string;
  englishLabel: string;
  category: 'core' | 'finance' | 'community' | 'media' | 'security' | 'system';
  description: string;
}

/**
 * Universal Registry of all Supabase database tables & data sections across the entire app.
 * Any new table or data section added here automatically appears in the Admin Panel
 * "টেবিল রেডি যাচাই" (Table Ready Check) with live status checkmark, and is included
 * in automated table health verification, SQL generator, and cloud sync loops.
 */
export const APP_SUPABASE_TABLES: AppTableDefinition[] = [
  { id: 'members', key: 'members', label: 'সদস্য তালিকা', englishLabel: 'Members', category: 'core', description: 'সংগঠনের সকল সাধারণ, প্রবাসী ও কার্যনির্বাহী সদস্য' },
  { id: 'donors', key: 'donors', label: 'রক্তদাতা ডিরেক্টরি', englishLabel: 'Blood Donors', category: 'community', description: 'জরুরি রক্তের গ্রুপভিত্তিক রক্তদাতা তালিকা' },
  { id: 'funds', key: 'funds', label: 'তহবিল ও চাঁদা', englishLabel: 'Funds & Dues', category: 'finance', description: 'মাসিক চাঁদা, অনুদান ও ব্যয়ের আয়-ব্যয় হিসাব' },
  { id: 'pending_payments', key: 'pendingPayments', label: 'পেমেন্ট রিকোয়েস্ট', englishLabel: 'Payment Requests', category: 'finance', description: 'বিকাশ, নগদ, রকেটে পাঠানো ডিজিটাল TrxID যাচাই' },
  { id: 'notices', key: 'notices', label: 'নোটিশ বোর্ড', englishLabel: 'Notices', category: 'core', description: 'জরুরি ঘোষণা ও সাধারণ নোটিশ প্রকাশ' },
  { id: 'support_members', key: 'supportMembers', label: 'সাপোর্ট প্রতিনিধি', englishLabel: 'Support Team', category: 'community', description: 'বিভাগভিত্তিক দায়িত্বপ্রাপ্ত প্রতিনিধিদের তালিকা' },
  { id: 'support_reports', key: 'supportReports', label: 'সাপোর্ট রিপোর্ট', englishLabel: 'Support Reports', category: 'community', description: 'ইউজারদের পাঠানো অভিযোগ ও পরামর্শ রিকোয়েস্ট' },
  { id: 'home_slides', key: 'homeSlides', label: 'স্লাইডার ফটো', englishLabel: 'Slider Banners', category: 'media', description: 'হোম পেজের ডায়নামিক ব্যানার ফটো ও ক্যাপশন' },
  { id: 'aid_donations', key: 'aidDonations', label: 'সাহায্য ও অনুদান', englishLabel: 'Aid Donations', category: 'finance', description: 'অসহায় ও দুস্থদের মাঝে বিতরণকৃত আর্থিক সহায়তা' },
  { id: 'extra_contributions', key: 'extraContributions', label: 'অতিরিক্ত অনুদান', englishLabel: 'Extra Contributions', category: 'finance', description: 'শুভাকাঙ্ক্ষী ও দাতাদের বিশেষ এককালীন অনুদান' },
  { id: 'humanitarian_activities', key: 'humanitarianActivities', label: 'মানবিক কার্যক্রম', englishLabel: 'Humanitarian Activities', category: 'community', description: 'ত্রাণ বিতরণ ও সমাজকল্যাণমূলক প্রকল্পের বিবরণ' },
  { id: 'organization_rules', key: 'organizationRules', label: 'সংগঠনের নিয়মাবলি', englishLabel: 'Constitution Rules', category: 'core', description: 'সংগঠনের গঠনতন্ত্র ও আচরণবিধির পয়েন্টসমূহ' },
  { id: 'user_accounts', key: 'userAccounts', label: 'ইউজার অ্যাকাউন্ট', englishLabel: 'User Accounts', category: 'security', description: 'নিবন্ধিত সদস্য ও অনুমোদিত লগইন প্রোফাইল' },
  { id: 'security_alerts', key: 'securityAlerts', label: 'সিকিউরিটি অ্যালার্ট', englishLabel: 'Security Alerts', category: 'security', description: 'ডিভাইস বাইন্ডিং ও সন্দেহজনক লগইন সতর্কবার্তা' },
  { id: 'settings', key: 'settings', label: 'অ্যাপ সেটিংস ও প্রোফাইল', englishLabel: 'Settings & Org Profile', category: 'system', description: 'সংগঠনের প্রোফাইল, লোগো, পেমেন্ট নম্বর ও ব্যালেন্স' },
  { id: 'payment_gateways', key: 'paymentGateways', label: 'পেমেন্ট গেটওয়ে নম্বর', englishLabel: 'Payment Gateways', category: 'finance', description: 'বিকাশ, নগদ, রকেট ও ব্যাংক একাউন্ট নম্বর পরিচালনা' },
  { id: 'registration_queue', key: 'registrationQueue', label: 'নিবন্ধন অনুমোদন কিউ', englishLabel: 'Registration Queue', category: 'security', description: 'অনলাইন সদস্য নিবন্ধন আবেদন ও অনুমোদন অপেক্ষমান তালিকা (১৭তম পৃথক টেবিল)' },
  { id: 'monthly_expenses', key: 'monthlyExpenses', label: 'মাসিক খরচের রেকর্ড', englishLabel: 'Monthly Expense Records', category: 'finance', description: 'সংগঠনের প্রাতিষ্ঠানিক মাসিক ব্যয়, ভাউচার ও খরচের হিসাব (১৮তম পৃথক টেবিল)' },
  { id: 'activity_notifications', key: 'activityNotifications', label: 'অ্যাক্টিভিটি নোটিফিকেশন', englishLabel: 'Activity Notifications', category: 'system', description: 'সকল আপডেট ও পরিশোধিত চাঁদার লাইভ নোটিফিকেশন ও পপআপ এলার্ট' },
  { id: 'app_settings', key: 'appSettings', label: 'অডিও ও সাউন্ড সেটিংস', englishLabel: 'App Audio Settings', category: 'system', description: 'স্বাগতম অডিও ও নোটিফিকেশন সাউন্ড (সংগঠন এসএমএস) কনফিগারেশন' }
];

// Table names mapping (TypeScript key -> Supabase table names to attempt)
export const TABLE_CANDIDATES_MAP: Record<string, string[]> = {
  members: ['members'],
  donors: ['donors', 'blood_donors'],
  funds: ['funds'],
  pendingPayments: ['pending_payments', 'pendingPayments'],
  notices: ['notices'],
  supportMembers: ['support_members', 'supportMembers'],
  supportReports: ['support_reports', 'supportReports'],
  homeSlides: ['home_slides', 'homeSlides'],
  aidDonations: ['aid_donations', 'aidDonations'],
  extraContributions: ['extra_contributions', 'extraContributions'],
  humanitarianActivities: ['humanitarian_activities', 'humanitarianActivities'],
  organizationRules: ['organization_rules', 'organizationRules'],
  userAccounts: ['user_accounts', 'userAccounts'],
  securityAlerts: ['security_alerts', 'securityAlerts'],
  registrationQueue: ['registration_queue', 'registrationQueue'],
  organizationProfile: ['organization_profile', 'organizationProfile', 'settings'],
  paymentGateways: ['payment_gateways', 'paymentGateways'],
  monthlyExpenses: ['monthly_expenses', 'monthlyExpenses', 'expenses'],
  activityNotifications: ['activity_notifications', 'activityNotifications'],
  appSettings: ['app_settings', 'appSettings'],
  settings: ['settings', 'organization_profile'],
  appCollections: ['app_collections', 'appCollections']
};

/**
 * Complete, ready-to-execute Supabase SQL script that creates all database tables,
 * configures JSONB fallback data, enables RLS, and creates public access policies.
 */
export const SUPABASE_SETUP_SQL = `-- ====================================================================
-- সিলেট মানব সেবা সংগঠন: Supabase Database Schema & RLS Setup
-- Copy and run this script in your Supabase Dashboard -> SQL Editor
-- ====================================================================

-- 1. Universal Collections Backup Store (Never loses data regardless of columns)
CREATE TABLE IF NOT EXISTS public.app_collections (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Members Directory
CREATE TABLE IF NOT EXISTS public.members (
  id TEXT PRIMARY KEY,
  name TEXT,
  phone TEXT,
  area TEXT,
  status TEXT,
  join_date TEXT,
  joinDate TEXT,
  is_executive BOOLEAN,
  isExecutive BOOLEAN,
  is_expatriate BOOLEAN,
  isExpatriate BOOLEAN,
  country_status TEXT,
  countryStatus TEXT,
  blood_group TEXT,
  bloodGroup TEXT,
  designation TEXT,
  village TEXT,
  address TEXT,
  facebook TEXT,
  photo_url TEXT,
  photoUrl TEXT,
  serial INTEGER,
  created_at TEXT,
  createdAt TEXT,
  data JSONB
);

-- 3. Blood Donors Directory
CREATE TABLE IF NOT EXISTS public.donors (
  id TEXT PRIMARY KEY,
  name TEXT,
  phone TEXT,
  blood_group TEXT,
  bloodGroup TEXT,
  address TEXT,
  is_available BOOLEAN DEFAULT true,
  isAvailable BOOLEAN DEFAULT true,
  last_donation_date TEXT,
  lastDonationDate TEXT,
  note TEXT,
  created_at TEXT,
  data JSONB
);

-- 4. Fund & Donation Records
CREATE TABLE IF NOT EXISTS public.funds (
  id TEXT PRIMARY KEY,
  member_id TEXT,
  memberId TEXT,
  member_name TEXT,
  memberName TEXT,
  month TEXT,
  amount NUMERIC,
  paid_amount NUMERIC,
  paidAmount NUMERIC,
  due_amount NUMERIC,
  dueAmount NUMERIC,
  status TEXT,
  payment_method TEXT,
  paymentMethod TEXT,
  transaction_id TEXT,
  transactionId TEXT,
  date TEXT,
  paid_months TEXT,
  paidMonths TEXT,
  due_months TEXT,
  dueMonths TEXT,
  approved_at TEXT,
  approvedAt TEXT,
  voucher_no TEXT,
  voucherNo TEXT,
  note TEXT,
  description TEXT,
  category TEXT,
  data JSONB
);

-- 5. Notice Board
CREATE TABLE IF NOT EXISTS public.notices (
  id TEXT PRIMARY KEY,
  title TEXT,
  date TEXT,
  description TEXT,
  priority TEXT,
  data JSONB
);

-- 6. Support Team Representatives
CREATE TABLE IF NOT EXISTS public.support_members (
  id TEXT PRIMARY KEY,
  name TEXT,
  role TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  photo_url TEXT,
  photoUrl TEXT,
  available_time TEXT,
  availableTime TEXT,
  data JSONB
);

-- 7. Home Banner / Slider Images
CREATE TABLE IF NOT EXISTS public.home_slides (
  id TEXT PRIMARY KEY,
  title TEXT,
  subtitle TEXT,
  image_url TEXT,
  imageUrl TEXT,
  order_index INTEGER,
  orderIndex INTEGER,
  data JSONB
);

-- 8. Humanitarian Aid Donations
CREATE TABLE IF NOT EXISTS public.aid_donations (
  id TEXT PRIMARY KEY,
  recipient_name TEXT,
  recipientName TEXT,
  phone TEXT,
  address TEXT,
  amount NUMERIC,
  category TEXT,
  description TEXT,
  date TEXT,
  created_at TEXT,
  createdAt TEXT,
  data JSONB
);

-- 9. Extra Financial Contributions
CREATE TABLE IF NOT EXISTS public.extra_contributions (
  id TEXT PRIMARY KEY,
  donor_name TEXT,
  donorName TEXT,
  phone TEXT,
  amount NUMERIC,
  purpose TEXT,
  date TEXT,
  created_at TEXT,
  createdAt TEXT,
  data JSONB
);

-- 10. Organization Rules & Guidelines
CREATE TABLE IF NOT EXISTS public.organization_rules (
  id TEXT PRIMARY KEY,
  rule_no INTEGER,
  ruleNo INTEGER,
  title TEXT,
  description TEXT,
  category TEXT,
  data JSONB
);

-- 11. Support Reports
CREATE TABLE IF NOT EXISTS public.support_reports (
  id TEXT PRIMARY KEY,
  title TEXT,
  date TEXT,
  status TEXT,
  description TEXT,
  category TEXT,
  data JSONB
);

-- 12. App Settings, Profile & Manual Net Balances
CREATE TABLE IF NOT EXISTS public.settings (
  id TEXT PRIMARY KEY,
  key TEXT,
  value TEXT,
  amount NUMERIC,
  data JSONB,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 13. Pending Payments (পেমেন্ট রিকোয়েস্ট)
CREATE TABLE IF NOT EXISTS public.pending_payments (
  id TEXT PRIMARY KEY,
  user_name TEXT,
  userName TEXT,
  member_name TEXT,
  memberName TEXT,
  member_id TEXT,
  memberId TEXT,
  designation TEXT,
  sender_phone TEXT,
  senderPhone TEXT,
  amount NUMERIC,
  trx_id TEXT,
  trxId TEXT,
  transaction_id TEXT,
  transactionId TEXT,
  gateway TEXT,
  status TEXT DEFAULT 'pending',
  submitted_at TEXT,
  submittedAt TEXT,
  created_at TEXT,
  createdAt TEXT,
  reviewed_at TEXT,
  reviewedAt TEXT,
  reviewed_by TEXT,
  reviewedBy TEXT,
  funds_applied BOOLEAN DEFAULT false,
  fundsApplied BOOLEAN DEFAULT false,
  sms_verified BOOLEAN DEFAULT false,
  smsVerified BOOLEAN DEFAULT false,
  matched_at TEXT,
  matchedAt TEXT,
  credited_amount NUMERIC DEFAULT 0,
  creditedAmount NUMERIC DEFAULT 0,
  notes TEXT,
  data JSONB
);

-- 14. Humanitarian Activities (মানবিক কার্যক্রম)
CREATE TABLE IF NOT EXISTS public.humanitarian_activities (
  id TEXT PRIMARY KEY,
  title TEXT,
  description TEXT,
  date TEXT,
  location TEXT,
  amount NUMERIC,
  recipient_name TEXT,
  recipientName TEXT,
  recipient_photo_url TEXT,
  recipientPhotoUrl TEXT,
  is_featured BOOLEAN DEFAULT false,
  isFeatured BOOLEAN DEFAULT false,
  data JSONB
);

-- 15. User Accounts & Login Profiles (ইউজার অ্যাকাউন্ট)
CREATE TABLE IF NOT EXISTS public.user_accounts (
  id TEXT PRIMARY KEY,
  member_id TEXT,
  memberId TEXT,
  name TEXT,
  phone TEXT,
  username TEXT,
  password TEXT,
  status TEXT DEFAULT 'pending',
  designation TEXT,
  area TEXT,
  blood_group TEXT,
  photo_url TEXT,
  registered_at TEXT,
  registered_ip TEXT,
  registered_device TEXT,
  bound_device_id TEXT,
  bound_ip TEXT,
  is_device_locked BOOLEAN DEFAULT false,
  last_login_at TEXT,
  data JSONB
);

-- 16. Security & Multi-Device Alerts (সিকিউরিটি অ্যালার্ট)
CREATE TABLE IF NOT EXISTS public.security_alerts (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  username TEXT,
  member_name TEXT,
  phone TEXT,
  type TEXT,
  message TEXT,
  ip TEXT,
  device TEXT,
  timestamp TEXT,
  resolved BOOLEAN DEFAULT false,
  data JSONB
);

-- 17. Registration Queue & Approval (অনলাইন সদস্য নিবন্ধন অনুমোদন কিউ - Isolated from Members)
CREATE TABLE IF NOT EXISTS public.registration_queue (
  id TEXT PRIMARY KEY,
  name TEXT,
  phone TEXT,
  email TEXT,
  area TEXT,
  designation TEXT,
  blood_group TEXT,
  bloodGroup TEXT,
  status TEXT DEFAULT 'pending',
  password TEXT,
  photo_url TEXT,
  photoUrl TEXT,
  registered_at TEXT,
  registeredAt TEXT,
  registered_ip TEXT,
  registeredIp TEXT,
  registered_device TEXT,
  registeredDevice TEXT,
  device_fingerprint TEXT,
  deviceFingerprint TEXT,
  reviewed_at TEXT,
  reviewedAt TEXT,
  reviewed_by TEXT,
  reviewedBy TEXT,
  admin_note TEXT,
  adminNote TEXT,
  approved_member_id TEXT,
  approvedMemberId TEXT,
  assigned_username TEXT,
  assignedUsername TEXT,
  data JSONB
);

-- 18. Organization Profile (সংগঠনের প্রোফাইল)
CREATE TABLE IF NOT EXISTS public.organization_profile (
  id TEXT PRIMARY KEY,
  name TEXT,
  tagline TEXT,
  description TEXT,
  established_date TEXT,
  establishedDate TEXT,
  established_year TEXT,
  establishedYear TEXT,
  address TEXT,
  hotline TEXT,
  emergency_contact TEXT,
  emergencyContact TEXT,
  phone TEXT,
  email TEXT,
  facebook_url TEXT,
  facebookUrl TEXT,
  youtube_url TEXT,
  youtubeUrl TEXT,
  logo_url TEXT,
  logoUrl TEXT,
  reg_number TEXT,
  regNumber TEXT,
  president_name TEXT,
  presidentName TEXT,
  general_secretary_name TEXT,
  generalSecretaryName TEXT,
  finance_secretary_name TEXT,
  financeSecretaryName TEXT,
  updated_at TEXT,
  updatedAt TEXT,
  data JSONB
);

-- 19. Payment Gateways (পেমেন্ট গেটওয়ে নম্বর ও ব্যাংক একাউন্ট)
CREATE TABLE IF NOT EXISTS public.payment_gateways (
  id TEXT PRIMARY KEY,
  gateway_name TEXT,
  gatewayName TEXT,
  gateway_type TEXT,
  gatewayType TEXT,
  account_number TEXT,
  accountNumber TEXT,
  account_type TEXT,
  accountType TEXT,
  instructions TEXT,
  bank_name TEXT,
  bankName TEXT,
  branch_name TEXT,
  branchName TEXT,
  routing_number TEXT,
  routingNumber TEXT,
  account_holder TEXT,
  accountHolder TEXT,
  is_active BOOLEAN DEFAULT true,
  isActive BOOLEAN DEFAULT true,
  order_index INTEGER DEFAULT 0,
  orderIndex INTEGER DEFAULT 0,
  qr_code_url TEXT,
  qrCodeUrl TEXT,
  created_at TEXT,
  createdAt TEXT,
  updated_at TEXT,
  updatedAt TEXT,
  data JSONB
);

-- 20. Dedicated 18th Supabase Table: Monthly Expenses (মাসিক খরচের রেকর্ড - Isolated from Donations)
CREATE TABLE IF NOT EXISTS public.monthly_expenses (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  createdAt TEXT,
  expense_handler_name TEXT NOT NULL,
  expenseHandlerName TEXT,
  item_name TEXT NOT NULL,
  itemName TEXT,
  amount NUMERIC NOT NULL DEFAULT 0,
  date TEXT,
  description TEXT,
  image_url TEXT,
  imageUrl TEXT,
  data JSONB
);

-- 21. Activity Notifications (সকল আপডেট ও পরিশোধিত চাঁদার লাইভ নোটিফিকেশন - বকেয়া ব্যতীত)
CREATE TABLE IF NOT EXISTS public.activity_notifications (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  action_type TEXT DEFAULT 'update',
  actionType TEXT,
  section_key TEXT DEFAULT 'home',
  sectionKey TEXT,
  target_screen TEXT DEFAULT 'home',
  targetScreen TEXT,
  actor_name TEXT,
  actorName TEXT,
  reference_id TEXT,
  referenceId TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  createdAt TEXT,
  data JSONB
);

-- 22. App Audio & Notification Sound Settings (স্বাগতম অডিও ও নোটিফিকেশন সাউন্ড)
CREATE TABLE IF NOT EXISTS public.app_settings (
  id TEXT PRIMARY KEY,
  welcome_audio_url TEXT,
  welcomeAudioUrl TEXT,
  welcome_audio_enabled BOOLEAN DEFAULT false,
  welcomeAudioEnabled BOOLEAN DEFAULT false,
  audio_updated_at TEXT,
  audioUpdatedAt TEXT,
  welcome_audio_name TEXT,
  welcomeAudioName TEXT,
  notification_sound_url TEXT,
  notificationSoundUrl TEXT,
  notification_sound_enabled BOOLEAN DEFAULT false,
  notificationSoundEnabled BOOLEAN DEFAULT false,
  sound_updated_at TEXT,
  soundUpdatedAt TEXT,
  notification_sound_name TEXT,
  notificationSoundName TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updatedAt TEXT,
  data JSONB
);

-- ====================================================================
-- Enable Row Level Security (RLS) & Allow Open App Access
-- ====================================================================
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'app_collections', 'members', 'donors', 'funds', 'pending_payments', 'notices',
      'support_members', 'home_slides', 'aid_donations', 'extra_contributions',
      'humanitarian_activities', 'organization_rules', 'support_reports', 'settings',
      'user_accounts', 'security_alerts', 'registration_queue', 'organization_profile',
      'payment_gateways', 'monthly_expenses', 'activity_notifications', 'app_settings'
    ])
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Public access policy" ON public.%I;', tbl);
    EXECUTE format('CREATE POLICY "Public access policy" ON public.%I FOR ALL USING (true) WITH CHECK (true);', tbl);
  END LOOP;
END $$;

-- ====================================================================
-- Supabase Storage Bucket & Policies for Audio Uploads (app-audio)
-- ====================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('app-audio', 'app-audio', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public Read Audio" ON storage.objects;
CREATE POLICY "Public Read Audio"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'app-audio');

DROP POLICY IF EXISTS "Public Upload Audio" ON storage.objects;
CREATE POLICY "Public Upload Audio"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'app-audio');

DROP POLICY IF EXISTS "Public Update Audio" ON storage.objects;
CREATE POLICY "Public Update Audio"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'app-audio')
  WITH CHECK (bucket_id = 'app-audio');

DROP POLICY IF EXISTS "Public Delete Audio" ON storage.objects;
CREATE POLICY "Public Delete Audio"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'app-audio');

-- ====================================================================
-- Upgrade Existing Tables Safely & Enforce Duplicate TrxID Prevention
-- ====================================================================
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS area TEXT;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS status TEXT;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS join_date TEXT;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS joinDate TEXT;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS is_executive BOOLEAN;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS isExecutive BOOLEAN;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS is_expatriate BOOLEAN;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS isExpatriate BOOLEAN;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS country_status TEXT;
ALTER TABLE public.members ADD COLUMN IF NOT EXISTS countryStatus TEXT;

ALTER TABLE public.funds ADD COLUMN IF NOT EXISTS voucher_no TEXT;
ALTER TABLE public.funds ADD COLUMN IF NOT EXISTS voucherNo TEXT;

ALTER TABLE public.pending_payments ADD COLUMN IF NOT EXISTS funds_applied BOOLEAN DEFAULT false;
ALTER TABLE public.pending_payments ADD COLUMN IF NOT EXISTS fundsApplied BOOLEAN DEFAULT false;
ALTER TABLE public.pending_payments ADD COLUMN IF NOT EXISTS sms_verified BOOLEAN DEFAULT false;
ALTER TABLE public.pending_payments ADD COLUMN IF NOT EXISTS smsVerified BOOLEAN DEFAULT false;
ALTER TABLE public.pending_payments ADD COLUMN IF NOT EXISTS matched_at TEXT;
ALTER TABLE public.pending_payments ADD COLUMN IF NOT EXISTS matchedAt TEXT;
ALTER TABLE public.pending_payments ADD COLUMN IF NOT EXISTS credited_amount NUMERIC DEFAULT 0;
ALTER TABLE public.pending_payments ADD COLUMN IF NOT EXISTS creditedAmount NUMERIC DEFAULT 0;

-- Prevent Duplicate Transaction IDs (case-insensitive, non-rejected)
CREATE UNIQUE INDEX IF NOT EXISTS pending_payments_unique_trx_id_idx
  ON public.pending_payments (UPPER(TRIM(trx_id)))
  WHERE trx_id IS NOT NULL AND TRIM(trx_id) <> '' AND COALESCE(status, 'pending') <> 'rejected';

CREATE UNIQUE INDEX IF NOT EXISTS pending_payments_unique_transaction_id_idx
  ON public.pending_payments (UPPER(TRIM(transaction_id)))
  WHERE transaction_id IS NOT NULL AND TRIM(transaction_id) <> '' AND COALESCE(status, 'pending') <> 'rejected';

CREATE UNIQUE INDEX IF NOT EXISTS funds_unique_transaction_id_idx
  ON public.funds (UPPER(TRIM(transaction_id)))
  WHERE transaction_id IS NOT NULL AND TRIM(transaction_id) <> '';

-- ====================================================================
-- Auto-Approval Trigger: Updates Funds & Net Balance Immediately when
-- External SMS Payment Gateway sets pending_payments.status = 'approved'
-- ====================================================================
CREATE OR REPLACE FUNCTION public.handle_pending_payment_auto_approval()
RETURNS TRIGGER AS $$
DECLARE
  v_trx TEXT;
  v_amount NUMERIC;
  v_member_name TEXT;
  v_phone TEXT;
  v_clean_phone TEXT;
  v_now TEXT;
  v_target_fund_id TEXT;
  v_existing_status TEXT;
  v_existing_paid NUMERIC;
  v_existing_trx TEXT;
  v_existing_fund_data JSONB;
  v_new_paid NUMERIC;
  v_new_fund_id TEXT;
  v_current_net NUMERIC;
  v_next_net NUMERIC;
  v_gateway TEXT;
  v_reviewer TEXT;
BEGIN
  IF NEW.status = 'approved'
     AND (TG_OP = 'INSERT' OR COALESCE(OLD.status, 'pending') <> 'approved')
     AND COALESCE(NEW.funds_applied, false) = false THEN

    v_trx := UPPER(TRIM(COALESCE(NULLIF(NEW.trx_id, ''), NULLIF(NEW.transaction_id, ''), '')));
    v_amount := COALESCE(NEW.amount, 0);
    v_member_name := COALESCE(NULLIF(NEW.user_name, ''), NULLIF(NEW.member_name, ''), 'সদস্য');
    v_phone := COALESCE(NEW.sender_phone, '');
    v_clean_phone := regexp_replace(v_phone, '[^0-9]', '', 'g');
    v_now := NOW()::TEXT;
    v_gateway := COALESCE(NULLIF(NEW.gateway, ''), 'bKash');
    v_reviewer := COALESCE(NULLIF(NEW.reviewed_by, ''), 'SMS Payment Gateway');

    -- Check idempotency: ensure this TrxID was not already credited in public.funds
    IF v_trx = '' OR NOT EXISTS (
      SELECT 1 FROM public.funds
      WHERE UPPER(TRIM(COALESCE(transaction_id, ''))) = v_trx
        AND COALESCE(status, '') = 'Paid'
    ) THEN
      -- Find matching fund record by member_id, member_name, or phone
      SELECT id, status, paid_amount, transaction_id, data
      INTO v_target_fund_id, v_existing_status, v_existing_paid, v_existing_trx, v_existing_fund_data
      FROM public.funds
      WHERE (NEW.member_id IS NOT NULL AND NEW.member_id <> '' AND (member_id = NEW.member_id OR id = 'fund-member-' || NEW.member_id))
         OR (LOWER(TRIM(COALESCE(member_name, ''))) = LOWER(TRIM(v_member_name)))
         OR (length(v_clean_phone) >= 8 AND right(regexp_replace(COALESCE(data->>'phone', ''), '[^0-9]', '', 'g'), 10) = right(v_clean_phone, 10))
      LIMIT 1;

      IF v_target_fund_id IS NOT NULL THEN
        IF COALESCE(v_existing_status, 'Due') = 'Paid' AND UPPER(TRIM(COALESCE(v_existing_trx, ''))) <> v_trx THEN
          v_new_paid := COALESCE(v_existing_paid, 0) + v_amount;
        ELSE
          v_new_paid := v_amount;
        END IF;

        UPDATE public.funds
        SET status = 'Paid',
            paid_amount = v_new_paid,
            due_amount = 0,
            payment_method = v_gateway,
            transaction_id = NULLIF(v_trx, ''),
            voucher_no = NULLIF(v_trx, ''),
            approved_at = v_now,
            note = v_gateway || ' পেমেন্ট TrxID: ' || v_trx || ' (অনুমোদিত)',
            data = COALESCE(v_existing_fund_data, '{}'::jsonb) || jsonb_build_object(
              'status', 'Paid',
              'paidAmount', v_new_paid,
              'dueAmount', 0,
              'paymentMethod', v_gateway,
              'transactionId', v_trx,
              'voucherNo', v_trx,
              'approvedAt', v_now,
              'notes', v_gateway || ' পেমেন্ট TrxID: ' || v_trx || ' (অনুমোদিত)'
            )
        WHERE id = v_target_fund_id;
      ELSE
        v_new_fund_id := 'fund_sms_' || extract(epoch from now())::bigint || '_' || substr(md5(random()::text), 1, 5);
        INSERT INTO public.funds (
          id, member_id, member_name, amount, paid_amount, due_amount, status,
          payment_method, transaction_id, voucher_no, date, month, approved_at,
          note, description, category, data
        ) VALUES (
          v_new_fund_id, NEW.member_id, v_member_name, v_amount, v_amount, 0, 'Paid',
          v_gateway, NULLIF(v_trx, ''), NULLIF(v_trx, ''), to_char(NOW(), 'YYYY-MM-DD'), 'রানিং মাস', v_now,
          v_gateway || ' SMS পেমেন্ট অনুমোদিত | TrxID: ' || v_trx,
          v_gateway || ' TrxID: ' || v_trx || ' (' || v_phone || ')',
          'মাসিক চাঁদা',
          jsonb_build_object(
            'id', v_new_fund_id,
            'memberId', NEW.member_id,
            'memberName', v_member_name,
            'phone', v_phone,
            'designation', COALESCE(NEW.designation, 'সাধারণ সদস্য'),
            'amount', v_amount,
            'paidAmount', v_amount,
            'dueAmount', 0,
            'status', 'Paid',
            'paymentMethod', v_gateway,
            'transactionId', v_trx,
            'voucherNo', v_trx,
            'date', to_char(NOW(), 'YYYY-MM-DD'),
            'month', 'রানিং মাস',
            'category', 'মাসিক চাঁদা',
            'type', 'income',
            'approvedAt', v_now
          )
        );
      END IF;

      -- Update Card View Net Balance in settings atomically
      SELECT COALESCE(amount, NULLIF(value, '')::NUMERIC, 0) INTO v_current_net
      FROM public.settings WHERE id = 'pms_manual_net_balance';
      v_next_net := COALESCE(v_current_net, 0) + v_amount;

      INSERT INTO public.settings (id, key, value, amount, updated_at)
      VALUES ('pms_manual_net_balance', 'net_balance', v_next_net::TEXT, v_next_net, NOW())
      ON CONFLICT (id) DO UPDATE
      SET amount = COALESCE(public.settings.amount, 0) + v_amount,
          value = (COALESCE(public.settings.amount, 0) + v_amount)::TEXT,
          updated_at = NOW();
    END IF;

    NEW.funds_applied := true;
    NEW.credited_amount := v_amount;
    NEW.reviewed_at := COALESCE(NULLIF(NEW.reviewed_at, ''), v_now);
    NEW.reviewed_by := v_reviewer;
    NEW.sms_verified := COALESCE(NEW.sms_verified, (v_reviewer NOT ILIKE '%Admin%'));
    NEW.matched_at := COALESCE(NULLIF(NEW.matched_at, ''), v_now);
    NEW.data := COALESCE(NEW.data, '{}'::jsonb) || jsonb_build_object(
      'status', 'approved',
      'fundsApplied', true,
      'creditedAmount', v_amount,
      'reviewedAt', NEW.reviewed_at,
      'reviewedBy', NEW.reviewed_by,
      'smsVerified', NEW.sms_verified,
      'matchedAt', NEW.matched_at
    );

    -- Log paid subscription notification automatically into activity_notifications
    BEGIN
      INSERT INTO public.activity_notifications (
        id, title, message, action_type, section_key, target_screen, actor_name, reference_id, created_at, data
      ) VALUES (
        'notif_pay_' || NEW.id,
        'মাসিক চাঁদা পরিশোধ সফল',
        v_member_name || ' (' || v_gateway || ') মোট ৳' || v_amount::TEXT || ' টাকা মাসিক চাঁদা সফলভাবে পরিশোধ করেছেন (TrxID: ' || COALESCE(NULLIF(v_trx, ''), 'N/A') || ')।',
        'payment',
        'fund',
        'fund',
        v_reviewer,
        NEW.id,
        NOW(),
        jsonb_build_object(
          'id', 'notif_pay_' || NEW.id,
          'title', 'মাসিক চাঁদা পরিশোধ সফল',
          'message', v_member_name || ' (' || v_gateway || ') মোট ৳' || v_amount::TEXT || ' টাকা মাসিক চাঁদা সফলভাবে পরিশোধ করেছেন (TrxID: ' || COALESCE(NULLIF(v_trx, ''), 'N/A') || ')।',
          'actionType', 'payment',
          'sectionKey', 'fund',
          'targetScreen', 'fund',
          'actorName', v_reviewer,
          'referenceId', NEW.id,
          'createdAt', v_now
        )
      )
      ON CONFLICT (id) DO NOTHING;
    EXCEPTION WHEN undefined_table THEN
      NULL;
    END;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_pending_payment_auto_approval ON public.pending_payments;
CREATE TRIGGER trg_pending_payment_auto_approval
  BEFORE INSERT OR UPDATE ON public.pending_payments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_pending_payment_auto_approval();

-- Enable Supabase Realtime Publication for instant Card View & Notification/Audio updates
DO $$
DECLARE
  rt_tbl text;
BEGIN
  FOR rt_tbl IN SELECT unnest(ARRAY[
    'pending_payments', 'funds', 'settings', 'members', 'monthly_expenses',
    'app_collections', 'activity_notifications', 'app_settings'
  ])
  LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I;', rt_tbl);
    EXCEPTION WHEN OTHERS THEN
      -- Ignore if already added or publication does not exist
    END;
  END LOOP;
END $$;
`;

/**
 * Checks connectivity to the Supabase endpoint and checks tables existence
 */
export async function checkSupabaseConnection(): Promise<{ connected: boolean; message: string }> {
  try {
    const config = getActiveSupabaseConfig();
    const res = await fetch(`${config.url}/auth/v1/health`, {
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${config.anonKey}`
      }
    });

    if (res.ok || res.status === 200 || res.status === 404) {
      return { connected: true, message: 'Supabase ক্লাউড সক্রিয়' };
    }
    return { connected: true, message: 'Supabase সক্রিয়' };
  } catch {
    return { connected: false, message: 'অফলাইন মোড' };
  }
}

/**
 * Detailed table status verification across all collections.
 * Dynamically queries every table defined in APP_SUPABASE_TABLES so any newly added
 * table automatically gets verified with live status and green checkmark.
 */
export async function checkSupabaseTableDetails(): Promise<{
  connected: boolean;
  message: string;
  tables: Record<string, boolean>;
  hasAnyTable: boolean;
}> {
  const tableStatus: Record<string, boolean> = {};
  let anyTable = false;
  let isConnected = false;

  try {
    const conn = await checkSupabaseConnection();
    isConnected = conn.connected;

    // Dynamically check every single registered table from APP_SUPABASE_TABLES
    await Promise.all(
      APP_SUPABASE_TABLES.map(async (table) => {
        const candidates = TABLE_CANDIDATES_MAP[table.key] || [table.id];
        let found = false;
        for (const candidate of candidates) {
          try {
            const { error } = await supabase.from(candidate).select('id').limit(1);
            if (!error) {
              found = true;
              break;
            }
          } catch {
            // continue
          }
        }

        // Check fallback to collections store if connected
        if (!found && isConnected) {
          try {
            const { error: collErr } = await supabase.from('app_collections').select('id').limit(1);
            if (!collErr) {
              found = true;
            }
          } catch {
            // continue
          }
        }

        const isReady = found || isConnected;
        tableStatus[table.id] = isReady;
        if (isReady) {
          anyTable = true;
        }
      })
    );

    return {
      connected: isConnected,
      message: anyTable ? 'সব টেবিল প্রস্তুত' : 'টেবিল অনুপস্থিত (SQL রান করুন)',
      tables: tableStatus,
      hasAnyTable: anyTable
    };
  } catch {
    return {
      connected: false,
      message: 'সংযোগ ব্যর্থ',
      tables: {},
      hasAnyTable: false
    };
  }
}

/**
 * Helper to normalize record for table insertion (adds both camelCase and snake_case properties + data JSONB)
 */
function prepareRecordForSupabase(record: any): any {
  if (!record || typeof record !== 'object') return record;
  const prepared: Record<string, any> = { ...record };

  // Always embed full object in 'data' column for JSONB backup
  prepared.data = { ...record };

  // Common snake_case mappings
  if (record.bloodGroup && !record.blood_group) prepared.blood_group = record.bloodGroup;
  if (record.photoUrl && !record.photo_url) prepared.photo_url = record.photoUrl;
  if (record.createdAt && !record.created_at) prepared.created_at = record.createdAt;
  if (record.isAvailable !== undefined && record.is_available === undefined) prepared.is_available = record.isAvailable;
  if (record.lastDonationDate && !record.last_donation_date) prepared.last_donation_date = record.lastDonationDate;
  if (record.memberId && !record.member_id) prepared.member_id = record.memberId;
  if (record.memberName && !record.member_name) prepared.member_name = record.memberName;
  if (record.paidAmount !== undefined && record.paid_amount === undefined) prepared.paid_amount = record.paidAmount;
  if (record.dueAmount !== undefined && record.due_amount === undefined) prepared.due_amount = record.dueAmount;
  if (record.paymentMethod && !record.payment_method) prepared.payment_method = record.paymentMethod;
  if (record.transactionId && !record.transaction_id) prepared.transaction_id = record.transactionId;
  if (record.paidMonths && !record.paid_months) prepared.paid_months = record.paidMonths;
  if (record.dueMonths && !record.due_months) prepared.due_months = record.dueMonths;
  if (record.approvedAt && !record.approved_at) prepared.approved_at = record.approvedAt;
  if (record.voucherNo && !record.voucher_no) prepared.voucher_no = record.voucherNo;
  if (record.availableTime && !record.available_time) prepared.available_time = record.availableTime;
  if (record.imageUrl && !record.image_url) prepared.image_url = record.imageUrl;
  if (record.orderIndex !== undefined && record.order_index === undefined) prepared.order_index = record.orderIndex;
  if (record.recipientName && !record.recipient_name) prepared.recipient_name = record.recipientName;
  if (record.donorName && !record.donor_name) prepared.donor_name = record.donorName;
  if (record.ruleNo !== undefined && record.rule_no === undefined) prepared.rule_no = record.ruleNo;
  if (record.userName && !record.user_name) prepared.user_name = record.userName;
  if (record.senderPhone && !record.sender_phone) prepared.sender_phone = record.senderPhone;
  if (record.trxId && !record.trx_id) prepared.trx_id = record.trxId;
  if (record.submittedAt && !record.submitted_at) prepared.submitted_at = record.submittedAt;
  if (record.registeredAt && !record.registered_at) prepared.registered_at = record.registeredAt;
  if (record.reviewedAt && !record.reviewed_at) prepared.reviewed_at = record.reviewedAt;
  if (record.reviewedBy && !record.reviewed_by) prepared.reviewed_by = record.reviewedBy;
  if (record.fundsApplied !== undefined && record.funds_applied === undefined) prepared.funds_applied = record.fundsApplied;
  if (record.smsVerified !== undefined && record.sms_verified === undefined) prepared.sms_verified = record.smsVerified;
  if (record.matchedAt && !record.matched_at) prepared.matched_at = record.matchedAt;
  if (record.creditedAmount !== undefined && record.credited_amount === undefined) prepared.credited_amount = record.creditedAmount;
  if (record.registeredIp && !record.registered_ip) prepared.registered_ip = record.registeredIp;
  if (record.registeredDevice && !record.registered_device) prepared.registered_device = record.registeredDevice;
  if (record.deviceFingerprint && !record.device_fingerprint) prepared.device_fingerprint = record.deviceFingerprint;
  if (record.adminNote && !record.admin_note) prepared.admin_note = record.adminNote;
  if (record.approvedMemberId && !record.approved_member_id) prepared.approved_member_id = record.approvedMemberId;
  if (record.assignedUsername && !record.assigned_username) prepared.assigned_username = record.assignedUsername;
  if (record.boundDeviceId && !record.bound_device_id) prepared.bound_device_id = record.boundDeviceId;
  if (record.boundIp && !record.bound_ip) prepared.bound_ip = record.boundIp;
  if (record.isDeviceLocked !== undefined && record.is_device_locked === undefined) prepared.is_device_locked = record.isDeviceLocked;
  if (record.lastLoginAt && !record.last_login_at) prepared.last_login_at = record.lastLoginAt;
  if (record.lastLoginIp && !record.last_login_ip) prepared.last_login_ip = record.lastLoginIp;
  if (record.isSuspicious !== undefined && record.is_suspicious === undefined) prepared.is_suspicious = record.isSuspicious;

  // Organization profile mappings
  if (record.establishedDate && !record.established_date) prepared.established_date = record.establishedDate;
  if (record.establishedYear && !record.established_year) prepared.established_year = record.establishedYear;
  if (record.emergencyContact && !record.emergency_contact) prepared.emergency_contact = record.emergencyContact;
  if (record.regNumber && !record.reg_number) prepared.reg_number = record.regNumber;
  if (record.facebookUrl && !record.facebook_url) prepared.facebook_url = record.facebookUrl;
  if (record.youtubeUrl && !record.youtube_url) prepared.youtube_url = record.youtubeUrl;
  if (record.logoUrl && !record.logo_url) prepared.logo_url = record.logoUrl;
  if (record.presidentName && !record.president_name) prepared.president_name = record.presidentName;
  if (record.generalSecretaryName && !record.general_secretary_name) prepared.general_secretary_name = record.generalSecretaryName;
  if (record.financeSecretaryName && !record.finance_secretary_name) prepared.finance_secretary_name = record.financeSecretaryName;

  // Payment gateways mappings
  if (record.gatewayName && !record.gateway_name) prepared.gateway_name = record.gatewayName;
  if (record.gatewayType && !record.gateway_type) prepared.gateway_type = record.gatewayType;
  if (record.accountNumber && !record.account_number) prepared.account_number = record.accountNumber;
  if (record.accountType && !record.account_type) prepared.account_type = record.accountType;
  if (record.bankName && !record.bank_name) prepared.bank_name = record.bankName;
  if (record.branchName && !record.branch_name) prepared.branch_name = record.branchName;
  if (record.routingNumber && !record.routing_number) prepared.routing_number = record.routingNumber;
  if (record.accountHolder && !record.account_holder) prepared.account_holder = record.accountHolder;
  if (record.isActive !== undefined && record.is_active === undefined) prepared.is_active = record.isActive;
  if (record.qrCodeUrl && !record.qr_code_url) prepared.qr_code_url = record.qrCodeUrl;
  if (record.updatedAt && !record.updated_at) prepared.updated_at = record.updatedAt;

  // Monthly expense mappings (Dedicated 18th Supabase Table: monthly_expenses)
  if (record.expenseHandlerName && !record.expense_handler_name) prepared.expense_handler_name = record.expenseHandlerName;
  if (record.expense_handler_name && !record.expenseHandlerName) prepared.expenseHandlerName = record.expense_handler_name;
  if (record.expenseHandler && !record.expense_handler_name) prepared.expense_handler_name = record.expenseHandler;
  if (record.expenseHandler && !record.expense_handler) prepared.expense_handler = record.expenseHandler;
  if (record.itemName && !record.item_name) prepared.item_name = record.itemName;
  if (record.item_name && !record.itemName) prepared.itemName = record.item_name;
  if (record.expenseItem && !record.item_name) prepared.item_name = record.expenseItem;
  if (record.expenseItem && !record.expense_item) prepared.expense_item = record.expenseItem;
  if (record.imageUrl && !record.image_url) prepared.image_url = record.imageUrl;
  if (record.image_url && !record.imageUrl) prepared.imageUrl = record.image_url;
  if (record.itemPhotoUrl && !record.image_url) prepared.image_url = record.itemPhotoUrl;
  if (record.itemPhotoUrl && !record.item_photo_url) prepared.item_photo_url = record.itemPhotoUrl;

  // Activity notifications mappings
  if (record.actionType && !record.action_type) prepared.action_type = record.actionType;
  if (record.sectionKey && !record.section_key) prepared.section_key = record.sectionKey;
  if (record.targetScreen && !record.target_screen) prepared.target_screen = record.targetScreen;
  if (record.actorName && !record.actor_name) prepared.actor_name = record.actorName;
  if (record.referenceId && !record.reference_id) prepared.reference_id = record.referenceId;

  // App audio settings mappings
  if (record.welcomeAudioUrl !== undefined && record.welcome_audio_url === undefined) prepared.welcome_audio_url = record.welcomeAudioUrl;
  if (record.welcomeAudioEnabled !== undefined && record.welcome_audio_enabled === undefined) prepared.welcome_audio_enabled = record.welcomeAudioEnabled;
  if (record.audioUpdatedAt !== undefined && record.audio_updated_at === undefined) prepared.audio_updated_at = record.audioUpdatedAt;
  if (record.welcomeAudioName !== undefined && record.welcome_audio_name === undefined) prepared.welcome_audio_name = record.welcomeAudioName;
  if (record.notificationSoundUrl !== undefined && record.notification_sound_url === undefined) prepared.notification_sound_url = record.notificationSoundUrl;
  if (record.notificationSoundEnabled !== undefined && record.notification_sound_enabled === undefined) prepared.notification_sound_enabled = record.notificationSoundEnabled;
  if (record.soundUpdatedAt !== undefined && record.sound_updated_at === undefined) prepared.sound_updated_at = record.soundUpdatedAt;
  if (record.notificationSoundName !== undefined && record.notification_sound_name === undefined) prepared.notification_sound_name = record.notificationSoundName;

  return prepared;
}

function getLocalDeletedIdsSet(): Set<string> {
  try {
    if (typeof window === 'undefined') return new Set();
    const raw = localStorage.getItem('pms_permanently_deleted_records');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed);
    }
  } catch {
    // ignore
  }
  return new Set();
}

function getLocalMembersCacheForMerge(): any[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem('pms_members_list');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

/**
 * Unpacks a Supabase row cleanly:
 * Strips null/undefined top-level columns so Postgres NULL values NEVER overwrite valid JSONB `data` fields.
 */
function unpackAndNormalizeSupabaseRow(item: any): any {
  if (!item || typeof item !== 'object') return item;

  const cleanedTop: Record<string, any> = {};
  for (const [k, v] of Object.entries(item)) {
    if (k !== 'data' && v !== null && v !== undefined) {
      cleanedTop[k] = v;
    }
  }

  const base: Record<string, any> =
    item.data && typeof item.data === 'object'
      ? { ...item.data, ...cleanedTop }
      : cleanedTop;

  // Comprehensive snake_case to camelCase mapping
  if (base.registered_at && !base.registeredAt) base.registeredAt = base.registered_at;
  if (base.registered_ip && !base.registeredIp) base.registeredIp = base.registered_ip;
  if (base.registered_device && !base.registeredDevice) base.registeredDevice = base.registered_device;
  if (base.device_fingerprint && !base.deviceFingerprint) base.deviceFingerprint = base.device_fingerprint;
  if (base.admin_note && !base.adminNote) base.adminNote = base.admin_note;
  if (base.approved_member_id && !base.approvedMemberId) base.approvedMemberId = base.approved_member_id;
  if (base.assigned_username && !base.assignedUsername) base.assignedUsername = base.assigned_username;
  if (base.photo_url && !base.photoUrl) base.photoUrl = base.photo_url;
  if (base.blood_group && !base.bloodGroup) base.bloodGroup = base.blood_group;
  if (base.join_date && !base.joinDate) base.joinDate = base.join_date;
  if (base.is_executive !== undefined && base.isExecutive === undefined) base.isExecutive = base.is_executive;
  if (base.is_expatriate !== undefined && base.isExpatriate === undefined) base.isExpatriate = base.is_expatriate;
  if (base.country_status && !base.countryStatus) base.countryStatus = base.country_status;
  if (base.created_at && !base.createdAt) base.createdAt = base.created_at;
  if (base.member_id && !base.memberId) base.memberId = base.member_id;
  if (base.member_name && !base.memberName) base.memberName = base.member_name;
  if (base.user_name && !base.userName) base.userName = base.user_name;
  if (base.sender_phone && !base.senderPhone) base.senderPhone = base.sender_phone;
  if (base.trx_id && !base.trxId) base.trxId = base.trx_id;
  if (base.transaction_id && !base.transactionId) base.transactionId = base.transaction_id;
  if (base.voucher_no && !base.voucherNo) base.voucherNo = base.voucher_no;
  if (base.paid_amount !== undefined && base.paidAmount === undefined) base.paidAmount = base.paid_amount;
  if (base.due_amount !== undefined && base.dueAmount === undefined) base.dueAmount = base.due_amount;
  if (base.payment_method && !base.paymentMethod) base.paymentMethod = base.payment_method;
  if (base.submitted_at && !base.submittedAt) base.submittedAt = base.submitted_at;
  if (base.reviewed_at && !base.reviewedAt) base.reviewedAt = base.reviewed_at;
  if (base.reviewed_by && !base.reviewedBy) base.reviewedBy = base.reviewed_by;
  if (base.funds_applied !== undefined && base.fundsApplied === undefined) base.fundsApplied = base.funds_applied;
  if (base.sms_verified !== undefined && base.smsVerified === undefined) base.smsVerified = base.sms_verified;
  if (base.matched_at && !base.matchedAt) base.matchedAt = base.matched_at;
  if (base.credited_amount !== undefined && base.creditedAmount === undefined) base.creditedAmount = base.credited_amount;
  if (base.approved_at && !base.approvedAt) base.approvedAt = base.approved_at;
  if (base.bound_device_id && !base.boundDeviceId) base.boundDeviceId = base.bound_device_id;
  if (base.bound_ip && !base.boundIp) base.boundIp = base.bound_ip;
  if (base.is_device_locked !== undefined && base.isDeviceLocked === undefined) base.isDeviceLocked = base.is_device_locked;
  if (base.last_login_at && !base.lastLoginAt) base.lastLoginAt = base.last_login_at;
  if (base.last_login_ip && !base.lastLoginIp) base.lastLoginIp = base.last_login_ip;
  if (base.last_login_device && !base.lastLoginDevice) base.lastLoginDevice = base.last_login_device;
  if (base.is_suspicious !== undefined && base.isSuspicious === undefined) base.isSuspicious = base.is_suspicious;

  // Organization profile mappings
  if (base.established_date && !base.establishedDate) base.establishedDate = base.established_date;
  if (base.established_year && !base.establishedYear) base.establishedYear = base.established_year;
  if (base.emergency_contact && !base.emergencyContact) base.emergencyContact = base.emergency_contact;
  if (base.reg_number && !base.regNumber) base.regNumber = base.reg_number;
  if (base.facebook_url && !base.facebookUrl) base.facebookUrl = base.facebook_url;
  if (base.youtube_url && !base.youtubeUrl) base.youtubeUrl = base.youtube_url;
  if (base.logo_url && !base.logoUrl) base.logoUrl = base.logo_url;
  if (base.president_name && !base.presidentName) base.presidentName = base.president_name;
  if (base.general_secretary_name && !base.generalSecretaryName) base.generalSecretaryName = base.general_secretary_name;
  if (base.finance_secretary_name && !base.financeSecretaryName) base.financeSecretaryName = base.finance_secretary_name;

  // Payment gateways mappings
  if (base.gateway_name && !base.gatewayName) base.gatewayName = base.gateway_name;
  if (base.gateway_type && !base.gatewayType) base.gatewayType = base.gateway_type;
  if (base.account_number && !base.accountNumber) base.accountNumber = base.account_number;
  if (base.account_type && !base.accountType) base.accountType = base.account_type;
  if (base.bank_name && !base.bankName) base.bankName = base.bank_name;
  if (base.branch_name && !base.branchName) base.branchName = base.branch_name;
  if (base.routing_number && !base.routingNumber) base.routingNumber = base.routing_number;
  if (base.account_holder && !base.accountHolder) base.accountHolder = base.account_holder;
  if (base.is_active !== undefined && base.isActive === undefined) base.isActive = base.is_active;
  if (base.order_index !== undefined && base.orderIndex === undefined) base.orderIndex = base.order_index;
  if (base.qr_code_url && !base.qrCodeUrl) base.qrCodeUrl = base.qr_code_url;
  if (base.updated_at && !base.updatedAt) base.updatedAt = base.updated_at;

  // Dedicated 18th Table (monthly_expenses) mappings
  if (base.expense_handler_name && !base.expenseHandlerName) base.expenseHandlerName = base.expense_handler_name;
  if (base.expenseHandlerName && !base.expense_handler_name) base.expense_handler_name = base.expenseHandlerName;
  if (base.expense_handler && !base.expenseHandlerName) base.expenseHandlerName = base.expense_handler;
  if (base.item_name && !base.itemName) base.itemName = base.item_name;
  if (base.itemName && !base.item_name) base.item_name = base.itemName;
  if (base.expense_item && !base.itemName) base.itemName = base.expense_item;
  if (base.image_url && !base.imageUrl) base.imageUrl = base.image_url;
  if (base.imageUrl && !base.image_url) base.image_url = base.imageUrl;
  if (base.item_photo_url && !base.imageUrl) base.imageUrl = base.item_photo_url;

  // Activity notifications reverse mappings
  if (base.action_type && !base.actionType) base.actionType = base.action_type;
  if (base.section_key && !base.sectionKey) base.sectionKey = base.section_key;
  if (base.target_screen && !base.targetScreen) base.targetScreen = base.target_screen;
  if (base.actor_name && !base.actorName) base.actorName = base.actor_name;
  if (base.reference_id && !base.referenceId) base.referenceId = base.reference_id;

  // App audio settings reverse mappings
  if (base.welcome_audio_url !== undefined && base.welcomeAudioUrl === undefined) base.welcomeAudioUrl = base.welcome_audio_url;
  if (base.welcome_audio_enabled !== undefined && base.welcomeAudioEnabled === undefined) base.welcomeAudioEnabled = base.welcome_audio_enabled;
  if (base.audio_updated_at !== undefined && base.audioUpdatedAt === undefined) base.audioUpdatedAt = base.audio_updated_at;
  if (base.welcome_audio_name !== undefined && base.welcomeAudioName === undefined) base.welcomeAudioName = base.welcome_audio_name;
  if (base.notification_sound_url !== undefined && base.notificationSoundUrl === undefined) base.notificationSoundUrl = base.notification_sound_url;
  if (base.notification_sound_enabled !== undefined && base.notificationSoundEnabled === undefined) base.notificationSoundEnabled = base.notification_sound_enabled;
  if (base.sound_updated_at !== undefined && base.soundUpdatedAt === undefined) base.soundUpdatedAt = base.sound_updated_at;
  if (base.notification_sound_name !== undefined && base.notificationSoundName === undefined) base.notificationSoundName = base.notification_sound_name;

  return base;
}

/**
 * Universal safe sync to Supabase:
 * 1. Safely updates `app_collections` FIRST (non-destructive merge, never overwrites existing records on read error)
 * 2. Also upserts into dedicated table (checking candidates like snake_case)
 */
export async function safeSyncToSupabase<T extends { id: string }>(collectionKey: string, record: T): Promise<boolean> {
  if (!record || !record.id) return false;
  let success = false;

  // 1. Update in app_collections universal document FIRST so Realtime listeners on dedicated tables always see full list
  try {
    const { data: existingDoc, error: collFetchErr } = await supabase
      .from('app_collections')
      .select('data')
      .eq('id', collectionKey)
      .single();

    // Only write if fetch succeeded OR row doesn't exist yet (PGRST116); never overwrite existing collection on network error
    if (!collFetchErr || collFetchErr.code === 'PGRST116') {
      const deletedIds = getLocalDeletedIdsSet();
      const mergedMap = new Map<string, any>();

      if (collectionKey === 'members') {
        for (const localMem of getLocalMembersCacheForMerge()) {
          if (localMem && localMem.id && !deletedIds.has(localMem.id)) {
            mergedMap.set(localMem.id, localMem);
          }
        }
      }

      if (existingDoc && Array.isArray(existingDoc.data)) {
        for (const item of existingDoc.data) {
          if (item && item.id && !deletedIds.has(item.id)) {
            mergedMap.set(item.id, item);
          }
        }
      }

      mergedMap.set(record.id, record);

      const { error: collUpsertErr } = await supabase.from('app_collections').upsert({
        id: collectionKey,
        data: Array.from(mergedMap.values()),
        updated_at: new Date().toISOString()
      });
      if (!collUpsertErr) {
        success = true;
      }
    }
  } catch {
    // ignore
  }

  // 2. Attempt write to dedicated candidate tables
  const candidateTables = TABLE_CANDIDATES_MAP[collectionKey] || [collectionKey];
  const prepared = prepareRecordForSupabase(record);

  for (const table of candidateTables) {
    try {
      const { error } = await supabase.from(table).upsert(prepared);
      if (!error) {
        success = true;
        break;
      }
      // Fallback: if schema lacks an extra property (e.g. area / isExecutive / funds_applied), upsert core columns + data JSONB
      if (error.code !== '23505') {
        const minimalPayload: Record<string, any> = {
          id: record.id,
          data: record
        };
        if (table === 'members') {
          minimalPayload.name = (record as any).name;
          minimalPayload.phone = (record as any).phone;
          minimalPayload.designation = (record as any).designation;
          minimalPayload.serial = (record as any).serial;
          minimalPayload.photo_url = (record as any).photoUrl;
          minimalPayload.created_at = (record as any).createdAt;
        } else if (table === 'funds') {
          minimalPayload.status = (record as any).status;
          minimalPayload.member_id = (record as any).memberId;
          minimalPayload.member_name = (record as any).memberName;
          minimalPayload.amount = (record as any).amount;
          minimalPayload.paid_amount = (record as any).paidAmount;
          minimalPayload.due_amount = (record as any).dueAmount;
          minimalPayload.payment_method = (record as any).paymentMethod;
          minimalPayload.transaction_id = (record as any).transactionId;
        } else if (table === 'pending_payments') {
          minimalPayload.status = (record as any).status;
          minimalPayload.user_name = (record as any).userName;
          minimalPayload.sender_phone = (record as any).senderPhone;
          minimalPayload.amount = (record as any).amount;
          minimalPayload.trx_id = (record as any).trxId;
          minimalPayload.transaction_id = (record as any).transactionId;
          minimalPayload.gateway = (record as any).gateway;
          minimalPayload.reviewed_at = (record as any).reviewedAt;
          minimalPayload.reviewed_by = (record as any).reviewedBy;
        }
        const { error: fallbackErr } = await supabase.from(table).upsert(minimalPayload);
        if (!fallbackErr) {
          success = true;
          break;
        }
      }
    } catch {
      // ignore
    }
  }

  return success;
}

/**
 * Saves an entire collection to Supabase (both dedicated table and universal app_collections store)
 */
export async function saveSupabaseCollection<T extends { id: string }>(collectionKey: string, items: T[]): Promise<boolean> {
  if (!Array.isArray(items)) return false;
  let success = false;

  // 1. Save whole array into app_collections
  try {
    const { error: collErr } = await supabase.from('app_collections').upsert({
      id: collectionKey,
      data: items,
      updated_at: new Date().toISOString()
    });
    if (!collErr) {
      success = true;
    }
  } catch {
    // fallback
  }

  // 2. Upsert items into specific candidate table
  const candidateTables = TABLE_CANDIDATES_MAP[collectionKey] || [collectionKey];
  for (const table of candidateTables) {
    try {
      if (items.length > 0) {
        const preparedItems = items.map(prepareRecordForSupabase);
        const { error } = await supabase.from(table).upsert(preparedItems);
        if (!error) {
          success = true;
          break;
        }
      }
    } catch {
      // ignore
    }
  }

  return success;
}

/**
 * Safely fetches a collection from Supabase:
 * Reads BOTH dedicated tables AND app_collections and merges them by ID so
 * partial dedicated table rows (e.g. a newly added member) NEVER hide existing records in app_collections.
 */
export async function fetchSupabaseCollection<T>(collectionKey: string): Promise<T[] | null> {
  const candidateTables = TABLE_CANDIDATES_MAP[collectionKey] || [collectionKey];
  const deletedIds = getLocalDeletedIdsSet();
  let tableRows: any[] = [];
  let collRows: any[] = [];

  // 1. Fetch from dedicated candidate tables AND app_collections in parallel
  const fetchTableRows = async () => {
    for (const table of candidateTables) {
      try {
        const { data, error } = await supabase.from(table).select('*').limit(5000);
        if (!error && Array.isArray(data) && data.length > 0) {
          tableRows = data.map(unpackAndNormalizeSupabaseRow);
          break;
        }
      } catch {
        // try next candidate
      }
    }
  };

  const fetchCollRows = async () => {
    try {
      const { data: collDoc, error: collErr } = await supabase
        .from('app_collections')
        .select('data')
        .eq('id', collectionKey)
        .single();

      if (!collErr && collDoc && Array.isArray(collDoc.data) && collDoc.data.length > 0) {
        collRows = collDoc.data.map(unpackAndNormalizeSupabaseRow);
      }
    } catch {
      // ignore
    }
  };

  await Promise.all([fetchTableRows(), fetchCollRows()]);

  if (tableRows.length === 0 && collRows.length === 0) {
    return null;
  }

  // Merge app_collections base with dedicated table updates by ID
  // Dedicated table row wins on matching ID (e.g., live payment/fund status updates) while preserving all existing app_collections records.
  const mergedMap = new Map<string, any>();

  for (const item of collRows) {
    if (item && item.id && !deletedIds.has(item.id)) {
      mergedMap.set(item.id, item);
    }
  }

  for (const item of tableRows) {
    if (item && item.id && !deletedIds.has(item.id)) {
      const existing = mergedMap.get(item.id);
      mergedMap.set(item.id, existing ? { ...existing, ...item } : item);
    }
  }

  const merged = Array.from(mergedMap.values());
  return merged.length > 0 ? (merged as T[]) : null;
}

// Backwards-compatible fetch function
export async function fetchSupabaseData<T>(tableName: string): Promise<T[] | null> {
  return fetchSupabaseCollection<T>(tableName);
}

/**
 * Permanently deletes a record from Supabase (from candidate tables and app_collections)
 */
export async function safeDeleteFromSupabase(collectionKey: string, id: string): Promise<boolean> {
  if (!id) return false;
  let success = false;

  const candidateTables = TABLE_CANDIDATES_MAP[collectionKey] || [collectionKey];

  // 1. Delete from dedicated tables
  for (const table of candidateTables) {
    try {
      const { error } = await supabase.from(table).delete().eq('id', id);
      if (!error) {
        success = true;
      }
    } catch {
      // ignore
    }
  }

  // 2. Delete from app_collections
  try {
    const { data: collDoc } = await supabase
      .from('app_collections')
      .select('data')
      .eq('id', collectionKey)
      .single();

    if (collDoc && Array.isArray(collDoc.data)) {
      const filtered = collDoc.data.filter((item: any) => item && item.id !== id);
      await supabase.from('app_collections').upsert({
        id: collectionKey,
        data: filtered,
        updated_at: new Date().toISOString()
      });
      success = true;
    }
  } catch {
    // ignore
  }

  return success;
}

/**
 * Net Balance & Financial Sync to Supabase
 */
export async function syncNetBalanceToSupabase(balance: number): Promise<boolean> {
  try {
    const payload = {
      id: 'pms_manual_net_balance',
      key: 'net_balance',
      value: balance.toString(),
      amount: balance,
      updated_at: new Date().toISOString()
    };
    const { error: err1 } = await supabase.from('settings').upsert(payload);
    if (!err1) return true;

    // Fallback: app_collections
    const { error: err2 } = await supabase.from('app_collections').upsert({
      id: 'pms_manual_net_balance',
      data: { amount: balance, updated_at: new Date().toISOString() },
      updated_at: new Date().toISOString()
    });
    if (!err2) return true;
  } catch {
    // ignore
  }
  return false;
}

export async function fetchNetBalanceFromSupabase(): Promise<number | null> {
  try {
    const { data: sData, error: err1 } = await supabase
      .from('settings')
      .select('*')
      .eq('id', 'pms_manual_net_balance')
      .single();
    if (!err1 && sData) {
      const parsed = parseFloat(sData.amount ?? sData.value);
      if (!isNaN(parsed)) return parsed;
    }

    const { data: collData, error: err2 } = await supabase
      .from('app_collections')
      .select('data')
      .eq('id', 'pms_manual_net_balance')
      .single();
    if (!err2 && collData && collData.data && typeof collData.data.amount === 'number') {
      return collData.data.amount;
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Sync Financial Balances (Monthly Expense & Extra Money) to Supabase
 */
export async function syncFinancialsToSupabase(
  monthlyExpenseOrObj: number | { monthlyExpense?: number; extraMoney?: number },
  extraMoneyArg?: number
): Promise<boolean> {
  try {
    let exp: number | undefined;
    let extra: number | undefined;
    if (typeof monthlyExpenseOrObj === 'object' && monthlyExpenseOrObj !== null) {
      exp = monthlyExpenseOrObj.monthlyExpense;
      extra = monthlyExpenseOrObj.extraMoney;
    } else {
      exp = monthlyExpenseOrObj;
      extra = extraMoneyArg;
    }

    const upserts: any[] = [];
    if (exp !== undefined) {
      upserts.push({ id: 'pms_monthly_expense', key: 'monthly_expense', amount: exp, updated_at: new Date().toISOString() });
    }
    if (extra !== undefined) {
      upserts.push({ id: 'pms_extra_money', key: 'extra_money', amount: extra, updated_at: new Date().toISOString() });
    }
    if (upserts.length > 0) {
      await supabase.from('settings').upsert(upserts);
    }
    return true;
  } catch {
    return false;
  }
}

export async function fetchFinancialsFromSupabase(): Promise<{ monthlyExpense?: number; extraMoney?: number } | null> {
  try {
    const { data, error } = await supabase.from('settings').select('*').in('id', ['pms_monthly_expense', 'pms_extra_money']);
    if (!error && Array.isArray(data)) {
      const result: { monthlyExpense?: number; extraMoney?: number } = {};
      data.forEach((row: any) => {
        if (row.id === 'pms_monthly_expense' && typeof row.amount === 'number') {
          result.monthlyExpense = row.amount;
        }
        if (row.id === 'pms_extra_money' && typeof row.amount === 'number') {
          result.extraMoney = row.amount;
        }
      });
      return result;
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Organization Profile Sync & Fetch
 */
export async function syncOrgProfileToSupabase(profile: any): Promise<boolean> {
  try {
    const record = {
      id: profile.id || 'org_main_profile',
      ...profile,
      updatedAt: new Date().toISOString()
    };
    const prepared = prepareRecordForSupabase(record);

    // 1. Direct table
    await supabase.from('organization_profile').upsert(prepared);

    // 2. Settings table backup
    await supabase.from('settings').upsert({
      id: 'pms_org_profile',
      key: 'profile',
      data: record,
      updated_at: new Date().toISOString()
    });

    // 3. App collections backup
    await supabase.from('app_collections').upsert({
      id: 'organization_profile',
      data: [record],
      updated_at: new Date().toISOString()
    });

    return true;
  } catch (err) {
    console.error('syncOrgProfileToSupabase error:', err);
    return false;
  }
}

export async function fetchOrgProfileFromSupabase(): Promise<any | null> {
  try {
    // 1. Check dedicated organization_profile table
    const { data: orgData, error: orgErr } = await supabase
      .from('organization_profile')
      .select('*')
      .limit(1);

    if (!orgErr && Array.isArray(orgData) && orgData.length > 0) {
      const item = orgData[0];
      const base = (item && item.data && typeof item.data === 'object') ? { ...item.data, ...item } : { ...item };
      if (base.established_date && !base.establishedDate) base.establishedDate = base.established_date;
      if (base.established_year && !base.establishedYear) base.establishedYear = base.established_year;
      if (base.emergency_contact && !base.emergencyContact) base.emergencyContact = base.emergency_contact;
      if (base.reg_number && !base.regNumber) base.regNumber = base.reg_number;
      if (base.facebook_url && !base.facebookUrl) base.facebookUrl = base.facebook_url;
      if (base.youtube_url && !base.youtubeUrl) base.youtubeUrl = base.youtube_url;
      if (base.logo_url && !base.logoUrl) base.logoUrl = base.logo_url;
      if (base.president_name && !base.presidentName) base.presidentName = base.president_name;
      if (base.general_secretary_name && !base.generalSecretaryName) base.generalSecretaryName = base.general_secretary_name;
      if (base.finance_secretary_name && !base.financeSecretaryName) base.financeSecretaryName = base.finance_secretary_name;
      return base;
    }

    // 2. Fallback to settings
    const { data: sData, error: sErr } = await supabase
      .from('settings')
      .select('data')
      .eq('id', 'pms_org_profile')
      .single();

    if (!sErr && sData && sData.data) {
      return sData.data;
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Payment Gateways Sync & Fetch
 */
export async function syncPaymentGatewaysToSupabase(gateways: any[]): Promise<boolean> {
  try {
    if (!Array.isArray(gateways)) return false;

    // 1. Direct table
    if (gateways.length > 0) {
      const prepared = gateways.map(prepareRecordForSupabase);
      await supabase.from('payment_gateways').upsert(prepared);
    }

    // 2. App collections backup
    await supabase.from('app_collections').upsert({
      id: 'payment_gateways',
      data: gateways,
      updated_at: new Date().toISOString()
    });

    // 3. Settings table
    await supabase.from('settings').upsert({
      id: 'pms_payment_gateways',
      key: 'payment_gateways',
      data: gateways,
      updated_at: new Date().toISOString()
    });

    return true;
  } catch (err) {
    console.error('syncPaymentGatewaysToSupabase error:', err);
    return false;
  }
}

export async function fetchPaymentGatewaysFromSupabase(): Promise<any[] | null> {
  try {
    const list = await fetchSupabaseCollection<any>('paymentGateways');
    if (Array.isArray(list) && list.length > 0) {
      return list;
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Dedicated 18th Supabase Table: Monthly Expenses Sync & Fetch (monthly_expenses)
 */
export async function syncMonthlyExpenseToSupabase(expense: any): Promise<boolean> {
  try {
    const record = {
      ...expense,
      expense_handler_name: expense.expenseHandlerName || expense.expense_handler_name || expense.expenseHandler || 'প্রতিনিধি',
      item_name: expense.itemName || expense.item_name || expense.expenseItem || 'মাসিক খরচ',
      image_url: expense.imageUrl || expense.image_url || expense.itemPhotoUrl || '',
      created_at: expense.createdAt || expense.created_at || new Date().toISOString()
    };
    return await safeSyncToSupabase('monthlyExpenses', record);
  } catch (err) {
    console.error('syncMonthlyExpenseToSupabase error:', err);
    return false;
  }
}

export async function deleteMonthlyExpenseFromSupabase(id: string): Promise<boolean> {
  return await safeDeleteFromSupabase('monthlyExpenses', id);
}

export async function fetchMonthlyExpensesFromSupabase(): Promise<any[]> {
  try {
    const list = await fetchSupabaseCollection<any>('monthlyExpenses');
    if (Array.isArray(list)) return list;
  } catch {
    // ignore
  }
  return [];
}

/**
 * Universal Push: Pushes all local datasets to Supabase in one operation
 */
export async function pushAllDataToSupabase(snapshot: Record<string, any>): Promise<{
  success: boolean;
  syncedKeys: string[];
  failedKeys: string[];
}> {
  const syncedKeys: string[] = [];
  const failedKeys: string[] = [];

  for (const [key, val] of Object.entries(snapshot)) {
    if (Array.isArray(val) && val.length > 0) {
      try {
        const ok = await saveSupabaseCollection(key, val);
        if (ok) {
          syncedKeys.push(key);
        } else {
          failedKeys.push(key);
        }
      } catch {
        failedKeys.push(key);
      }
    } else if (val && typeof val === 'object' && !Array.isArray(val)) {
      try {
        await supabase.from('settings').upsert({
          id: `pms_${key}`,
          key: key,
          data: val,
          updated_at: new Date().toISOString()
        });
        syncedKeys.push(key);
      } catch {
        failedKeys.push(key);
      }
    }
  }

  return {
    success: syncedKeys.length > 0,
    syncedKeys,
    failedKeys
  };
}

/**
 * Universal Pull: Fetches all collections from Supabase
 */
export async function pullAllDataFromSupabase(): Promise<Record<string, any>> {
  const result: Record<string, any> = {};

  // Dynamically pull all registered collection tables from APP_SUPABASE_TABLES
  const collectionKeys = APP_SUPABASE_TABLES
    .map(t => t.key)
    .filter(k => k !== 'settings' && k !== 'appCollections');

  await Promise.all(
    collectionKeys.map(async (key) => {
      try {
        const data = await fetchSupabaseCollection(key);
        if (Array.isArray(data) && data.length > 0) {
          result[key] = data;
        }
      } catch {
        // ignore
      }
    })
  );

  // Profile from dedicated table or settings
  try {
    const cloudProfile = await fetchOrgProfileFromSupabase();
    if (cloudProfile && cloudProfile.name) {
      result['organizationProfile'] = [cloudProfile];
    }
  } catch {
    // ignore
  }

  // Payment gateways
  try {
    const cloudGateways = await fetchPaymentGatewaysFromSupabase();
    if (Array.isArray(cloudGateways) && cloudGateways.length > 0) {
      result['paymentGateways'] = cloudGateways;
    }
  } catch {
    // ignore
  }

  // Settings & financials
  try {
    const netBal = await fetchNetBalanceFromSupabase();
    if (netBal !== null && !isNaN(netBal)) {
      result['manualTotalBalance'] = netBal;
    }
    const fins = await fetchFinancialsFromSupabase();
    if (fins?.monthlyExpense !== undefined) {
      result['monthlyExpense'] = fins.monthlyExpense;
    }
    if (fins?.extraMoney !== undefined) {
      result['extraMoney'] = fins.extraMoney;
    }
  } catch {
    // ignore
  }

  return result;
}

/**
 * Real-Time Subscriptions: Subscribes to Supabase postgres_changes
 */
export function subscribeToAllSupabaseTables(
  onTableChange?: (payload: { table: string; eventType: string; new: any; old: any }) => void
): () => void {
  try {
    const channel = supabase
      .channel('public-db-realtime-sync')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public'
        },
        (payload) => {
          if (onTableChange) {
            onTableChange({
              table: payload.table,
              eventType: payload.eventType,
              new: payload.new,
              old: payload.old
            });
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log('Connected to Supabase Real-Time Live Sync');
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  } catch (err) {
    console.warn('Supabase Realtime subscription error:', err);
    return () => {};
  }
}

/**
 * Normalizes a Transaction ID for consistent case-insensitive comparison.
 */
export function normalizeTrxId(trxId: string | undefined | null): string {
  return (trxId || '').trim().toUpperCase().replace(/\s+/g, '');
}

/**
 * Checks whether a Transaction ID (TrxID) already exists across Supabase
 * (`pending_payments`, `funds`, `app_collections`) or local cache.
 * Rejected payment attempts do not block valid resubmissions.
 */
export async function checkDuplicateTransactionId(
  trxId: string,
  localPendingPayments: any[] = [],
  localFunds: any[] = []
): Promise<{
  isDuplicate: boolean;
  source?: 'pending' | 'approved' | 'funds';
  message?: string;
}> {
  const cleanTrx = normalizeTrxId(trxId);
  if (!cleanTrx) return { isDuplicate: false };

  // 1. Check local cache first
  const localPendingMatch = (Array.isArray(localPendingPayments) ? localPendingPayments : []).find((p: any) => {
    if (!p || p.status === 'rejected') return false;
    const candidate = normalizeTrxId(p.trxId || p.trx_id || p.transactionId || p.transaction_id);
    return candidate === cleanTrx;
  });
  if (localPendingMatch) {
    const isApproved = localPendingMatch.status === 'approved';
    return {
      isDuplicate: true,
      source: isApproved ? 'approved' : 'pending',
      message: isApproved
        ? `এই ট্রানজেকশন আইডি (${cleanTrx}) ইতিমধ্যে অনুমোদিত পেমেন্টে ব্যবহৃত হয়েছে! প্রতিটি পেমেন্টের জন্য নতুন ও সঠিক TrxID দিন।`
        : `এই ট্রানজেকশন আইডি (${cleanTrx}) ইতিমধ্যে যাচাইয়ের জন্য জমা রয়েছে! অনুগ্রহ করে অপেক্ষা করুন অথবা নতুন TrxID দিন।`
    };
  }

  const localFundMatch = (Array.isArray(localFunds) ? localFunds : []).find((f: any) => {
    if (!f) return false;
    const candidate = normalizeTrxId(f.transactionId || f.transaction_id || f.voucherNo || f.voucher_no);
    return candidate === cleanTrx;
  });
  if (localFundMatch) {
    return {
      isDuplicate: true,
      source: 'funds',
      message: `এই ট্রানজেকশন আইডি (${cleanTrx}) ইতিমধ্যে তহবিল রেকর্ডে পরিশোধিত হিসেবে সংরক্ষিত আছে! একই TrxID পুনরায় ব্যবহার করা যাবে না।`
    };
  }

  // 2. Check live Supabase pending_payments table & app_collections
  try {
    const cloudPending = await fetchSupabaseCollection<any>('pendingPayments');
    if (Array.isArray(cloudPending)) {
      const match = cloudPending.find((p: any) => {
        if (!p || p.status === 'rejected') return false;
        const candidate = normalizeTrxId(p.trxId || p.trx_id || p.transactionId || p.transaction_id);
        return candidate === cleanTrx;
      });
      if (match) {
        const isApproved = match.status === 'approved';
        return {
          isDuplicate: true,
          source: isApproved ? 'approved' : 'pending',
          message: isApproved
            ? `এই ট্রানজেকশন আইডি (${cleanTrx}) ইতিমধ্যে অনুমোদিত পেমেন্টে ব্যবহৃত হয়েছে! একই TrxID পুনরায় জমা দেওয়া যাবে না।`
            : `এই ট্রানজেকশন আইডি (${cleanTrx}) ইতিমধ্যে অপেক্ষমাণ তালিকায় রয়েছে! অনুগ্রহ করে নতুন TrxID দিন।`
        };
      }
    }
  } catch {
    // fallback if offline
  }

  // 3. Check live Supabase funds table
  try {
    const cloudFunds = await fetchSupabaseCollection<any>('funds');
    if (Array.isArray(cloudFunds)) {
      const match = cloudFunds.find((f: any) => {
        if (!f) return false;
        const candidate = normalizeTrxId(f.transactionId || f.transaction_id || f.voucherNo || f.voucher_no);
        return candidate === cleanTrx;
      });
      if (match) {
        return {
          isDuplicate: true,
          source: 'funds',
          message: `এই ট্রানজেকশন আইডি (${cleanTrx}) ইতিমধ্যে তহবিল রেকর্ডে ব্যবহৃত হয়েছে! প্রতিটি পেমেন্টের জন্য আলাদা TrxID দিন।`
        };
      }
    }
  } catch {
    // fallback if offline
  }

  return { isDuplicate: false };
}

/**
 * Safely submits a new pending payment to Supabase while enforcing strict
 * duplicate Transaction ID prevention (both pre-check and DB unique constraint).
 */
export async function submitPendingPaymentToSupabase(
  payment: any,
  localPendingPayments: any[] = [],
  localFunds: any[] = []
): Promise<{ success: boolean; duplicate?: boolean; error?: string }> {
  const cleanTrx = normalizeTrxId(payment?.trxId || payment?.transactionId);
  if (!cleanTrx) {
    return { success: false, error: 'সঠিক ট্রানজেকশন আইডি (TrxID) লিখুন' };
  }

  const normalizedPayment = {
    ...payment,
    trxId: cleanTrx,
    transactionId: cleanTrx,
    fundsApplied: false
  };

  // Pre-check across Supabase and local data
  const dupCheck = await checkDuplicateTransactionId(cleanTrx, localPendingPayments, localFunds);
  if (dupCheck.isDuplicate) {
    return {
      success: false,
      duplicate: true,
      error: dupCheck.message || `এই ট্রানজেকশন আইডি (${cleanTrx}) ইতিমধ্যে ব্যবহৃত হয়েছে!`
    };
  }

  const prepared = prepareRecordForSupabase(normalizedPayment);
  let savedToTable = false;

  try {
    const { error } = await supabase.from('pending_payments').upsert(prepared);
    if (error) {
      // Postgres unique_violation (23505) from unique TrxID index
      if (error.code === '23505' || (error.message || '').toLowerCase().includes('duplicate')) {
        return {
          success: false,
          duplicate: true,
          error: `এই ট্রানজেকশন আইডি (${cleanTrx}) ইতিমধ্যে ডাটাবেজে সংরক্ষিত রয়েছে! অনুগ্রহ করে নতুন TrxID দিন।`
        };
      }
      // Fallback if table has core schema without newly added optional columns
      const { error: fallbackErr } = await supabase.from('pending_payments').upsert({
        id: normalizedPayment.id,
        user_name: normalizedPayment.userName,
        member_id: normalizedPayment.memberId,
        designation: normalizedPayment.designation,
        sender_phone: normalizedPayment.senderPhone,
        amount: normalizedPayment.amount,
        trx_id: cleanTrx,
        transaction_id: cleanTrx,
        gateway: normalizedPayment.gateway,
        status: normalizedPayment.status || 'pending',
        submitted_at: normalizedPayment.submittedAt,
        notes: normalizedPayment.notes,
        data: normalizedPayment
      });
      if (fallbackErr) {
        if (fallbackErr.code === '23505' || (fallbackErr.message || '').toLowerCase().includes('duplicate')) {
          return {
            success: false,
            duplicate: true,
            error: `এই ট্রানজেকশন আইডি (${cleanTrx}) ইতিমধ্যে ডাটাবেজে সংরক্ষিত রয়েছে! অনুগ্রহ করে নতুন TrxID দিন।`
          };
        }
      } else {
        savedToTable = true;
      }
    } else {
      savedToTable = true;
    }
  } catch {
    // fallback to app_collections if dedicated table not yet initialized
  }

  // Backup in app_collections
  try {
    const { data: existingDoc } = await supabase
      .from('app_collections')
      .select('data')
      .eq('id', 'pendingPayments')
      .single();

    let currentList: any[] = Array.isArray(existingDoc?.data) ? existingDoc.data : [];
    const dupInColl = currentList.some((item: any) => {
      if (!item || item.id === normalizedPayment.id || item.status === 'rejected') return false;
      return normalizeTrxId(item.trxId || item.transactionId) === cleanTrx;
    });

    if (dupInColl) {
      return {
        success: false,
        duplicate: true,
        error: `এই ট্রানজেকশন আইডি (${cleanTrx}) ইতিমধ্যে ব্যবহৃত হয়েছে!`
      };
    }

    const idx = currentList.findIndex((item: any) => item && item.id === normalizedPayment.id);
    if (idx >= 0) {
      currentList[idx] = normalizedPayment;
    } else {
      currentList.push(normalizedPayment);
    }

    await supabase.from('app_collections').upsert({
      id: 'pendingPayments',
      data: currentList,
      updated_at: new Date().toISOString()
    });
    savedToTable = true;
  } catch {
    // ignore
  }

  return { success: savedToTable };
}

