import React from 'react';
import {
  Bell,
  CheckCircle2,
  PlusCircle,
  Edit,
  Trash2,
  Sparkles,
  ExternalLink,
  X,
  Clock,
  Check,
  Volume2
} from 'lucide-react';
import { ActiveScreen, ActivityNotification, ActivityNotificationActionType } from '../types';
import { toBengaliNumber } from '../utils/helpers';

function getActionMeta(actionType: ActivityNotificationActionType) {
  switch (actionType) {
    case 'payment':
      return {
        label: 'চাঁদা পরিশোধ',
        badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
        iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white',
        headerGradient: 'from-emerald-800 via-teal-800 to-emerald-950',
        Icon: CheckCircle2
      };
    case 'add':
      return {
        label: 'নতুন যুক্ত',
        badgeClass: 'bg-sky-100 text-sky-900 border-sky-300',
        iconBg: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white',
        headerGradient: 'from-emerald-900 via-teal-800 to-slate-900',
        Icon: PlusCircle
      };
    case 'edit':
      return {
        label: 'তথ্য সংশোধন',
        badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
        iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white',
        headerGradient: 'from-emerald-900 via-slate-800 to-teal-900',
        Icon: Edit
      };
    case 'delete':
      return {
        label: 'অপসারণ',
        badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
        iconBg: 'bg-gradient-to-br from-rose-500 to-red-600 text-white',
        headerGradient: 'from-slate-900 via-rose-950 to-slate-900',
        Icon: Trash2
      };
    default:
      return {
        label: 'আপডেট',
        badgeClass: 'bg-teal-100 text-teal-900 border-teal-300',
        iconBg: 'bg-gradient-to-br from-teal-500 to-emerald-600 text-white',
        headerGradient: 'from-emerald-900 via-emerald-800 to-teal-900',
        Icon: Sparkles
      };
  }
}

function getSectionLabel(sectionKey: string): string {
  switch (sectionKey) {
    case 'home':
      return 'হোম পেজ';
    case 'members':
      return 'সদস্য তালিকা';
    case 'blood':
      return 'রক্তদান ডিরেক্টরি';
    case 'fund':
      return 'তহবিল ও চাঁদা';
    case 'notices':
      return 'নোটিশ বোর্ড';
    case 'support':
      return 'সাপোর্ট টিম';
    case 'calendar':
      return 'ক্যালেন্ডার';
    case 'admin':
      return 'অ্যাডমিন প্যানেল';
    default:
      return 'সংগঠন আপডেট';
  }
}

function formatNotifTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return 'এইমাত্র';
    return d.toLocaleString('bn-BD', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return 'এইমাত্র';
  }
}

interface ActivityPopupModalProps {
  unreadNotifications: ActivityNotification[];
  isOpen: boolean;
  onView: (notification: ActivityNotification) => void;
  onAcknowledge: () => void;
}

export const ActivityPopupModal: React.FC<ActivityPopupModalProps> = ({
  unreadNotifications,
  isOpen,
  onView,
  onAcknowledge
}) => {
  if (!isOpen || !unreadNotifications || unreadNotifications.length === 0) {
    return null;
  }

  const latest = unreadNotifications[0];
  const extraUnread = unreadNotifications.slice(1, 5);
  const meta = getActionMeta(latest.actionType);
  const ActionIcon = meta.Icon;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-emerald-500/30 overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Vibrant Header */}
        <div className={`bg-gradient-to-r ${meta.headerGradient} px-5 py-4 text-white relative`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-2xl ${meta.iconBg} flex items-center justify-center shadow-lg ring-2 ring-white/25 shrink-0`}>
                <ActionIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/20 text-white border border-white/25 flex items-center gap-1">
                    <Bell className="w-3 h-3 animate-bounce" />
                    <span>নতুন নোটিফিকেশন</span>
                  </span>
                  {unreadNotifications.length > 1 && (
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                      {toBengaliNumber(unreadNotifications.length)} টি অপঠিত
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-black text-white mt-1 leading-snug">
                  {latest.title}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={onAcknowledge}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 transition cursor-pointer shrink-0"
              aria-label="বন্ধ করুন"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-5 space-y-4">
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}>
                {meta.label} • {getSectionLabel(latest.sectionKey)}
              </span>
              <span className="text-[11px] text-slate-500 font-bold flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-400" />
                <span>{formatNotifTime(latest.createdAt)}</span>
              </span>
            </div>

            <p className="text-sm text-slate-800 font-bold leading-relaxed">
              {latest.message}
            </p>
          </div>

          {/* Additional Unread Items Preview */}
          {extraUnread.length > 0 && (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              <div className="text-[11px] font-bold text-slate-500">
                আরও সাম্প্রতিক আপডেট ({toBengaliNumber(unreadNotifications.length - 1)} টি):
              </div>
              {extraUnread.map((item) => {
                const subMeta = getActionMeta(item.actionType);
                const SubIcon = subMeta.Icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onView(item)}
                    className="w-full text-left p-2.5 rounded-xl bg-white hover:bg-emerald-50/70 border border-slate-200 transition flex items-start gap-2.5 cursor-pointer"
                  >
                    <div className={`w-7 h-7 rounded-lg ${subMeta.iconBg} flex items-center justify-center shrink-0 mt-0.5`}>
                      <SubIcon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-slate-900 truncate">{item.title}</span>
                        <span className="text-[10px] text-slate-400 shrink-0">{formatNotifTime(item.createdAt)}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-1 mt-0.5">{item.message}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Action Footer */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onAcknowledge}
              className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold transition cursor-pointer active:scale-95 flex items-center gap-1.5"
            >
              <Check className="w-4 h-4 text-emerald-700" />
              <span>ঠিক আছে</span>
            </button>

            <button
              type="button"
              onClick={() => onView(latest)}
              className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white text-xs sm:text-sm font-black shadow-md transition cursor-pointer active:scale-95 flex items-center gap-1.5"
            >
              <span>দেখুন</span>
              <ExternalLink className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface NotificationFeedDrawerProps {
  isOpen: boolean;
  notifications: ActivityNotification[];
  lastSeenId: string | null;
  unreadCount: number;
  hasNotificationSound: boolean;
  onClose: () => void;
  onSelectNotification: (notification: ActivityNotification) => void;
  onMarkAllRead: () => void;
  onRefresh: () => void;
}

export const NotificationFeedDrawer: React.FC<NotificationFeedDrawerProps> = ({
  isOpen,
  notifications,
  lastSeenId,
  unreadCount,
  hasNotificationSound,
  onClose,
  onSelectNotification,
  onMarkAllRead,
  onRefresh
}) => {
  if (!isOpen) return null;

  const lastSeenIdx = lastSeenId ? notifications.findIndex(n => n.id === lastSeenId) : -1;

  return (
    <div className="fixed inset-0 z-[75] flex justify-end bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-slate-50 h-full shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white p-4 sm:p-5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <span>লাইভ নোটিফিকেশন</span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                    {toBengaliNumber(unreadCount)} নতুন
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-emerald-200 flex items-center gap-1">
                {hasNotificationSound && <Volume2 className="w-3 h-3 text-emerald-300" />}
                <span>সংগঠনের সকল আপডেট ও চাঁদা পরিশোধের তথ্য</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            aria-label="বন্ধ করুন"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub Toolbar */}
        <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 text-xs shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition cursor-pointer"
          >
            রিফ্রেশ করুন
          </button>

          {notifications.length > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold transition cursor-pointer flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              <span>সব পঠিত চিহ্নিত করুন</span>
            </button>
          )}
        </div>

        {/* Cards List */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3">
          {notifications.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-3xl border border-slate-200 space-y-2 mt-6">
              <Bell className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-700">কোনো নোটিফিকেশন নেই</h4>
              <p className="text-xs text-slate-400">
                চাঁদা পরিশোধ বা সংগঠনের কোনো তথ্য আপডেট হলে এখানে সাথে সাথে দেখা যাবে।
              </p>
            </div>
          ) : (
            notifications.map((item, idx) => {
              const meta = getActionMeta(item.actionType);
              const IconComp = meta.Icon;
              const isUnread = lastSeenId
                ? (lastSeenIdx === -1 ? idx < unreadCount : idx < lastSeenIdx)
                : idx < unreadCount;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl p-4 border transition-all space-y-2.5 shadow-2xs ${
                    isUnread
                      ? 'bg-white border-emerald-400 ring-1 ring-emerald-500/20'
                      : 'bg-white/80 border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-xl ${meta.iconBg} flex items-center justify-center shrink-0 shadow-xs`}>
                      <IconComp className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold">
                          {formatNotifTime(item.createdAt)}
                        </span>
                      </div>
                      <h4 className="text-sm font-black text-slate-900 mt-1 flex items-center gap-1.5">
                        <span className="truncate">{item.title}</span>
                        {isUnread && (
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                        )}
                      </h4>
                      <p className="text-xs text-slate-600 font-medium leading-relaxed mt-0.5">
                        {item.message}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-slate-400">
                      সেকশন: {getSectionLabel(item.sectionKey)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectNotification(item)}
                      className="flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold transition cursor-pointer active:scale-95"
                    >
                      <span>দেখুন</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
