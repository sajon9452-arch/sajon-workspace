import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { 
  ActiveScreen, 
  Member, 
  BloodDonor, 
  Notice, 
  FundRecord, 
  OrganizationProfile, 
  PaymentGatewayConfig, 
  HomeSlide, 
  HumanitarianActivity, 
  OrganizationRule,
  SupportReportItem,
  SupportTeamMember,
  PaymentStatus,
  UserAccount,
  AidDonationRecord,
  ExtraContributionRecord,
  MonthlyExpenseRecord,
  ActivityNotification,
  AppAudioSettings
} from './types';
import { 
  loadOrgProfile, 
  saveOrgProfile, 
  loadMembers, 
  saveMembers, 
  loadDonors, 
  saveDonors, 
  loadFunds, 
  saveFunds, 
  loadNotices, 
  saveNotices, 
  loadHomeSlides, 
  saveHomeSlides, 
  loadAidDonations,
  saveAidDonations,
  loadExtraContributions,
  saveExtraContributions,
  loadHumanitarianActivities, 
  saveHumanitarianActivities, 
  loadOrganizationRules, 
  saveOrganizationRules, 
  loadSupportReports, 
  saveSupportReports, 
  loadSupportMembers,
  saveSupportMembers,
  loadPaymentSettings, 
  savePaymentSettings, 
  loadPaymentGateways,
  savePaymentGateways,
  loadManualTotalBalance, 
  saveManualTotalBalance,
  loadMonthlyExpense,
  saveMonthlyExpense,
  loadMonthlyExpenses,
  saveMonthlyExpenses,
  loadExtraMoney,
  saveExtraMoney,
  PMS_SYNC_EVENT,
  markIdAsPermanentlyDeleted,
  isIdPermanentlyDeleted
} from './utils/storage';
import { 
  loadLoggedInUser, 
  saveLoggedInUser, 
  loadIsAdminSession, 
  saveIsAdminSession,
  loadUserAccounts,
  saveUserAccounts,
  mergeUserAccounts
} from './utils/authSecurity';
import { loadRegistrationQueue, saveRegistrationQueue, mergeRegistrationQueues } from './utils/registrationQueue';
import { sortMembersOldestFirst } from './utils/helpers';
import { autoSyncMembersToFunds } from './utils/memberFundLinker';
import { 
  fetchSupabaseData, 
  safeSyncToSupabase, 
  safeDeleteFromSupabase,
  syncNetBalanceToSupabase,
  fetchNetBalanceFromSupabase,
  pullAllDataFromSupabase,
  syncFinancialsToSupabase,
  pushAllDataToSupabase,
  syncOrgProfileToSupabase,
  syncPaymentGatewaysToSupabase,
  syncMonthlyExpenseToSupabase,
  deleteMonthlyExpenseFromSupabase,
  supabase
} from './utils/supabaseClient';
import { initRealTimeDataSync } from './utils/liveSync';
import { reconcileApprovedPaymentsWithSupabase } from './utils/paymentAutoSync';
import { savePendingPayments } from './utils/storage';
import {
  fetchActivityNotifications,
  logActivityNotification,
  computeUnreadNotifications,
  loadCachedActivityNotifications,
  saveCachedActivityNotifications,
  getLastSeenNotificationId,
  setLastSeenNotificationId,
  isDueRelatedNotification,
  PMS_ACTIVITY_NOTIFICATION_EVENT
} from './utils/activityNotifications';
import {
  fetchAppAudioSettings,
  loadCachedAppAudioSettings,
  saveCachedAppAudioSettings,
  playWelcomeAudioIfNeeded,
  toggleWelcomeAudioPlayback,
  setAudioMuted,
  isAudioMuted,
  getIsWelcomeAudioPlaying,
  playNotificationSound,
  PMS_AUDIO_STATE_EVENT
} from './utils/audioSettings';

import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { HomeScreen } from './components/HomeScreen';
import { MemberListScreen } from './components/MemberListScreen';
import { BloodDonationScreen } from './components/BloodDonationScreen';
import { FundScreen } from './components/FundScreen';
import { NoticeScreen } from './components/NoticeScreen';
import { CalendarScreen } from './components/CalendarScreen';
import { SupportScreen } from './components/SupportScreen';
import { AdminPanelScreen } from './components/AdminPanelScreen';
import { AuthModal } from './components/AuthModal';
import { AuthGateScreen } from './components/AuthGateScreen';
import { EmergencyHelplineModal } from './components/EmergencyHelplineModal';
import { ActivityPopupModal, NotificationFeedDrawer } from './components/ActivityNotificationCenter';

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('home');
  const [isAdmin, setIsAdmin] = useState<boolean>(() => loadIsAdminSession());
  // Requirement 3: Admin View Switcher (User View vs. Admin Panel View)
  const [adminViewMode, setAdminViewMode] = useState<'admin' | 'user'>('admin');
  const [loggedInUser, setLoggedInUser] = useState<UserAccount | null>(() => {
    const user = loadLoggedInUser();
    if (user) {
      // Validate that user is still active and approved
      const accounts = loadUserAccounts();
      const fresh = accounts.find(a => a.id === user.id);
      if (fresh && fresh.status === 'approved') {
        return fresh;
      }
      saveLoggedInUser(null);
      return null;
    }
    return null;
  });

  // Strict Authentication status: Either master admin session OR approved regular member
  const isApprovedMember = loggedInUser !== null && loggedInUser.status === 'approved';
  const isAuthenticated = isAdmin || isApprovedMember;

  // Real-time preview mode: When admin selects 'user' view, pass isAdmin: false to user screens
  const effectiveIsAdminForScreens = isAdmin && adminViewMode === 'admin';

  // Data States
  const [profile, setProfile] = useState<OrganizationProfile>(() => loadOrgProfile());
  const [members, setMembers] = useState<Member[]>(() => sortMembersOldestFirst(loadMembers()));
  const [donors, setDonors] = useState<BloodDonor[]>(() => loadDonors());
  const [notices, setNotices] = useState<Notice[]>(() => loadNotices());
  const [funds, setFunds] = useState<FundRecord[]>(() => autoSyncMembersToFunds(loadMembers(), loadFunds()));
  const [homeSlides, setHomeSlides] = useState<HomeSlide[]>(() => loadHomeSlides());
  const [aidDonations, setAidDonations] = useState<AidDonationRecord[]>(() => loadAidDonations());
  const [extraContributions, setExtraContributions] = useState<ExtraContributionRecord[]>(() => loadExtraContributions());
  const [humanitarianActivities, setHumanitarianActivities] = useState<HumanitarianActivity[]>(() => loadHumanitarianActivities());
  const [organizationRules, setOrganizationRules] = useState<OrganizationRule[]>(() => loadOrganizationRules());
  const [supportReports, setSupportReports] = useState<SupportReportItem[]>(() => loadSupportReports());
  const [supportMembers, setSupportMembers] = useState<SupportTeamMember[]>(() => loadSupportMembers());
  const [paymentConfig, setPaymentConfig] = useState<PaymentGatewayConfig>(() => loadPaymentSettings());
  const [manualTotalBalance, setManualTotalBalance] = useState<number | null>(() => loadManualTotalBalance());
  const [monthlyExpense, setMonthlyExpense] = useState<number>(() => loadMonthlyExpense());
  const [monthlyExpenses, setMonthlyExpenses] = useState<MonthlyExpenseRecord[]>(() => loadMonthlyExpenses());
  const [extraMoney, setExtraMoney] = useState<number>(() => loadExtraMoney());
  const [adminActiveTab, setAdminActiveTab] = useState<string>('members');

  // Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);

  // Activity Notifications & Global Audio Settings States
  const [activityNotifications, setActivityNotifications] = useState<ActivityNotification[]>(() => loadCachedActivityNotifications());
  const [lastSeenNotifId, setLastSeenNotifId] = useState<string | null>(() => getLastSeenNotificationId());
  const [isNotifPopupOpen, setIsNotifPopupOpen] = useState(false);
  const [isNotifDrawerOpen, setIsNotifDrawerOpen] = useState(false);
  const [audioSettings, setAudioSettings] = useState<AppAudioSettings>(() => loadCachedAppAudioSettings());
  const [isWelcomeAudioPlaying, setIsWelcomeAudioPlaying] = useState<boolean>(() => getIsWelcomeAudioPlaying());
  const [isAudioMutedState, setIsAudioMutedState] = useState<boolean>(() => isAudioMuted());

  const unreadNotifications = useMemo(
    () => computeUnreadNotifications(activityNotifications, lastSeenNotifId),
    [activityNotifications, lastSeenNotifId]
  );

  const audioSettingsRef = useRef<AppAudioSettings>(audioSettings);
  audioSettingsRef.current = audioSettings;
  const isAuthenticatedRef = useRef<boolean>(isAuthenticated);
  isAuthenticatedRef.current = isAuthenticated;
  const lastAlertedNotifIdRef = useRef<string | null>(null);

  // Requirement 9: Network Connection & Offline State Monitoring
  const [isOffline, setIsOffline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? !navigator.onLine : false;
  });

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Core Navigation Manager with full Hardware/Software Back Button & History Stack Support
  const navigateToScreen = useCallback((newScreen: ActiveScreen, options?: { replace?: boolean; adminTab?: string }) => {
    // Close root modals if any are open
    setIsAuthModalOpen(false);
    setIsEmergencyModalOpen(false);

    if (options?.adminTab) {
      setAdminActiveTab(options.adminTab);
    }

    if (newScreen === activeScreen && !options?.adminTab) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const state = {
      screen: newScreen,
      adminTab: options?.adminTab || (newScreen === 'admin' ? adminActiveTab : undefined),
      timestamp: Date.now()
    };

    if (options?.replace) {
      window.history.replaceState(state, '', `#${newScreen}`);
    } else {
      window.history.pushState(state, '', `#${newScreen}`);
    }

    setActiveScreen(newScreen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeScreen, adminActiveTab]);

  const handleOpenAuthModal = (mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
    window.history.pushState({ screen: activeScreen, modal: 'auth', timestamp: Date.now() }, '', `#auth-${mode}`);
  };

  const handleCloseAuthModal = () => {
    setIsAuthModalOpen(false);
    if (window.history.state?.modal === 'auth') {
      window.history.back();
    }
  };

  const handleOpenEmergencyModal = () => {
    setIsEmergencyModalOpen(true);
    window.history.pushState({ screen: activeScreen, modal: 'emergency', timestamp: Date.now() }, '', '#emergency');
  };

  const handleCloseEmergencyModal = () => {
    setIsEmergencyModalOpen(false);
    if (window.history.state?.modal === 'emergency') {
      window.history.back();
    }
  };

  // On-screen Back Button handler
  const handleGoBack = useCallback(() => {
    if (isAuthModalOpen) {
      handleCloseAuthModal();
      return;
    }
    if (isEmergencyModalOpen) {
      handleCloseEmergencyModal();
      return;
    }
    if (activeScreen !== 'home') {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        navigateToScreen('home', { replace: true });
      }
    }
  }, [isAuthModalOpen, isEmergencyModalOpen, activeScreen, navigateToScreen]);

  // Global popstate listener for Android hardware/software back button
  useEffect(() => {
    // Initialize base history state at #home if not set
    if (!window.history.state || !window.history.state.screen) {
      window.history.replaceState({ screen: 'home', timestamp: Date.now() }, '', '#home');
    }

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state as { screen?: ActiveScreen; modal?: string; adminTab?: string } | null;

      // 1. If any modal is open, close it first and prevent screen change
      if (isAuthModalOpen) {
        setIsAuthModalOpen(false);
        return;
      }
      if (isEmergencyModalOpen) {
        setIsEmergencyModalOpen(false);
        return;
      }

      // 2. Step back to previous screen
      if (state && state.screen) {
        setActiveScreen(state.screen);
        if (state.adminTab) {
          setAdminActiveTab(state.adminTab);
        }
      } else {
        // Reached root of app history: set screen to home
        setActiveScreen('home');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isAuthModalOpen, isEmergencyModalOpen]);

  const handleAdminLoginSuccess = () => {
    setIsAdmin(true);
    saveIsAdminSession(true);
    setAdminViewMode('admin');
    navigateToScreen('admin');
  };

  const handleMemberLoginSuccess = (user: UserAccount) => {
    setLoggedInUser(user);
    saveLoggedInUser(user);
    navigateToScreen('home');
  };

  // Instant admin logout handler with immediate redirect
  const handleAdminLogout = () => {
    setIsAdmin(false);
    saveIsAdminSession(false);
    setAdminViewMode('admin');
    navigateToScreen('home', { replace: true });
  };

  // Seamless Dual-View Mode Switcher: User View vs Admin Panel View
  const handleSelectViewMode = (mode: 'admin' | 'user') => {
    setAdminViewMode(mode);
    if (mode === 'admin') {
      navigateToScreen('admin');
    } else {
      if (activeScreen === 'admin') {
        navigateToScreen('home');
      }
    }
  };

  const handleMemberLogout = () => {
    setLoggedInUser(null);
    saveLoggedInUser(null);
    navigateToScreen('home', { replace: true });
  };

  // Sync listener: If currently logged in user gets blocked/rejected or admin session drops, kick out immediately
  useEffect(() => {
    const handleAccountSync = () => {
      if (loggedInUser) {
        const accounts = loadUserAccounts();
        const fresh = accounts.find(a => a.id === loggedInUser.id);
        if (!fresh || fresh.status !== 'approved') {
          setLoggedInUser(null);
          saveLoggedInUser(null);
        }
      }
      if (isAdmin) {
        if (!loadIsAdminSession()) {
          setIsAdmin(false);
        }
      }
    };
    window.addEventListener(PMS_SYNC_EVENT, handleAccountSync);
    window.addEventListener('storage', handleAccountSync);
    return () => {
      window.removeEventListener(PMS_SYNC_EVENT, handleAccountSync);
      window.removeEventListener('storage', handleAccountSync);
    };
  }, [loggedInUser, isAdmin]);

  // Strict route isolation: Ensure regular members can NEVER access admin panel screen
  useEffect(() => {
    if (!isAdmin && activeScreen === 'admin') {
      setActiveScreen('home');
    }
  }, [isAdmin, activeScreen]);

  // Automatic redirect safety: If admin session is terminated while on admin screen, immediately return to home
  useEffect(() => {
    if (!isAdmin && activeScreen === 'admin') {
      setActiveScreen('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [isAdmin, activeScreen]);

  // Real-Time Multi-Device Synchronization & AppCreator24 WebView Sync Listener
  useEffect(() => {
    // 1. Initialize SSE real-time push stream & WebView auto-polling loop
    const cleanupLiveSync = initRealTimeDataSync();

    // 2. Comprehensive reload helper: Updates all screens immediately without manual refresh
    const reloadAllStateFromStorage = () => {
      setProfile(loadOrgProfile());
      setMembers(sortMembersOldestFirst(loadMembers()));
      setDonors(loadDonors());
      setNotices(loadNotices());
      setFunds(loadFunds());
      setManualTotalBalance(loadManualTotalBalance());
      setMonthlyExpense(loadMonthlyExpense());
      setMonthlyExpenses(loadMonthlyExpenses());
      setExtraMoney(loadExtraMoney());
      setSupportMembers(loadSupportMembers());
      setHomeSlides(loadHomeSlides());
      setAidDonations(loadAidDonations());
      setExtraContributions(loadExtraContributions());
      setOrganizationRules(loadOrganizationRules());
      setPaymentConfig(loadPaymentSettings());
    };

    const handleSync = (_e: any) => {
      reloadAllStateFromStorage();
    };

    window.addEventListener(PMS_SYNC_EVENT, handleSync);
    window.addEventListener('storage', handleSync);

    // Universal Cloud Data Loader: Dynamically fetches all admin-managed sections live from Supabase
    const loadFromSupabase = async () => {
      try {
        const cloudData = await pullAllDataFromSupabase();
        if (cloudData && typeof cloudData === 'object') {
          // 1. Members (Non-destructive ID merge so older members are never overwritten by partial snapshots)
          if (Array.isArray(cloudData.members) && cloudData.members.length > 0) {
            const mergedMap = new Map<string, Member>();
            for (const localMem of loadMembers()) {
              if (localMem && localMem.id && !isIdPermanentlyDeleted(localMem.id)) {
                mergedMap.set(localMem.id, localMem);
              }
            }
            for (const cloudMem of cloudData.members) {
              if (cloudMem && cloudMem.id && !isIdPermanentlyDeleted(cloudMem.id)) {
                const existing = mergedMap.get(cloudMem.id);
                mergedMap.set(cloudMem.id, existing ? { ...existing, ...cloudMem } : cloudMem);
              }
            }
            const liveMembers = sortMembersOldestFirst(Array.from(mergedMap.values()));
            if (liveMembers.length > 0) {
              setMembers(liveMembers);
              saveMembers(liveMembers);
            }
          }

          // 2. Funds
          if (Array.isArray(cloudData.funds) && cloudData.funds.length > 0) {
            const liveFunds = cloudData.funds.filter((f: any) => f && f.id && !isIdPermanentlyDeleted(f.id));
            if (liveFunds.length > 0) {
              setFunds(liveFunds);
              saveFunds(liveFunds);
            }
          }

          // 3. Blood Donors
          if (Array.isArray(cloudData.donors) && cloudData.donors.length > 0) {
            const liveDonors = cloudData.donors.filter((d: any) => d && d.id && !isIdPermanentlyDeleted(d.id));
            if (liveDonors.length > 0) {
              setDonors(liveDonors);
              saveDonors(liveDonors);
            }
          }

          // 4. Notices
          if (Array.isArray(cloudData.notices) && cloudData.notices.length > 0) {
            const liveNotices = cloudData.notices.filter((n: any) => n && n.id && !isIdPermanentlyDeleted(n.id));
            if (liveNotices.length > 0) {
              setNotices(liveNotices);
              saveNotices(liveNotices);
            }
          }

          // 5. Support Team Members
          if (Array.isArray(cloudData.supportMembers) && cloudData.supportMembers.length > 0) {
            const liveSupport = cloudData.supportMembers.filter((s: any) => s && s.id && !isIdPermanentlyDeleted(s.id));
            if (liveSupport.length > 0) {
              setSupportMembers(liveSupport);
              saveSupportMembers(liveSupport);
            }
          }

          // 6. Home Slides
          if (Array.isArray(cloudData.homeSlides) && cloudData.homeSlides.length > 0) {
            const liveSlides = cloudData.homeSlides.filter((s: any) => s && s.id && !isIdPermanentlyDeleted(s.id));
            if (liveSlides.length > 0) {
              setHomeSlides(liveSlides);
              saveHomeSlides(liveSlides);
            }
          }

          // 7. Aid Donations
          if (Array.isArray(cloudData.aidDonations) && cloudData.aidDonations.length > 0) {
            const liveAid = cloudData.aidDonations.filter((a: any) => a && a.id && !isIdPermanentlyDeleted(a.id));
            if (liveAid.length > 0) {
              setAidDonations(liveAid);
              saveAidDonations(liveAid);
            }
          }

          // 8. Extra Contributions
          if (Array.isArray(cloudData.extraContributions) && cloudData.extraContributions.length > 0) {
            const liveExtra = cloudData.extraContributions.filter((c: any) => c && c.id && !isIdPermanentlyDeleted(c.id));
            if (liveExtra.length > 0) {
              setExtraContributions(liveExtra);
              saveExtraContributions(liveExtra);
            }
          }

          // 9. Organization Rules
          if (Array.isArray(cloudData.organizationRules) && cloudData.organizationRules.length > 0) {
            const liveRules = cloudData.organizationRules.filter((r: any) => r && r.id && !isIdPermanentlyDeleted(r.id));
            if (liveRules.length > 0) {
              setOrganizationRules(liveRules);
              saveOrganizationRules(liveRules);
            }
          }

          // 10. Financial Balances
          if (cloudData.manualTotalBalance !== undefined && cloudData.manualTotalBalance !== null) {
            setManualTotalBalance(cloudData.manualTotalBalance);
            saveManualTotalBalance(cloudData.manualTotalBalance);
          }
          if (typeof cloudData.monthlyExpense === 'number') {
            setMonthlyExpense(cloudData.monthlyExpense);
            saveMonthlyExpense(cloudData.monthlyExpense);
          }
          if (typeof cloudData.extraMoney === 'number') {
            setExtraMoney(cloudData.extraMoney);
            saveExtraMoney(cloudData.extraMoney);
          }

          // 11. User Accounts (Supabase Live Multi-User Sync)
          if (Array.isArray(cloudData.userAccounts) && cloudData.userAccounts.length > 0) {
            const mergedAccs = mergeUserAccounts(loadUserAccounts(), cloudData.userAccounts);
            saveUserAccounts(mergedAccs);
          }

          // 12. Registration Queue (17th Supabase Table)
          if (Array.isArray(cloudData.registrationQueue) && cloudData.registrationQueue.length > 0) {
            const mergedQueue = mergeRegistrationQueues(loadRegistrationQueue(), cloudData.registrationQueue);
            saveRegistrationQueue(mergedQueue);
          }

          // 13. Organization Profile (Dedicated Table & Cloud Sync)
          if (Array.isArray(cloudData.organizationProfile) && cloudData.organizationProfile.length > 0) {
            const liveProfile = cloudData.organizationProfile[0];
            if (liveProfile && liveProfile.name) {
              setProfile(liveProfile);
              saveOrgProfile(liveProfile);
            }
          }

          // 14. Payment Gateways (Dedicated Table & Cloud Sync)
          if (Array.isArray(cloudData.paymentGateways) && cloudData.paymentGateways.length > 0) {
            const liveGateways = cloudData.paymentGateways.filter((g: any) => g && g.id && !isIdPermanentlyDeleted(g.id));
            if (liveGateways.length > 0) {
              savePaymentGateways(liveGateways);
              setPaymentConfig(prev => {
                const updated = { ...prev, gateways: liveGateways };
                savePaymentSettings(updated);
                return updated;
              });
            }
          }

          // 15. Monthly Expenses (Dedicated 18th Supabase Table: monthly_expenses)
          if (Array.isArray(cloudData.monthlyExpenses) && cloudData.monthlyExpenses.length > 0) {
            const liveExpenses = cloudData.monthlyExpenses.filter((e: any) => e && e.id && !isIdPermanentlyDeleted(e.id));
            if (liveExpenses.length > 0) {
              setMonthlyExpenses(liveExpenses);
              saveMonthlyExpenses(liveExpenses);
            }
          }

          // 16. Pending Payments & Auto-Approval Reconciliation (External SMS Payment Gateway)
          if (Array.isArray(cloudData.pendingPayments) && cloudData.pendingPayments.length > 0) {
            const livePayments = cloudData.pendingPayments.filter((p: any) => p && p.id && !isIdPermanentlyDeleted(p.id));
            if (livePayments.length > 0) {
              savePendingPayments(livePayments);
            }
          }

          // Reconcile any payments approved by external SMS Payment Gateway immediately
          const reconciled = await reconcileApprovedPaymentsWithSupabase({
            members: Array.isArray(cloudData.members) && cloudData.members.length > 0 ? cloudData.members : loadMembers(),
            currentFunds: Array.isArray(cloudData.funds) && cloudData.funds.length > 0 ? cloudData.funds : loadFunds(),
            currentManualBalance:
              cloudData.manualTotalBalance !== undefined && cloudData.manualTotalBalance !== null
                ? cloudData.manualTotalBalance
                : loadManualTotalBalance()
          });

          if (reconciled) {
            if (reconciled.funds.length > 0) {
              setFunds(reconciled.funds);
            }
            if (reconciled.manualTotalBalance !== null && !isNaN(reconciled.manualTotalBalance)) {
              setManualTotalBalance(reconciled.manualTotalBalance);
            }
          }
        }
      } catch (err) {
        // Fallback to local and server sync
      }
    };
    loadFromSupabase();

    // Instant SMS Gateway Approval Reconciliation Watcher (Supabase Realtime + WebView fallback)
    const syncSmsApprovedPayments = async () => {
      try {
        const reconciled = await reconcileApprovedPaymentsWithSupabase({
          members: loadMembers(),
          currentFunds: loadFunds(),
          currentManualBalance: loadManualTotalBalance()
        });
        if (reconciled) {
          if (reconciled.funds.length > 0) {
            setFunds(reconciled.funds);
          }
          if (reconciled.manualTotalBalance !== null && !isNaN(reconciled.manualTotalBalance)) {
            setManualTotalBalance(reconciled.manualTotalBalance);
          }
          if (reconciled.newlyAppliedCount > 0) {
            window.dispatchEvent(new CustomEvent(PMS_SYNC_EVENT, { detail: { isSmsAutoApproved: true } }));
          }
        }
      } catch {
        // ignore transient network errors
      }
    };

    const smsGatewayChannel = supabase
      .channel('sms-payment-gateway-realtime-watch')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'pending_payments' },
        () => {
          syncSmsApprovedPayments();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'funds' },
        () => {
          syncSmsApprovedPayments();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'settings', filter: 'id=eq.pms_manual_net_balance' },
        () => {
          syncSmsApprovedPayments();
        }
      )
      .subscribe();

    const smsFallbackInterval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        syncSmsApprovedPayments();
      }
    }, 6000);

    window.addEventListener('focus', syncSmsApprovedPayments);
    window.addEventListener('online', syncSmsApprovedPayments);

    return () => {
      cleanupLiveSync();
      clearInterval(smsFallbackInterval);
      supabase.removeChannel(smsGatewayChannel);
      window.removeEventListener('focus', syncSmsApprovedPayments);
      window.removeEventListener('online', syncSmsApprovedPayments);
      window.removeEventListener(PMS_SYNC_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // Welcome Audio playback on entering the app (keyed by session + audioUpdatedAt)
  useEffect(() => {
    if (isAuthenticated && audioSettings.welcomeAudioEnabled && audioSettings.welcomeAudioUrl) {
      playWelcomeAudioIfNeeded(audioSettings);
    }
  }, [isAuthenticated, audioSettings]);

  // Activity Notifications & Audio Settings Sync (Mount, Reconnect, Realtime Insert/Update)
  const refreshNotificationsAndAudio = useCallback(async (options?: { allowPopup?: boolean }) => {
    try {
      const [freshAudio, freshNotifs] = await Promise.all([
        fetchAppAudioSettings(),
        fetchActivityNotifications()
      ]);

      setAudioSettings(freshAudio);
      saveCachedAppAudioSettings(freshAudio);

      const cleanNotifs = freshNotifs.filter(n => n && n.id && !isDueRelatedNotification(n));
      setActivityNotifications(cleanNotifs);
      saveCachedActivityNotifications(cleanNotifs);

      const currentSeenId = getLastSeenNotificationId();
      const unread = computeUnreadNotifications(cleanNotifs, currentSeenId);
      if (isAuthenticatedRef.current && unread.length > 0 && options?.allowPopup !== false) {
        const newestId = unread[0].id;
        setIsNotifPopupOpen(true);
        if (lastAlertedNotifIdRef.current !== newestId) {
          lastAlertedNotifIdRef.current = newestId;
          playNotificationSound(freshAudio);
        }
      }
    } catch {
      // keep cached state offline
    }
  }, []);

  useEffect(() => {
    refreshNotificationsAndAudio({ allowPopup: true });

    const handleOnlineReconnect = () => {
      refreshNotificationsAndAudio({ allowPopup: true });
    };

    const handleLocalNotifEvent = (e: Event) => {
      const custom = e as CustomEvent<{ notification?: ActivityNotification; isLocalCreated?: boolean }>;
      const notif = custom.detail?.notification;
      if (!notif || isDueRelatedNotification(notif)) return;

      setActivityNotifications(prev => {
        const merged = [notif, ...prev.filter(n => n.id !== notif.id)].slice(0, 120);
        saveCachedActivityNotifications(merged);
        return merged;
      });

      if (custom.detail?.isLocalCreated) {
        // Local admin triggered this action; mark seen on this device so admin doesn't get a self-popup
        setLastSeenNotificationId(notif.id);
        setLastSeenNotifId(notif.id);
        lastAlertedNotifIdRef.current = notif.id;
      } else if (isAuthenticatedRef.current) {
        setIsNotifPopupOpen(true);
        if (lastAlertedNotifIdRef.current !== notif.id) {
          lastAlertedNotifIdRef.current = notif.id;
          playNotificationSound(audioSettingsRef.current);
        }
      }
    };

    const handleAudioStateChange = (e: Event) => {
      const custom = e as CustomEvent<{ isWelcomePlaying?: boolean; isMuted?: boolean }>;
      if (typeof custom.detail?.isWelcomePlaying === 'boolean') {
        setIsWelcomeAudioPlaying(custom.detail.isWelcomePlaying);
      } else {
        setIsWelcomeAudioPlaying(getIsWelcomeAudioPlaying());
      }
      if (typeof custom.detail?.isMuted === 'boolean') {
        setIsAudioMutedState(custom.detail.isMuted);
      } else {
        setIsAudioMutedState(isAudioMuted());
      }
    };

    const notifAndAudioChannel = supabase
      .channel('activity-notifications-and-audio-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'activity_notifications' },
        (payload: any) => {
          const raw = payload?.new;
          if (!raw) return;
          const merged = raw.data && typeof raw.data === 'object' ? { ...raw.data, ...raw } : raw;
          const incoming: ActivityNotification = {
            id: merged.id,
            title: merged.title || 'নতুন আপডেট',
            message: merged.message || '',
            actionType: merged.action_type || merged.actionType || 'update',
            sectionKey: merged.section_key || merged.sectionKey || 'home',
            targetScreen: merged.target_screen || merged.targetScreen || merged.section_key || 'home',
            actorName: merged.actor_name || merged.actorName || 'অ্যাডমিন',
            referenceId: merged.reference_id || merged.referenceId,
            createdAt: merged.created_at || merged.createdAt || new Date().toISOString()
          };
          if (!incoming.id || isDueRelatedNotification(incoming)) return;

          setActivityNotifications(prev => {
            const exists = prev.some(n => n.id === incoming.id);
            const nextList = exists ? prev : [incoming, ...prev].slice(0, 120);
            saveCachedActivityNotifications(nextList);
            return nextList;
          });

          const currentSeen = getLastSeenNotificationId();
          if (
            isAuthenticatedRef.current &&
            incoming.id !== currentSeen &&
            lastAlertedNotifIdRef.current !== incoming.id
          ) {
            lastAlertedNotifIdRef.current = incoming.id;
            setIsNotifPopupOpen(true);
            playNotificationSound(audioSettingsRef.current);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'app_settings' },
        () => {
          fetchAppAudioSettings().then(freshAudio => {
            setAudioSettings(freshAudio);
            saveCachedAppAudioSettings(freshAudio);
          }).catch(() => {});
        }
      )
      .subscribe();

    window.addEventListener('online', handleOnlineReconnect);
    window.addEventListener(PMS_ACTIVITY_NOTIFICATION_EVENT, handleLocalNotifEvent);
    window.addEventListener(PMS_AUDIO_STATE_EVENT, handleAudioStateChange);

    return () => {
      supabase.removeChannel(notifAndAudioChannel);
      window.removeEventListener('online', handleOnlineReconnect);
      window.removeEventListener(PMS_ACTIVITY_NOTIFICATION_EVENT, handleLocalNotifEvent);
      window.removeEventListener(PMS_AUDIO_STATE_EVENT, handleAudioStateChange);
    };
  }, [refreshNotificationsAndAudio]);

  const handleAcknowledgeNotifications = useCallback(() => {
    const latestId = activityNotifications[0]?.id || unreadNotifications[0]?.id || null;
    if (latestId) {
      setLastSeenNotificationId(latestId);
      setLastSeenNotifId(latestId);
      lastAlertedNotifIdRef.current = latestId;
    }
    setIsNotifPopupOpen(false);
  }, [activityNotifications, unreadNotifications]);

  const handleViewNotification = useCallback((notification: ActivityNotification) => {
    const latestId = activityNotifications[0]?.id || notification.id;
    if (latestId) {
      setLastSeenNotificationId(latestId);
      setLastSeenNotifId(latestId);
      lastAlertedNotifIdRef.current = latestId;
    }
    setIsNotifPopupOpen(false);
    setIsNotifDrawerOpen(false);

    const allowedScreens: ActiveScreen[] = ['home', 'members', 'blood', 'fund', 'notices', 'calendar', 'support', 'admin'];
    const rawTarget = (notification.targetScreen || notification.sectionKey || 'home') as ActiveScreen;
    const safeTarget: ActiveScreen =
      rawTarget === 'admin' && !isAdmin
        ? 'home'
        : allowedScreens.includes(rawTarget)
          ? rawTarget
          : 'home';
    navigateToScreen(safeTarget);
  }, [activityNotifications, isAdmin, navigateToScreen]);

  const handleToggleWelcomeAudio = useCallback(() => {
    toggleWelcomeAudioPlayback(audioSettings);
  }, [audioSettings]);

  const handleToggleAudioMute = useCallback(() => {
    setAudioMuted(!isAudioMutedState);
  }, [isAudioMutedState]);

  // 1. Member Handlers
  // Strictly append newly added members to the very bottom in sequential order
  const handleAddMember = async (newMember: Omit<Member, 'id'>): Promise<Member> => {
    const id = `m-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    // Merge React state and localStorage so no existing member can ever be dropped due to stale state
    const baseMap = new Map<string, Member>();
    for (const m of loadMembers()) {
      if (m && m.id && !isIdPermanentlyDeleted(m.id)) {
        baseMap.set(m.id, m);
      }
    }
    for (const m of members) {
      if (m && m.id && !isIdPermanentlyDeleted(m.id)) {
        baseMap.set(m.id, m);
      }
    }
    const currentMembers = Array.from(baseMap.values());

    // Ensure strict bottom sequential serial
    let maxSerial = 0;
    currentMembers.forEach(m => {
      if (typeof m.serial === 'number' && !isNaN(m.serial) && m.serial > maxSerial) {
        maxSerial = m.serial;
      }
    });
    const serial = Math.max(maxSerial, currentMembers.length) + 1;

    const member: Member = {
      ...newMember,
      id,
      serial,
      createdAt: new Date().toISOString()
    };

    // Append to the bottom cleanly without losing any existing member
    const updatedMembers = sortMembersOldestFirst([...currentMembers, member]);
    setMembers(prev => {
      const nextMap = new Map<string, Member>();
      for (const m of updatedMembers) nextMap.set(m.id, m);
      for (const m of prev) {
        if (m && m.id && !isIdPermanentlyDeleted(m.id) && !nextMap.has(m.id)) {
          nextMap.set(m.id, m);
        }
      }
      return sortMembersOldestFirst(Array.from(nextMap.values()));
    });
    saveMembers(updatedMembers);

    // Auto-sync into Fund section immediately so no member is missing
    setFunds(prevFunds => {
      const synced = autoSyncMembersToFunds(updatedMembers, prevFunds);
      saveFunds(synced);
      return synced;
    });

    // Safe sync to Supabase (app_collections + members table)
    await safeSyncToSupabase('members', member);

    await logActivityNotification({
      title: 'নতুন সদস্য যুক্ত',
      message: `${member.name} (${member.designation || 'সদস্য'}) কে সংগঠনের সদস্য তালিকায় যুক্ত করা হয়েছে।`,
      actionType: 'add',
      sectionKey: 'members',
      targetScreen: 'members',
      referenceId: member.id
    });

    return member;
  };

  const handleEditMember = async (updatedMember: Member): Promise<void> => {
    const updated = members.map(m => m.id === updatedMember.id ? updatedMember : m);
    const sorted = sortMembersOldestFirst(updated);
    setMembers(sorted);
    saveMembers(sorted);

    // Auto-sync updated member details in Fund records
    setFunds(prevFunds => {
      const synced = autoSyncMembersToFunds(sorted, prevFunds);
      saveFunds(synced);
      return synced;
    });

    // Safe sync to Supabase
    await safeSyncToSupabase('members', updatedMember);

    await logActivityNotification({
      title: 'সদস্য তথ্য সংশোধন',
      message: `${updatedMember.name} (${updatedMember.designation || 'সদস্য'}) এর প্রোফাইল তথ্য আপডেট করা হয়েছে।`,
      actionType: 'edit',
      sectionKey: 'members',
      targetScreen: 'members',
      referenceId: updatedMember.id
    });
  };

  const handleDeleteMember = async (id: string): Promise<void> => {
    const deletedMember = members.find(m => m.id === id);

    // 1. Mark permanently deleted in storage registry (cannot be revived)
    markIdAsPermanentlyDeleted(id, 'members');

    // 2. Permanently remove from members state and localStorage
    const updated = members.filter(m => m.id !== id);
    setMembers(updated);
    saveMembers(updated);

    // 3. Remove associated fund records
    setFunds(prevFunds => {
      const filteredFunds = prevFunds.filter(f => f.memberId !== id);
      saveFunds(filteredFunds);
      return filteredFunds;
    });

    // 4. Permanently remove from Supabase cloud database
    await safeDeleteFromSupabase('members', id);

    await logActivityNotification({
      title: 'সদস্য অপসারণ',
      message: `${deletedMember?.name || 'একজন সদস্য'} কে সদস্য তালিকা থেকে অপসারণ করা হয়েছে।`,
      actionType: 'delete',
      sectionKey: 'members',
      targetScreen: 'members',
      referenceId: id
    });
  };

  // 2. Fund Handlers
  const handleAddFund = async (newFund: Omit<FundRecord, 'id'>): Promise<FundRecord> => {
    const id = `f-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const fund: FundRecord = {
      ...newFund,
      id
    };
    const updated = [fund, ...funds.filter(f => f.id !== id)];
    setFunds(updated);
    saveFunds(updated);
    await safeSyncToSupabase('funds', fund);

    // Strictly exclude "বকেয়া" / Due records from notifications
    if (fund.status === 'Paid') {
      await logActivityNotification({
        title: 'মাসিক চাঁদা পরিশোধ',
        message: `${fund.memberName || 'সদস্য'} (${fund.designation || 'সদস্য'}) ${fund.paidMonths || fund.month || 'চলতি'} মাসের চাঁদা মোট ৳${fund.paidAmount || fund.amount || 0} টাকা পরিশোধ করেছেন।`,
        actionType: 'payment',
        sectionKey: 'fund',
        targetScreen: 'fund',
        referenceId: fund.id
      });
    } else if (fund.status !== 'Due') {
      await logActivityNotification({
        title: 'নতুন তহবিল রেকর্ড',
        message: `${fund.memberName || fund.category || 'তহবিল'}-এ ৳${fund.amount || 0} টাকার নতুন এন্ট্রি যুক্ত হয়েছে।`,
        actionType: 'add',
        sectionKey: 'fund',
        targetScreen: 'fund',
        referenceId: fund.id
      });
    }

    return fund;
  };

  const handleEditFund = async (updatedFund: FundRecord): Promise<void> => {
    const matchIndex = funds.findIndex(
      f => f.id === updatedFund.id || (f.memberId && updatedFund.memberId && f.memberId === updatedFund.memberId)
    );
    let updated: FundRecord[];
    if (matchIndex >= 0) {
      updated = [...funds];
      updated[matchIndex] = updatedFund;
    } else {
      updated = [updatedFund, ...funds];
    }
    setFunds(updated);
    saveFunds(updated);
    await safeSyncToSupabase('funds', updatedFund);

    if (updatedFund.status === 'Paid') {
      await logActivityNotification({
        title: 'মাসিক চাঁদা পরিশোধ',
        message: `${updatedFund.memberName || 'সদস্য'} (${updatedFund.designation || 'সদস্য'}) ${updatedFund.paidMonths || updatedFund.month || 'চলতি'} মাসের চাঁদা মোট ৳${updatedFund.paidAmount || updatedFund.amount || 0} টাকা পরিশোধ করেছেন।`,
        actionType: 'payment',
        sectionKey: 'fund',
        targetScreen: 'fund',
        referenceId: updatedFund.id
      });
    } else if (updatedFund.status !== 'Due') {
      await logActivityNotification({
        title: 'তহবিল তথ্য সংশোধন',
        message: `${updatedFund.memberName || updatedFund.category || 'তহবিল'} এর হিসাব আপডেট করা হয়েছে।`,
        actionType: 'edit',
        sectionKey: 'fund',
        targetScreen: 'fund',
        referenceId: updatedFund.id
      });
    }
  };

  const handleDeleteFund = async (id: string): Promise<void> => {
    const deletedFund = funds.find(f => f.id === id);
    markIdAsPermanentlyDeleted(id, 'funds');
    const updated = funds.filter(f => f.id !== id);
    setFunds(updated);
    saveFunds(updated);
    await safeDeleteFromSupabase('funds', id);

    if (deletedFund?.status !== 'Due') {
      await logActivityNotification({
        title: 'তহবিল রেকর্ড অপসারণ',
        message: `${deletedFund?.memberName || 'একটি'} তহবিল রেকর্ড মুছে ফেলা হয়েছে।`,
        actionType: 'delete',
        sectionKey: 'fund',
        targetScreen: 'fund',
        referenceId: id
      });
    }
  };

  const handleToggleFundStatus = async (id: string, newStatus: PaymentStatus): Promise<void> => {
    let changedFund: FundRecord | null = null;
    const matchIndex = funds.findIndex(f => f.id === id || (f.memberId && f.memberId === id));
    let updated: FundRecord[];
    if (matchIndex >= 0) {
      updated = funds.map((f, idx) => {
        if (idx === matchIndex) {
          const u: FundRecord = {
            ...f,
            status: newStatus,
            paidAmount: newStatus === 'Paid' ? (f.amount || 500) : 0,
            dueAmount: newStatus === 'Due' ? (f.amount || 500) : 0,
            paidMonths: newStatus === 'Paid' ? (f.month || 'মার্চ ২০২৬') : '',
            dueMonths: newStatus === 'Due' ? (f.month || 'মার্চ ২০২৬') : '',
            approvedAt: newStatus === 'Paid' ? new Date().toISOString() : undefined
          };
          changedFund = u;
          return u;
        }
        return f;
      });
    } else {
      const effectiveList = autoSyncMembersToFunds(members, funds);
      const target = effectiveList.find(f => f.id === id || f.memberId === id);
      if (target) {
        changedFund = {
          ...target,
          status: newStatus,
          paidAmount: newStatus === 'Paid' ? (target.amount || 500) : 0,
          dueAmount: newStatus === 'Due' ? (target.amount || 500) : 0,
          paidMonths: newStatus === 'Paid' ? (target.month || 'মার্চ ২০২৬') : '',
          dueMonths: newStatus === 'Due' ? (target.month || 'মার্চ ২০২৬') : '',
          approvedAt: newStatus === 'Paid' ? new Date().toISOString() : undefined
        };
        updated = [changedFund, ...funds];
      } else {
        updated = funds;
      }
    }
    setFunds(updated);
    saveFunds(updated);
    if (changedFund) {
      await safeSyncToSupabase('funds', changedFund);
      // STRICT RULE: ONLY log notification when marked Paid; NEVER notify when marked Due ("বকেয়া")
      if (newStatus === 'Paid') {
        await logActivityNotification({
          title: 'মাসিক চাঁদা পরিশোধ সফল',
          message: `${changedFund.memberName || 'সদস্য'} (${changedFund.designation || 'সদস্য'}) ${changedFund.paidMonths || changedFund.month || 'চলতি'} মাসের মাসিক চাঁদা মোট ৳${changedFund.paidAmount || changedFund.amount || 500} টাকা পরিশোধ করেছেন।`,
          actionType: 'payment',
          sectionKey: 'fund',
          targetScreen: 'fund',
          referenceId: changedFund.id
        });
      }
    }
  };

  const handleUpdateManualTotalBalance = (amount: number | null) => {
    setManualTotalBalance(amount);
    saveManualTotalBalance(amount);
    if (amount !== null) {
      syncNetBalanceToSupabase(amount);
    }
    logActivityNotification({
      title: 'তহবিল নিট ব্যালেন্স আপডেট',
      message:
        amount !== null
          ? `তহবিলের মোট নিট ব্যালেন্স ৳${amount} টাকায় আপডেট করা হয়েছে।`
          : 'তহবিলের ম্যানুয়াল নিট ব্যালেন্স রিসেট করা হয়েছে।',
      actionType: 'update',
      sectionKey: 'fund',
      targetScreen: 'fund'
    });
  };

  const handleUpdateMonthlyExpense = (amount: number) => {
    setMonthlyExpense(amount);
    saveMonthlyExpense(amount);
    syncFinancialsToSupabase(amount, extraMoney);
    logActivityNotification({
      title: 'মাসিক খরচ হিসাব আপডেট',
      message: `মাসিক মোট খরচের পরিমাণ ৳${amount} টাকায় আপডেট করা হয়েছে।`,
      actionType: 'update',
      sectionKey: 'fund',
      targetScreen: 'fund'
    });
  };

  const handleUpdateExtraMoney = (amount: number) => {
    setExtraMoney(amount);
    saveExtraMoney(amount);
    syncFinancialsToSupabase(monthlyExpense, amount);
    logActivityNotification({
      title: 'অতিরিক্ত ফান্ড আপডেট',
      message: `অতিরিক্ত ফান্ডের পরিমাণ ৳${amount} টাকায় আপডেট করা হয়েছে।`,
      actionType: 'update',
      sectionKey: 'fund',
      targetScreen: 'fund'
    });
  };

  // 3. Donor Handlers
  const handleAddDonor = async (newDonor: Omit<BloodDonor, 'id'>): Promise<BloodDonor> => {
    const id = `d-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const donor: BloodDonor = {
      ...newDonor,
      id
    };
    const updated = [donor, ...donors];
    setDonors(updated);
    saveDonors(updated);
    // Direct sync to Supabase database
    await safeSyncToSupabase('donors', donor);
    await logActivityNotification({
      title: 'নতুন রক্তদাতা যুক্ত',
      message: `${donor.name} (রক্তের গ্রুপ: ${donor.bloodGroup}) কে রক্তদান ডিরেক্টরিতে যুক্ত করা হয়েছে।`,
      actionType: 'add',
      sectionKey: 'blood',
      targetScreen: 'blood',
      referenceId: donor.id
    });
    return donor;
  };

  const handleEditDonor = async (updatedDonor: BloodDonor): Promise<void> => {
    const updated = donors.map(d => d.id === updatedDonor.id ? updatedDonor : d);
    setDonors(updated);
    saveDonors(updated);
    // Direct sync to Supabase database
    await safeSyncToSupabase('donors', updatedDonor);
    await logActivityNotification({
      title: 'রক্তদাতা তথ্য সংশোধন',
      message: `${updatedDonor.name} (${updatedDonor.bloodGroup}) এর রক্তদাতা তথ্য আপডেট করা হয়েছে।`,
      actionType: 'edit',
      sectionKey: 'blood',
      targetScreen: 'blood',
      referenceId: updatedDonor.id
    });
  };

  const handleDeleteDonor = async (id: string): Promise<void> => {
    const deleted = donors.find(d => d.id === id);
    markIdAsPermanentlyDeleted(id, 'donors');
    const updated = donors.filter(d => d.id !== id);
    setDonors(updated);
    saveDonors(updated);
    await safeDeleteFromSupabase('donors', id);
    await logActivityNotification({
      title: 'রক্তদাতা অপসারণ',
      message: `${deleted?.name || 'একজন রক্তদাতা'} কে রক্তদান ডিরেক্টরি থেকে অপসারণ করা হয়েছে।`,
      actionType: 'delete',
      sectionKey: 'blood',
      targetScreen: 'blood',
      referenceId: id
    });
  };

  // 4. Notice Handlers
  const handleAddNotice = async (newNotice: Omit<Notice, 'id'>): Promise<Notice> => {
    const id = `n-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const notice: Notice = {
      ...newNotice,
      id
    };
    const updated = [notice, ...notices];
    setNotices(updated);
    saveNotices(updated);
    await safeSyncToSupabase('notices', notice);
    await logActivityNotification({
      title: 'নতুন নোটিশ প্রকাশিত',
      message: `"${notice.title}" শিরোনামে একটি নতুন নোটিশ প্রকাশিত হয়েছে।`,
      actionType: 'add',
      sectionKey: 'notices',
      targetScreen: 'notices',
      referenceId: notice.id
    });
    return notice;
  };

  const handleDeleteNotice = async (id: string): Promise<void> => {
    const deleted = notices.find(n => n.id === id);
    markIdAsPermanentlyDeleted(id, 'notices');
    const updated = notices.filter(n => n.id !== id);
    setNotices(updated);
    saveNotices(updated);
    await safeDeleteFromSupabase('notices', id);
    await logActivityNotification({
      title: 'নোটিশ অপসারণ',
      message: `"${deleted?.title || 'একটি নোটিশ'}" নোটিশ বোর্ড থেকে মুছে ফেলা হয়েছে।`,
      actionType: 'delete',
      sectionKey: 'notices',
      targetScreen: 'notices',
      referenceId: id
    });
  };

  // 5. Support Report & Support Team Directory Handlers
  const handleAddReport = async (newReport: Omit<SupportReportItem, 'id'>): Promise<SupportReportItem> => {
    const id = `sup-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const item: SupportReportItem = {
      ...newReport,
      id
    };
    const updated = [item, ...supportReports];
    setSupportReports(updated);
    saveSupportReports(updated);
    await safeSyncToSupabase('supportReports', item);
    await logActivityNotification({
      title: 'নতুন সহায়তা বার্তা',
      message: `${item.name || 'সদস্য'} সাপোর্ট সেন্টারে একটি নতুন বার্তা/রিপোর্ট পাঠিয়েছেন।`,
      actionType: 'add',
      sectionKey: 'support',
      targetScreen: 'support',
      referenceId: item.id
    });
    return item;
  };

  const handleAddSupportMember = async (newMember: Omit<SupportTeamMember, 'id'>): Promise<SupportTeamMember> => {
    const id = `supp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const item: SupportTeamMember = {
      ...newMember,
      id
    };
    const updated = [...supportMembers, item];
    setSupportMembers(updated);
    saveSupportMembers(updated);
    await safeSyncToSupabase('supportMembers', item);
    await logActivityNotification({
      title: 'সাপোর্ট টিম সদস্য যুক্ত',
      message: `${item.name} (${item.designation || 'সাপোর্ট টিম'}) কে সাপোর্ট টিমে যুক্ত করা হয়েছে।`,
      actionType: 'add',
      sectionKey: 'support',
      targetScreen: 'support',
      referenceId: item.id
    });
    return item;
  };

  const handleEditSupportMember = async (updatedMember: SupportTeamMember): Promise<void> => {
    const updated = supportMembers.map(m => m.id === updatedMember.id ? updatedMember : m);
    setSupportMembers(updated);
    saveSupportMembers(updated);
    await safeSyncToSupabase('supportMembers', updatedMember);
    await logActivityNotification({
      title: 'সাপোর্ট টিম তথ্য সংশোধন',
      message: `${updatedMember.name} এর সাপোর্ট টিম তথ্য আপডেট করা হয়েছে।`,
      actionType: 'edit',
      sectionKey: 'support',
      targetScreen: 'support',
      referenceId: updatedMember.id
    });
  };

  const handleDeleteSupportMember = async (id: string): Promise<void> => {
    const deleted = supportMembers.find(m => m.id === id);
    markIdAsPermanentlyDeleted(id, 'supportMembers');
    const updated = supportMembers.filter(m => m.id !== id);
    setSupportMembers(updated);
    saveSupportMembers(updated);
    await safeDeleteFromSupabase('supportMembers', id);
    await logActivityNotification({
      title: 'সাপোর্ট টিম সদস্য অপসারণ',
      message: `${deleted?.name || 'একজন'} কে সাপোর্ট টিম তালিকা থেকে অপসারণ করা হয়েছে।`,
      actionType: 'delete',
      sectionKey: 'support',
      targetScreen: 'support',
      referenceId: id
    });
  };

  // 5.1 Home Slide Handlers
  const handleAddHomeSlide = async (newSlide: Omit<HomeSlide, 'id'>): Promise<HomeSlide> => {
    const id = `slide-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const slide: HomeSlide = { ...newSlide, id };
    const updated = [...homeSlides, slide];
    setHomeSlides(updated);
    saveHomeSlides(updated);
    await safeSyncToSupabase('homeSlides', slide);
    await logActivityNotification({
      title: 'নতুন হোম ব্যানার/স্লাইড যুক্ত',
      message: `"${slide.title || 'নতুন স্লাইড'}" হোম পেজ স্লাইডারে যুক্ত করা হয়েছে।`,
      actionType: 'add',
      sectionKey: 'home',
      targetScreen: 'home',
      referenceId: slide.id
    });
    return slide;
  };

  const handleEditHomeSlide = async (updatedSlide: HomeSlide): Promise<void> => {
    const updated = homeSlides.map(s => s.id === updatedSlide.id ? updatedSlide : s);
    setHomeSlides(updated);
    saveHomeSlides(updated);
    await safeSyncToSupabase('homeSlides', updatedSlide);
    await logActivityNotification({
      title: 'হোম ব্যানার/স্লাইড সংশোধন',
      message: `"${updatedSlide.title || 'হোম স্লাইড'}" এর তথ্য ও ছবি আপডেট করা হয়েছে।`,
      actionType: 'edit',
      sectionKey: 'home',
      targetScreen: 'home',
      referenceId: updatedSlide.id
    });
  };

  const handleDeleteHomeSlide = async (id: string): Promise<void> => {
    const deleted = homeSlides.find(s => s.id === id);
    markIdAsPermanentlyDeleted(id, 'homeSlides');
    const updated = homeSlides.filter(s => s.id !== id);
    setHomeSlides(updated);
    saveHomeSlides(updated);
    await safeDeleteFromSupabase('homeSlides', id);
    await logActivityNotification({
      title: 'হোম ব্যানার/স্লাইড অপসারণ',
      message: `"${deleted?.title || 'একটি স্লাইড'}" হোম স্লাইডার থেকে মুছে ফেলা হয়েছে।`,
      actionType: 'delete',
      sectionKey: 'home',
      targetScreen: 'home',
      referenceId: id
    });
  };

  // 5.2 Aid Donation Record Handlers
  const handleAddAidDonation = async (newDonation: Omit<AidDonationRecord, 'id'>): Promise<AidDonationRecord> => {
    const id = `aid-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const donation: AidDonationRecord = { ...newDonation, id, createdAt: new Date().toISOString() };
    const updated = [donation, ...aidDonations];
    setAidDonations(updated);
    saveAidDonations(updated);
    await safeSyncToSupabase('aidDonations', donation);
    await logActivityNotification({
      title: 'নতুন সাহায্য ও অনুদান রেকর্ড',
      message: `${donation.recipientName} কে ৳${donation.amount || 0} টাকার মানবিক সাহায্য/অনুদান প্রদান করা হয়েছে।`,
      actionType: 'add',
      sectionKey: 'home',
      targetScreen: 'home',
      referenceId: donation.id
    });
    return donation;
  };

  const handleEditAidDonation = async (updatedDonation: AidDonationRecord): Promise<void> => {
    const updated = aidDonations.map(d => d.id === updatedDonation.id ? updatedDonation : d);
    setAidDonations(updated);
    saveAidDonations(updated);
    await safeSyncToSupabase('aidDonations', updatedDonation);
    await logActivityNotification({
      title: 'অনুদান তথ্য সংশোধন',
      message: `${updatedDonation.recipientName} এর অনুদান রেকর্ড (৳${updatedDonation.amount || 0}) আপডেট করা হয়েছে।`,
      actionType: 'edit',
      sectionKey: 'home',
      targetScreen: 'home',
      referenceId: updatedDonation.id
    });
  };

  const handleDeleteAidDonation = async (id: string): Promise<void> => {
    const deleted = aidDonations.find(d => d.id === id);
    markIdAsPermanentlyDeleted(id, 'aidDonations');
    const updated = aidDonations.filter(d => d.id !== id);
    setAidDonations(updated);
    saveAidDonations(updated);
    await safeDeleteFromSupabase('aidDonations', id);
    await logActivityNotification({
      title: 'অনুদান রেকর্ড অপসারণ',
      message: `${deleted?.recipientName || 'একটি'} অনুদান রেকর্ড তালিকা থেকে মুছে ফেলা হয়েছে।`,
      actionType: 'delete',
      sectionKey: 'home',
      targetScreen: 'home',
      referenceId: id
    });
  };

  // 5.3 Extra Contribution Handlers
  const handleAddExtraContribution = async (newContrib: Omit<ExtraContributionRecord, 'id'>): Promise<ExtraContributionRecord> => {
    const id = `extra-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const contrib: ExtraContributionRecord = { ...newContrib, id, createdAt: new Date().toISOString() };
    const updated = [contrib, ...extraContributions];
    setExtraContributions(updated);
    saveExtraContributions(updated);
    await safeSyncToSupabase('extraContributions', contrib);
    await logActivityNotification({
      title: 'নতুন অতিরিক্ত অনুদান যুক্ত',
      message: `${contrib.donorName || 'দাতা'} এর ৳${contrib.amount || 0} টাকার অতিরিক্ত অবদান যুক্ত হয়েছে।`,
      actionType: 'add',
      sectionKey: 'home',
      targetScreen: 'home',
      referenceId: contrib.id
    });
    return contrib;
  };

  const handleEditExtraContribution = async (updatedContrib: ExtraContributionRecord): Promise<void> => {
    const updated = extraContributions.map(c => c.id === updatedContrib.id ? updatedContrib : c);
    setExtraContributions(updated);
    saveExtraContributions(updated);
    await safeSyncToSupabase('extraContributions', updatedContrib);
    await logActivityNotification({
      title: 'অতিরিক্ত অনুদান সংশোধন',
      message: `${updatedContrib.donorName || 'দাতা'} এর অতিরিক্ত অনুদান (৳${updatedContrib.amount || 0}) আপডেট করা হয়েছে।`,
      actionType: 'edit',
      sectionKey: 'home',
      targetScreen: 'home',
      referenceId: updatedContrib.id
    });
  };

  const handleDeleteExtraContribution = async (id: string): Promise<void> => {
    const deleted = extraContributions.find(c => c.id === id);
    markIdAsPermanentlyDeleted(id, 'extraContributions');
    const updated = extraContributions.filter(c => c.id !== id);
    setExtraContributions(updated);
    saveExtraContributions(updated);
    await safeDeleteFromSupabase('extraContributions', id);
    await logActivityNotification({
      title: 'অতিরিক্ত অনুদান অপসারণ',
      message: `${deleted?.donorName || 'একটি'} অতিরিক্ত অনুদান রেকর্ড মুছে ফেলা হয়েছে।`,
      actionType: 'delete',
      sectionKey: 'home',
      targetScreen: 'home',
      referenceId: id
    });
  };

  // 5.4 Organization Rule Handlers
  const handleAddRule = async (newRule: Omit<OrganizationRule, 'id'>): Promise<OrganizationRule> => {
    const id = `rule-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const rule: OrganizationRule = { ...newRule, id };
    const updated = [...organizationRules, rule];
    setOrganizationRules(updated);
    saveOrganizationRules(updated);
    await safeSyncToSupabase('organizationRules', rule);
    await logActivityNotification({
      title: 'নতুন নীতিমালা যুক্ত',
      message: `"${rule.category || 'সংগঠন নীতিমালা'}" — ${(rule.ruleText || '').slice(0, 60)} নিয়মাবলিতে যুক্ত করা হয়েছে।`,
      actionType: 'add',
      sectionKey: 'home',
      targetScreen: 'home',
      referenceId: rule.id
    });
    return rule;
  };

  const handleEditRule = async (updatedRule: OrganizationRule): Promise<void> => {
    const updated = organizationRules.map(r => r.id === updatedRule.id ? updatedRule : r);
    setOrganizationRules(updated);
    saveOrganizationRules(updated);
    await safeSyncToSupabase('organizationRules', updatedRule);
    await logActivityNotification({
      title: 'নীতিমালা সংশোধন',
      message: `"${updatedRule.category || 'সংগঠন নীতিমালা'}" — ${(updatedRule.ruleText || '').slice(0, 60)} আপডেট করা হয়েছে।`,
      actionType: 'edit',
      sectionKey: 'home',
      targetScreen: 'home',
      referenceId: updatedRule.id
    });
  };

  const handleDeleteRule = async (id: string): Promise<void> => {
    const deleted = organizationRules.find(r => r.id === id);
    markIdAsPermanentlyDeleted(id, 'organizationRules');
    const updated = organizationRules.filter(r => r.id !== id);
    setOrganizationRules(updated);
    saveOrganizationRules(updated);
    await safeDeleteFromSupabase('organizationRules', id);
    await logActivityNotification({
      title: 'নীতিমালা অপসারণ',
      message: `"${deleted?.category || 'একটি নীতিমালা'}" তালিকা থেকে অপসারণ করা হয়েছে।`,
      actionType: 'delete',
      sectionKey: 'home',
      targetScreen: 'home',
      referenceId: id
    });
  };

  // 5.5 Monthly Expenses Handlers (Dedicated 18th Supabase Table: monthly_expenses)
  const handleAddMonthlyExpense = async (newExp: Omit<MonthlyExpenseRecord, 'id'>): Promise<MonthlyExpenseRecord> => {
    const id = `exp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const record: MonthlyExpenseRecord = {
      ...newExp,
      id,
      createdAt: new Date().toISOString(),
      created_at: new Date().toISOString(),
      expense_handler_name: newExp.expenseHandlerName,
      item_name: newExp.itemName,
      image_url: newExp.imageUrl
    };
    const updated = [record, ...monthlyExpenses];
    setMonthlyExpenses(updated);
    saveMonthlyExpenses(updated);

    // Keep monthly expense total balance updated
    const newTotal = updated.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    setMonthlyExpense(newTotal);
    saveMonthlyExpense(newTotal);

    await syncMonthlyExpenseToSupabase(record);
    syncFinancialsToSupabase({ monthlyExpense: newTotal });
    await logActivityNotification({
      title: 'নতুন মাসিক খরচ যুক্ত',
      message: `${record.itemName} খাতে ৳${record.amount || 0} টাকা খরচ যুক্ত করেছেন ${record.expenseHandlerName || 'অ্যাডমিন'}।`,
      actionType: 'add',
      sectionKey: 'fund',
      targetScreen: 'fund',
      referenceId: record.id
    });
    return record;
  };

  const handleEditMonthlyExpense = async (updatedExp: MonthlyExpenseRecord): Promise<void> => {
    const updated = monthlyExpenses.map(e => e.id === updatedExp.id ? updatedExp : e);
    setMonthlyExpenses(updated);
    saveMonthlyExpenses(updated);

    // Keep monthly expense total balance updated
    const newTotal = updated.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    setMonthlyExpense(newTotal);
    saveMonthlyExpense(newTotal);

    await syncMonthlyExpenseToSupabase(updatedExp);
    syncFinancialsToSupabase({ monthlyExpense: newTotal });
    await logActivityNotification({
      title: 'মাসিক খরচ সংশোধন',
      message: `${updatedExp.itemName} (৳${updatedExp.amount || 0}) এর খরচের হিসাব আপডেট করা হয়েছে।`,
      actionType: 'edit',
      sectionKey: 'fund',
      targetScreen: 'fund',
      referenceId: updatedExp.id
    });
  };

  const handleDeleteMonthlyExpense = async (id: string): Promise<void> => {
    const deleted = monthlyExpenses.find(e => e.id === id);
    markIdAsPermanentlyDeleted(id, 'monthlyExpenses');
    const updated = monthlyExpenses.filter(e => e.id !== id);
    setMonthlyExpenses(updated);
    saveMonthlyExpenses(updated);

    const newTotal = updated.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    setMonthlyExpense(newTotal);
    saveMonthlyExpense(newTotal);

    await deleteMonthlyExpenseFromSupabase(id);
    syncFinancialsToSupabase({ monthlyExpense: newTotal });
    await logActivityNotification({
      title: 'মাসিক খরচ অপসারণ',
      message: `${deleted?.itemName || 'একটি'} মাসিক খরচের রেকর্ড মুছে ফেলা হয়েছে।`,
      actionType: 'delete',
      sectionKey: 'fund',
      targetScreen: 'fund',
      referenceId: id
    });
  };

  // 6. Organization Profile & Payment Settings
  const handleUpdateProfile = async (newProfile: OrganizationProfile) => {
    setProfile(newProfile);
    saveOrgProfile(newProfile);
    await syncOrgProfileToSupabase(newProfile);
    await logActivityNotification({
      title: 'সংগঠনের প্রোফাইল আপডেট',
      message: `"${newProfile.name}" সংগঠনের প্রোফাইল, ঠিকানা বা পরিচিতি তথ্য আপডেট করা হয়েছে।`,
      actionType: 'update',
      sectionKey: 'home',
      targetScreen: 'home'
    });
  };

  const handleUpdatePaymentConfig = async (newConfig: PaymentGatewayConfig) => {
    setPaymentConfig(newConfig);
    savePaymentSettings(newConfig);
    if (newConfig.gateways && Array.isArray(newConfig.gateways)) {
      savePaymentGateways(newConfig.gateways);
      await syncPaymentGatewaysToSupabase(newConfig.gateways);
    }
    await safeSyncToSupabase('settings', { id: 'pms_payment_settings', key: 'payment_settings', data: newConfig });
    await logActivityNotification({
      title: 'পেমেন্ট গেটওয়ে নম্বর আপডেট',
      message: 'সংগঠনের পেমেন্ট গেটওয়ে (বিকাশ/নগদ/রকেট) নম্বর বা সেটিংস আপডেট করা হয়েছে।',
      actionType: 'update',
      sectionKey: 'fund',
      targetScreen: 'fund'
    });
  };

  // Strict Login/Registration Gate: When not authenticated, hide all main app content completely
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col antialiased w-full max-w-full overflow-x-hidden">
        {isOffline && (
          <div className="bg-amber-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-between gap-2 shadow-md sticky top-0 z-50 animate-in slide-in-from-top">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-white animate-ping shrink-0" />
              <span>ইন্টারনেট সংযোগ বিচ্ছিন্ন (Offline) — স্থানীয়ভাবে সংরক্ষিত তথ্য সক্রিয় রয়েছে</span>
            </div>
            <button 
              type="button" 
              onClick={() => window.location.reload()} 
              className="px-2.5 py-0.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-[10px] font-bold transition cursor-pointer"
            >
              পুনরায় চেষ্টা করুন
            </button>
          </div>
        )}
        <AuthGateScreen
          profile={profile}
          onAdminLoginSuccess={handleAdminLoginSuccess}
          onMemberLoginSuccess={handleMemberLoginSuccess}
          openEmergencyModal={() => setIsEmergencyModalOpen(true)}
        />
        <EmergencyHelplineModal
          isOpen={isEmergencyModalOpen}
          onClose={() => setIsEmergencyModalOpen(false)}
          profile={profile}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col antialiased w-full max-w-full overflow-x-clip">
      {isOffline && (
        <div className="bg-amber-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-between gap-2 shadow-md sticky top-0 z-50 animate-in slide-in-from-top">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-white animate-ping shrink-0" />
            <span>ইন্টারনেট সংযোগ বিচ্ছিন্ন (Offline) — অফলাইন ক্যাশে সংরক্ষিত ডেটা প্রদর্শিত হচ্ছে</span>
          </div>
          <button 
            type="button" 
            onClick={() => window.location.reload()} 
            className="px-2.5 py-0.5 rounded-lg bg-white/20 hover:bg-white/30 text-white text-[10px] font-bold transition cursor-pointer"
          >
            পুনরায় চেষ্টা করুন
          </button>
        </div>
      )}
      <Header
        profile={profile}
        activeScreen={activeScreen}
        setActiveScreen={navigateToScreen}
        isAdmin={isAdmin}
        setIsAdmin={setIsAdmin}
        adminViewMode={adminViewMode}
        onSelectViewMode={handleSelectViewMode}
        loggedInUser={loggedInUser}
        onLogout={handleAdminLogout}
        onMemberLogout={handleMemberLogout}
        openAuthModal={handleOpenAuthModal}
        openEmergencyModal={handleOpenEmergencyModal}
        onBack={handleGoBack}
        unreadNotificationCount={unreadNotifications.length}
        onOpenNotifications={() => setIsNotifDrawerOpen(true)}
        hasWelcomeAudio={Boolean(audioSettings.welcomeAudioEnabled && audioSettings.welcomeAudioUrl)}
        isWelcomeAudioPlaying={isWelcomeAudioPlaying}
        isAudioMutedState={isAudioMutedState}
        onToggleWelcomeAudio={handleToggleWelcomeAudio}
        onToggleAudioMute={handleToggleAudioMute}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-6 overflow-x-clip">
        {activeScreen === 'home' && (
          <HomeScreen
            profile={profile}
            homeSlides={homeSlides}
            aidDonations={aidDonations}
            extraContributions={extraContributions}
            monthlyExpenses={monthlyExpenses}
            organizationRules={organizationRules}
            isAdmin={effectiveIsAdminForScreens}
            onNavigateToAdminTab={(tab) => {
              navigateToScreen('admin', { adminTab: tab });
            }}
          />
        )}

        {activeScreen === 'members' && (
          <MemberListScreen
            members={members}
            onAddMember={handleAddMember}
            isAdmin={effectiveIsAdminForScreens}
            openAdminModal={() => handleOpenAuthModal('login')}
            onBack={handleGoBack}
          />
        )}

        {activeScreen === 'blood' && (
          <BloodDonationScreen
            donors={donors}
            onAddDonor={handleAddDonor}
            onEditDonor={handleEditDonor}
            onDeleteDonor={handleDeleteDonor}
            isAdmin={effectiveIsAdminForScreens}
            onNavigateToAdminTab={(tab) => {
              navigateToScreen('admin', { adminTab: tab });
            }}
            onBack={handleGoBack}
          />
        )}

        {activeScreen === 'fund' && (
          <FundScreen
            fundRecords={funds}
            members={members}
            manualTotalBalance={manualTotalBalance}
            monthlyExpense={monthlyExpense}
            monthlyExpenses={monthlyExpenses}
            extraMoney={extraMoney}
            paymentConfig={paymentConfig}
            profile={profile}
            isAdmin={effectiveIsAdminForScreens}
            onBack={handleGoBack}
          />
        )}

        {activeScreen === 'notices' && (
          <NoticeScreen
            notices={notices}
            onAddNotice={handleAddNotice}
            onDeleteNotice={handleDeleteNotice}
            isAdmin={effectiveIsAdminForScreens}
            onBack={handleGoBack}
          />
        )}

        {activeScreen === 'calendar' && (
          <CalendarScreen
            onBack={handleGoBack}
          />
        )}

        {activeScreen === 'support' && (
          <SupportScreen
            supportMembers={supportMembers}
            onBack={handleGoBack}
          />
        )}

        {activeScreen === 'admin' && isAdmin && (
          <AdminPanelScreen
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
            members={members}
            onAddMember={handleAddMember}
            onEditMember={handleEditMember}
            onDeleteMember={handleDeleteMember}
            donors={donors}
            onAddDonor={handleAddDonor}
            onEditDonor={handleEditDonor}
            onDeleteDonor={handleDeleteDonor}
            funds={funds}
            onAddFundRecord={handleAddFund}
            onEditFundRecord={handleEditFund}
            onDeleteFundRecord={handleDeleteFund}
            onToggleFundStatus={handleToggleFundStatus}
            manualTotalBalance={manualTotalBalance}
            onUpdateManualTotalBalance={handleUpdateManualTotalBalance}
            monthlyExpense={monthlyExpense}
            onUpdateMonthlyExpense={handleUpdateMonthlyExpense}
            monthlyExpenses={monthlyExpenses}
            onAddMonthlyExpense={handleAddMonthlyExpense}
            onEditMonthlyExpense={handleEditMonthlyExpense}
            onDeleteMonthlyExpense={handleDeleteMonthlyExpense}
            extraMoney={extraMoney}
            onUpdateExtraMoney={handleUpdateExtraMoney}
            homeSlides={homeSlides}
            onAddHomeSlide={handleAddHomeSlide}
            onEditHomeSlide={handleEditHomeSlide}
            onDeleteHomeSlide={handleDeleteHomeSlide}
            aidDonations={aidDonations}
            onAddAidDonation={handleAddAidDonation}
            onEditAidDonation={handleEditAidDonation}
            onDeleteAidDonation={handleDeleteAidDonation}
            extraContributions={extraContributions}
            onAddExtraContribution={handleAddExtraContribution}
            onEditExtraContribution={handleEditExtraContribution}
            onDeleteExtraContribution={handleDeleteExtraContribution}
            organizationRules={organizationRules}
            onAddRule={handleAddRule}
            onEditRule={handleEditRule}
            onDeleteRule={handleDeleteRule}
            supportMembers={supportMembers}
            onAddSupportMember={handleAddSupportMember}
            onEditSupportMember={handleEditSupportMember}
            onDeleteSupportMember={handleDeleteSupportMember}
            paymentConfig={paymentConfig}
            onUpdatePaymentConfig={handleUpdatePaymentConfig}
            audioSettings={audioSettings}
            onUpdateAudioSettings={(next) => {
              setAudioSettings(next);
              saveCachedAppAudioSettings(next);
            }}
            initialTab={adminActiveTab}
            onBack={handleGoBack}
            onLogout={handleAdminLogout}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <BottomNav
        activeScreen={activeScreen}
        setActiveScreen={navigateToScreen}
        isAdmin={isAdmin}
        adminViewMode={adminViewMode}
        onSelectViewMode={handleSelectViewMode}
        loggedInUser={loggedInUser}
        openAuthModal={handleOpenAuthModal}
      />

      {/* Complete Secure Login, Registration & Device Tracking System */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={handleCloseAuthModal}
        initialMode={authModalMode}
        onAdminLoginSuccess={handleAdminLoginSuccess}
        onMemberLoginSuccess={handleMemberLoginSuccess}
      />

      {/* Emergency Helpline Modal */}
      <EmergencyHelplineModal
        isOpen={isEmergencyModalOpen}
        onClose={handleCloseEmergencyModal}
        profile={profile}
      />

      {/* Attractive Activity Popup Alert Modal */}
      <ActivityPopupModal
        unreadNotifications={unreadNotifications}
        isOpen={isNotifPopupOpen}
        onView={handleViewNotification}
        onAcknowledge={handleAcknowledgeNotifications}
      />

      {/* Notification Bell & Card Feed Drawer */}
      <NotificationFeedDrawer
        isOpen={isNotifDrawerOpen}
        notifications={activityNotifications}
        lastSeenId={lastSeenNotifId}
        unreadCount={unreadNotifications.length}
        hasNotificationSound={Boolean(audioSettings.notificationSoundEnabled && audioSettings.notificationSoundUrl)}
        onClose={() => setIsNotifDrawerOpen(false)}
        onSelectNotification={handleViewNotification}
        onMarkAllRead={handleAcknowledgeNotifications}
        onRefresh={() => refreshNotificationsAndAudio({ allowPopup: false })}
      />
    </div>
  );
}
