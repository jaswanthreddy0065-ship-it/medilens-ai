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
