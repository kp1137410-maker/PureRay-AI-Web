import React, { useState } from 'react';
import {
  ArrowLeft,
  FileWarning,
  Copy,
  Check,
  Download,
  ExternalLink,
  Phone,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { AnalysisResult, ComplaintDraft, LanguageMode } from '../types';

interface ComplaintViewProps {
  language: LanguageMode;
  prefill?: AnalysisResult | null;
  onBack: () => void;
}

export const ComplaintView: React.FC<ComplaintViewProps> = ({
  language,
  prefill,
  onBack,
}) => {
  const [itemName, setItemName] = useState(prefill?.itemDetected || '');
  const [authorityType, setAuthorityType] = useState<'FSSAI' | 'CDSCO' | 'BOTH'>(
    prefill?.authorityType || 'FSSAI'
  );
  const [shopName, setShopName] = useState('');
  const [cityState, setCityState] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [complainantName, setComplainantName] = useState('');
  const [additionalDetails, setAdditionalDetails] = useState(
    prefill?.redFlags?.length ? prefill.redFlags.join('; ') : ''
  );

  const [draft, setDraft] = useState<ComplaintDraft | null>(null);
  const [draftTab, setDraftTab] = useState<'en' | 'hi'>(language === 'hi' ? 'hi' : 'en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) {
      setError(
        language === 'hi'
          ? 'कृपया सामान या दवाई का नाम लिखें।'
          : 'Please enter the food item or medicine name.'
      );
      return;
    }

    setLoading(true);
    setError(null);
    setCopied(false);

    try {
      const response = await fetch('/api/complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemName: itemName.trim(),
          authorityType,
          verdict: prefill?.verdict || 'FAKE_ALERT',
          summaryEn: prefill?.summaryEn || '',
          redFlags: prefill?.redFlags || [],
          packagingDetails: prefill?.packagingDetails,
          shopName: shopName.trim(),
          cityState: cityState.trim(),
          purchaseDate,
          complainantName: complainantName.trim(),
          additionalDetails: additionalDetails.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.draft) {
        throw new Error(data.error || 'Could not generate complaint draft.');
      }
      setDraft(data.draft as ComplaintDraft);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to generate complaint draft.'
      );
    } finally {
      setLoading(false);
    }
  };

  const activeSubject = draft ? (draftTab === 'hi' ? draft.subjectHi : draft.subjectEn) : '';
  const activeBody = draft ? (draftTab === 'hi' ? draft.bodyHi : draft.bodyEn) : '';
  const fullDraftText = draft ? `Subject: ${activeSubject}\n\n${activeBody}` : '';

  const handleCopy = async () => {
    if (!fullDraftText) return;
    try {
      await navigator.clipboard.writeText(fullDraftText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setError('Could not copy automatically. Please select and copy the text below.');
    }
  };

  const handleDownload = () => {
    if (!fullDraftText) return;
    const blob = new Blob([fullDraftText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fssai-complaint-${draftTab}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#DCE3DF] bg-white hover:bg-[#F2F5F3] text-[#12201B] transition-colors shrink-0"
          aria-label="Go back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#12201B]">
            {language === 'hi'
              ? 'FSSAI / CDSCO शिकायत ड्राफ्ट'
              : language === 'en'
                ? 'Report Fake Item to FSSAI'
                : 'Report Fake Item · FSSAI शिकायत'}
          </h1>
          <p className="text-xs sm:text-sm text-[#51615B]">
            {language === 'hi'
              ? 'हिंदी और अंग्रेजी में तैयार आधिकारिक शिकायत पत्र बनाएं'
              : 'Generate an official complaint draft ready for Food Safety Connect or CDSCO'}
          </p>
        </div>
      </div>

      {/* Official direct channels */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <a
          href="tel:1800112100"
          className="flex items-center gap-3 rounded-2xl border border-[#E0E6E3] bg-white hover:bg-[#F7FAF8] p-4 transition-colors"
        >
          <div className="w-10 h-10 rounded-xl bg-[#EAF7F0] text-[#0D6E52] flex items-center justify-center shrink-0">
            <Phone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#51615B]">FSSAI Helpline</p>
            <p className="text-sm font-mono tabular-nums font-semibold text-[#12201B]">
              1800-11-2100
            </p>
          </div>
        </a>
        <a
          href="https://foscos.fssai.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#E0E6E3] bg-white hover:bg-[#F7FAF8] p-4 transition-colors"
        >
          <div className="min-w-0">
            <p className="text-xs text-[#51615B]">Food Complaints</p>
            <p className="text-sm font-semibold text-[#12201B] truncate">
              foscos.fssai.gov.in
            </p>
          </div>
          <ExternalLink className="w-4 h-4 text-[#51615B] shrink-0" />
        </a>
        <a
          href="https://cdsco.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#E0E6E3] bg-white hover:bg-[#F7FAF8] p-4 transition-colors"
        >
          <div className="min-w-0">
            <p className="text-xs text-[#51615B]">Medicine Safety</p>
            <p className="text-sm font-semibold text-[#12201B] truncate">cdsco.gov.in</p>
          </div>
          <ExternalLink className="w-4 h-4 text-[#51615B] shrink-0" />
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 rounded-2xl border border-[#E0E6E3] bg-white p-5 space-y-4"
        >
          <div className="space-y-1.5">
            <label htmlFor="complaint-item" className="block text-sm font-medium text-[#12201B]">
              {language === 'hi' ? 'सामान / दवाई का नाम *' : 'Product / Medicine Name *'}
            </label>
            <input
              id="complaint-item"
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g., Loose Turmeric Powder / Paracetamol strip"
              required
              className="w-full min-h-[46px] rounded-xl border border-[#D4DDD8] bg-[#FAFBFB] px-3.5 py-2.5 text-sm text-[#12201B]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-[#12201B]">
              {language === 'hi' ? 'किसे शिकायत भेजें' : 'Authority'}
            </span>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#EAEFED]">
              {(['FSSAI', 'CDSCO', 'BOTH'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAuthorityType(opt)}
                  className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                    authorityType === opt
                      ? 'bg-white text-[#0D6E52] shadow-sm'
                      : 'text-[#51615B] hover:text-[#12201B]'
                  }`}
                >
                  {opt === 'BOTH' ? 'Both' : opt}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="complaint-shop" className="block text-sm font-medium text-[#12201B]">
              {language === 'hi' ? 'दुकान / विक्रेता का नाम' : 'Shop or Seller Name'}
            </label>
            <input
              id="complaint-shop"
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g., Local kirana store / Pharmacy"
              className="w-full min-h-[46px] rounded-xl border border-[#D4DDD8] bg-[#FAFBFB] px-3.5 py-2.5 text-sm text-[#12201B]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="complaint-city" className="block text-sm font-medium text-[#12201B]">
                {language === 'hi' ? 'शहर / राज्य' : 'City & State'}
              </label>
              <input
                id="complaint-city"
                type="text"
                value={cityState}
                onChange={(e) => setCityState(e.target.value)}
                placeholder="e.g., Pune, Maharashtra"
                className="w-full min-h-[46px] rounded-xl border border-[#D4DDD8] bg-[#FAFBFB] px-3.5 py-2.5 text-sm text-[#12201B]"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="complaint-date" className="block text-sm font-medium text-[#12201B]">
                {language === 'hi' ? 'खरीद की तारीख' : 'Purchase Date'}
              </label>
              <input
                id="complaint-date"
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-[#D4DDD8] bg-[#FAFBFB] px-3.5 py-2.5 text-sm text-[#12201B] tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="complaint-name" className="block text-sm font-medium text-[#12201B]">
              {language === 'hi' ? 'आपका नाम (वैकल्पिक)' : 'Your Name (Optional)'}
            </label>
            <input
              id="complaint-name"
              type="text"
              value={complainantName}
              onChange={(e) => setComplainantName(e.target.value)}
              placeholder="e.g., Rajesh Sharma"
              className="w-full min-h-[46px] rounded-xl border border-[#D4DDD8] bg-[#FAFBFB] px-3.5 py-2.5 text-sm text-[#12201B]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="complaint-notes" className="block text-sm font-medium text-[#12201B]">
              {language === 'hi' ? 'समस्या का विवरण' : 'What looked wrong?'}
            </label>
            <textarea
              id="complaint-notes"
              rows={3}
              value={additionalDetails}
              onChange={(e) => setAdditionalDetails(e.target.value)}
              placeholder="e.g., Overwritten expiry date, water turned neon yellow..."
              className="w-full rounded-xl border border-[#D4DDD8] bg-[#FAFBFB] px-3.5 py-2.5 text-sm text-[#12201B]"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl bg-[#FDF0F0] border border-[#F3CACA] px-4 py-3 text-sm text-[#991B1B]">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#C82828] hover:bg-[#A61E1E] disabled:bg-[#DCA4A4] text-white text-sm font-semibold px-5 py-3 transition-colors active:scale-[0.99]"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>{language === 'hi' ? 'ड्राफ्ट तैयार हो रहा...' : 'Drafting letter...'}</span>
              </>
            ) : (
              <>
                <FileWarning className="w-5 h-5" />
                <span>
                  {language === 'hi' ? 'शिकायत ड्राफ्ट बनाएं' : 'Generate Official Draft'}
                </span>
              </>
            )}
          </button>
        </form>

        {/* Output draft */}
        <div className="lg:col-span-7">
          {draft ? (
            <div className="rounded-2xl border border-[#E0E6E3] bg-white overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#EDF1EF]">
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EAEFED]">
                  <button
                    type="button"
                    onClick={() => setDraftTab('en')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      draftTab === 'en'
                        ? 'bg-white text-[#12201B] shadow-sm'
                        : 'text-[#51615B] hover:text-[#12201B]'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftTab('hi')}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      draftTab === 'hi'
                        ? 'bg-white text-[#12201B] shadow-sm'
                        : 'text-[#51615B] hover:text-[#12201B]'
                    }`}
                  >
                    हिंदी
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D6E52] hover:bg-[#095741] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4DDD8] bg-white hover:bg-[#F2F5F3] text-[#12201B] text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>Save .txt</span>
                  </button>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <p className="text-xs font-medium text-[#51615B]">To: {draft.authorityName}</p>
                  <p className="text-base font-semibold text-[#12201B] mt-1">
                    {activeSubject}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAFBFB] border border-[#E6ECE9] p-4 text-sm text-[#1F2F29] leading-relaxed whitespace-pre-wrap">
                  {activeBody}
                </div>

                {draft.checklistItems.length > 0 && (
                  <div className="pt-3 border-t border-[#EDF1EF] space-y-2">
                    <h3 className="text-sm font-semibold text-[#12201B]">
                      {language === 'hi'
                        ? 'ये सबूत संभाल कर रखें'
                        : 'Keep this evidence ready'}
                    </h3>
                    <ul className="space-y-1.5 text-sm text-[#42544D]">
                      {draft.checklistItems.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="font-mono tabular-nums text-xs text-[#0D6E52] mt-0.5">
                            {idx + 1}.
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#C7D2CC] bg-white/70 p-8 sm:p-10 text-center space-y-2">
              <FileWarning className="w-10 h-10 text-[#9AA9A2] mx-auto mb-2" />
              <p className="text-base font-semibold text-[#12201B]">
                {language === 'hi'
                  ? 'आपका शिकायत पत्र यहां दिखाई देगा'
                  : 'Your complaint draft will appear here'}
              </p>
              <p className="text-sm text-[#51615B] max-w-md mx-auto">
                {language === 'hi'
                  ? 'बाईं ओर जानकारी भरें और "शिकायत ड्राफ्ट बनाएं" दबाएं। आप इसे कॉपी करके FSSAI ऐप या पोर्टल पर भेज सकते हैं।'
                  : 'Fill in the basic details on the left and generate a formal English & Hindi letter ready to submit on foscos.fssai.gov.in or the Food Safety Connect app.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
