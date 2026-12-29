import React, { useState } from 'react';
import { X, Copy, Check, Download, Share2, MessageCircle } from 'lucide-react';
import { AnalysisResult, LanguageMode } from '../types';
import { formatShareText, generateProofCardPngBlob } from '../utils/proofCard';
import { PureRayLogo } from './PureRayLogo';

interface ShareProofModalProps {
  language: LanguageMode;
  result: AnalysisResult;
  scannedAtIso?: string;
  onClose: () => void;
}

export const ShareProofModal: React.FC<ShareProofModalProps> = ({
  language,
  result,
  scannedAtIso,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [busyPng, setBusyPng] = useState(false);

  const shareText = formatShareText(result, language, scannedAtIso);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleDownloadPng = async () => {
    setBusyPng(true);
    try {
      const blob = await generateProofCardPngBlob(result, scannedAtIso);
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pureray-proof-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setBusyPng(false);
    }
  };

  const handleNativeShare = async () => {
    setBusyPng(true);
    try {
      const blob = await generateProofCardPngBlob(result, scannedAtIso);
      if (blob && navigator.canShare) {
        const file = new File([blob], 'pureray-proof-card.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'PureRay AI Proof Report',
            text: shareText,
            files: [file],
          });
          return;
        }
      }
      if (navigator.share) {
        await navigator.share({
          title: 'PureRay AI Proof Report',
          text: shareText,
        });
      }
    } catch {
      // User cancelled share sheet
    } finally {
      setBusyPng(false);
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white border border-[#E0E6E3] overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#EDF1EF]">
          <div>
            <h2 className="text-base font-bold text-[#12201B]">
              {language === 'hi' ? 'परिवार / दोस्तों को सबूत भेजें' : 'Share Proof Card'}
            </h2>
            <p className="text-xs text-[#51615B]">
              {language === 'hi'
                ? 'दिनांक, सुरक्षा स्कोर और सबूत सहित साफ रिपोर्ट'
                : 'Formatted summary with date, score & evidence'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-[#51615B] hover:bg-[#F2F5F3]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Preview card with flagship PureRay AI logo header */}
          <div className="rounded-2xl overflow-hidden border border-[#DCE3DF] bg-[#F6F8F7]">
            <div className="bg-[#0D6E52] px-4 py-3 flex items-center gap-3 text-white">
              <div className="bg-white/10 rounded-xl p-1">
                <PureRayLogo className="w-9 h-9" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold leading-tight">PureRay AI</p>
                <p className="text-[11px] text-white/85 leading-tight mt-0.5">
                  Verified Visual Screening Proof Card
                </p>
              </div>
            </div>
            <div className="p-4 text-xs sm:text-sm text-[#1D2D27] whitespace-pre-wrap leading-relaxed font-sans">
              {shareText}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#128C4A] hover:bg-[#0E743D] text-white text-sm font-semibold px-4 py-2.5 transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>{language === 'hi' ? 'WhatsApp पर भेजें' : 'Share on WhatsApp'}</span>
            </a>

            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                disabled={busyPng}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D6E52] hover:bg-[#095741] text-white text-sm font-semibold px-4 py-2.5 transition-colors"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>{language === 'hi' ? 'कार्ड शेयर करें' : 'Share Proof Card'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4DDD8] bg-white hover:bg-[#F2F5F3] text-[#12201B] text-sm font-semibold px-4 py-2 transition-colors"
            >
              {copied ? <Check className="w-4 h-4 text-[#0F7A47]" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? (language === 'hi' ? 'कॉपी हुआ' : 'Copied') : language === 'hi' ? 'टेक्स्ट कॉपी करें' : 'Copy Text'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={busyPng}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4DDD8] bg-white hover:bg-[#F2F5F3] text-[#12201B] text-sm font-semibold px-4 py-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{language === 'hi' ? 'PNG कार्ड सेव करें' : 'Save Image Card'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
