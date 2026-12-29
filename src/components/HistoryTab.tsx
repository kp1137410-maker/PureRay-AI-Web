import React, { useState } from 'react';
import { Trash2, History, Camera, FlaskConical, HelpCircle } from 'lucide-react';
import { LanguageMode, ScanRecord } from '../types';

interface HistoryTabProps {
  language: LanguageMode;
  history: ScanRecord[];
  onOpenRecord: (record: ScanRecord) => void;
  onDeleteRecord: (id: string) => void;
  onClearHistory: () => void;
  onGoScan: () => void;
}

export const HistoryTab: React.FC<HistoryTabProps> = ({
  language,
  history,
  onOpenRecord,
  onDeleteRecord,
  onClearHistory,
  onGoScan,
}) => {
  const [filter, setFilter] = useState<'all' | 'product' | 'purity'>('all');

  const filtered = history.filter((item) => {
    if (filter === 'all') return true;
    return item.mode === filter;
  });

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  if (history.length === 0) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl border border-dashed border-[#C7D2CC] bg-white p-8 sm:p-10 text-center space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[#EAF7F0] text-[#0D6E52] flex items-center justify-center">
          <History className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-[#12201B]">
            {language === 'hi' ? 'अभी कोई जाँच सहेजी नहीं है' : 'No saved scans yet'}
          </h2>
          <p className="text-sm text-[#51615B]">
            {language === 'hi'
              ? 'आपके द्वारा स्कैन की गई सभी रिपोर्ट ऑफलाइन इस फोन पर सुरक्षित रहेंगी।'
              : 'Every packet, medicine, or 30-second test you scan is saved offline on this phone.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoScan}
          className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D6E52] hover:bg-[#095741] text-white text-sm font-semibold px-6 py-3 transition-colors"
        >
          <Camera className="w-4 h-4" />
          <span>{language === 'hi' ? 'पहला स्कैन करें' : 'Start First Scan'}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#12201B]">
            {language === 'hi'
              ? 'मेरी सहेजी गई जाँच'
              : language === 'en'
                ? 'Saved Scan History'
                : 'मेरी जाँच · Saved History'}
          </h2>
          <p className="text-xs text-[#51615B]">
            {language === 'hi'
              ? `ऑफलाइन फोन स्टोरेज · ${history.length} रिकॉर्ड`
              : `Saved offline on this device · ${history.length} scans`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClearHistory}
          className="min-h-[40px] px-3 text-xs font-medium text-[#51615B] hover:text-[#C82828] transition-colors whitespace-nowrap"
        >
          {language === 'hi' ? 'सभी हटाएं' : 'Clear all'}
        </button>
      </div>

      {/* Filter segmented bar */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#E9EFEC]">
        {(
          [
            { id: 'all', en: 'All', hi: 'सभी' },
            { id: 'product', en: 'Packets & Meds', hi: 'पैकेट / दवाई' },
            { id: 'purity', en: '30s Tests', hi: 'केमिकल टेस्ट' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              filter === tab.id
                ? 'bg-white text-[#0D6E52] shadow-sm'
                : 'text-[#51615B] hover:text-[#12201B]'
            }`}
          >
            {language === 'hi' ? tab.hi : tab.en}
          </button>
        ))}
      </div>

      <div className="divide-y divide-[#E6ECE9] rounded-2xl border border-[#DCE3DF] bg-white overflow-hidden">
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-[#51615B]">
            {language === 'hi' ? 'इस श्रेणी में कोई रिकॉर्ड नहीं।' : 'No scans in this filter yet.'}
          </p>
        ) : (
          filtered.map((record) => {
            const { verdict, safetyScore, itemDetected } = record.result;
            const isSafe = verdict === 'SAFE';
            const isAlert = verdict === 'ALERT';
            const isUnclear = verdict === 'UNCLEAR_PHOTO';

            const scoreBg = isSafe
              ? 'bg-[#EAF7F0] text-[#0F7A47]'
              : isAlert
                ? 'bg-[#FDF0F0] text-[#C82828]'
                : isUnclear
                  ? 'bg-[#F1F5F9] text-[#475569]'
                  : 'bg-[#FEF7EA] text-[#B45309]';

            return (
              <div
                key={record.id}
                className="flex items-center gap-3 p-3.5 sm:p-4 hover:bg-[#F7FAF8] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenRecord(record)}
                  className="flex-1 flex items-center gap-3.5 text-left min-w-0"
                >
                  {record.thumbnailDataUrl ? (
                    <img
                      src={record.thumbnailDataUrl}
                      alt={itemDetected}
                      className="w-14 h-14 rounded-xl object-cover border border-[#E0E6E3] shrink-0 bg-[#F2F5F3]"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-[#EAF7F0] text-[#0D6E52] flex items-center justify-center shrink-0">
                      {record.mode === 'purity' ? (
                        <FlaskConical className="w-6 h-6" />
                      ) : (
                        <Camera className="w-6 h-6" />
                      )}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#12201B] truncate">
                      {itemDetected}
                    </p>
                    <p className="text-xs text-[#51615B] mt-0.5 tabular-nums">
                      {record.mode === 'purity'
                        ? language === 'hi'
                          ? 'केमिकल टेस्ट'
                          : 'Reaction Test'
                        : language === 'hi'
                          ? 'पैकेट / दवाई'
                          : 'Product X-Ray'}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {formatDate(record.createdAt)}
                    </p>
                  </div>

                  <div
                    className={`min-w-[52px] h-11 rounded-xl px-2 flex flex-col items-center justify-center shrink-0 ${scoreBg}`}
                  >
                    {safetyScore !== null ? (
                      <>
                        <span className="font-mono tabular-nums text-sm font-bold leading-none">
                          {safetyScore}
                        </span>
                        <span className="text-[10px] font-medium leading-none mt-0.5">/100</span>
                      </>
                    ) : (
                      <HelpCircle className="w-5 h-5" />
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteRecord(record.id)}
                  aria-label="Delete saved scan"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#6B7A74] hover:text-[#C82828] rounded-xl transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
