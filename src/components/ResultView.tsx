import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  AlertTriangle,
  HelpCircle,
  CheckCircle2,
  XCircle,
  Volume2,
  Square,
  Share2,
  RotateCcw,
  FileWarning,
  Search,
  ExternalLink,
  Phone,
  Camera,
  HeartPulse,
  Leaf,
} from 'lucide-react';
import { AnalysisResult, LanguageMode, ScanMode } from '../types';
import { ShareProofModal } from './ShareProofModal';

interface ResultViewProps {
  language: LanguageMode;
  result: AnalysisResult;
  imageUrl: string;
  mode: ScanMode;
  scannedAtIso?: string;
  onBack: () => void;
  onScanAgain: () => void;
  onOpenComplaint: () => void;
}

export const ResultView: React.FC<ResultViewProps> = ({
  language,
  result,
  imageUrl,
  mode,
  scannedAtIso,
  onBack,
  onScanAgain,
  onOpenComplaint,
}) => {
  const [speaking, setSpeaking] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const showEn = language === 'both' || language === 'en';
  const showHi = language === 'both' || language === 'hi';

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleToggleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const useHindi = language !== 'en';
    const scoreText =
      result.safetyScore !== null
        ? useHindi
          ? `सुरक्षा स्कोर 100 में से ${result.safetyScore}।`
          : `Safety score ${result.safetyScore} out of 100.`
        : '';

    const healthSummary = result.healthAlerts
      .filter((a) => a.status === 'alert' || a.status === 'caution')
      .map((a) => (useHindi ? `${a.labelHi}: ${a.detailHi}` : `${a.labelEn}: ${a.detailEn}`))
      .join(' ');

    const text = useHindi
      ? `${result.itemDetected}। ${result.verdictTitleHi}। ${scoreText} ${result.summaryHi} ${healthSummary} यह केवल दृश्य जागरूकता जांच है, लैब रिपोर्ट नहीं।`
      : `${result.itemDetected}. ${result.verdictTitleEn}. ${scoreText} ${result.summaryEn} ${healthSummary} Visual awareness screening only, not a lab test.`;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = useHindi ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.96;

    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find((v) =>
      useHindi ? v.lang.toLowerCase().startsWith('hi') : v.lang.toLowerCase().startsWith('en-in') || v.lang.toLowerCase().startsWith('en')
    );
    if (preferred) utterance.voice = preferred;

    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // Strict Photo Clarity Check Screen — never guess on blurry/dark photos
  if (result.verdict === 'UNCLEAR_PHOTO' || result.photoQuality !== 'CLEAR') {
    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 px-3.5 rounded-xl border border-[#DCE3DF] bg-white hover:bg-[#F2F5F3] text-sm font-medium text-[#12201B]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'hi' ? 'वापस जाएं' : 'Back'}</span>
        </button>

        <div className="rounded-2xl border border-[#F0D6A8] bg-[#FEF7EA] p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-white text-[#B45309] flex items-center justify-center">
            <Camera className="w-8 h-8" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-[#12201B]">
              {language === 'hi'
                ? 'फोटो साफ़ नहीं है — कृपया दोबारा लें'
                : 'Photo Not Clear — Please Retake'}
            </h1>
            {showEn && (
              <p className="text-sm text-[#4D3816] max-w-md mx-auto leading-relaxed">
                {result.summaryEn ||
                  'For your safety, PureRay AI never guesses on blurry, dark, or cropped photos. Please retake in bright daylight with text or the test glass clearly visible.'}
              </p>
            )}
            {showHi && (
              <p className="text-sm text-[#4D3816] max-w-md mx-auto leading-relaxed">
                {result.summaryHi ||
                  'आपकी सुरक्षा के लिए PureRay AI धुंधली या अंधेरी फोटो पर अनुमान नहीं लगाता। कृपया दिन की अच्छी रोशनी में साफ़ फोटो लें।'}
              </p>
            )}
          </div>

          {imageUrl && (
            <img
              src={imageUrl}
              alt="Uploaded unclear photo"
              className="mx-auto max-h-48 rounded-xl border border-[#E7CFA2] object-contain bg-white"
            />
          )}

          <button
            type="button"
            onClick={onScanAgain}
            className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D6E52] hover:bg-[#095741] text-white text-base font-semibold px-6 py-3 transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
            <span>{language === 'hi' ? 'साफ़ फोटो दोबारा लें' : 'Retake Clear Photo'}</span>
          </button>
        </div>

        <p className="text-xs text-center text-[#60706A]">
          Official FSSAI Helpline:{' '}
          <a href="tel:1800112100" className="font-mono font-semibold text-[#0D6E52]">
            1800-11-2100
          </a>
        </p>
      </div>
    );
  }

  const isSafe = result.verdict === 'SAFE';
  const isAlert = result.verdict === 'ALERT';
  const score = Math.max(0, Math.min(100, result.safetyScore ?? 50));
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (score / 100) * ringCircumference;

  const verdictColor = isSafe ? '#0F7A47' : isAlert ? '#C82828' : '#B45309';
  const bannerBg = isSafe
    ? 'bg-[#0F7A47]'
    : isAlert
      ? 'bg-[#C82828]'
      : 'bg-[#B45309]';

  const details = result.packagingDetails;
  const hasPackDetails =
    mode === 'product' &&
    [
      details.brandOrLabel,
      details.fssaiNumber,
      details.batchNumber,
      details.expiryDate,
      details.mrpText,
    ].some((v) => v && v.toLowerCase() !== 'not applicable' && v.toLowerCase() !== 'not visible');

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Top action bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] inline-flex items-center gap-2 px-3.5 rounded-xl border border-[#DCE3DF] bg-white hover:bg-[#F2F5F3] text-sm font-medium text-[#12201B] whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'hi' ? 'वापस' : 'Back'}</span>
        </button>
        <button
          type="button"
          onClick={onScanAgain}
          className="min-h-[44px] inline-flex items-center gap-2 px-3.5 rounded-xl border border-[#DCE3DF] bg-white hover:bg-[#F2F5F3] text-sm font-medium text-[#12201B] whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{language === 'hi' ? 'नया स्कैन' : 'New Scan'}</span>
        </button>
      </div>

      {/* Yuka-inspired 0–100 Safety Score Hero Card */}
      <section className={`rounded-2xl p-5 sm:p-7 text-white ${bannerBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          {/* Score ring */}
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="rgba(255,255,255,0.14)"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="8"
              />
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono tabular-nums text-3xl sm:text-4xl font-bold leading-none">
                {score}
              </span>
              <span className="text-[11px] font-medium opacity-85 mt-0.5">/ 100</span>
            </div>
          </div>

          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-white/95">
              {isSafe ? (
                <ShieldCheck className="w-5 h-5" />
              ) : isAlert ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <HelpCircle className="w-5 h-5" />
              )}
              <span>
                {result.verdictTitleEn} · {result.verdictTitleHi}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold leading-snug">
              {result.itemDetected}
            </h1>
            {showHi && <p className="text-sm sm:text-[15px] text-white/95 leading-relaxed">{result.summaryHi}</p>}
            {showEn && <p className="text-xs sm:text-sm text-white/85 leading-relaxed">{result.summaryEn}</p>}
          </div>
        </div>
      </section>

      {/* One-Tap Voice Narration & Shareable Proof Card Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleToggleSpeak}
          className={`min-h-[54px] inline-flex items-center justify-center gap-2.5 rounded-2xl px-5 py-3 text-sm sm:text-base font-semibold border transition-colors active:scale-[0.99] ${
            speaking
              ? 'bg-[#12201B] text-white border-[#12201B]'
              : 'bg-white hover:bg-[#EAF7F0] text-[#0D6E52] border-[#BBE5CE]'
          }`}
        >
          {speaking ? <Square className="w-4 h-4 fill-current" /> : <Volume2 className="w-5 h-5" />}
          <span>
            {speaking
              ? language === 'hi'
                ? 'आवाज़ रोकें / Stop'
                : 'Stop Audio / रोकें'
              : '🔊 बोलकर सुनें / Listen'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowShareModal(true)}
          className="min-h-[54px] inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#0D6E52] hover:bg-[#095741] text-white text-sm sm:text-base font-semibold px-5 py-3 transition-colors active:scale-[0.99]"
        >
          <Share2 className="w-5 h-5" />
          <span>
            {language === 'hi'
              ? 'परिवार/दोस्तों को सबूत भेजें'
              : 'Share Proof Card'}
          </span>
        </button>
      </div>

      {/* Flagship "Why & Proof" Evidence Box (Builds 100% Trust) */}
      <section className="rounded-2xl border-2 border-[#0D6E52]/30 bg-[#F2F9F6] p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0D6E52] text-white flex items-center justify-center shrink-0">
              <Search className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#12201B]">
                🔍 जाँच का सबूत (Evidence &amp; Reference)
              </h2>
              <p className="text-xs text-[#3C584E]">{result.evidenceBox.guidelineSource}</p>
            </div>
          </div>
          <a
            href="https://foscos.fssai.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[36px] inline-flex items-center gap-1 text-xs font-semibold text-[#0D6E52] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Verify FoSCoS</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <ul className="space-y-2 text-sm text-[#162922]">
          {result.evidenceBox.exactObservations.map((obs, idx) => (
            <li key={idx} className="flex items-start gap-2.5 bg-white/80 rounded-xl px-3.5 py-2.5 border border-[#D4E6DF]">
              <span className="font-mono tabular-nums text-xs font-semibold text-[#0D6E52] mt-0.5 shrink-0">
                {idx + 1}.
              </span>
              <span className="leading-snug">{obs}</span>
            </li>
          ))}
        </ul>

        <div className="pt-2 border-t border-[#CDE3DA] text-xs text-[#2D473E] space-y-1">
          {showHi && <p><strong>नियम संदर्भ:</strong> {result.evidenceBox.guidelineRefHi}</p>}
          {showEn && <p><strong>Guideline:</strong> {result.evidenceBox.guidelineRefEn}</p>}
          <p className="text-[#4B665C]">
            {language === 'hi' ? result.evidenceBox.verificationTipHi : result.evidenceBox.verificationTipEn}
          </p>
        </div>
      </section>

      {/* Main Details Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-5">
          {imageUrl && (
            <div className="rounded-2xl border border-[#DCE3DF] bg-white overflow-hidden">
              <img
                src={imageUrl}
                alt={result.itemDetected}
                className="w-full max-h-[260px] object-contain bg-[#0F1815]"
              />
              {hasPackDetails && (
                <dl className="divide-y divide-[#EDF1EF] text-sm">
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <dt className="text-xs text-[#51615B]">Brand / ब्रांड</dt>
                    <dd className="text-right font-medium text-[#12201B] truncate">{details.brandOrLabel}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <dt className="text-xs text-[#51615B]">14-Digit FSSAI</dt>
                    <dd className="text-right font-mono tabular-nums text-xs font-semibold text-[#12201B]">
                      {details.fssaiNumber}
                      {details.fssaiFormatValid === 'valid' && (
                        <span className="ml-1.5 text-[#0F7A47] font-sans">✓</span>
                      )}
                      {details.fssaiFormatValid === 'invalid' && (
                        <span className="ml-1.5 text-[#C82828] font-sans">!</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <dt className="text-xs text-[#51615B]">Batch No.</dt>
                    <dd className="text-right font-mono tabular-nums text-xs font-medium text-[#12201B]">{details.batchNumber}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <dt className="text-xs text-[#51615B]">Expiry / Best Before</dt>
                    <dd className="text-right font-mono tabular-nums text-xs font-medium text-[#12201B]">{details.expiryDate}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <dt className="text-xs text-[#51615B]">MRP</dt>
                    <dd className="text-right font-mono tabular-nums text-xs font-medium text-[#12201B]">{details.mrpText}</dd>
                  </div>
                  {details.hologramOrSpellingNotes && (
                    <div className="px-4 py-2.5 space-y-0.5">
                      <dt className="text-xs text-[#51615B]">Hologram / Spelling Cues</dt>
                      <dd className="text-xs text-[#2B3D36] leading-relaxed">{details.hologramOrSpellingNotes}</dd>
                    </div>
                  )}
                </dl>
              )}
            </div>
          )}

          {/* Dietary status (Veg / Non-Veg / Jain / Halal) */}
          {mode === 'product' && result.dietaryStatus.vegStatus !== 'N/A' && (
            <div className="rounded-2xl border border-[#DCE3DF] bg-white p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#12201B]">
                <Leaf className="w-4 h-4 text-[#0D6E52]" />
                <span>{language === 'hi' ? 'आहार स्थिति (Veg / Jain / Halal)' : 'Dietary Status'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { label: 'Type', val: result.dietaryStatus.vegStatus },
                  { label: 'Jain', val: result.dietaryStatus.jainFriendly },
                  { label: 'Halal', val: result.dietaryStatus.halalStatus },
                ].map((d) => (
                  <div key={d.label} className="rounded-xl bg-[#F6F8F7] border border-[#E6ECE9] py-2 px-1">
                    <p className="text-[11px] text-[#51615B]">{d.label}</p>
                    <p className="text-xs font-semibold text-[#12201B] mt-0.5">{d.val}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-[#51615B] leading-relaxed">
                {language === 'hi' ? result.dietaryStatus.noteHi : result.dietaryStatus.noteEn}
              </p>
            </div>
          )}

          {/* FSSAI Helpline & Optional Complaint Draft */}
          <div className="rounded-2xl border border-[#DCE3DF] bg-white p-4 space-y-3">
            <a
              href="tel:1800112100"
              className="flex items-center gap-3 hover:text-[#0D6E52] transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-[#EAF7F0] text-[#0D6E52] flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-[#51615B]">Official FSSAI Consumer Helpline</p>
                <p className="font-mono tabular-nums text-sm font-bold text-[#12201B]">
                  1800-11-2100
                </p>
              </div>
            </a>
            <button
              type="button"
              onClick={onOpenComplaint}
              className={`w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold px-4 py-2.5 transition-colors ${
                isAlert
                  ? 'bg-[#C82828] hover:bg-[#A61E1E] text-white'
                  : 'bg-[#F2F5F3] hover:bg-[#E4EBE7] text-[#12201B]'
              }`}
            >
              <FileWarning className="w-4 h-4 shrink-0" />
              <span>
                {language === 'hi'
                  ? 'आधिकारिक शिकायत / जांच अनुरोध बनाएं'
                  : 'Draft FSSAI Inspection Request'}
              </span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          {/* Health Alerts: Diabetes / High BP / Allergy */}
          {result.healthAlerts.length > 0 && (
            <section className="rounded-2xl border border-[#DCE3DF] bg-white overflow-hidden">
              <div className="flex items-center gap-2 px-5 py-3.5 border-b border-[#EDF1EF]">
                <HeartPulse className="w-4 h-4 text-[#0D6E52]" />
                <h2 className="text-sm sm:text-base font-semibold text-[#12201B]">
                  {language === 'hi'
                    ? 'स्वास्थ्य अलर्ट (डायबिटीज, BP, एलर्जी)'
                    : 'Health Alerts (Diabetes, BP & Allergy)'}
                </h2>
              </div>
              <ul className="divide-y divide-[#EDF1EF]">
                {result.healthAlerts.map((alert, idx) => {
                  const tone =
                    alert.status === 'safe'
                      ? 'text-[#0F7A47]'
                      : alert.status === 'alert'
                        ? 'text-[#C82828]'
                        : alert.status === 'caution'
                          ? 'text-[#B45309]'
                          : 'text-[#51615B]';
                  return (
                    <li key={idx} className="px-5 py-3.5 flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-[#12201B]">
                          {showHi ? alert.labelHi : alert.labelEn}
                          {showEn && showHi ? ` · ${alert.labelEn}` : ''}
                        </p>
                        <p className="text-xs text-[#51615B] leading-relaxed">
                          {language === 'hi' ? alert.detailHi : alert.detailEn}
                        </p>
                      </div>
                      <span className={`text-xs font-bold uppercase shrink-0 ${tone}`}>
                        {alert.status}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Ingredients / Active Salts */}
          {result.ingredientsOrSalts.length > 0 && (
            <section className="rounded-2xl border border-[#DCE3DF] bg-white overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#EDF1EF]">
                <h2 className="text-sm sm:text-base font-semibold text-[#12201B]">
                  {result.itemCategory === 'medicine'
                    ? language === 'hi'
                      ? 'सक्रिय दवा तत्व (Active Salts)'
                      : 'Active Salts / Composition'
                    : language === 'hi'
                      ? 'मुख्य सामग्री (Ingredients)'
                      : 'Key Ingredients Spotted'}
                </h2>
              </div>
              <ul className="divide-y divide-[#EDF1EF]">
                {result.ingredientsOrSalts.map((ing, idx) => (
                  <li key={idx} className="px-5 py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#12201B]">{ing.name}</p>
                      <p className="text-xs text-[#51615B] mt-0.5">
                        {language === 'hi' ? ing.roleHi : ing.roleEn}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        ing.concern === 'high'
                          ? 'text-[#C82828]'
                          : ing.concern === 'moderate'
                            ? 'text-[#B45309]'
                            : 'text-[#0F7A47]'
                      }`}
                    >
                      {ing.concern === 'high'
                        ? language === 'hi' ? 'अधिक ध्यान' : 'High'
                        : ing.concern === 'moderate'
                          ? language === 'hi' ? 'मध्यम' : 'Moderate'
                          : language === 'hi' ? 'सामान्य' : 'Low'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Visual Inspection Checks */}
          <section className="rounded-2xl border border-[#DCE3DF] bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#EDF1EF]">
              <h2 className="text-sm sm:text-base font-semibold text-[#12201B]">
                {language === 'hi' ? 'जांच के मुख्य बिंदु' : 'Inspection Breakdown'}
              </h2>
            </div>
            <ul className="divide-y divide-[#EDF1EF]">
              {result.checks.map((check, idx) => {
                const pass = check.status === 'pass';
                const fail = check.status === 'fail';
                return (
                  <li key={idx} className="flex items-start gap-3 px-5 py-3.5">
                    {pass ? (
                      <CheckCircle2 className="w-5 h-5 text-[#0F7A47] mt-0.5 shrink-0" />
                    ) : fail ? (
                      <XCircle className="w-5 h-5 text-[#C82828] mt-0.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-[#B45309] mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold text-[#12201B]">
                        {showHi ? check.labelHi : check.labelEn}
                        {showEn && showHi ? ` · ${check.labelEn}` : ''}
                      </p>
                      <p className="text-xs text-[#51615B] leading-relaxed">
                        {language === 'hi' ? check.detailHi : check.detailEn}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Next Steps */}
          {result.nextStepsEn.length > 0 && (
            <section className="rounded-2xl border border-[#DCE3DF] bg-white p-5 space-y-2.5">
              <h2 className="text-sm sm:text-base font-semibold text-[#12201B]">
                {language === 'hi' ? 'अब क्या करें' : 'Recommended Next Steps'}
              </h2>
              <ul className="space-y-2 text-sm text-[#35463F]">
                {(language === 'hi' ? result.nextStepsHi : result.nextStepsEn).map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span
                      className="font-mono tabular-nums text-xs font-bold mt-0.5 shrink-0"
                      style={{ color: verdictColor }}
                    >
                      {idx + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {/* Mandatory legal disclaimer on every result */}
      <p className="rounded-xl bg-[#EEF2F0] px-4 py-3 text-xs text-[#4C5D57] leading-relaxed">
        {language === 'hi'
          ? '⚠️ अस्वीकरण: PureRay AI केवल दृश्य जागरूकता और प्रारंभिक जांच के लिए है। यह प्रमाणित लैब परीक्षण या डॉक्टर की सलाह का विकल्प नहीं है। किसी भी संदेह पर पैकेट, बिल संभालें और FSSAI हेल्पलाइन 1800-11-2100 या डॉक्टर से संपर्क करें।'
          : '⚠️ Disclaimer: Scans provide visual awareness screening only and do not replace certified laboratory testing or medical advice. PureRay AI makes no allegations against any brand. For verification, contact FSSAI Helpline 1800-11-2100 or a licensed pharmacist/doctor.'}
      </p>

      {showShareModal && (
        <ShareProofModal
          language={language}
          result={result}
          scannedAtIso={scannedAtIso}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
};
