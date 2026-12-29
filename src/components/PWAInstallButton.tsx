import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { LanguageMode } from '../types';

interface PWAInstallButtonProps {
  language: LanguageMode;
  variant?: 'inline' | 'footer';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  language,
  variant = 'inline',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'footer'
            ? 'inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D6E52] hover:text-[#095741] transition-colors whitespace-nowrap'
            : 'min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#BBE5CE] bg-[#EAF7F0] hover:bg-[#D7EFE2] px-4 py-2.5 text-sm font-semibold text-[#0D6E52] transition-colors whitespace-nowrap'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>
          {language === 'hi'
            ? 'PureRay AI इंस्टॉल करें'
            : 'Install PureRay AI App'}
        </span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'footer'
              ? 'inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D6E52] hover:text-[#095741] transition-colors whitespace-nowrap'
              : 'min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-[#BBE5CE] bg-[#EAF7F0] hover:bg-[#D7EFE2] px-4 py-2.5 text-sm font-semibold text-[#0D6E52] transition-colors whitespace-nowrap'
          }
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{language === 'hi' ? 'होम स्क्रीन पर जोड़ें' : 'Add to Home Screen'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 space-y-4 border border-[#E0E6E3]">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-bold text-[#12201B]">
                  Install PureRay AI on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="p-1 text-[#51615B] hover:text-[#12201B]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-[#51615B] leading-relaxed">
                1. Tap the <strong>Share</strong> button in Safari.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
                <br />
                3. Tap <strong>Add</strong> to open PureRay AI in full screen.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-xl bg-[#0D6E52] hover:bg-[#095741] text-white text-sm font-semibold transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
