import React, { useEffect, useRef, useState } from 'react';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Loader2,
  SearchCheck,
  AlertCircle,
  FlaskConical,
} from 'lucide-react';
import { PURITY_TESTS } from '../data/purityTests';
import { AnalysisResult, LanguageMode, PurityTestId } from '../types';
import { PreparedImage } from '../utils/image';
import { CameraCapture } from './CameraCapture';

interface ChemicalTestTabProps {
  language: LanguageMode;
  onAnalysisComplete: (payload: {
    mode: 'purity';
    testType: PurityTestId;
    image: PreparedImage;
    result: AnalysisResult;
  }) => void;
}

function playChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, ctx.currentTime);
    osc.frequency.setValueAtTime(1046.5, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Ignore audio context errors cleanly
  }
}

export const ChemicalTestTab: React.FC<ChemicalTestTabProps> = ({
  language,
  onAnalysisComplete,
}) => {
  const [selectedId, setSelectedId] = useState<PurityTestId>('turmeric_metanil');
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const intervalRef = useRef<number | null>(null);

  const test = PURITY_TESTS.find((t) => t.id === selectedId) ?? PURITY_TESTS[0];
  const showEn = language === 'both' || language === 'en';
  const showHi = language === 'both' || language === 'hi';

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }
    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setDone(true);
          playChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [running]);

  const handleSelect = (id: PurityTestId) => {
    setSelectedId(id);
    setRunning(false);
    setDone(false);
    setSecondsLeft(30);
    setImage(null);
    setError(null);
  };

  const handleVerify = async () => {
    if (!image) {
      setError(
        language === 'hi'
          ? 'कृपया टेस्ट का फोटो खींचें या गैलरी से चुनें।'
          : 'Please capture or upload a photo of your test reaction first.'
      );
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'purity',
          testType: selectedId,
          imageBase64: image.base64,
          mimeType: image.mimeType,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.result) {
        throw new Error(data.error || 'Could not analyze test photo.');
      }
      onAnalysisComplete({
        mode: 'purity',
        testType: selectedId,
        image,
        result: data.result as AnalysisResult,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not verify the test reaction right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  const progress = ((test.timerSeconds - secondsLeft) / test.timerSeconds) * 100;

  return (
    <div className="space-y-5">
      {/* Horizontal scrollable pill strip on mobile, clean grid on desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
        {PURITY_TESTS.map((item) => {
          const active = item.id === selectedId;
          const imgFailed = brokenImages[item.id];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`group text-left overflow-hidden rounded-2xl border transition-colors ${
                active
                  ? 'border-[#0D6E52] bg-[#EAF7F0]'
                  : 'border-[#DCE3DF] bg-white hover:bg-[#F7FAF8]'
              }`}
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#EAEFED]">
                {!imgFailed ? (
                  <img
                    src={item.imageUrl}
                    alt={item.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImages((prev) => ({ ...prev, [item.id]: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#0D6E52]">
                    <FlaskConical className="w-7 h-7" />
                  </div>
                )}
              </div>
              <div className="p-2.5">
                <p
                  className={`text-xs sm:text-sm font-semibold leading-tight truncate ${
                    active ? 'text-[#0D6E52]' : 'text-[#12201B]'
                  }`}
                >
                  {language === 'hi' ? item.nameHi : item.nameEn}
                </p>
                <p className="text-[11px] text-[#51615B] mt-0.5 truncate">
                  {language === 'hi' ? item.reagentHi : item.reagentEn}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main workspace split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-4">
          {/* Timer card */}
          <div className="rounded-2xl border border-[#DCE3DF] bg-white p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Timer className="w-5 h-5 text-[#0D6E52] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#12201B] truncate">
                    {language === 'hi' ? '30-सेकंड रिएक्शन टाइमर' : '30-Second Reaction Timer'}
                  </p>
                  <p className="text-xs text-[#51615B]">
                    {done
                      ? language === 'hi'
                        ? 'समय पूरा! अब फोटो खींचें।'
                        : 'Done! Capture the reaction now.'
                      : language === 'hi'
                        ? test.reagentHi
                        : test.reagentEn}
                  </p>
                </div>
              </div>
              <span
                className={`font-mono tabular-nums text-2xl sm:text-3xl font-semibold shrink-0 ${
                  done ? 'text-[#0F7A47]' : 'text-[#12201B]'
                }`}
              >
                00:{String(secondsLeft).padStart(2, '0')}
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-[#EAF0ED] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  done ? 'bg-[#0F7A47]' : 'bg-[#0D6E52]'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (done) {
                    setSecondsLeft(test.timerSeconds);
                    setDone(false);
                  }
                  setRunning((r) => !r);
                }}
                className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D6E52] hover:bg-[#095741] text-white text-sm font-semibold px-4 py-2 transition-colors whitespace-nowrap"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>
                  {running
                    ? language === 'hi'
                      ? 'रोकें'
                      : 'Pause'
                    : done
                      ? language === 'hi'
                        ? 'फिर से चलाएं'
                        : 'Restart'
                      : language === 'hi'
                        ? 'टाइमर शुरू करें'
                        : 'Start Timer'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setDone(false);
                  setSecondsLeft(test.timerSeconds);
                }}
                aria-label="Reset timer"
                className="min-h-[46px] min-w-[46px] inline-flex items-center justify-center rounded-xl border border-[#D4DDD8] bg-white hover:bg-[#F2F5F3] text-[#12201B]"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* FSSAI DART Steps */}
          <div className="rounded-2xl border border-[#DCE3DF] bg-white p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#12201B]">
                {showHi ? test.nameHi : test.nameEn}
                {showEn && showHi ? ` · ${test.nameEn}` : ''}
              </h2>
              <p className="text-xs text-[#51615B] mt-0.5">{test.guidelineRef}</p>
            </div>

            <ol className="space-y-3">
              {test.steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="mt-0.5 w-6 h-6 rounded-full bg-[#EAF7F0] text-[#0D6E52] font-mono tabular-nums text-xs font-semibold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="text-sm leading-relaxed">
                    {showHi && <p className="text-[#12201B] font-medium">{step.hi}</p>}
                    {showEn && (
                      <p className={showHi ? 'text-[#51615B] text-xs mt-0.5' : 'text-[#12201B] font-medium'}>
                        {step.en}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#EDF1EF]">
              <div className="rounded-xl bg-[#EAF7F0] p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F7A47]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{language === 'hi' ? 'शुद्ध संकेत' : 'Pure Indicator'}</span>
                </div>
                <p className="text-xs text-[#194732] leading-relaxed">
                  {language === 'hi' ? test.pureSignHi : test.pureSignEn}
                </p>
              </div>
              <div className="rounded-xl bg-[#FDF0F0] p-3 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C82828]">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>{language === 'hi' ? 'मिलावट संकेत' : 'Possible Adulterant'}</span>
                </div>
                <p className="text-xs text-[#6B1D1D] leading-relaxed">
                  {language === 'hi' ? test.alertSignHi : test.alertSignEn}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Camera & Gallery Photo Verification */}
        <div className="lg:col-span-6 space-y-4">
          <CameraCapture
            language={language}
            value={image}
            onChange={(next) => {
              setImage(next);
              setError(null);
            }}
            guideLabelHi={test.photoTipHi}
            guideLabelEn={test.photoTipEn}
            disabled={loading}
          />

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl bg-[#FDF0F0] border border-[#F3CACA] px-4 py-3 text-sm text-[#991B1B]">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <button
            type="button"
            onClick={handleVerify}
            disabled={loading || !image}
            className="w-full min-h-[54px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#0D6E52] hover:bg-[#095741] disabled:bg-[#B2C2BC] disabled:cursor-not-allowed text-white text-base font-semibold px-6 py-3.5 transition-colors active:scale-[0.99]"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>
                  {language === 'hi'
                    ? 'रंग/झाग बदलाव जांचा जा रहा है...'
                    : 'Inspecting reaction color & foam...'}
                </span>
              </>
            ) : (
              <>
                <SearchCheck className="w-5 h-5" />
                <span>
                  {language === 'hi'
                    ? 'रिएक्शन परिणाम और सबूत देखें'
                    : 'Verify Test & View Proof'}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
