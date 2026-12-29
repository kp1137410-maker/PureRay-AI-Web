import { useState } from 'react';
import { ScanLine, FlaskConical, History, Phone, MessageSquare } from 'lucide-react';
import {
  AnalysisResult,
  AppTab,
  LanguageMode,
  PurityTestId,
  ScanMode,
  ScanRecord,
} from './types';
import { PreparedImage } from './utils/image';
import {
  clearScanHistory,
  deleteScanRecord,
  loadScanHistory,
  saveScanRecord,
} from './utils/storage';
import { PureRayLogo } from './components/PureRayLogo';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ProductScannerTab } from './components/ProductScannerTab';
import { ChemicalTestTab } from './components/ChemicalTestTab';
import { HistoryTab } from './components/HistoryTab';
import { ResultView } from './components/ResultView';
import { ComplaintView } from './components/ComplaintView';
import { FeedbackModal } from './components/FeedbackModal';

const LANGUAGE_CYCLE: { id: LanguageMode; label: string }[] = [
  { id: 'both', label: 'HI + EN' },
  { id: 'hi', label: 'हिंदी' },
  { id: 'en', label: 'EN' },
];

export default function App() {
  // 1-second instant start straight into Tab 1 (Product & Medicine X-Ray)
  const [activeTab, setActiveTab] = useState<AppTab>('scan');
  const [language, setLanguage] = useState<LanguageMode>('both');
  const [history, setHistory] = useState<ScanRecord[]>(() => loadScanHistory());

  const [subView, setSubView] = useState<'tab' | 'result' | 'complaint'>('tab');
  const [activeResult, setActiveResult] = useState<AnalysisResult | null>(null);
  const [activeImageUrl, setActiveImageUrl] = useState('');
  const [activeMode, setActiveMode] = useState<ScanMode>('product');
  const [activeScannedAt, setActiveScannedAt] = useState<string | undefined>(undefined);
  const [lastOriginTab, setLastOriginTab] = useState<AppTab>('scan');
  const [showFeedback, setShowFeedback] = useState(false);

  const cycleLanguage = () => {
    const idx = LANGUAGE_CYCLE.findIndex((item) => item.id === language);
    setLanguage(LANGUAGE_CYCLE[(idx + 1) % LANGUAGE_CYCLE.length].id);
  };

  const currentLangLabel =
    LANGUAGE_CYCLE.find((item) => item.id === language)?.label ?? 'HI + EN';

  const switchTab = (tab: AppTab) => {
    setActiveTab(tab);
    setSubView('tab');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalysisComplete = ({
    mode,
    testType,
    image,
    result,
  }: {
    mode: ScanMode;
    testType?: PurityTestId;
    image: PreparedImage;
    result: AnalysisResult;
  }) => {
    const nowIso = new Date().toISOString();
    setActiveMode(mode);
    setActiveImageUrl(image.dataUrl);
    setActiveResult(result);
    setActiveScannedAt(nowIso);
    setLastOriginTab(mode === 'purity' ? 'test' : 'scan');

    const record: ScanRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: nowIso,
      mode,
      testType,
      thumbnailDataUrl: image.thumbnailDataUrl,
      result,
    };
    setHistory(saveScanRecord(record));
    setSubView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenRecord = (record: ScanRecord) => {
    setActiveMode(record.mode);
    setActiveImageUrl(record.thumbnailDataUrl);
    setActiveResult(record.result);
    setActiveScannedAt(record.createdAt);
    setLastOriginTab('history');
    setSubView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteRecord = (id: string) => {
    setHistory(deleteScanRecord(id));
  };

  const handleClearHistory = () => {
    clearScanHistory();
    setHistory([]);
  };

  const tabs: {
    id: AppTab;
    labelEn: string;
    labelHi: string;
    shortEn: string;
    shortHi: string;
    Icon: typeof ScanLine;
  }[] = [
    {
      id: 'scan',
      labelEn: 'Product & Medicine X-Ray',
      labelHi: 'पैकेट / दवाई स्कैन',
      shortEn: 'Scan',
      shortHi: 'स्कैन',
      Icon: ScanLine,
    },
    {
      id: 'test',
      labelEn: '30-Sec Kitchen Test',
      labelHi: '30-Sec केमिकल टेस्ट',
      shortEn: '30s Test',
      shortHi: 'केमिकल टेस्ट',
      Icon: FlaskConical,
    },
    {
      id: 'history',
      labelEn: 'Saved History',
      labelHi: 'मेरी जाँच',
      shortEn: 'History',
      shortHi: 'मेरी जाँच',
      Icon: History,
    },
  ];

  const isTabHighlighted = (id: AppTab) =>
    subView === 'tab' ? activeTab === id : lastOriginTab === id;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8F7] text-[#12201B]">
      {/* Compact 1-line Gratitude Header Strip */}
      <div className="bg-[#09523D] text-white px-3 py-1.5 text-center">
        <p className="text-[11px] sm:text-xs font-medium truncate">
          {language === 'en'
            ? '🙏 Welcome to PureRay AI — Thank you for choosing purity for your family'
            : '🙏 PureRay AI में स्वागत है — अपने परिवार की शुद्धता चुनने के लिए धन्यवाद'}
        </p>
      </div>

      {/* Compact Sticky App Header (3-zone contract) */}
      <header className="sticky top-0 z-30 h-13 sm:h-14 bg-white/95 backdrop-blur-md border-b border-[#DCE3DF]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => switchTab('scan')}
            className="inline-flex items-center gap-2.5 text-base sm:text-lg font-bold tracking-tight text-[#12201B] whitespace-nowrap shrink-0"
          >
            <PureRayLogo className="w-9 h-9 sm:w-10 sm:h-10" />
            <span>PureRay AI</span>
          </button>

          {/* Desktop 3 clean single-line tabs */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {tabs.map(({ id, labelEn, labelHi }) => {
              const active = isTabHighlighted(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => switchTab(id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-[#0D6E52] border-[#0D6E52]'
                      : 'text-[#51615B] border-transparent hover:text-[#12201B]'
                  }`}
                >
                  {language === 'hi' ? labelHi : labelEn}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={cycleLanguage}
            className="min-h-[36px] px-3 py-1 rounded-lg bg-[#EAF7F0] hover:bg-[#D7EFE2] text-[#0D6E52] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            title="Switch Hindi / English"
          >
            {currentLangLabel}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-10">
        {subView === 'tab' && (
          <div className="space-y-5">
            {/* Instant visible 3-tab switch header for fast thumb switching */}
            {activeTab === 'scan' && (
              <div className="max-w-3xl mx-auto flex items-baseline justify-between gap-3">
                <h1 className="text-lg sm:text-xl font-bold text-[#12201B]">
                  {language === 'hi'
                    ? 'पैकेट / दवाई स्कैन'
                    : language === 'en'
                      ? 'Product & Medicine X-Ray'
                      : 'पैकेट / दवाई स्कैन · X-Ray'}
                </h1>
                <a
                  href="tel:1800112100"
                  className="text-xs font-mono tabular-nums font-semibold text-[#0D6E52] hover:underline whitespace-nowrap shrink-0"
                >
                  FSSAI: 1800-11-2100
                </a>
              </div>
            )}

            {activeTab === 'scan' && (
              <ProductScannerTab
                language={language}
                onAnalysisComplete={handleAnalysisComplete}
              />
            )}

            {activeTab === 'test' && (
              <ChemicalTestTab
                language={language}
                onAnalysisComplete={handleAnalysisComplete}
              />
            )}

            {activeTab === 'history' && (
              <HistoryTab
                language={language}
                history={history}
                onOpenRecord={handleOpenRecord}
                onDeleteRecord={handleDeleteRecord}
                onClearHistory={handleClearHistory}
                onGoScan={() => switchTab('scan')}
              />
            )}
          </div>
        )}

        {subView === 'result' && activeResult && (
          <ResultView
            language={language}
            result={activeResult}
            imageUrl={activeImageUrl}
            mode={activeMode}
            scannedAtIso={activeScannedAt}
            onBack={() => setSubView('tab')}
            onScanAgain={() => {
              const target = lastOriginTab === 'test' ? 'test' : 'scan';
              setActiveTab(target);
              setSubView('tab');
            }}
            onOpenComplaint={() => {
              setSubView('complaint');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {subView === 'complaint' && (
          <ComplaintView
            language={language}
            prefill={activeResult}
            onBack={() => setSubView(activeResult ? 'result' : 'tab')}
          />
        )}

        {/* Mobile inline helpline & feedback bar at bottom of scroll */}
        <div className="mt-8 pt-4 border-t border-[#E0E6E3] flex flex-wrap items-center justify-between gap-3 text-xs text-[#51615B] md:hidden">
          <a
            href="tel:1800112100"
            className="inline-flex items-center gap-1.5 font-semibold text-[#0D6E52] tabular-nums"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>FSSAI: 1800-11-2100</span>
          </a>
          <div className="flex items-center gap-3">
            <PWAInstallButton language={language} variant="footer" />
            <button
              type="button"
              onClick={() => setShowFeedback(true)}
              className="inline-flex items-center gap-1 font-medium text-[#51615B] hover:text-[#0D6E52]"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{language === 'hi' ? 'सुझाव' : 'Feedback'}</span>
            </button>
          </div>
        </div>
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-[#DCE3DF] bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4 text-xs text-[#51615B]">
          <span className="inline-flex items-center gap-2">
            <PureRayLogo className="w-5 h-5 rounded-md" />
            <span>
              PureRay AI · Visual awareness screening only (not lab testing or medical advice)
            </span>
          </span>
          <div className="flex items-center gap-4 shrink-0">
            <PWAInstallButton language={language} variant="footer" />
            <button
              type="button"
              onClick={() => setShowFeedback(true)}
              className="inline-flex items-center gap-1 hover:text-[#0D6E52] transition-colors whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Feedback</span>
            </button>
            <a href="tel:1800112100" className="font-mono tabular-nums hover:text-[#0D6E52] transition-colors whitespace-nowrap">
              FSSAI Helpline: 1800-11-2100
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed 3-Tab Bottom Navigation */}
      <nav
        aria-label="Primary tabs"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#DCE3DF] pb-safe"
      >
        <div className="grid grid-cols-3 h-14">
          {tabs.map(({ id, shortEn, shortHi, Icon }) => {
            const active = isTabHighlighted(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#0D6E52]' : 'text-[#5C6D67] hover:text-[#12201B]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
                <span className="text-[11px] font-semibold leading-none whitespace-nowrap">
                  {language === 'hi' ? shortHi : shortEn}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {showFeedback && (
        <FeedbackModal language={language} onClose={() => setShowFeedback(false)} />
      )}
    </div>
  );
}
