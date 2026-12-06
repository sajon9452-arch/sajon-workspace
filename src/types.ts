export type ActiveScreen = 
  | 'home' 
  | 'members' 
  | 'executive' 
  | 'blood' 
  | 'fund' 
  | 'notices' 
  | 'calendar' 
  | 'support' 
  | 'admin';

export type PaymentStatus = 'Paid' | 'Due' | 'Expense';

export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';

export interface Member {
  id: string;
  name: string;
  designation: string;
  phone: string;
  area: string;
  email?: string;
  status: 'সক্রিয়' | 'স্থগিত';
  joinDate: string;
  serial: number;
  photoUrl?: string;
  isExecutive?: boolean;
  isExpatriate?: boolean;
  countryStatus?: string;
  bloodGroup?: BloodGroup | string;
  createdAt?: string;
  notes?: string;
  memberType?: 'general' | 'executive' | 'expatriate';
  category?: string;
}

export interface BloodDonor {
  id: string;
  name: string;
  phone: string;
  bloodGroup: BloodGroup;
  lastDonationDate?: string;
  totalDonations?: number;
  area: string;
  isAvailable: boolean;
  notes?: string;
}

export interface FundRecord {
  id: string;
  memberId?: string;
  memberName: string;
  phone?: string;
  designation?: string;
  senderPhone?: string;
  amount: number;
  status: PaymentStatus;
  date: string;
  month?: string;
  paidMonths?: string;
  dueMonths?: string;
  paidAmount?: number;
  dueAmount?: number;
  description: string;
  category: 'মাসিক চাঁদা' | 'এককালীন অনুদান' | 'জরুরি সাহায্য' | 'খরচ' | string;
  type?: 'income' | 'expense';
  notes?: string;
  approvedAt?: string;
  disbursedTo?: string;
  voucherNo?: string;
  paymentMethod?: string;
  transactionId?: string;
  appliedPaymentIds?: string[];
  totalBalance?: number;
  photoUrl?: string;
  itemPhotoUrl?: string;
  expenseItem?: string;
  expenseHandler?: string;
  createdAt?: string;
}

export interface ExpenseRecord {
  id: string;
  expenseHandler: string;
  itemPhotoUrl?: string;
  expenseItem: string;
  amount: number;
  date: string;
  description?: string;
  notes?: string;
  category?: string;
  createdAt?: string;
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  date: string;
  category: string;
  author: string;
  priority?: 'normal' | 'high' | 'urgent';
  isUrgent?: boolean;
}

export interface OrganizationProfile {
  id?: string;
  name: string;
  tagline: string;
  description?: string;
  establishedDate: string;
  establishedYear: string;
  address: string;
  hotline: string;
  emergencyContact: string;
  regNumber: string;
  phone: string;
  email: string;
  facebookUrl?: string;
  youtubeUrl?: string;
  logoUrl?: string;
  presidentName?: string;
  generalSecretaryName?: string;
  financeSecretaryName?: string;
  updatedAt?: string;
}

export interface PaymentGatewayItem {
  id: string;
  gatewayName: string; // e.g. বিকাশ (bKash), নগদ (Nagad), রকেট (Rocket), উপায় (Upay), ইসলামী ব্যাংক বাংলাদেশ, etc.
  gatewayType: 'mobile' | 'bank' | string;
  accountNumber: string;
  accountType: 'Personal' | 'Merchant' | 'Agent' | 'Savings' | 'Current' | string;
  instructions?: string;
  bankName?: string;
  branchName?: string;
  routingNumber?: string;
  accountHolder?: string;
  isActive: boolean;
  orderIndex?: number;
  qrCodeUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentGatewayConfig {
  bkashNumber: string;
  bkashType: string;
  bkashInstructions: string;
  nagadNumber: string;
  nagadType: string;
  nagadInstructions: string;
  rocketNumber: string;
  rocketType: string;
  rocketInstructions: string;
  gateways?: PaymentGatewayItem[];
}

export interface SupportReportItem {
  id: string;
  name: string;
  designation: string;
  subject: string;
  phone: string;
  description: string;
  type: string;
  status: 'active' | 'resolved' | 'pending';
  createdAt: string;
  photoUrl?: string;
}

export interface SupportTeamMember {
  id: string;
  name: string;
  phone: string;
  photoUrl?: string;
  designation: string;
  subject: string;
  description: string;
  category?: string;
  availableHours?: string;
  email?: string;
  serial: number;
}

export interface HomeSlide {
  id: string;
  title: string;
  description?: string;
  category?: string;
  date?: string;
  location?: string;
  imageUrl?: string;
  isActive?: boolean;
}

export interface AidDonationRecord {
  id: string;
  recipientName: string;
  photoUrl?: string;
  address: string;
  providerReference: string; // কার মাধ্যমে দেওয়া হয়েছে
  amount: number;
  date: string;
  description: string;
  bkashNumber?: string;
  nagadNumber?: string;
  rocketNumber?: string;
  createdAt?: string;
}

export interface ExtraContributionRecord {
  id: string;
  donorName: string;
  photoUrl?: string;
  address?: string;
  providerReference: string; // কার মাধ্যমে দেওয়া হয়েছে / মাধ্যম
  amount: number;
  date: string;
  description: string;
  bkashNumber?: string;
  nagadNumber?: string;
  rocketNumber?: string;
  createdAt?: string;
}

export interface HumanitarianActivity {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  amount: number;
  recipientName?: string;
  recipientPhotoUrl?: string;
  isFeatured?: boolean;
}

export interface OrganizationRule {
  id: string;
  pointNumber: number;
  ruleText: string;
  category: string;
  isActive: boolean;
}

export interface CalendarMonthlyBanner {
  monthIndex: number;
  imageUrl?: string;
  caption?: string;
}

export type UserAccountStatus = 'pending' | 'approved' | 'rejected' | 'blocked';

export interface UserAccount {
  id: string;
  memberId?: string;
  name: string;
  phone: string;
  area: string;
  designation?: string;
  email?: string;
  bloodGroup?: string;
  username: string; // assigned by admin or initially requested
  password?: string; // secure password set by user
  photoUrl?: string; // Captured live face photo during liveness verification
  livenessVerified?: boolean; // Face liveness check verification status
  status: UserAccountStatus;
  registeredAt: string;
  registeredIp: string;
  registeredDevice: string;
  boundDeviceId?: string; // Permanent Unique Device UUID bound on first approved login
  boundIp?: string; // Locked IP address bound on first approved login
  isDeviceLocked?: boolean; // True once permanently locked to a single device
  lastLoginAt?: string;
  lastLoginIp?: string;
  lastLoginDevice?: string;
  deviceFingerprint?: string;
  isSuspicious?: boolean;
  suspiciousReason?: string;
}

export interface SecurityAlert {
  id: string;
  userId?: string;
  username: string;
  memberName: string;
  phone: string;
  type: 'unrecognized_ip' | 'unrecognized_device' | 'concurrent_attempt' | 'blocked_attempt' | 'suspicious_activity';
  message: string;
  ip: string;
  device: string;
  timestamp: string;
  resolved: boolean;
}

export interface PendingPayment {
  id: string;
  memberId?: string;
  userName: string;
  memberName?: string;
  designation: string;
  senderPhone: string;
  amount: number;
  trxId: string;
  transactionId?: string;
  gateway: 'bKash' | 'Nagad' | 'Rocket' | string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  createdAt?: string;
  reviewedAt?: string;
  reviewed_at?: string;
  reviewedBy?: string;
  reviewed_by?: string;
  fundsApplied?: boolean;
  funds_applied?: boolean;
  smsVerified?: boolean;
  sms_verified?: boolean;
  matchedAt?: string;
  matched_at?: string;
  creditedAmount?: number;
  credited_amount?: number;
  notes?: string;
}

export type RegistrationQueueStatus = 'pending' | 'approved' | 'rejected';

/**
 * Isolated 17th Supabase Table Data Model: registration_queue
 * Completely separated from active members table. Holds applicant data,
 * IP & device tracking, until admin explicitly approves or rejects.
 */
export interface RegistrationQueueItem {
  id: string;
  name: string;
  phone: string;
  email?: string;
  area: string;
  designation?: string;
  bloodGroup?: string;
  password?: string;
  photoUrl?: string;
  status: RegistrationQueueStatus;
  registeredAt: string;
  registeredIp: string;
  registeredDevice: string;
  deviceFingerprint?: string;
  submittedAt?: string;
  createdAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  adminNote?: string;
  approvedMemberId?: string;
  assignedUsername?: string;
}

/**
 * Dedicated 18th Supabase Table Data Model: monthly_expenses
 * Isolated from donations and general fund records.
 * Columns: id, created_at, expense_handler_name, item_name, amount, date, description, image_url
 */
export interface MonthlyExpenseRecord {
  id: string;
  createdAt?: string;
  created_at?: string;
  expenseHandlerName: string;
  expense_handler_name?: string;
  itemName: string;
  item_name?: string;
  amount: number;
  date: string;
  description: string;
  imageUrl?: string;
  image_url?: string;
}

export type ActivityNotificationActionType = 'payment' | 'add' | 'edit' | 'delete' | 'update';

export interface ActivityNotification {
  id: string;
  title: string;
  message: string;
  actionType: ActivityNotificationActionType;
  action_type?: ActivityNotificationActionType;
  sectionKey: ActiveScreen | string;
  section_key?: ActiveScreen | string;
  targetScreen?: ActiveScreen;
  target_screen?: ActiveScreen;
  actorName?: string;
  actor_name?: string;
  referenceId?: string;
  reference_id?: string;
  createdAt: string;
  created_at?: string;
}

export interface AppAudioSettings {
  id: string;
  welcomeAudioUrl: string;
  welcome_audio_url?: string;
  welcomeAudioEnabled: boolean;
  welcome_audio_enabled?: boolean;
  audioUpdatedAt: string;
  audio_updated_at?: string;
  welcomeAudioName?: string;
  welcome_audio_name?: string;
  notificationSoundUrl: string;
  notification_sound_url?: string;
  notificationSoundEnabled: boolean;
  notification_sound_enabled?: boolean;
  soundUpdatedAt: string;
  sound_updated_at?: string;
  notificationSoundName?: string;
  notification_sound_name?: string;
  updatedAt?: string;
  updated_at?: string;
}

