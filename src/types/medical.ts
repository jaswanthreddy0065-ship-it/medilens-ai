export type SupportedLanguage = 'en' | 'te' | 'hi';

export type ParameterStatus = 'within_range' | 'above_range' | 'below_range' | 'unavailable';

export type ParameterConfidence = 'high' | 'uncertain';

export interface MedicalParameter {
  id: string;
  testName: string;
  category: string;
  measuredValue: string;
  numericValue: number | null;
  unit: string;
  referenceRangeText: string;
  referenceMin: number | null;
  referenceMax: number | null;
  status: ParameterStatus;
  confidence: ParameterConfidence;
  simpleExplanation: string;
  importantContext: string;
}

export interface ReportSummary {
  overview: string;
  keyObservations: string[];
  questionsForDoctor: string[];
  limitationsAndCaveats: string[];
}

export interface ExtractedHealthProfile {
  patientName?: string;
  age?: number | null;
  gender?: GenderOption;
  bloodGroup?: string;
  heightCm?: number | null;
  weightKg?: number | null;
  spo2Percent?: number | null;
  bpSystolic?: number | null;
  bpDiastolic?: number | null;
  heartRateBpm?: number | null;
  temperatureC?: number | null;
  bloodSugarMgDl?: number | null;
  allergies?: string;
  chronicConditions?: string;
  primaryDoctor?: string;
  emergencyContact?: string;
  notes?: string;
}

export interface AnalyzedReport {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  analyzedAt: string;
  language: SupportedLanguage;
  isSampleDemo: boolean;
  reportTitle: string;
  labName: string;
  reportDate: string;
  patientContextNote: string;
  parameters: MedicalParameter[];
  summary: ReportSummary;
  medicalDisclaimer: string;
  extractedDemographics?: ExtractedHealthProfile;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  language: SupportedLanguage;
}

export interface AnalysisHistoryItem {
  id: string;
  reportTitle: string;
  fileName: string;
  analyzedAt: string;
  parameterCount: number;
  outOfRangeCount: number;
  isSampleDemo: boolean;
  language: SupportedLanguage;
}

export type GenderOption = 'female' | 'male' | 'other' | 'prefer_not_to_say';

export interface PatientHealthResume {
  patientName: string;
  age: number | null;
  gender: GenderOption;
  bloodGroup: string;
  heightCm: number | null;
  weightKg: number | null;
  spo2Percent: number | null;
  bpSystolic: number | null;
  bpDiastolic: number | null;
  heartRateBpm: number | null;
  temperatureC: number | null;
  bloodSugarMgDl: number | null;
  allergies: string;
  chronicConditions: string;
  emergencyContact: string;
  primaryDoctor: string;
  notes: string;
  updatedAt: string;
}

export interface VitalHistoryEntry {
  id: string;
  recordedAt: string;
  spo2Percent: number | null;
  bpSystolic: number | null;
  bpDiastolic: number | null;
  weightKg: number | null;
  heartRateBpm: number | null;
  temperatureC: number | null;
  bloodSugarMgDl: number | null;
  note: string;
}

export type MedicationForm =
  | 'tablet'
  | 'capsule'
  | 'syrup'
  | 'injection'
  | 'drops'
  | 'inhaler'
  | 'ointment'
  | 'other';

export type MealTiming =
  | 'before_food'
  | 'after_food'
  | 'with_food'
  | 'bedtime'
  | 'empty_stomach'
  | 'anytime';

export interface MedicationScheduleItem {
  id: string;
  prescriptionId: string | null;
  name: string;
  dosage: string;
  form: MedicationForm;
  frequencyLabel: string;
  scheduleTimes: string[];
  mealTiming: MealTiming;
  durationDays: number | null;
  startDate: string;
  purpose: string;
  instructions: string;
  active: boolean;
}

export interface AnalyzedPrescription {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  analyzedAt: string;
  language: SupportedLanguage;
  isSampleDemo: boolean;
  clinicOrDoctorLabel: string;
  prescriptionDate: string;
  diagnosisOrFocus: string;
  generalAdvice: string[];
  medications: MedicationScheduleItem[];
  medicalDisclaimer: string;
  extractedDemographics?: ExtractedHealthProfile;
}

export type DoseActionStatus = 'taken' | 'skipped' | 'snoozed';

export interface DoseLogEntry {
  key: string;
  date: string;
  medicationId: string;
  scheduledTime: string;
  status: DoseActionStatus;
  updatedAt: string;
  snoozedUntil?: string;
}

export interface PillAlertSettings {
  alertsEnabled: boolean;
  soundEnabled: boolean;
  browserNotificationsEnabled: boolean;
  leadMinutes: number;
}
