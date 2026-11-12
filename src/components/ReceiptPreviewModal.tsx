import React, { useState, useRef } from 'react';
import { X, Share2, Check, AlertCircle, FileCheck, Smartphone, Hand, Sparkles } from 'lucide-react';
import { FundRecord } from '../types';

interface ReceiptPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  receiptUrl: string | null;
  record: FundRecord | null;
}

export const ReceiptPreviewModal: React.FC<ReceiptPreviewModalProps> = ({
  isOpen,
  onClose,
  receiptUrl,
  record,
}) => {
  const [shareSuccess, setShareSuccess] = useState(false);
  const [highlightImage, setHighlightImage] = useState(false);
  const [showTip, setShowTip] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);

  if (!isOpen || !receiptUrl || !record) return null;

  const memberNameClean = (record.memberName || 'Member').replace(/\s+/g, '_');
  const monthClean = (record.paidMonths || record.month || 'Receipt').replace(/\s+/g, '_');
  const filename = `Receipt_${memberNameClean}_${monthClean}.png`;

  // Safe focus and highlight for the 100% crash-free Long-Press save method
  const handleGuideLongPress = () => {
    setHighlightImage(true);
    setShowTip(true);
    if (imageRef.current) {
      imageRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTimeout(() => {
      setHighlightImage(false);
    }, 3000);
    setTimeout(() => {
      setShowTip(false);
    }, 4500);
  };

  const handleShare = async () => {
    try {
      if (typeof navigator !== 'undefined' && 'share' in navigator) {
        // Convert data URL to Blob for native Web Share API
        const res = await fetch(receiptUrl);
        const blob = await res.blob();
        const file = new File([blob], filename, { type: 'image/png' });
        
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${record.memberName} - পেমেন্ট রসিদ`,
            text: `${record.memberName}-এর ডিজিটাল চাঁদা পরিশোধের রসিদ`,
            files: [file],
          });
          setShareSuccess(true);
          setTimeout(() => setShareSuccess(false), 2500);
          return;
        }
      }
    } catch (err) {
      console.warn('Share cancelled or not supported:', err);
    }
    // Fallback: guide user to long press
    handleGuideLongPress();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-3 bg-gradient-to-r from-emerald-50 via-teal-50 to-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-md shrink-0">
              <FileCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                  ডিজিটাল পেমেন্ট রসিদ
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  অনুমোদিত
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                {record.memberName} • {record.paidMonths || record.month || 'চলতি মাস'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
            title="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 bg-slate-50/50 flex-1">
          {/* AppCreator24 / Android WebView 100% Crash-Free Instruction Banner */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/70 to-emerald-100/50 border border-emerald-300/80 text-emerald-950 text-xs sm:text-sm flex items-start gap-3 shadow-xs">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="leading-relaxed">
              <span className="font-black text-emerald-900 block text-xs sm:text-sm mb-0.5">
                রসিদটি সেভ করার ১০০% নিরাপদ ও সহজ নিয়ম:
              </span>
              <span>
                রসিদটি আপনার ফোনে সরাসরি সেভ করতে নিচের ছবিটির উপর কিছুক্ষণ চেপে ধরে রাখুন (<strong>Long Press</strong>) এবং মেন্যু থেকে <strong>"Download image"</strong> বা <strong>"ছবি সংরক্ষণ করুন"</strong> চাপুন। এটি সব অ্যান্ড্রয়েড ফোনে শতভাগ ক্র্যাশ-মুক্তভাবে কাজ করে।
              </span>
            </div>
          </div>

          {/* Interactive Floating Tip */}
          {showTip && (
            <div className="p-3 rounded-2xl bg-emerald-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 animate-bounce shadow-md">
              <Hand className="w-4 h-4 animate-pulse" />
              <span>নিচের ছবিটির উপর ২ সেকেন্ড আঙুল চেপে ধরে রাখুন!</span>
            </div>
          )}

          {/* Receipt Image Display with Native Context Menu Support */}
          <div className="relative group rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm flex flex-col items-center justify-center p-1 sm:p-2">
            <img
              ref={imageRef}
              src={receiptUrl}
              alt={`${record.memberName} পেমেন্ট রসিদ`}
              draggable={false}
              className={`max-h-[58vh] w-auto max-w-full object-contain rounded-xl select-auto shadow-xs transition-all duration-300 ${
                highlightImage ? 'ring-4 ring-emerald-500 scale-[1.01]' : ''
              }`}
              style={{
                WebkitTouchCallout: 'default',
                userSelect: 'auto',
                touchAction: 'manipulation',
              }}
            />

            {/* Subtle Long-Press Hint Badge Overlay */}
            <div className="mt-2 text-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold border border-slate-200">
                <Hand className="w-3.5 h-3.5 text-emerald-600" />
                <span>ছবিটির উপর চেপে ধরে রাখুন (Long Press to Save)</span>
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-100 bg-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="text-[11px] text-slate-500 font-medium hidden sm:block">
            ডিজিটালভাবে স্বাক্ষরিত ও সংরক্ষিত রসিদ
          </div>

          <div className="flex items-center gap-2 flex-wrap justify-end">
            {/* Share Button (if supported natively by browser/device) */}
            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button
                type="button"
                onClick={handleShare}
                className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer active:scale-95"
                title="শেয়ার করুন"
              >
                {shareSuccess ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-teal-700" />
                    <span>শেয়ার সম্পন্ন!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    <span>শেয়ার করুন</span>
                  </>
                )}
              </button>
            )}

            {/* Long Press Guide / Safe Focus Action */}
            <button
              type="button"
              onClick={handleGuideLongPress}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-black shadow-xs transition flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="ছবিতে চেপে ধরে সেভ করার নিয়ম"
            >
              <Hand className="w-4 h-4 text-emerald-200" />
              <span>ছবিতে চেপে ধরে সেভ করুন</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
