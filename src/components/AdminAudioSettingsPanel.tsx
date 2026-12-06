import React, { useState, useRef } from 'react';
import {
  Volume2,
  VolumeX,
  Upload,
  Music,
  BellRing,
  CheckCircle2,
  AlertCircle,
  Play,
  Pause,
  Trash2,
  RefreshCw,
  ShieldCheck,
  Loader2,
  Database
} from 'lucide-react';
import { AppAudioSettings } from '../types';
import {
  fetchAppAudioSettings,
  saveAppAudioSettings,
  uploadAudioFileToSupabaseStorage
} from '../utils/audioSettings';
import { logActivityNotification } from '../utils/activityNotifications';

interface AdminAudioSettingsPanelProps {
  audioSettings: AppAudioSettings;
  onUpdateAudioSettings: (next: AppAudioSettings) => void;
  onOpenSqlModal?: () => void;
}

export const AdminAudioSettingsPanel: React.FC<AdminAudioSettingsPanelProps> = ({
  audioSettings,
  onUpdateAudioSettings,
  onOpenSqlModal
}) => {
  const [isUploadingWelcome, setIsUploadingWelcome] = useState(false);
  const [isUploadingNotif, setIsUploadingNotif] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [previewPlayingKind, setPreviewPlayingKind] = useState<'welcome' | 'notification' | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const welcomeInputRef = useRef<HTMLInputElement | null>(null);
  const notifInputRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (msg: string) => {
    setErrorMsg(null);
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 4500);
  };

  const showError = (msg: string) => {
    setFeedbackMsg(null);
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(null), 6000);
  };

  const handleStopPreview = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
      previewAudioRef.current = null;
    }
    setPreviewPlayingKind(null);
  };

  const handleTogglePreview = (kind: 'welcome' | 'notification', url: string) => {
    if (!url) return;
    if (previewPlayingKind === kind) {
      handleStopPreview();
      return;
    }
    handleStopPreview();
    try {
      const audio = new Audio(url);
      previewAudioRef.current = audio;
      setPreviewPlayingKind(kind);
      audio.onended = () => setPreviewPlayingKind(null);
      audio.onerror = () => {
        setPreviewPlayingKind(null);
        showError('অডিও প্রিভিউ চালু করতে সমস্যা হয়েছে। ফাইলটি পুনরায় আপলোড করুন।');
      };
      audio.play().catch(() => {
        setPreviewPlayingKind(null);
      });
    } catch {
      setPreviewPlayingKind(null);
    }
  };

  const handleRefreshFromCloud = async () => {
    setIsRefreshing(true);
    try {
      const fresh = await fetchAppAudioSettings();
      onUpdateAudioSettings(fresh);
      showNotice('Supabase ক্লাউড থেকে অডিও সেটিংস রিফ্রেশ করা হয়েছে');
    } catch {
      showError('ক্লাউড থেকে অডিও সেটিংস আনা যায়নি');
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleWelcomeFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    handleStopPreview();
    setIsUploadingWelcome(true);
    setErrorMsg(null);

    const res = await uploadAudioFileToSupabaseStorage(file, 'welcome', audioSettings);
    setIsUploadingWelcome(false);

    if (!res.success || !res.updatedSettings) {
      showError(res.error || 'স্বাগতম অডিও আপলোড ব্যর্থ হয়েছে');
      return;
    }

    onUpdateAudioSettings(res.updatedSettings);
    showNotice(`স্বাগতম অডিও "${file.name}" সফলভাবে Supabase Storage এ আপলোড ও সংরক্ষণ হয়েছে!`);
    await logActivityNotification({
      title: 'নতুন স্বাগতম অডিও যুক্ত হয়েছে',
      message: `অ্যাডমিন অ্যাপ প্রবেশের জন্য নতুন স্বাগতম অডিও "${file.name}" আপডেট করেছেন।`,
      actionType: 'update',
      sectionKey: 'home',
      targetScreen: 'home',
      actorName: 'অ্যাডমিন',
      referenceId: `welcome-audio-${res.updatedSettings.audioUpdatedAt}`
    });
  };

  const handleNotifFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    handleStopPreview();
    setIsUploadingNotif(true);
    setErrorMsg(null);

    const res = await uploadAudioFileToSupabaseStorage(file, 'notification', audioSettings);
    setIsUploadingNotif(false);

    if (!res.success || !res.updatedSettings) {
      showError(res.error || 'নোটিফিকেশন সাউন্ড আপলোড ব্যর্থ হয়েছে');
      return;
    }

    onUpdateAudioSettings(res.updatedSettings);
    showNotice(`নোটিফিকেশন সাউন্ড "${file.name}" সফলভাবে আপলোড ও সক্রিয় হয়েছে!`);
    await logActivityNotification({
      title: 'নতুন নোটিফিকেশন সাউন্ড সেট হয়েছে',
      message: `অ্যাডমিন নোটিফিকেশন অডিও সাউন্ড ("${file.name}") আপডেট করেছেন।`,
      actionType: 'update',
      sectionKey: 'home',
      targetScreen: 'home',
      actorName: 'অ্যাডমিন',
      referenceId: `notif-sound-${res.updatedSettings.soundUpdatedAt}`
    });
  };

  const handleToggleWelcomeEnabled = async () => {
    const nextEnabled = !audioSettings.welcomeAudioEnabled;
    const updated: AppAudioSettings = {
      ...audioSettings,
      welcomeAudioEnabled: nextEnabled,
      audioUpdatedAt: nextEnabled ? new Date().toISOString() : audioSettings.audioUpdatedAt
    };
    onUpdateAudioSettings(updated);
    await saveAppAudioSettings(updated);
    showNotice(`স্বাগতম অডিও এখন ${nextEnabled ? 'চালু (ON)' : 'বন্ধ (OFF)'} করা হয়েছে`);
    await logActivityNotification({
      title: 'স্বাগতম অডিও সেটিংস পরিবর্তন',
      message: `অ্যাপের স্বাগতম অডিও সিস্টেম ${nextEnabled ? 'চালু (ON)' : 'বন্ধ (OFF)'} করা হয়েছে।`,
      actionType: 'update',
      sectionKey: 'home',
      targetScreen: 'home',
      actorName: 'অ্যাডমিন'
    });
  };

  const handleToggleNotifEnabled = async () => {
    const nextEnabled = !audioSettings.notificationSoundEnabled;
    const updated: AppAudioSettings = {
      ...audioSettings,
      notificationSoundEnabled: nextEnabled,
      soundUpdatedAt: nextEnabled ? new Date().toISOString() : audioSettings.soundUpdatedAt
    };
    onUpdateAudioSettings(updated);
    await saveAppAudioSettings(updated);
    showNotice(`নোটিফিকেশন সাউন্ড এখন ${nextEnabled ? 'চালু (ON)' : 'বন্ধ (OFF)'} করা হয়েছে`);
    await logActivityNotification({
      title: 'নোটিফিকেশন সাউন্ড সেটিংস পরিবর্তন',
      message: `নোটিফিকেশন সাউন্ড ("সংগঠন এসএমএস") ${nextEnabled ? 'চালু (ON)' : 'বন্ধ (OFF)'} করা হয়েছে।`,
      actionType: 'update',
      sectionKey: 'home',
      targetScreen: 'home',
      actorName: 'অ্যাডমিন'
    });
  };

  const handleRemoveAudio = async (kind: 'welcome' | 'notification') => {
    handleStopPreview();
    const updated: AppAudioSettings =
      kind === 'welcome'
        ? {
            ...audioSettings,
            welcomeAudioUrl: '',
            welcomeAudioEnabled: false,
            welcomeAudioName: '',
            audioUpdatedAt: new Date().toISOString()
          }
        : {
            ...audioSettings,
            notificationSoundUrl: '',
            notificationSoundEnabled: false,
            notificationSoundName: '',
            soundUpdatedAt: new Date().toISOString()
          };
    onUpdateAudioSettings(updated);
    await saveAppAudioSettings(updated);
    showNotice(kind === 'welcome' ? 'স্বাগতম অডিও অপসারণ করা হয়েছে' : 'নোটিফিকেশন সাউন্ড অপসারণ করা হয়েছে');
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shrink-0 shadow-md">
            <Volume2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2 flex-wrap">
              <span>স্বাগতম অডিও ও নোটিফিকেশন সাউন্ড নিয়ন্ত্রণ</span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                ডাইরেক্ট ফাইল আপলোড
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              কোনো ম্যানুয়াল লিংক ছাড়াই আপনার ফোন বা ডিভাইস থেকে সরাসরি MP3, WAV, M4A বা OGG ফাইল আপলোড করুন (Supabase Storage)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onOpenSqlModal && (
            <button
              type="button"
              onClick={onOpenSqlModal}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>SQL ও Storage সেটআপ</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleRefreshFromCloud}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>রিফ্রেশ</span>
          </button>
        </div>
      </div>

      {/* Feedback Alerts */}
      {feedbackMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2 shadow-2xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-bold flex items-center gap-2 shadow-2xs">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Two Upload Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 1: Welcome Audio */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <Music className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-black text-slate-900">
                  ১. স্বাগতম অডিও (Welcome Audio)
                </h4>
                <p className="text-[11px] text-slate-500">
                  অ্যাপে প্রবেশ করার সাথে সাথে সদস্যরা এই অডিওটি শুনতে পাবেন
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleWelcomeEnabled}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer border shrink-0 ${
                audioSettings.welcomeAudioEnabled
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                  : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
              }`}
            >
              {audioSettings.welcomeAudioEnabled ? 'চালু (ON)' : 'বন্ধ (OFF)'}
            </button>
          </div>

          {/* Current File Info & Preview */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            {audioSettings.welcomeAudioUrl ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase block">
                      বর্তমান সংরক্ষিত অডিও:
                    </span>
                    <p className="text-xs font-black text-slate-900 truncate">
                      {audioSettings.welcomeAudioName || 'welcome-audio.mp3'}
                    </p>
                    {audioSettings.audioUpdatedAt && (
                      <span className="text-[10px] text-slate-400 font-medium">
                        আপডেট: {new Date(audioSettings.audioUpdatedAt).toLocaleString('bn-BD')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleTogglePreview('welcome', audioSettings.welcomeAudioUrl)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer"
                    >
                      {previewPlayingKind === 'welcome' ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>থামান</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>শুনুন</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveAudio('welcome')}
                      className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 transition cursor-pointer"
                      title="অডিও মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <audio controls src={audioSettings.welcomeAudioUrl} className="w-full h-9" />
              </>
            ) : (
              <div className="text-center py-3 space-y-1">
                <VolumeX className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-500">এখনো কোনো স্বাগতম অডিও আপলোড করা হয়নি</p>
              </div>
            )}
          </div>

          {/* Direct File Picker Button */}
          <div>
            <input
              ref={welcomeInputRef}
              type="file"
              accept=".mp3,.wav,.m4a,.ogg,audio/*"
              onChange={handleWelcomeFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => welcomeInputRef.current?.click()}
              disabled={isUploadingWelcome}
              className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white text-xs sm:text-sm font-black shadow-md transition cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2 active:scale-[0.99]"
            >
              {isUploadingWelcome ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Supabase Storage এ আপলোড হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>
                    {audioSettings.welcomeAudioUrl
                      ? 'নতুন স্বাগতম অডিও পরিবর্তন / আপলোড করুন'
                      : 'ফোন থেকে স্বাগতম অডিও আপলোড করুন'}
                  </span>
                </>
              )}
            </button>
            <p className="text-[10px] text-slate-400 mt-1.5 text-center font-medium">
              সমর্থিত ফরম্যাট: MP3, WAV, M4A, OGG (সর্বোচ্চ ১৫ মেগাবাইট)
            </p>
          </div>
        </div>

        {/* Card 2: Notification Sound ("সংগঠন এসএমএস") */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-black text-slate-900">
                  ২. নোটিফিকেশন সাউন্ড (সংগঠন এসএমএস)
                </h4>
                <p className="text-[11px] text-slate-500">
                  নতুন নোটিফিকেশন বা পপআপ এলার্ট আসলে স্বয়ংক্রিয়ভাবে এই সাউন্ড বাজবে
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleToggleNotifEnabled}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer border shrink-0 ${
                audioSettings.notificationSoundEnabled
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                  : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
              }`}
            >
              {audioSettings.notificationSoundEnabled ? 'চালু (ON)' : 'বন্ধ (OFF)'}
            </button>
          </div>

          {/* Current File Info & Preview */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            {audioSettings.notificationSoundUrl ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-amber-700 uppercase block">
                      বর্তমান সংরক্ষিত সাউন্ড:
                    </span>
                    <p className="text-xs font-black text-slate-900 truncate">
                      {audioSettings.notificationSoundName || 'notification-sound.mp3'}
                    </p>
                    {audioSettings.soundUpdatedAt && (
                      <span className="text-[10px] text-slate-400 font-medium">
                        আপডেট: {new Date(audioSettings.soundUpdatedAt).toLocaleString('bn-BD')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleTogglePreview('notification', audioSettings.notificationSoundUrl)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition cursor-pointer"
                    >
                      {previewPlayingKind === 'notification' ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>থামান</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>শুনুন</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveAudio('notification')}
                      className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 transition cursor-pointer"
                      title="সাউন্ড মুছুন"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <audio controls src={audioSettings.notificationSoundUrl} className="w-full h-9" />
              </>
            ) : (
              <div className="text-center py-3 space-y-1">
                <BellRing className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-500">এখনো কোনো নোটিফিকেশন সাউন্ড আপলোড করা হয়নি</p>
              </div>
            )}
          </div>

          {/* Direct File Picker Button */}
          <div>
            <input
              ref={notifInputRef}
              type="file"
              accept=".mp3,.wav,.m4a,.ogg,audio/*"
              onChange={handleNotifFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => notifInputRef.current?.click()}
              disabled={isUploadingNotif}
              className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white text-xs sm:text-sm font-black shadow-md transition cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2 active:scale-[0.99]"
            >
              {isUploadingNotif ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Supabase Storage এ আপলোড হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>
                    {audioSettings.notificationSoundUrl
                      ? 'নতুন নোটিফিকেশন সাউন্ড পরিবর্তন / আপলোড করুন'
                      : 'ফোন থেকে "সংগঠন এসএমএস" সাউন্ড আপলোড করুন'}
                  </span>
                </>
              )}
            </button>
            <p className="text-[10px] text-slate-400 mt-1.5 text-center font-medium">
              সমর্থিত ফরম্যাট: MP3, WAV, M4A, OGG (সর্বোচ্চ ১৫ মেগাবাইট)
            </p>
          </div>
        </div>
      </div>

      {/* Info Box */}
      <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-emerald-950 text-xs flex items-start gap-2.5">
        <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">অ্যান্ড্রয়েড ওয়েবভিউ (AppCreator24) ও ব্রাউজার অটোপ্লে সাপোর্ট:</p>
          <p className="text-emerald-800 leading-relaxed">
            অ্যাপে প্রবেশ করলে স্বাগতম অডিও স্বয়ংক্রিয়ভাবে চালু হবে এবং নতুন কোনো আপডেট বা চাঁদা পরিশোধের নোটিফিকেশন এলে নোটিফিকেশন সাউন্ড বাজবে। কোনো ফোনে অটোপ্লে ব্লক থাকলে ব্যবহারকারীর প্রথম স্পর্শের সাথে সাথেই অডিও চালু হয়ে যাবে এবং হেডারে প্লে/পজ/মিউট কন্ট্রোল থাকবে।
          </p>
        </div>
      </div>
    </div>
  );
};
