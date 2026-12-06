import { AppAudioSettings } from '../types';
import { fetchSupabaseCollection, safeSyncToSupabase, supabase } from './supabaseClient';

export const GLOBAL_AUDIO_SETTINGS_ID = 'global_audio_settings';
export const AUDIO_STORAGE_BUCKET = 'app-audio';
export const APP_AUDIO_SETTINGS_CACHE_KEY = 'pms_app_audio_settings_cache';
export const WELCOME_PLAYED_SESSION_KEY = 'pms_welcome_audio_played_version';
export const AUDIO_MUTED_STORAGE_KEY = 'pms_app_audio_muted';
export const PMS_AUDIO_STATE_EVENT = 'pms_audio_playback_state_change';

export const DEFAULT_APP_AUDIO_SETTINGS: AppAudioSettings = {
  id: GLOBAL_AUDIO_SETTINGS_ID,
  welcomeAudioUrl: '',
  welcomeAudioEnabled: false,
  audioUpdatedAt: '',
  welcomeAudioName: '',
  notificationSoundUrl: '',
  notificationSoundEnabled: false,
  soundUpdatedAt: '',
  notificationSoundName: '',
  updatedAt: ''
};

function normalizeAudioSettings(raw: any): AppAudioSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_APP_AUDIO_SETTINGS };
  return {
    id: raw.id || GLOBAL_AUDIO_SETTINGS_ID,
    welcomeAudioUrl: raw.welcomeAudioUrl ?? raw.welcome_audio_url ?? '',
    welcomeAudioEnabled: Boolean(raw.welcomeAudioEnabled ?? raw.welcome_audio_enabled ?? false),
    audioUpdatedAt: raw.audioUpdatedAt ?? raw.audio_updated_at ?? '',
    welcomeAudioName: raw.welcomeAudioName ?? raw.welcome_audio_name ?? '',
    notificationSoundUrl: raw.notificationSoundUrl ?? raw.notification_sound_url ?? '',
    notificationSoundEnabled: Boolean(raw.notificationSoundEnabled ?? raw.notification_sound_enabled ?? false),
    soundUpdatedAt: raw.soundUpdatedAt ?? raw.sound_updated_at ?? '',
    notificationSoundName: raw.notificationSoundName ?? raw.notification_sound_name ?? '',
    updatedAt: raw.updatedAt ?? raw.updated_at ?? ''
  };
}

export function loadCachedAppAudioSettings(): AppAudioSettings {
  try {
    if (typeof window === 'undefined') return { ...DEFAULT_APP_AUDIO_SETTINGS };
    const raw = localStorage.getItem(APP_AUDIO_SETTINGS_CACHE_KEY);
    if (!raw) return { ...DEFAULT_APP_AUDIO_SETTINGS };
    return normalizeAudioSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_APP_AUDIO_SETTINGS };
  }
}

export function saveCachedAppAudioSettings(settings: AppAudioSettings): void {
  try {
    if (typeof window === 'undefined') return;
    localStorage.setItem(APP_AUDIO_SETTINGS_CACHE_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export async function fetchAppAudioSettings(): Promise<AppAudioSettings> {
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('*')
      .eq('id', GLOBAL_AUDIO_SETTINGS_ID)
      .single();

    if (!error && data) {
      const merged = data?.data && typeof data.data === 'object' ? { ...data.data, ...data } : data;
      const normalized = normalizeAudioSettings(merged);
      saveCachedAppAudioSettings(normalized);
      return normalized;
    }

    const list = await fetchSupabaseCollection<any>('appSettings');
    if (Array.isArray(list) && list.length > 0) {
      const normalized = normalizeAudioSettings(list[0]);
      saveCachedAppAudioSettings(normalized);
      return normalized;
    }
  } catch {
    // fallback to local cache
  }
  return loadCachedAppAudioSettings();
}

export async function saveAppAudioSettings(next: AppAudioSettings): Promise<boolean> {
  const normalized: AppAudioSettings = {
    ...next,
    id: GLOBAL_AUDIO_SETTINGS_ID,
    updatedAt: new Date().toISOString()
  };
  saveCachedAppAudioSettings(normalized);
  const ok = await safeSyncToSupabase('appSettings', normalized);
  return ok;
}

const ALLOWED_AUDIO_EXTENSIONS = ['mp3', 'wav', 'm4a', 'ogg'];

export function validateAudioFile(file: File): { valid: boolean; error?: string } {
  if (!file) return { valid: false, error: 'অনুগ্রহ করে একটি অডিও ফাইল নির্বাচন করুন' };

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const isAllowedExt = ALLOWED_AUDIO_EXTENSIONS.includes(ext);
  const isAllowedMime = file.type.startsWith('audio/') || file.type === 'video/mp4';

  if (!isAllowedExt && !isAllowedMime) {
    return {
      valid: false,
      error: 'শুধুমাত্র MP3, WAV, M4A বা OGG অডিও ফাইল আপলোড করা যাবে'
    };
  }

  // Max 15 MB audio file
  if (file.size > 15 * 1024 * 1024) {
    return {
      valid: false,
      error: 'অডিও ফাইলের সাইজ সর্বোচ্চ ১৫ মেগাবাইট হতে পারবে'
    };
  }

  return { valid: true };
}

/**
 * Directly uploads an audio file from the admin's phone/device to Supabase Storage
 * (no manual URL input needed) and saves its public URL + timestamp in `app_settings`.
 */
export async function uploadAudioFileToSupabaseStorage(
  file: File,
  kind: 'welcome' | 'notification',
  currentSettings: AppAudioSettings
): Promise<{
  success: boolean;
  publicUrl?: string;
  updatedSettings?: AppAudioSettings;
  error?: string;
}> {
  const validation = validateAudioFile(file);
  if (!validation.valid) {
    return { success: false, error: validation.error };
  }

  const ext = (file.name.split('.').pop() || 'mp3').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp3';
  const timestamp = Date.now();
  const filePath = `${kind}/${kind}_audio_${timestamp}.${ext}`;

  try {
    const { error: uploadError } = await supabase.storage
      .from(AUDIO_STORAGE_BUCKET)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
        contentType: file.type || 'audio/mpeg'
      });

    if (uploadError) {
      const msg = (uploadError.message || '').toLowerCase();
      if (msg.includes('bucket') && msg.includes('not found')) {
        return {
          success: false,
          error: 'Supabase Storage বাকেট "app-audio" তৈরি নেই। অনুগ্রহ করে অ্যাডমিন প্যানেলের "পিন ও ক্লাউড -> Supabase SQL স্ক্রিপ্ট" একবার রান করুন।'
        };
      }
      return {
        success: false,
        error: `অডিও আপলোড ব্যর্থ হয়েছে: ${uploadError.message}`
      };
    }

    const { data: urlData } = supabase.storage.from(AUDIO_STORAGE_BUCKET).getPublicUrl(filePath);
    const cleanPublicUrl = urlData?.publicUrl ? `${urlData.publicUrl}?v=${timestamp}` : '';

    if (!cleanPublicUrl) {
      return { success: false, error: 'অডিওর পাবলিক লিংক তৈরি করা যায়নি' };
    }

    const nowIso = new Date().toISOString();
    const updatedSettings: AppAudioSettings =
      kind === 'welcome'
        ? {
            ...currentSettings,
            welcomeAudioUrl: cleanPublicUrl,
            welcomeAudioEnabled: true,
            audioUpdatedAt: nowIso,
            welcomeAudioName: file.name,
            updatedAt: nowIso
          }
        : {
            ...currentSettings,
            notificationSoundUrl: cleanPublicUrl,
            notificationSoundEnabled: true,
            soundUpdatedAt: nowIso,
            notificationSoundName: file.name,
            updatedAt: nowIso
          };

    await saveAppAudioSettings(updatedSettings);

    return {
      success: true,
      publicUrl: cleanPublicUrl,
      updatedSettings
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'অডিও ফাইল আপলোড করতে সমস্যা হয়েছে'
    };
  }
}

// ============================================================================
// WebView-Safe Global Audio Playback Controller (Welcome & Notification Sound)
// ============================================================================

let welcomeAudioEl: HTMLAudioElement | null = null;
let notificationAudioEl: HTMLAudioElement | null = null;
let isWelcomePlayingState = false;
let pendingWelcomeSettings: AppAudioSettings | null = null;
let pendingNotifSettings: AppAudioSettings | null = null;
let interactionListenerAttached = false;

function emitAudioStateChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(PMS_AUDIO_STATE_EVENT, {
        detail: {
          isWelcomePlaying: isWelcomePlayingState,
          isMuted: isAudioMuted()
        }
      })
    );
  }
}

export function isAudioMuted(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(AUDIO_MUTED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAudioMuted(muted: boolean): void {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(AUDIO_MUTED_STORAGE_KEY, muted ? 'true' : 'false');
    }
    if (muted) {
      stopWelcomeAudio();
      stopNotificationSound();
    }
    emitAudioStateChange();
  } catch {
    // ignore
  }
}

export function getIsWelcomeAudioPlaying(): boolean {
  return isWelcomePlayingState;
}

export function stopWelcomeAudio(): void {
  if (welcomeAudioEl) {
    try {
      welcomeAudioEl.pause();
      welcomeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
  }
  isWelcomePlayingState = false;
  emitAudioStateChange();
}

export function stopNotificationSound(): void {
  if (notificationAudioEl) {
    try {
      notificationAudioEl.pause();
      notificationAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
  }
}

function attachFirstInteractionFallback() {
  if (interactionListenerAttached || typeof window === 'undefined') return;
  interactionListenerAttached = true;

  const handleFirstInteraction = () => {
    const welcomeToPlay = pendingWelcomeSettings;
    const notifToPlay = pendingNotifSettings;
    pendingWelcomeSettings = null;
    pendingNotifSettings = null;
    interactionListenerAttached = false;

    window.removeEventListener('pointerdown', handleFirstInteraction, true);
    window.removeEventListener('touchstart', handleFirstInteraction, true);
    window.removeEventListener('click', handleFirstInteraction, true);
    window.removeEventListener('keydown', handleFirstInteraction, true);

    if (notifToPlay) {
      playNotificationSound(notifToPlay, { fromGesture: true });
    }
    if (welcomeToPlay) {
      playWelcomeAudioIfNeeded(welcomeToPlay, { fromGesture: true });
    }
  };

  window.addEventListener('pointerdown', handleFirstInteraction, true);
  window.addEventListener('touchstart', handleFirstInteraction, true);
  window.addEventListener('click', handleFirstInteraction, true);
  window.addEventListener('keydown', handleFirstInteraction, true);
}

/**
 * Plays Welcome Audio once per session keyed by `audio_updated_at`.
 * Includes first-tap Android WebView autoplay fallback.
 */
export async function playWelcomeAudioIfNeeded(
  settings: AppAudioSettings,
  options?: { force?: boolean; fromGesture?: boolean }
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!settings.welcomeAudioEnabled || !settings.welcomeAudioUrl) return false;
  if (isAudioMuted() && !options?.force) return false;

  const versionKey = settings.audioUpdatedAt || settings.welcomeAudioUrl;
  if (!options?.force) {
    try {
      const alreadyPlayedVersion = sessionStorage.getItem(WELCOME_PLAYED_SESSION_KEY);
      if (alreadyPlayedVersion === versionKey) {
        return false;
      }
    } catch {
      // ignore sessionStorage restrictions
    }
  }

  try {
    if (!welcomeAudioEl || welcomeAudioEl.src !== settings.welcomeAudioUrl) {
      if (welcomeAudioEl) {
        welcomeAudioEl.pause();
      }
      welcomeAudioEl = new Audio(settings.welcomeAudioUrl);
      welcomeAudioEl.preload = 'auto';
      welcomeAudioEl.onended = () => {
        isWelcomePlayingState = false;
        emitAudioStateChange();
      };
      welcomeAudioEl.onpause = () => {
        isWelcomePlayingState = false;
        emitAudioStateChange();
      };
      welcomeAudioEl.onplay = () => {
        isWelcomePlayingState = true;
        emitAudioStateChange();
      };
    }

    welcomeAudioEl.currentTime = 0;
    await welcomeAudioEl.play();
    isWelcomePlayingState = true;
    try {
      sessionStorage.setItem(WELCOME_PLAYED_SESSION_KEY, versionKey);
    } catch {
      // ignore
    }
    emitAudioStateChange();
    return true;
  } catch {
    // Autoplay blocked in Android WebView / browser before user gesture: queue for first tap
    if (!options?.fromGesture) {
      pendingWelcomeSettings = settings;
      attachFirstInteractionFallback();
    }
    isWelcomePlayingState = false;
    emitAudioStateChange();
    return false;
  }
}

export async function toggleWelcomeAudioPlayback(settings: AppAudioSettings): Promise<void> {
  if (isWelcomePlayingState && welcomeAudioEl) {
    welcomeAudioEl.pause();
    isWelcomePlayingState = false;
    emitAudioStateChange();
    return;
  }
  if (isAudioMuted()) {
    setAudioMuted(false);
  }
  await playWelcomeAudioIfNeeded(settings, { force: true, fromGesture: true });
}

/**
 * Plays custom Notification Sound (e.g., "সংগঠন এসএমএস") when a notification/popup arrives.
 * Includes first-tap fallback if WebView blocks autoplay before user interaction.
 */
export async function playNotificationSound(
  settings: AppAudioSettings,
  options?: { force?: boolean; fromGesture?: boolean }
): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!settings.notificationSoundEnabled || !settings.notificationSoundUrl) return false;
  if (isAudioMuted() && !options?.force) return false;

  try {
    if (!notificationAudioEl || notificationAudioEl.src !== settings.notificationSoundUrl) {
      notificationAudioEl = new Audio(settings.notificationSoundUrl);
      notificationAudioEl.preload = 'auto';
    }
    notificationAudioEl.currentTime = 0;
    await notificationAudioEl.play();
    return true;
  } catch {
    if (!options?.fromGesture) {
      pendingNotifSettings = settings;
      attachFirstInteractionFallback();
    }
    return false;
  }
}
