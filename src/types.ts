export type LanguageMode = 'both' | 'hi' | 'en';

export type AppTab = 'scan' | 'test' | 'history';

export type ScanMode = 'product' | 'purity';

export type ProductCategory = 'auto' | 'food' | 'medicine' | 'cosmetic';

export type PurityTestId =
  | 'turmeric_metanil'
  | 'milk_starch'
  | 'milk_detergent'
  | 'chilli_dye'
  | 'honey_syrup';

export type VerdictType = 'SAFE' | 'CAUTION' | 'ALERT' | 'UNCLEAR_PHOTO';

export type PhotoQuality = 'CLEAR' | 'BLURRY' | 'DARK' | 'IRRELEVANT';

export interface AnalysisCheck {
  labelEn: string;
  labelHi: string;
  status: 'pass' | 'fail' | 'warn';
  detailEn: string;
  detailHi: string;
}

export interface PackagingDetails {
  brandOrLabel: string;
  fssaiNumber: string;
  fssaiFormatValid: 'valid' | 'invalid' | 'missing' | 'not_applicable';
  batchNumber: string;
  expiryDate: string;
  mrpText: string;
  hologramOrSpellingNotes: string;
}

export interface DietaryStatus {
  vegStatus: 'Veg' | 'Non-Veg' | 'Vegan' | 'Unknown' | 'N/A';
  jainFriendly: 'Yes' | 'No' | 'Check Label' | 'N/A';
  halalStatus: 'Certified' | 'Unclear' | 'Check Label' | 'N/A';
  noteEn: string;
  noteHi: string;
}

export interface HealthAlertItem {
  condition: 'diabetes' | 'blood_pressure' | 'allergy';
  labelEn: string;
  labelHi: string;
  status: 'safe' | 'caution' | 'alert' | 'unknown';
  detailEn: string;
  detailHi: string;
}

export interface IngredientNote {
  name: string;
  roleEn: string;
  roleHi: string;
  concern: 'low' | 'moderate' | 'high';
}

export interface EvidenceBox {
  exactObservations: string[];
  guidelineSource: string;
  guidelineRefEn: string;
  guidelineRefHi: string;
  verificationTipEn: string;
  verificationTipHi: string;
}

export interface AnalysisResult {
  photoQuality: PhotoQuality;
  verdict: VerdictType;
  safetyScore: number | null; // 0-100 when CLEAR, null when UNCLEAR_PHOTO
  itemCategory: 'food' | 'drink' | 'medicine' | 'cosmetic' | 'chemical_test' | 'unknown';
  verdictTitleEn: string;
  verdictTitleHi: string;
  itemDetected: string;
  summaryEn: string;
  summaryHi: string;
  packagingDetails: PackagingDetails;
  ingredientsOrSalts: IngredientNote[];
  dietaryStatus: DietaryStatus;
  healthAlerts: HealthAlertItem[];
  checks: AnalysisCheck[];
  evidenceBox: EvidenceBox;
  redFlags: string[];
  nextStepsEn: string[];
  nextStepsHi: string[];
  shouldReport: boolean;
  authorityType: 'FSSAI' | 'CDSCO' | 'BOTH';
}

export interface ScanRecord {
  id: string;
  createdAt: string;
  mode: ScanMode;
  testType?: PurityTestId;
  thumbnailDataUrl: string;
  result: AnalysisResult;
}

export interface ComplaintDraft {
  subjectEn: string;
  subjectHi: string;
  authorityName: string;
  bodyEn: string;
  bodyHi: string;
  checklistItems: string[];
}

export interface PurityTestGuide {
  id: PurityTestId;
  nameEn: string;
  nameHi: string;
  reagentEn: string;
  reagentHi: string;
  detectsEn: string;
  detectsHi: string;
  imageUrl: string;
  imageAlt: string;
  timerSeconds: number;
  guidelineRef: string;
  steps: { en: string; hi: string }[];
  pureSignEn: string;
  pureSignHi: string;
  alertSignEn: string;
  alertSignHi: string;
  photoTipEn: string;
  photoTipHi: string;
}
