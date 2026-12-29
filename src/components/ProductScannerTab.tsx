import React, { useState } from 'react';
import {
  ScanLine,
  Pill,
  UtensilsCrossed,
  Sparkles,
  Loader2,
  AlertCircle,
  SearchCheck,
} from 'lucide-react';
import { AnalysisResult, LanguageMode, ProductCategory } from '../types';
import { PreparedImage } from '../utils/image';
import { CameraCapture } from './CameraCapture';

interface ProductScannerTabProps {
  language: LanguageMode;
  onAnalysisComplete: (payload: {
    mode: 'product';
    image: PreparedImage;
    result: AnalysisResult;
  }) => void;
}

export const ProductScannerTab: React.FC<ProductScannerTabProps> = ({
  language,
  onAnalysisComplete,
}) => {
  const [category, setCategory] = useState<ProductCategory>('auto');
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAnalysis = async (imgToAnalyze: PreparedImage) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'product',
          productCategory: category,
          imageBase64: imgToAnalyze.base64,
          mimeType: imgToAnalyze.mimeType,
          notes: notes.trim() || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.result) {
        throw new Error(data.error || 'Could not analyze image.');
      }
      onAnalysisComplete({
        mode: 'product',
        image: imgToAnalyze,
        result: data.result as AnalysisResult,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not complete scan. Please try again with a clearer photo.'
      );
    } finally {
      setLoading(false);
    }
  };

  const categories: {
    id: ProductCategory;
    labelEn: string;
    labelHi: string;
    Icon: typeof ScanLine;
  }[] = [
    { id: 'auto', labelEn: 'Auto', labelHi: 'ऑटो', Icon: ScanLine },
    { id: 'food', labelEn: 'Food/Drink', labelHi: 'खाना/पेय', Icon: UtensilsCrossed },
    { id: 'medicine', labelEn: 'Medicine', labelHi: 'दवाई', Icon: Pill },
    { id: 'cosmetic', labelEn: 'Cosmetic', labelHi: 'कॉस्मेटिक', Icon: Sparkles },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Compact category selector */}
      <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-[#E9EFEC]">
        {categories.map(({ id, labelEn, labelHi, Icon }) => {
          const active = category === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setCategory(id)}
              className={`min-h-[44px] flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 px-2 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white text-[#0D6E52] shadow-sm'
                  : 'text-[#51615B] hover:text-[#12201B]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{language === 'hi' ? labelHi : labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Instant Lens-style scanner (Camera + Gallery) */}
      <CameraCapture
        language={language}
        value={image}
        onChange={(next) => {
          setImage(next);
          setError(null);
        }}
        guideLabelHi="पैकेट, दवाई का पत्ता, बैच/एक्सपायरी या FSSAI नंबर साफ़ दिखाएं"
        guideLabelEn="Frame food packet, drink, cosmetic, or medicine label in daylight"
        disabled={loading}
      />

      {image && (
        <div className="rounded-2xl border border-[#DCE3DF] bg-white p-4 space-y-3.5">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={250}
            placeholder={
              language === 'hi'
                ? 'वैकल्पिक: क्या आप किसी खास चीज़ (जैसे शुगर, एलर्जी, सील) की जांच चाहते हैं?'
                : 'Optional: ask about sugar, allergy, expiry date, or FSSAI code...'
            }
            className="w-full min-h-[44px] rounded-xl border border-[#D4DDD8] bg-[#FAFBFB] px-3.5 py-2 text-sm text-[#12201B] placeholder:text-[#788882]"
          />

          <button
            type="button"
            onClick={() => runAnalysis(image)}
            disabled={loading}
            className="w-full min-h-[54px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#0D6E52] hover:bg-[#095741] disabled:bg-[#B2C2BC] text-white text-base font-semibold px-6 py-3.5 transition-colors active:scale-[0.99]"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>
                  {language === 'hi'
                    ? 'PureRay AI स्कैन कर रहा है...'
                    : 'Scanning label & safety cues...'}
                </span>
              </>
            ) : (
              <>
                <SearchCheck className="w-5 h-5" />
                <span>
                  {language === 'hi'
                    ? 'अभी शुद्धता स्कोर देखें (0–100)'
                    : 'Get 0–100 Safety Score'}
                </span>
              </>
            )}
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl bg-[#FDF0F0] border border-[#F3CACA] px-4 py-3 text-sm text-[#991B1B]">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Calm, compact feature strip below scanner (zero clutter) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E0E6E3] text-xs text-[#51615B]">
        <div>
          <p className="font-semibold text-[#12201B]">
            {language === 'hi' ? '0–100 सुरक्षा स्कोर' : '0–100 Safety Score'}
          </p>
          <p className="mt-0.5 leading-relaxed">
            {language === 'hi'
              ? '14-अंकों का FSSAI नंबर, बैच/एक्सपायरी और स्पेलिंग जांच'
              : '14-digit FSSAI check, batch, expiry & hologram/spelling cues'}
          </p>
        </div>
        <div>
          <p className="font-semibold text-[#12201B]">
            {language === 'hi' ? 'आहार और स्वास्थ्य अलर्ट' : 'Diet & Health Alerts'}
          </p>
          <p className="mt-0.5 leading-relaxed">
            {language === 'hi'
              ? 'वेज/नॉन-वेज/जैन/हलाल और डायबिटीज, BP व एलर्जी सूचना'
              : 'Veg/Non-Veg/Jain/Halal plus Diabetes, High-BP & Allergy checks'}
          </p>
        </div>
        <div>
          <p className="font-semibold text-[#12201B]">
            {language === 'hi' ? 'स्पष्ट सबूत व आवाज़' : 'Proof Box & Voice'}
          </p>
          <p className="mt-0.5 leading-relaxed">
            {language === 'hi'
              ? 'फ़ोटो से पढ़े गए शब्द, FSSAI नियम, बोलकर सुनें व WhatsApp कार्ड'
              : 'Exact words read, FSSAI reference, audio readout & shareable card'}
          </p>
        </div>
      </div>
    </div>
  );
};
