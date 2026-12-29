import { ScanRecord } from '../types';

const STORAGE_KEY = 'pureray_ai_v1_history';
const LEGACY_KEYS = ['pureray_ai_scan_history_v1', 'milaawat_radar_scan_history_v1'];
const FEEDBACK_KEY = 'pureray_ai_v1_feedback';
const MAX_ITEMS = 25;

function normalizeLegacyRecord(raw: unknown): ScanRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const rec = raw as Record<string, unknown>;
  const r = rec.result as Record<string, unknown> | undefined;
  if (!r || typeof r !== 'object') return null;

  // Already v1 shape
  if ('evidenceBox' in r && 'dietaryStatus' in r && 'healthAlerts' in r) {
    return rec as unknown as ScanRecord;
  }

  // Upgrade older saved scans cleanly without crashing
  const oldPack = (r.packagingDetails ?? {}) as Record<string, string>;
  const rawVerdict = String(r.verdict || 'CAUTION');
  const verdict =
    rawVerdict === 'SAFE'
      ? 'SAFE'
      : rawVerdict === 'FAKE_ALERT' || rawVerdict === 'ALERT'
        ? 'ALERT'
        : 'CAUTION';
  const defaultScore = verdict === 'SAFE' ? 85 : verdict === 'ALERT' ? 30 : 58;
  const fssai = oldPack.fssaiOrLicense || oldPack.fssaiNumber || 'Not visible';

  return {
    id: String(rec.id || Date.now()),
    createdAt: String(rec.createdAt || new Date().toISOString()),
    mode: rec.mode === 'purity' ? 'purity' : 'product',
    thumbnailDataUrl: String(rec.thumbnailDataUrl || ''),
    result: {
      photoQuality: 'CLEAR',
      verdict,
      safetyScore: defaultScore,
      itemCategory: rec.mode === 'purity' ? 'chemical_test' : rec.mode === 'medicine' ? 'medicine' : 'food',
      verdictTitleEn: String(r.verdictTitleEn || verdict),
      verdictTitleHi: String(r.verdictTitleHi || (verdict === 'SAFE' ? 'सुरक्षित' : verdict === 'ALERT' ? 'सतर्क रहें' : 'सावधानी बरतें')),
      itemDetected: String(r.itemDetected || 'Scanned Item'),
      summaryEn: String(r.summaryEn || ''),
      summaryHi: String(r.summaryHi || ''),
      packagingDetails: {
        brandOrLabel: oldPack.brandName || oldPack.brandOrLabel || 'Not visible',
        fssaiNumber: fssai,
        fssaiFormatValid: /^\d{14}$/.test(fssai.replace(/\s+/g, '')) ? 'valid' : 'not_applicable',
        batchNumber: oldPack.batchNumber || 'Not visible',
        expiryDate: oldPack.expiryDate || 'Not visible',
        mrpText: oldPack.mrpText || 'Not visible',
        hologramOrSpellingNotes: 'Legacy saved scan',
      },
      ingredientsOrSalts: [],
      dietaryStatus: {
        vegStatus: 'Unknown',
        jainFriendly: 'Check Label',
        halalStatus: 'Check Label',
        noteEn: 'Verify printed symbols on the original pack.',
        noteHi: 'मूल पैकेट पर बने चिह्न स्वयं जांचें।',
      },
      healthAlerts: [],
      checks: Array.isArray(r.checks) ? (r.checks as ScanRecord['result']['checks']) : [],
      evidenceBox: {
        exactObservations: Array.isArray(r.redFlags) && r.redFlags.length ? (r.redFlags as string[]) : ['Saved from previous PureRay AI scan'],
        guidelineSource: 'FSSAI Consumer Guidance',
        guidelineRefEn: 'Visual screening saved on device.',
        guidelineRefHi: 'डिवाइस पर सहेजी गई प्राथमिक दृश्य जांच।',
        verificationTipEn: 'Cross-check license numbers on foscos.fssai.gov.in.',
        verificationTipHi: 'लाइसेंस नंबर foscos.fssai.gov.in पर जांचें।',
      },
      redFlags: Array.isArray(r.redFlags) ? (r.redFlags as string[]) : [],
      nextStepsEn: Array.isArray(r.nextStepsEn) ? (r.nextStepsEn as string[]) : [],
      nextStepsHi: Array.isArray(r.nextStepsHi) ? (r.nextStepsHi as string[]) : [],
      shouldReport: Boolean(r.shouldReport),
      authorityType: r.authorityType === 'CDSCO' || r.authorityType === 'BOTH' ? r.authorityType : 'FSSAI',
    },
  };
}

export function loadScanHistory(): ScanRecord[] {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      LEGACY_KEYS.map((k) => window.localStorage.getItem(k)).find(Boolean);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeLegacyRecord)
      .filter((x): x is ScanRecord => x !== null)
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function saveScanRecord(record: ScanRecord): ScanRecord[] {
  const existing = loadScanHistory().filter((item) => item.id !== record.id);
  const next = [record, ...existing].slice(0, MAX_ITEMS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return next;
}

export function deleteScanRecord(id: string): ScanRecord[] {
  const next = loadScanHistory().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function clearScanHistory(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    LEGACY_KEYS.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}

export function saveLocalFeedback(entry: { rating: number; message: string }): void {
  try {
    const raw = window.localStorage.getItem(FEEDBACK_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = [
      { ...entry, createdAt: new Date().toISOString() },
      ...(Array.isArray(list) ? list : []),
    ].slice(0, 20);
    window.localStorage.setItem(FEEDBACK_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
}
