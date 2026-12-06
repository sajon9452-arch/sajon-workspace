import { ActiveScreen, ActivityNotification, ActivityNotificationActionType } from '../types';
import { fetchSupabaseCollection, safeSyncToSupabase, supabase } from './supabaseClient';

export const LAST_SEEN_NOTIFICATION_STORAGE_KEY = 'lastSeenNotificationId';
export const ACTIVITY_NOTIFICATIONS_CACHE_KEY = 'pms_activity_notifications_cache';
export const PMS_ACTIVITY_NOTIFICATION_EVENT = 'pms_activity_notification_event';

/**
 * Optional OneSignal Push Notification Configuration for AppCreator24 Android APK.
 * Fill in your OneSignal App ID and REST API Key (or provide via env) to broadcast
 * push notifications automatically to installed AppCreator24 APK devices.
 */
export const ONESIGNAL_CONFIG = {
  enabled: Boolean((import.meta as any)?.env?.VITE_ONESIGNAL_APP_ID && (import.meta as any)?.env?.VITE_ONESIGNAL_REST_KEY),
  appId: ((import.meta as any)?.env?.VITE_ONESIGNAL_APP_ID as string) || '',
  restApiKey: ((import.meta as any)?.env?.VITE_ONESIGNAL_REST_KEY as string) || '',
  includedSegments: ['Subscribed Users']
};

/**
 * Sends an optional OneSignal push notification when ONESIGNAL_CONFIG is configured.
 * Silently skips if not configured so normal app operation is never blocked.
 */
export async function triggerOneSignalPush(notification: ActivityNotification): Promise<boolean> {
  if (!ONESIGNAL_CONFIG.enabled || !ONESIGNAL_CONFIG.appId || !ONESIGNAL_CONFIG.restApiKey) {
    return false;
  }

  try {
    const res = await fetch('https://onesignal.com/api/v1/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        Authorization: `Basic ${ONESIGNAL_CONFIG.restApiKey}`
      },
      body: JSON.stringify({
        app_id: ONESIGNAL_CONFIG.appId,
        included_segments: ONESIGNAL_CONFIG.includedSegments,
        headings: { en: notification.title, bn: notification.title },
        contents: { en: notification.message, bn: notification.message },
        data: {
          notificationId: notification.id,
          sectionKey: notification.sectionKey,
          targetScreen: notification.targetScreen || 'home',
          actionType: notification.actionType
        }
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Strict exclusion check: NEVER log or display any "বকেয়া" (dues / unpaid dues) notifications.
 */
export function isDueRelatedNotification(item: Partial<ActivityNotification> | null | undefined): boolean {
  if (!item) return true;
  const combined = `${item.title || ''} ${item.message || ''} ${item.referenceId || ''}`.toLowerCase();
  if (!combined.trim()) return true;

  // Exclude explicit due keywords in Bengali or English (unless it's a paid confirmation)
  const isPaidConfirmation =
    item.actionType === 'payment' ||
    combined.includes('পরিশোধ') ||
    combined.includes('paid');

  if (!isPaidConfirmation) {
    if (
      combined.includes('বকেয়া') ||
      combined.includes('বকেয়া') ||
      combined.includes('unpaid due') ||
      /\bdue\b/i.test(combined)
    ) {
      return true;
    }
  }
  return false;
}

export function getLastSeenNotificationId(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(LAST_SEEN_NOTIFICATION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setLastSeenNotificationId(id: string | null): void {
  try {
    if (typeof window === 'undefined') return;
    if (!id) {
      localStorage.removeItem(LAST_SEEN_NOTIFICATION_STORAGE_KEY);
    } else {
      localStorage.setItem(LAST_SEEN_NOTIFICATION_STORAGE_KEY, id);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadCachedActivityNotifications(): ActivityNotification[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem(ACTIVITY_NOTIFICATIONS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((n): n is ActivityNotification => Boolean(n && n.id && !isDueRelatedNotification(n)))
      .sort((a, b) => new Date(b.createdAt || b.created_at || 0).getTime() - new Date(a.createdAt || a.created_at || 0).getTime());
  } catch {
    return [];
  }
}

export function saveCachedActivityNotifications(list: ActivityNotification[]): void {
  try {
    if (typeof window === 'undefined') return;
    const clean = list
      .filter(n => n && n.id && !isDueRelatedNotification(n))
      .sort((a, b) => new Date(b.createdAt || b.created_at || 0).getTime() - new Date(a.createdAt || a.created_at || 0).getTime())
      .slice(0, 120);
    localStorage.setItem(ACTIVITY_NOTIFICATIONS_CACHE_KEY, JSON.stringify(clean));
  } catch {
    // ignore
  }
}

function normalizeNotificationRecord(raw: any): ActivityNotification {
  const createdAt = raw.createdAt || raw.created_at || new Date().toISOString();
  return {
    id: raw.id,
    title: raw.title || 'নতুন আপডেট',
    message: raw.message || '',
    actionType: (raw.actionType || raw.action_type || 'update') as ActivityNotificationActionType,
    sectionKey: raw.sectionKey || raw.section_key || 'home',
    targetScreen: (raw.targetScreen || raw.target_screen || raw.sectionKey || raw.section_key || 'home') as ActiveScreen,
    actorName: raw.actorName || raw.actor_name || 'অ্যাডমিন',
    referenceId: raw.referenceId || raw.reference_id,
    createdAt
  };
}

/**
 * Fetches all recent non-due activity notifications from Supabase, newest first.
 */
export async function fetchActivityNotifications(): Promise<ActivityNotification[]> {
  try {
    // Direct ordered query first
    const { data, error } = await supabase
      .from('activity_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (!error && Array.isArray(data)) {
      const normalized = data
        .map(item => normalizeNotificationRecord(item?.data && typeof item.data === 'object' ? { ...item.data, ...item } : item))
        .filter(n => n.id && !isDueRelatedNotification(n))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      saveCachedActivityNotifications(normalized);
      return normalized;
    }

    // Fallback via universal collection fetcher (includes app_collections)
    const fallbackList = await fetchSupabaseCollection<any>('activityNotifications');
    if (Array.isArray(fallbackList)) {
      const normalized = fallbackList
        .map(normalizeNotificationRecord)
        .filter(n => n.id && !isDueRelatedNotification(n))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      saveCachedActivityNotifications(normalized);
      return normalized;
    }
  } catch {
    // Offline fallback
  }

  return loadCachedActivityNotifications();
}

/**
 * Logs an activity notification to Supabase `activity_notifications` (excluding dues).
 */
export async function logActivityNotification(input: {
  id?: string;
  title: string;
  message: string;
  actionType: ActivityNotificationActionType;
  sectionKey: ActiveScreen | string;
  targetScreen?: ActiveScreen;
  actorName?: string;
  referenceId?: string;
}): Promise<ActivityNotification | null> {
  const nowIso = new Date().toISOString();
  const id = input.id || `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

  const record: ActivityNotification = {
    id,
    title: input.title,
    message: input.message,
    actionType: input.actionType,
    action_type: input.actionType,
    sectionKey: input.sectionKey,
    section_key: input.sectionKey,
    targetScreen: input.targetScreen || (input.sectionKey as ActiveScreen) || 'home',
    target_screen: input.targetScreen || (input.sectionKey as ActiveScreen) || 'home',
    actorName: input.actorName || 'অ্যাডমিন',
    actor_name: input.actorName || 'অ্যাডমিন',
    referenceId: input.referenceId,
    reference_id: input.referenceId,
    createdAt: nowIso,
    created_at: nowIso
  };

  // Strict rule: never log due-related notifications
  if (isDueRelatedNotification(record)) {
    return null;
  }

  const cached = loadCachedActivityNotifications();
  const merged = [record, ...cached.filter(c => c.id !== record.id)];
  saveCachedActivityNotifications(merged);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PMS_ACTIVITY_NOTIFICATION_EVENT, { detail: { notification: record, isLocalCreated: true } }));
  }

  // Non-blocking save to Supabase + optional OneSignal push
  safeSyncToSupabase('activityNotifications', record).catch(() => {});
  triggerOneSignalPush(record).catch(() => {});

  return record;
}

/**
 * Computes unread notifications newer than `lastSeenNotificationId`.
 */
export function computeUnreadNotifications(
  notifications: ActivityNotification[],
  lastSeenId: string | null
): ActivityNotification[] {
  if (!Array.isArray(notifications) || notifications.length === 0) return [];
  const valid = notifications.filter(n => n && n.id && !isDueRelatedNotification(n));
  if (valid.length === 0) return [];

  if (!lastSeenId) {
    // First visit on this device: return latest up to 5 recent notifications as unread
    return valid.slice(0, 5);
  }

  const lastSeenIndex = valid.findIndex(n => n.id === lastSeenId);
  if (lastSeenIndex === -1) {
    // lastSeenId was pruned or older; treat recent notifications newer than cached item or top 3 as unread
    return valid.slice(0, 3);
  }

  if (lastSeenIndex === 0) {
    return [];
  }

  return valid.slice(0, lastSeenIndex);
}
