import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import {
  classifyGeminiError,
  getActiveGeminiModel,
  getGeminiClient,
  hashBuffer,
  withSmartRetry,
} from './server/geminiService.ts';
import type {
  AnalyzedPrescription,
  AnalyzedReport,
  ExtractedHealthProfile,
  GenderOption,
  MealTiming,
  MedicalParameter,
  MedicationForm,
  MedicationScheduleItem,
  ParameterConfidence,
  ParameterStatus,
  PatientHealthResume,
  SupportedLanguage,
} from './src/types/medical.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/webp',
]);
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.webp']);
const VALID_LANGUAGES = new Set<SupportedLanguage>(['en', 'te', 'hi']);
const VALID_STATUSES = new Set<ParameterStatus>([
  'within_range',
  'above_range',
  'below_range',
  'unavailable',
]);
const VALID_CONFIDENCE = new Set<ParameterConfidence>(['high', 'uncertain']);

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  en: 'English',
  te: 'Telugu (తెలుగు)',
  hi: 'Hindi (हिन्दी)',
};

const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 15;
const inFlightAnalyses = new Map<string, Promise<AnalyzedReport>>();
const recentAnalysisCache = new Map<string, { report: AnalyzedReport; expiresAt: number }>();
const inFlightTranslations = new Map<string, Promise<AnalyzedReport>>();
const recentTranslationCache = new Map<string, { report: AnalyzedReport; expiresAt: number }>();
const inFlightPrescriptions = new Map<string, Promise<AnalyzedPrescription>>();
const recentPrescriptionCache = new Map<string, { prescription: AnalyzedPrescription; expiresAt: number }>();
const inFlightRxTranslations = new Map<string, Promise<AnalyzedPrescription>>();
const recentRxTranslationCache = new Map<string, { prescription: AnalyzedPrescription; expiresAt: number }>();
const inFlightResumes = new Map<string, Promise<{ profile: ExtractedHealthProfile; filledFields: string[] }>>();
const recentResumeCache = new Map<
  string,
  { profile: ExtractedHealthProfile; filledFields: string[]; expiresAt: number }
>();

const VALID_GENDERS = new Set<GenderOption>(['female', 'male', 'other', 'prefer_not_to_say']);
const VALID_BLOOD_GROUPS = new Set(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);
const PLACEHOLDER_STRINGS = new Set([
  'unavailable',
  'unknown',
  'none',
  'n/a',
  'na',
  'not specified',
  'not available',
  'nil',
  '-',
  '—',
]);

const VALID_MED_FORMS = new Set<MedicationForm>([
  'tablet',
  'capsule',
  'syrup',
  'injection',
  'drops',
  'inhaler',
  'ointment',
  'other',
]);
const VALID_MEAL_TIMINGS = new Set<MealTiming>([
  'before_food',
  'after_food',
  'with_food',
  'bedtime',
  'empty_stomach',
  'anytime',
]);

const MEDICAL_TRANSLATION_RULES: Record<SupportedLanguage, string> = {
  en: 'Write all explanations, summaries, observations, doctor questions, caveats, and disclaimer in clear, simple, compassionate everyday English.',
  te: 'Translate ALL explanatory text completely into natural, grammatically correct Telugu (తెలుగు) using commonly understood Telugu medical terminology (e.g., రక్తంలో చక్కెర, కొలెస్ట్రాల్, థైరాయిడ్, ఇనుము నిల్వలు, ఎర్ర రక్త కణాలు, తెల్ల రక్త కణాలు). Explain difficult medical concepts simply in Telugu. Avoid unnatural word-for-word translation and do NOT leave English sentences untranslated. Keep standard abbreviations (Hb, RBC, WBC, HDL, LDL, TSH, HbA1c) and medical test names accurate while explaining their meaning in Telugu.',
  hi: 'Translate ALL explanatory text completely into natural, grammatically correct Hindi (हिन्दी) using commonly understood Hindi medical terminology (e.g., रक्त शर्करा, कोलेस्ट्रॉल, थायरॉयड, लौह भंडार, लाल रक्त कोशिकाएँ, श्वेत रक्त कोशिकाएँ). Explain difficult medical concepts simply in Hindi. Avoid unnatural word-for-word translation and do NOT leave English sentences untranslated. Keep standard abbreviations (Hb, RBC, WBC, HDL, LDL, TSH, HbA1c) and medical test names accurate while explaining their meaning in Hindi.',
};

function getCachedAnalysis(key: string): AnalyzedReport | null {
  const entry = recentAnalysisCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    recentAnalysisCache.delete(key);
    return null;
  }
  return entry.report;
}

function setCachedAnalysis(key: string, report: AnalyzedReport): void {
  if (recentAnalysisCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = recentAnalysisCache.keys().next().value;
    if (oldestKey) recentAnalysisCache.delete(oldestKey);
  }
  recentAnalysisCache.set(key, {
    report,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function getCachedTranslation(key: string): AnalyzedReport | null {
  const entry = recentTranslationCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    recentTranslationCache.delete(key);
    return null;
  }
  return entry.report;
}

function setCachedTranslation(key: string, report: AnalyzedReport): void {
  if (recentTranslationCache.size >= MAX_CACHE_ENTRIES * 2) {
    const oldestKey = recentTranslationCache.keys().next().value;
    if (oldestKey) recentTranslationCache.delete(oldestKey);
  }
  recentTranslationCache.set(key, {
    report,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function getCachedPrescription(key: string): AnalyzedPrescription | null {
  const entry = recentPrescriptionCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    recentPrescriptionCache.delete(key);
    return null;
  }
  return entry.prescription;
}

function setCachedPrescription(key: string, prescription: AnalyzedPrescription): void {
  if (recentPrescriptionCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = recentPrescriptionCache.keys().next().value;
    if (oldestKey) recentPrescriptionCache.delete(oldestKey);
  }
  recentPrescriptionCache.set(key, {
    prescription,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function getCachedRxTranslation(key: string): AnalyzedPrescription | null {
  const entry = recentRxTranslationCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    recentRxTranslationCache.delete(key);
    return null;
  }
  return entry.prescription;
}

function setCachedRxTranslation(key: string, prescription: AnalyzedPrescription): void {
  if (recentRxTranslationCache.size >= MAX_CACHE_ENTRIES * 2) {
    const oldestKey = recentRxTranslationCache.keys().next().value;
    if (oldestKey) recentRxTranslationCache.delete(oldestKey);
  }
  recentRxTranslationCache.set(key, {
    prescription,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function getCachedResume(
  key: string,
): { profile: ExtractedHealthProfile; filledFields: string[] } | null {
  const entry = recentResumeCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    recentResumeCache.delete(key);
    return null;
  }
  return { profile: entry.profile, filledFields: entry.filledFields };
}

function setCachedResume(
  key: string,
  value: { profile: ExtractedHealthProfile; filledFields: string[] },
): void {
  if (recentResumeCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = recentResumeCache.keys().next().value;
    if (oldestKey) recentResumeCache.delete(oldestKey);
  }
  recentResumeCache.set(key, {
    profile: value.profile,
    filledFields: value.filledFields,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

type DetectedMediaMime = 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';

function detectFileFormatFromMagicBytes(buffer: Buffer): DetectedMediaMime | null {
  if (buffer.length < 4) return null;

  // PDF: allow optional UTF-8 BOM or leading whitespace before %PDF-
  const headAscii = buffer.subarray(0, Math.min(buffer.length, 1024)).toString('ascii');
  if (headAscii.includes('%PDF-')) {
    return 'application/pdf';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

function sanitizeString(value: unknown, fallback = 'Unavailable', maxLen = 2000): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function sanitizeOptionalNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  return null;
}

function sanitizeStringArray(value: unknown, maxItems = 12): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === 'string') {
      const cleaned = item.trim();
      if (cleaned) {
        out.push(cleaned.slice(0, 600));
      }
    }
    if (out.length >= maxItems) break;
  }
  return out;
}

function sanitizeOptionalRangeNumber(
  value: unknown,
  min: number,
  max: number,
  decimals = 0,
): number | undefined {
  let num: number | null = null;
  if (typeof value === 'number' && Number.isFinite(value)) {
    num = value;
  } else if (typeof value === 'string') {
    const match = value.trim().match(/-?\d+(?:\.\d+)?/);
    if (match) {
      const parsed = Number(match[0]);
      if (Number.isFinite(parsed)) num = parsed;
    }
  }
  if (num === null || num < min || num > max) return undefined;
  if (decimals === 0) return Math.round(num);
  const factor = 10 ** decimals;
  return Math.round(num * factor) / factor;
}

function normalizeExtractedGender(value: unknown): GenderOption | undefined {
  if (typeof value !== 'string') return undefined;
  const lower = value.trim().toLowerCase();
  if (!lower || PLACEHOLDER_STRINGS.has(lower) || lower === 'prefer_not_to_say') return undefined;
  if (lower === 'f' || lower === 'female' || lower === 'woman') return 'female';
  if (lower === 'm' || lower === 'male' || lower === 'man') return 'male';
  if (lower === 'other' || lower === 'non-binary' || lower === 'nonbinary') return 'other';
  if (VALID_GENDERS.has(lower as GenderOption)) return lower as GenderOption;
  return undefined;
}

function normalizeBloodGroup(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const compact = value
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/POSITIVE|POS/g, '+')
    .replace(/NEGATIVE|NEG/g, '-')
    .replace(/RH/g, '');
  if (VALID_BLOOD_GROUPS.has(compact)) return compact;
  const match = compact.match(/^(AB|A|B|O)[+-]/);
  if (match && VALID_BLOOD_GROUPS.has(match[0])) return match[0];
  return undefined;
}

function sanitizeProfileText(value: unknown, maxLen = 240): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (!trimmed || PLACEHOLDER_STRINGS.has(trimmed.toLowerCase())) return undefined;
  return trimmed.slice(0, maxLen);
}

function sanitizeExtractedDemographics(
  raw: unknown,
  allowIdentityFields: boolean,
): ExtractedHealthProfile | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  const profile: ExtractedHealthProfile = {};

  if (allowIdentityFields) {
    const patientName = sanitizeProfileText(obj.patientName, 120);
    if (patientName) profile.patientName = patientName;
    const primaryDoctor = sanitizeProfileText(obj.primaryDoctor, 140);
    if (primaryDoctor) profile.primaryDoctor = primaryDoctor;
    const emergencyContact = sanitizeProfileText(obj.emergencyContact, 160);
    if (emergencyContact) profile.emergencyContact = emergencyContact;
  }

  const age = sanitizeOptionalRangeNumber(obj.age, 0, 125, 0);
  if (age !== undefined) profile.age = age;

  const gender = normalizeExtractedGender(obj.gender);
  if (gender) profile.gender = gender;

  const bloodGroup = normalizeBloodGroup(obj.bloodGroup);
  if (bloodGroup) profile.bloodGroup = bloodGroup;

  const heightCm = sanitizeOptionalRangeNumber(obj.heightCm, 30, 260, 1);
  if (heightCm !== undefined) profile.heightCm = heightCm;

  const weightKg = sanitizeOptionalRangeNumber(obj.weightKg, 2, 400, 1);
  if (weightKg !== undefined) profile.weightKg = weightKg;

  const spo2Percent = sanitizeOptionalRangeNumber(obj.spo2Percent, 50, 100, 0);
  if (spo2Percent !== undefined) profile.spo2Percent = spo2Percent;

  const bpSystolic = sanitizeOptionalRangeNumber(obj.bpSystolic, 50, 280, 0);
  if (bpSystolic !== undefined) profile.bpSystolic = bpSystolic;

  const bpDiastolic = sanitizeOptionalRangeNumber(obj.bpDiastolic, 30, 180, 0);
  if (bpDiastolic !== undefined) profile.bpDiastolic = bpDiastolic;

  const heartRateBpm = sanitizeOptionalRangeNumber(obj.heartRateBpm, 25, 240, 0);
  if (heartRateBpm !== undefined) profile.heartRateBpm = heartRateBpm;

  const temperatureC = sanitizeOptionalRangeNumber(obj.temperatureC, 30, 44, 1);
  if (temperatureC !== undefined) profile.temperatureC = temperatureC;

  const bloodSugarMgDl = sanitizeOptionalRangeNumber(obj.bloodSugarMgDl, 20, 800, 1);
  if (bloodSugarMgDl !== undefined) profile.bloodSugarMgDl = bloodSugarMgDl;

  const allergies = sanitizeProfileText(obj.allergies, 300);
  if (allergies) profile.allergies = allergies;

  const chronicConditions = sanitizeProfileText(obj.chronicConditions, 400);
  if (chronicConditions) profile.chronicConditions = chronicConditions;

  const notes = sanitizeProfileText(obj.notes, 600);
  if (notes) profile.notes = notes;

  return Object.keys(profile).length > 0 ? profile : undefined;
}

const EXTRACTED_DEMOGRAPHICS_SCHEMA = {
  type: 'object',
  properties: {
    patientName: { type: 'string' },
    age: { type: 'number' },
    gender: { type: 'string', enum: ['female', 'male', 'other', 'prefer_not_to_say'] },
    bloodGroup: { type: 'string' },
    heightCm: { type: 'number' },
    weightKg: { type: 'number' },
    spo2Percent: { type: 'number' },
    bpSystolic: { type: 'number' },
    bpDiastolic: { type: 'number' },
    heartRateBpm: { type: 'number' },
    temperatureC: { type: 'number' },
    bloodSugarMgDl: { type: 'number' },
    allergies: { type: 'string' },
    chronicConditions: { type: 'string' },
    primaryDoctor: { type: 'string' },
    emergencyContact: { type: 'string' },
    notes: { type: 'string' },
  },
};

function reconcileStatus(
  rawStatus: unknown,
  numericValue: number | null,
  referenceMin: number | null,
  referenceMax: number | null,
): ParameterStatus {
  if (numericValue !== null && (referenceMin !== null || referenceMax !== null)) {
    if (referenceMin !== null && numericValue < referenceMin) {
      return 'below_range';
    }
    if (referenceMax !== null && numericValue > referenceMax) {
      return 'above_range';
    }
    return 'within_range';
  }
  if (typeof rawStatus === 'string' && VALID_STATUSES.has(rawStatus as ParameterStatus)) {
    return rawStatus as ParameterStatus;
  }
  return 'unavailable';
}

function extractInteractionText(interaction: {
  output_text?: string;
  steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
}): string {
  const direct = interaction.output_text?.trim();
  if (direct) return direct;

  if (Array.isArray(interaction.steps)) {
    let combined = '';
    for (const step of interaction.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const part of step.content) {
          if (part?.type === 'text' && typeof part.text === 'string') {
            combined += part.text;
          }
        }
      }
    }
    if (combined.trim()) return combined.trim();
  }
  return '';
}

function parseJsonSafely<T = unknown>(rawText: string): T {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced?.[1]) {
      try {
        return JSON.parse(fenced[1].trim()) as T;
      } catch {
        // continue to brace extraction
      }
    }
    const objMatch = trimmed.match(/\{[\s\S]*\}/);
    if (objMatch?.[0]) {
      try {
        return JSON.parse(objMatch[0]) as T;
      } catch {
        // fall through
      }
    }
    throw new Error('MALFORMED_MODEL_JSON');
  }
}

function parseAndValidateReportPayload(
  rawJsonText: string,
  meta: {
    fileName: string;
    fileSizeBytes: number;
    mimeType: string;
    language: SupportedLanguage;
  },
): AnalyzedReport {
  const parsed = parseJsonSafely<unknown>(rawJsonText);

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('INVALID_MODEL_STRUCTURE');
  }

  const obj = parsed as Record<string, unknown>;
  const rawParams = obj.parameters;
  if (!Array.isArray(rawParams)) {
    throw new Error('MISSING_PARAMETERS_ARRAY');
  }

  const parameters: MedicalParameter[] = rawParams
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 120)
    .map((item, idx) => {
      const numericValue = sanitizeOptionalNumber(item.numericValue);
      const referenceMin = sanitizeOptionalNumber(item.referenceMin);
      const referenceMax = sanitizeOptionalNumber(item.referenceMax);
      const status = reconcileStatus(item.status, numericValue, referenceMin, referenceMax);
      const confidence: ParameterConfidence =
        typeof item.confidence === 'string' && VALID_CONFIDENCE.has(item.confidence as ParameterConfidence)
          ? (item.confidence as ParameterConfidence)
          : status === 'unavailable'
            ? 'uncertain'
            : 'high';

      return {
        id: `param-${idx + 1}-${crypto.randomUUID().slice(0, 6)}`,
        testName: sanitizeString(item.testName, 'Unlabeled Test', 180),
        category: sanitizeString(item.category, 'General Panel', 100),
        measuredValue: sanitizeString(item.measuredValue, 'Unavailable', 100),
        numericValue,
        unit: sanitizeString(item.unit, 'Unavailable', 60),
        referenceRangeText: sanitizeString(item.referenceRangeText, 'Unavailable', 120),
        referenceMin,
        referenceMax,
        status,
        confidence,
        simpleExplanation: sanitizeString(
          item.simpleExplanation,
          'Explanation could not be determined from this line item.',
          1200,
        ),
        importantContext: sanitizeString(
          item.importantContext,
          'Reference ranges vary across laboratories. Discuss this result with your clinician.',
          1200,
        ),
      };
    });

  if (parameters.length === 0) {
    throw new Error('NO_LAB_PARAMETERS_FOUND');
  }

  const rawSummary =
    obj.summary && typeof obj.summary === 'object' && !Array.isArray(obj.summary)
      ? (obj.summary as Record<string, unknown>)
      : {};

  const extractedDemographics = sanitizeExtractedDemographics(obj.extractedDemographics, false);

  return {
    id: crypto.randomUUID(),
    fileName: meta.fileName,
    fileSizeBytes: meta.fileSizeBytes,
    mimeType: meta.mimeType,
    analyzedAt: new Date().toISOString(),
    language: meta.language,
    isSampleDemo: false,
    reportTitle: sanitizeString(obj.reportTitle, 'Medical Laboratory Report Analysis', 180),
    labName: sanitizeString(obj.labName, 'Not specified in report', 140),
    reportDate: sanitizeString(obj.reportDate, 'Not specified in report', 80),
    patientContextNote: sanitizeString(
      obj.patientContextNote,
      'Reference ranges printed on your laboratory report are used for comparison.',
      240,
    ),
    parameters,
    summary: {
      overview: sanitizeString(
        rawSummary.overview,
        'Summary generated from the extracted laboratory report parameters.',
        2000,
      ),
      keyObservations: sanitizeStringArray(rawSummary.keyObservations, 10),
      questionsForDoctor: sanitizeStringArray(rawSummary.questionsForDoctor, 8),
      limitationsAndCaveats: sanitizeStringArray(rawSummary.limitationsAndCaveats, 8),
    },
    medicalDisclaimer: sanitizeString(
      obj.medicalDisclaimer,
      'MediLens AI provides educational explanations only. It does not diagnose medical conditions, recommend treatments, or replace professional medical advice. Laboratory reference ranges can vary between facilities; please review all results with a qualified healthcare professional.',
      1200,
    ),
    ...(extractedDemographics ? { extractedDemographics } : {}),
  };
}

const REPORT_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    reportTitle: { type: 'string' },
    labName: { type: 'string' },
    reportDate: { type: 'string' },
    patientContextNote: { type: 'string' },
    parameters: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          testName: { type: 'string' },
          category: { type: 'string' },
          measuredValue: { type: 'string' },
          numericValue: { type: 'number' },
          unit: { type: 'string' },
          referenceRangeText: { type: 'string' },
          referenceMin: { type: 'number' },
          referenceMax: { type: 'number' },
          status: {
            type: 'string',
            enum: ['within_range', 'above_range', 'below_range', 'unavailable'],
          },
          confidence: {
            type: 'string',
            enum: ['high', 'uncertain'],
          },
          simpleExplanation: { type: 'string' },
          importantContext: { type: 'string' },
        },
        required: [
          'testName',
          'category',
          'measuredValue',
          'unit',
          'referenceRangeText',
          'status',
          'confidence',
          'simpleExplanation',
          'importantContext',
        ],
      },
    },
    summary: {
      type: 'object',
      properties: {
        overview: { type: 'string' },
        keyObservations: { type: 'array', items: { type: 'string' } },
        questionsForDoctor: { type: 'array', items: { type: 'string' } },
        limitationsAndCaveats: { type: 'array', items: { type: 'string' } },
      },
      required: ['overview', 'keyObservations', 'questionsForDoctor', 'limitationsAndCaveats'],
    },
    extractedDemographics: EXTRACTED_DEMOGRAPHICS_SCHEMA,
    medicalDisclaimer: { type: 'string' },
  },
  required: [
    'reportTitle',
    'labName',
    'reportDate',
    'patientContextNote',
    'parameters',
    'summary',
    'medicalDisclaimer',
  ],
};

const TRANSLATION_SCHEMA = {
  type: 'object',
  properties: {
    reportTitle: { type: 'string' },
    patientContextNote: { type: 'string' },
    parameters: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          category: { type: 'string' },
          simpleExplanation: { type: 'string' },
          importantContext: { type: 'string' },
        },
        required: ['id', 'category', 'simpleExplanation', 'importantContext'],
      },
    },
    summary: {
      type: 'object',
      properties: {
        overview: { type: 'string' },
        keyObservations: { type: 'array', items: { type: 'string' } },
        questionsForDoctor: { type: 'array', items: { type: 'string' } },
        limitationsAndCaveats: { type: 'array', items: { type: 'string' } },
      },
      required: ['overview', 'keyObservations', 'questionsForDoctor', 'limitationsAndCaveats'],
    },
    medicalDisclaimer: { type: 'string' },
  },
  required: ['reportTitle', 'patientContextNote', 'parameters', 'summary', 'medicalDisclaimer'],
};

function sanitizeScheduleTimes(rawTimes: unknown, frequencyHint: string, mealTiming: MealTiming): string[] {
  const normalized: string[] = [];
  if (Array.isArray(rawTimes)) {
    for (const item of rawTimes) {
      if (typeof item === 'string') {
        const match = item.trim().match(/^(\d{1,2}):(\d{2})$/);
        if (match) {
          const hh = Math.min(23, Math.max(0, Number(match[1])));
          const mm = Math.min(59, Math.max(0, Number(match[2])));
          normalized.push(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`);
        }
      }
      if (normalized.length >= 6) break;
    }
  }
  const unique = Array.from(new Set(normalized));
  if (unique.length > 0) return unique.sort();

  const lower = frequencyHint.toLowerCase();
  if (mealTiming === 'bedtime' || /\b(hs|bedtime|night)\b/.test(lower)) {
    return ['21:30'];
  }
  if (/1-1-1|thrice|three times|tds|tid|8\s*h/.test(lower)) {
    return ['08:00', '14:00', '20:00'];
  }
  if (/1-0-1|twice|two times|bd|bid|12\s*h/.test(lower)) {
    return ['08:00', '20:00'];
  }
  if (/qid|four times|4 times|6\s*h/.test(lower)) {
    return ['07:00', '12:00', '17:00', '22:00'];
  }
  if (/0-1-0|afternoon|lunch/.test(lower)) {
    return ['13:30'];
  }
  if (/0-0-1|evening|dinner/.test(lower)) {
    return ['20:30'];
  }
  if (mealTiming === 'empty_stomach' || mealTiming === 'before_food') {
    return ['07:30'];
  }
  return ['09:00'];
}

function getTodayIsoDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseAndValidatePrescriptionPayload(
  rawJsonText: string,
  meta: {
    fileName: string;
    fileSizeBytes: number;
    mimeType: string;
    language: SupportedLanguage;
  },
): AnalyzedPrescription {
  const parsed = parseJsonSafely<unknown>(rawJsonText);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('INVALID_MODEL_STRUCTURE');
  }

  const obj = parsed as Record<string, unknown>;
  const rawMeds = obj.medications;
  if (!Array.isArray(rawMeds)) {
    throw new Error('MISSING_MEDICATIONS_ARRAY');
  }

  const rxId = crypto.randomUUID();
  const today = getTodayIsoDate();

  const medications: MedicationScheduleItem[] = rawMeds
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .slice(0, 40)
    .map((item, idx) => {
      const formRaw = typeof item.form === 'string' ? item.form.toLowerCase().trim() : 'tablet';
      const form: MedicationForm = VALID_MED_FORMS.has(formRaw as MedicationForm)
        ? (formRaw as MedicationForm)
        : 'tablet';

      const mealRaw = typeof item.mealTiming === 'string' ? item.mealTiming.toLowerCase().trim() : 'after_food';
      const mealTiming: MealTiming = VALID_MEAL_TIMINGS.has(mealRaw as MealTiming)
        ? (mealRaw as MealTiming)
        : 'after_food';

      const frequencyLabel = sanitizeString(item.frequencyLabel, 'Once daily', 140);
      const scheduleTimes = sanitizeScheduleTimes(item.scheduleTimes, frequencyLabel, mealTiming);
      const rawDuration = sanitizeOptionalNumber(item.durationDays);
      const durationDays =
        rawDuration !== null && rawDuration > 0 && rawDuration <= 365 ? Math.round(rawDuration) : null;

      return {
        id: `med-${idx + 1}-${crypto.randomUUID().slice(0, 6)}`,
        prescriptionId: rxId,
        name: sanitizeString(item.name, 'Unlabeled Medicine', 180),
        dosage: sanitizeString(item.dosage, 'As directed', 120),
        form,
        frequencyLabel,
        scheduleTimes,
        mealTiming,
        durationDays,
        startDate: today,
        purpose: sanitizeString(
          item.purpose,
          'Prescribed by your clinician; verify exact use with your pharmacist.',
          600,
        ),
        instructions: sanitizeString(
          item.instructions,
          'Follow the dosage timing printed on your prescription.',
          600,
        ),
        active: true,
      };
    });

  if (medications.length === 0) {
    throw new Error('NO_LAB_PARAMETERS_FOUND');
  }

  const extractedDemographics = sanitizeExtractedDemographics(obj.extractedDemographics, false);

  return {
    id: rxId,
    fileName: meta.fileName,
    fileSizeBytes: meta.fileSizeBytes,
    mimeType: meta.mimeType,
    analyzedAt: new Date().toISOString(),
    language: meta.language,
    isSampleDemo: false,
    clinicOrDoctorLabel: sanitizeString(obj.clinicOrDoctorLabel, 'Outpatient Clinical Prescription', 140),
    prescriptionDate: sanitizeString(obj.prescriptionDate, 'Not specified in prescription', 80),
    diagnosisOrFocus: sanitizeString(
      obj.diagnosisOrFocus,
      'Prescription medication schedule extracted for reminder support',
      240,
    ),
    generalAdvice: sanitizeStringArray(obj.generalAdvice, 8),
    medications,
    medicalDisclaimer: sanitizeString(
      obj.medicalDisclaimer,
      'MediLens AI extracts prescription schedules for personal organization and reminder alerts only. Always double-check drug names, strengths, and timing against your original signed prescription and pharmacist instructions.',
      1200,
    ),
    ...(extractedDemographics ? { extractedDemographics } : {}),
  };
}

const PRESCRIPTION_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    clinicOrDoctorLabel: { type: 'string' },
    prescriptionDate: { type: 'string' },
    diagnosisOrFocus: { type: 'string' },
    generalAdvice: { type: 'array', items: { type: 'string' } },
    medications: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          dosage: { type: 'string' },
          form: {
            type: 'string',
            enum: ['tablet', 'capsule', 'syrup', 'injection', 'drops', 'inhaler', 'ointment', 'other'],
          },
          frequencyLabel: { type: 'string' },
          scheduleTimes: { type: 'array', items: { type: 'string' } },
          mealTiming: {
            type: 'string',
            enum: ['before_food', 'after_food', 'with_food', 'bedtime', 'empty_stomach', 'anytime'],
          },
          durationDays: { type: 'number' },
          purpose: { type: 'string' },
          instructions: { type: 'string' },
        },
        required: [
          'name',
          'dosage',
          'form',
          'frequencyLabel',
          'scheduleTimes',
          'mealTiming',
          'purpose',
          'instructions',
        ],
      },
    },
    extractedDemographics: EXTRACTED_DEMOGRAPHICS_SCHEMA,
    medicalDisclaimer: { type: 'string' },
  },
  required: [
    'clinicOrDoctorLabel',
    'prescriptionDate',
    'diagnosisOrFocus',
    'generalAdvice',
    'medications',
    'medicalDisclaimer',
  ],
};

const PRESCRIPTION_TRANSLATION_SCHEMA = {
  type: 'object',
  properties: {
    clinicOrDoctorLabel: { type: 'string' },
    diagnosisOrFocus: { type: 'string' },
    generalAdvice: { type: 'array', items: { type: 'string' } },
    medications: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          frequencyLabel: { type: 'string' },
          purpose: { type: 'string' },
          instructions: { type: 'string' },
        },
        required: ['id', 'frequencyLabel', 'purpose', 'instructions'],
      },
    },
    medicalDisclaimer: { type: 'string' },
  },
  required: ['clinicOrDoctorLabel', 'diagnosisOrFocus', 'generalAdvice', 'medications', 'medicalDisclaimer'],
};

// Error classification and smart retry live in ./server/geminiService.ts

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase().trim();
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isAllowedMime = ALLOWED_MIME_TYPES.has(mime);
    const isGenericWithAllowedExt =
      (!mime || mime === 'application/octet-stream' || mime.startsWith('image/')) &&
      ALLOWED_EXTENSIONS.has(ext);

    if (!isAllowedMime && !isGenericWithAllowedExt) {
      cb(new Error('UNSUPPORTED_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '1mb' }));

  app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    const client = getGeminiClient();
    res.json({
      ok: true,
      geminiConfigured: client !== null,
    });
  });

  app.post('/api/analyze-report', (req: Request, res: Response) => {
    upload.single('report')(req, res, async (uploadErr: unknown) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({ error: 'File exceeds the 15 MB maximum upload limit.' });
          return;
        }
        if (uploadErr instanceof Error && uploadErr.message === 'UNSUPPORTED_FILE_TYPE') {
          res.status(400).json({ error: 'Unsupported file type. Please upload a PDF, JPG, or PNG report.' });
          return;
        }
        res.status(400).json({ error: 'Could not read uploaded file.' });
        return;
      }

      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please attach a medical report in PDF, JPG, or PNG format.' });
        return;
      }

      if (file.size === 0) {
        res.status(400).json({ error: 'The selected file is empty. Please choose a valid medical report.' });
        return;
      }

      const detectedMimeType = detectFileFormatFromMagicBytes(file.buffer);
      if (!detectedMimeType) {
        res.status(400).json({
          error: 'Could not recognize a valid PDF, JPG, or PNG image in this file. Please re-export or upload a clearer photo.',
        });
        return;
      }

      const rawLang = typeof req.body?.language === 'string' ? req.body.language : 'en';
      const language: SupportedLanguage = VALID_LANGUAGES.has(rawLang as SupportedLanguage)
        ? (rawLang as SupportedLanguage)
        : 'en';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          errorCategory: 'invalid_api_key',
          error: 'Invalid API key: Check API configuration in Settings > Secrets.',
        });
        return;
      }

      const safeFileName = path.basename(file.originalname).slice(0, 120) || 'uploaded-report';
      const contentHash = hashBuffer(file.buffer);
      const dedupeKey = `${contentHash}:${language}`;

      const cached = getCachedAnalysis(dedupeKey);
      if (cached) {
        res.json({
          report: {
            ...cached,
            id: crypto.randomUUID(),
            fileName: safeFileName,
            analyzedAt: new Date().toISOString(),
          },
          cached: true,
        });
        return;
      }

      const languageLabel = LANGUAGE_LABELS[language];
      const modelName = getActiveGeminiModel();

      const runAnalysis = async (): Promise<AnalyzedReport> => {
        const base64Data = file.buffer.toString('base64');
        const systemInstruction = [
          'You are MediLens AI, a medical lab report parser and non-diagnostic health educator.',
          'Extract ONLY parameters visible in the document. Never invent values or ranges.',
          'If unclear/missing, set string fields to "Unavailable", omit numericValue/referenceMin/referenceMax, and set confidence="uncertain".',
          'Set status ("within_range"|"above_range"|"below_range"|"unavailable") strictly from printed ranges.',
          'Exclude all patient/doctor PII (names, IDs, phones, addresses).',
          'Never diagnose or prescribe; note lab range variation and advise consulting a clinician.',
          `Target language: ${LANGUAGE_LABELS[language]}. ${MEDICAL_TRANSLATION_RULES[language]}`,
          'NEVER translate or alter testName, measuredValue, unit, referenceRangeText, or reportDate.',
        ].join(' ');

        const userPrompt = [
          `Extract all lab parameters to JSON in ${languageLabel}.`,
          'Populate referenceMin/referenceMax for bounds (e.g. "<200"->referenceMax:200; ">40"->referenceMin:40).',
          'Also populate extractedDemographics with non-PII patient baseline metrics if visibly printed (age, gender, bloodGroup, heightCm, weightKg, spo2Percent, bpSystolic, bpDiastolic, heartRateBpm, temperatureC, bloodSugarMgDl, allergies, chronicConditions), omitting patient names/phones/addresses.',
          'Include brief simpleExplanation, importantContext, summary, and disclaimer.',
          'Return empty parameters array if not a readable lab report.',
        ].join(' ');

        const mediaPart =
          detectedMimeType === 'application/pdf'
            ? ({ type: 'document', mime_type: 'application/pdf', data: base64Data } as const)
            : ({ type: 'image', mime_type: detectedMimeType, data: base64Data } as const);

        const interaction = await withSmartRetry(() =>
          ai.interactions.create({
            model: modelName,
            system_instruction: systemInstruction,
            input: [mediaPart, { type: 'text', text: userPrompt }],
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: REPORT_ANALYSIS_SCHEMA,
            },
            store: false,
          }),
        );

        const rawText = extractInteractionText(interaction);
        if (!rawText) {
          throw new Error('MALFORMED_MODEL_JSON');
        }

        const analyzed = parseAndValidateReportPayload(rawText, {
          fileName: safeFileName,
          fileSizeBytes: file.size,
          mimeType: detectedMimeType,
          language,
        });

        setCachedAnalysis(dedupeKey, analyzed);
        return analyzed;
      };

      try {
        let pending = inFlightAnalyses.get(dedupeKey);
        if (!pending) {
          pending = runAnalysis().finally(() => {
            inFlightAnalyses.delete(dedupeKey);
          });
          inFlightAnalyses.set(dedupeKey, pending);
        }

        const analyzed = await pending;
        res.json({
          report: {
            ...analyzed,
            fileName: safeFileName,
          },
        });
      } catch (error: unknown) {
        const classified = classifyGeminiError(error, language);
        console.error(
          `[MediLens] Analyze error status=${classified.httpStatus} category=${classified.category} detectedMime=${detectedMimeType} bytes=${file.size}`,
        );
        if (classified.retryAfterSeconds && classified.httpStatus === 429) {
          res.setHeader('Retry-After', String(classified.retryAfterSeconds));
        }
        res.status(classified.httpStatus).json({
          error: classified.message,
          errorCategory: classified.category,
          rateLimitKind: classified.rateLimitKind,
          retryAfterSeconds: classified.retryAfterSeconds,
        });
      }
    });
  });

  app.post('/api/translate-report', async (req: Request, res: Response) => {
    const body = req.body as { report?: AnalyzedReport; targetLanguage?: unknown } | undefined;
    const rawLang = typeof body?.targetLanguage === 'string' ? body.targetLanguage : '';
    if (!VALID_LANGUAGES.has(rawLang as SupportedLanguage)) {
      res.status(400).json({ error: 'Unsupported target language. Choose en, te, or hi.' });
      return;
    }
    const targetLanguage = rawLang as SupportedLanguage;
    const report = body?.report;
    if (!report || !Array.isArray(report.parameters) || report.parameters.length === 0) {
      res.status(400).json({ error: 'Valid analyzed report data is required for translation.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      const classified = classifyGeminiError({ status: 401 }, targetLanguage);
      res.status(503).json({
        errorCategory: classified.category,
        error: classified.message,
      });
      return;
    }

    const compactForTranslation = {
      reportTitle: report.reportTitle,
      patientContextNote: report.patientContextNote,
      parameters: report.parameters.map((p) => ({
        id: p.id,
        testName: p.testName,
        measuredValue: p.measuredValue,
        unit: p.unit,
        referenceRangeText: p.referenceRangeText,
        status: p.status,
        category: p.category,
        simpleExplanation: p.simpleExplanation,
        importantContext: p.importantContext,
      })),
      summary: report.summary,
      medicalDisclaimer: report.medicalDisclaimer,
    };

    const transKey = `${hashBuffer(Buffer.from(JSON.stringify(compactForTranslation)))}:${targetLanguage}`;
    const cachedTranslation = getCachedTranslation(transKey);
    if (cachedTranslation) {
      res.json({
        report: {
          ...report,
          language: targetLanguage,
          reportTitle: cachedTranslation.reportTitle,
          patientContextNote: cachedTranslation.patientContextNote,
          parameters: report.parameters.map((param, idx) => {
            const matched = cachedTranslation.parameters[idx];
            if (!matched) return param;
            return {
              ...param,
              category: matched.category,
              simpleExplanation: matched.simpleExplanation,
              importantContext: matched.importantContext,
            };
          }),
          summary: cachedTranslation.summary,
          medicalDisclaimer: cachedTranslation.medicalDisclaimer,
        },
        cached: true,
      });
      return;
    }

    const runTranslation = async (): Promise<AnalyzedReport> => {
      const modelName = getActiveGeminiModel();
      const interaction = await withSmartRetry(() =>
        ai.interactions.create({
          model: modelName,
          system_instruction: [
            `Translate the report explanations and summary into ${LANGUAGE_LABELS[targetLanguage]}.`,
            MEDICAL_TRANSLATION_RULES[targetLanguage],
            'Keep every parameter id identical so fields map back cleanly.',
            'NEVER translate or alter testName, measuredValue, unit, referenceRangeText, or dates—preserve all numbers and units verbatim.',
            'Maintain a calm, non-diagnostic educational tone.',
          ].join(' '),
          input: JSON.stringify(compactForTranslation),
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: TRANSLATION_SCHEMA,
          },
          store: false,
        }),
      );

      const rawText = extractInteractionText(interaction);
      if (!rawText) {
        throw new Error('MALFORMED_MODEL_JSON');
      }

      const translatedObj = parseJsonSafely<{
        reportTitle?: string;
        patientContextNote?: string;
        parameters?: Array<{
          id?: string;
          category?: string;
          simpleExplanation?: string;
          importantContext?: string;
        }>;
        summary?: {
          overview?: string;
          keyObservations?: string[];
          questionsForDoctor?: string[];
          limitationsAndCaveats?: string[];
        };
        medicalDisclaimer?: string;
      }>(rawText);

      const translatedById = new Map<
        string,
        { category?: string; simpleExplanation?: string; importantContext?: string }
      >();
      if (Array.isArray(translatedObj.parameters)) {
        for (const item of translatedObj.parameters) {
          if (item && typeof item.id === 'string') {
            translatedById.set(item.id, item);
          }
        }
      }

      const updatedReport: AnalyzedReport = {
        ...report,
        language: targetLanguage,
        reportTitle: sanitizeString(translatedObj.reportTitle, report.reportTitle, 180),
        patientContextNote: sanitizeString(
          translatedObj.patientContextNote,
          report.patientContextNote,
          240,
        ),
        parameters: report.parameters.map((param) => {
          const matched = translatedById.get(param.id);
          if (!matched) return param;
          return {
            ...param,
            category: sanitizeString(matched.category, param.category, 100),
            simpleExplanation: sanitizeString(
              matched.simpleExplanation,
              param.simpleExplanation,
              1200,
            ),
            importantContext: sanitizeString(matched.importantContext, param.importantContext, 1200),
          };
        }),
        summary: {
          overview: sanitizeString(translatedObj.summary?.overview, report.summary.overview, 2000),
          keyObservations:
            sanitizeStringArray(translatedObj.summary?.keyObservations, 10).length > 0
              ? sanitizeStringArray(translatedObj.summary?.keyObservations, 10)
              : report.summary.keyObservations,
          questionsForDoctor:
            sanitizeStringArray(translatedObj.summary?.questionsForDoctor, 8).length > 0
              ? sanitizeStringArray(translatedObj.summary?.questionsForDoctor, 8)
              : report.summary.questionsForDoctor,
          limitationsAndCaveats:
            sanitizeStringArray(translatedObj.summary?.limitationsAndCaveats, 8).length > 0
              ? sanitizeStringArray(translatedObj.summary?.limitationsAndCaveats, 8)
              : report.summary.limitationsAndCaveats,
        },
        medicalDisclaimer: sanitizeString(
          translatedObj.medicalDisclaimer,
          report.medicalDisclaimer,
          1200,
        ),
      };

      setCachedTranslation(transKey, updatedReport);
      return updatedReport;
    };

    try {
      let pending = inFlightTranslations.get(transKey);
      if (!pending) {
        pending = runTranslation().finally(() => {
          inFlightTranslations.delete(transKey);
        });
        inFlightTranslations.set(transKey, pending);
      }

      const updatedReport = await pending;
      res.json({ report: updatedReport });
    } catch (error: unknown) {
      const classified = classifyGeminiError(error, targetLanguage);
      console.error(
        `[MediLens] Translate error status=${classified.httpStatus} category=${classified.category}`,
      );
      if (classified.retryAfterSeconds && classified.httpStatus === 429) {
        res.setHeader('Retry-After', String(classified.retryAfterSeconds));
      }
      res.status(classified.httpStatus).json({
        error: classified.message,
        errorCategory: classified.category,
        rateLimitKind: classified.rateLimitKind,
        retryAfterSeconds: classified.retryAfterSeconds,
      });
    }
  });

  app.post('/api/analyze-prescription', (req: Request, res: Response) => {
    upload.single('prescription')(req, res, async (uploadErr: unknown) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({ error: 'File exceeds the 15 MB maximum upload limit.' });
          return;
        }
        if (uploadErr instanceof Error && uploadErr.message === 'UNSUPPORTED_FILE_TYPE') {
          res.status(400).json({ error: 'Unsupported file type. Please upload a PDF, JPG, or PNG prescription.' });
          return;
        }
        res.status(400).json({ error: 'Could not read uploaded prescription file.' });
        return;
      }

      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Please attach a doctor prescription in PDF, JPG, or PNG format.' });
        return;
      }
      if (file.size === 0) {
        res.status(400).json({ error: 'The selected prescription file is empty.' });
        return;
      }

      const detectedMimeType = detectFileFormatFromMagicBytes(file.buffer);
      if (!detectedMimeType) {
        res.status(400).json({
          error: 'Could not recognize a valid PDF, JPG, or PNG image in this file. Please upload a clearer photo.',
        });
        return;
      }

      const rawLang = typeof req.body?.language === 'string' ? req.body.language : 'en';
      const language: SupportedLanguage = VALID_LANGUAGES.has(rawLang as SupportedLanguage)
        ? (rawLang as SupportedLanguage)
        : 'en';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          errorCategory: 'invalid_api_key',
          error: 'Invalid API key: Check API configuration in Settings > Secrets.',
        });
        return;
      }

      const safeFileName = path.basename(file.originalname).slice(0, 120) || 'uploaded-prescription';
      const contentHash = hashBuffer(file.buffer);
      const dedupeKey = `rx:${contentHash}:${language}`;

      const cached = getCachedPrescription(dedupeKey);
      if (cached) {
        const freshId = crypto.randomUUID();
        const today = getTodayIsoDate();
        res.json({
          prescription: {
            ...cached,
            id: freshId,
            fileName: safeFileName,
            analyzedAt: new Date().toISOString(),
            medications: cached.medications.map((m) => ({
              ...m,
              id: `med-${crypto.randomUUID().slice(0, 8)}`,
              prescriptionId: freshId,
              startDate: today,
            })),
          },
          cached: true,
        });
        return;
      }

      const languageLabel = LANGUAGE_LABELS[language];
      const modelName = getActiveGeminiModel();

      const runRxAnalysis = async (): Promise<AnalyzedPrescription> => {
        const base64Data = file.buffer.toString('base64');
        const systemInstruction = [
          'You are MediLens AI, a medical prescription extraction and patient medication-timetable organizer.',
          'Extract ONLY medications, dosages, frequencies, meal instructions, and duration actually visible on the prescription. Never invent drugs or strengths.',
          'Exclude all patient/doctor PII (patient names, personal phone numbers, addresses, doctor personal IDs). For clinicOrDoctorLabel use only generic specialty or clinic name if printed.',
          'Convert dosage schedules (e.g. OD, BD, TDS, 1-0-1, 1-1-1, HS, morning/night) into clear 24-hour HH:MM scheduleTimes arrays such as ["08:00"] for OD, ["08:00","20:00"] for 1-0-1/BD, ["08:00","14:00","20:00"] for 1-1-1/TDS, ["21:30"] for HS/bedtime.',
          `Target language: ${languageLabel}. ${MEDICAL_TRANSLATION_RULES[language]}`,
          'NEVER translate or alter medication brand/generic names, dosages (e.g. 500 mg, 40 mg), or prescriptionDate—preserve exact medicine names and strengths while explaining purpose, frequencyLabel, instructions, and generalAdvice in the target language.',
        ].join(' ');

        const userPrompt = [
          `Extract all prescribed medicines and build a clear daily medication timetable in ${languageLabel}.`,
          'Include clinicOrDoctorLabel, prescriptionDate, diagnosisOrFocus, generalAdvice, medications[], and medicalDisclaimer.',
          'Also populate extractedDemographics with any visibly printed patient age, gender, bloodGroup, heightCm, weightKg, vitals (spo2Percent, bpSystolic, bpDiastolic, heartRateBpm, temperatureC, bloodSugarMgDl), allergies, or chronicConditions—still excluding personal patient names, phone numbers, and addresses.',
          'Return an empty medications array if the image is not a readable prescription.',
        ].join(' ');

        const mediaPart =
          detectedMimeType === 'application/pdf'
            ? ({ type: 'document', mime_type: 'application/pdf', data: base64Data } as const)
            : ({ type: 'image', mime_type: detectedMimeType, data: base64Data } as const);

        const interaction = await withSmartRetry(() =>
          ai.interactions.create({
            model: modelName,
            system_instruction: systemInstruction,
            input: [mediaPart, { type: 'text', text: userPrompt }],
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: PRESCRIPTION_ANALYSIS_SCHEMA,
            },
            store: false,
          }),
        );

        const rawText = extractInteractionText(interaction);
        if (!rawText) {
          throw new Error('MALFORMED_MODEL_JSON');
        }

        const analyzed = parseAndValidatePrescriptionPayload(rawText, {
          fileName: safeFileName,
          fileSizeBytes: file.size,
          mimeType: detectedMimeType,
          language,
        });

        setCachedPrescription(dedupeKey, analyzed);
        return analyzed;
      };

      try {
        let pending = inFlightPrescriptions.get(dedupeKey);
        if (!pending) {
          pending = runRxAnalysis().finally(() => {
            inFlightPrescriptions.delete(dedupeKey);
          });
          inFlightPrescriptions.set(dedupeKey, pending);
        }

        const analyzed = await pending;
        res.json({
          prescription: {
            ...analyzed,
            fileName: safeFileName,
          },
        });
      } catch (error: unknown) {
        const classified = classifyGeminiError(error, language);
        console.error(
          `[MediLens] Analyze prescription error status=${classified.httpStatus} category=${classified.category} detectedMime=${detectedMimeType} bytes=${file.size}`,
        );
        if (classified.retryAfterSeconds && classified.httpStatus === 429) {
          res.setHeader('Retry-After', String(classified.retryAfterSeconds));
        }
        res.status(classified.httpStatus).json({
          error: classified.message,
          errorCategory: classified.category,
          rateLimitKind: classified.rateLimitKind,
          retryAfterSeconds: classified.retryAfterSeconds,
        });
      }
    });
  });

  app.post('/api/translate-prescription', async (req: Request, res: Response) => {
    const body = req.body as { prescription?: AnalyzedPrescription; targetLanguage?: unknown } | undefined;
    const rawLang = typeof body?.targetLanguage === 'string' ? body.targetLanguage : '';
    if (!VALID_LANGUAGES.has(rawLang as SupportedLanguage)) {
      res.status(400).json({ error: 'Unsupported target language. Choose en, te, or hi.' });
      return;
    }
    const targetLanguage = rawLang as SupportedLanguage;
    const prescription = body?.prescription;
    if (!prescription || !Array.isArray(prescription.medications) || prescription.medications.length === 0) {
      res.status(400).json({ error: 'Valid prescription data is required for translation.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      const classified = classifyGeminiError({ status: 401 }, targetLanguage);
      res.status(503).json({
        errorCategory: classified.category,
        error: classified.message,
      });
      return;
    }

    const compactRx = {
      clinicOrDoctorLabel: prescription.clinicOrDoctorLabel,
      diagnosisOrFocus: prescription.diagnosisOrFocus,
      generalAdvice: prescription.generalAdvice,
      medications: prescription.medications.map((m) => ({
        id: m.id,
        name: m.name,
        dosage: m.dosage,
        frequencyLabel: m.frequencyLabel,
        purpose: m.purpose,
        instructions: m.instructions,
      })),
      medicalDisclaimer: prescription.medicalDisclaimer,
    };

    const transKey = `rx-tr:${hashBuffer(Buffer.from(JSON.stringify(compactRx)))}:${targetLanguage}`;
    const cachedRx = getCachedRxTranslation(transKey);
    if (cachedRx) {
      res.json({
        prescription: {
          ...prescription,
          language: targetLanguage,
          clinicOrDoctorLabel: cachedRx.clinicOrDoctorLabel,
          diagnosisOrFocus: cachedRx.diagnosisOrFocus,
          generalAdvice: cachedRx.generalAdvice,
          medications: prescription.medications.map((med, idx) => {
            const matched = cachedRx.medications[idx];
            if (!matched) return med;
            return {
              ...med,
              frequencyLabel: matched.frequencyLabel,
              purpose: matched.purpose,
              instructions: matched.instructions,
            };
          }),
          medicalDisclaimer: cachedRx.medicalDisclaimer,
        },
        cached: true,
      });
      return;
    }

    const runRxTranslation = async (): Promise<AnalyzedPrescription> => {
      const modelName = getActiveGeminiModel();
      const interaction = await withSmartRetry(() =>
        ai.interactions.create({
          model: modelName,
          system_instruction: [
            `Translate the prescription explanations, schedule instructions, and advice into ${LANGUAGE_LABELS[targetLanguage]}.`,
            MEDICAL_TRANSLATION_RULES[targetLanguage],
            'Keep every medication id identical.',
            'NEVER translate or alter medication names, dosages, mg/mL strengths, or prescription dates.',
          ].join(' '),
          input: JSON.stringify(compactRx),
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: PRESCRIPTION_TRANSLATION_SCHEMA,
          },
          store: false,
        }),
      );

      const rawText = extractInteractionText(interaction);
      if (!rawText) {
        throw new Error('MALFORMED_MODEL_JSON');
      }

      const translatedObj = parseJsonSafely<{
        clinicOrDoctorLabel?: string;
        diagnosisOrFocus?: string;
        generalAdvice?: string[];
        medications?: Array<{
          id?: string;
          frequencyLabel?: string;
          purpose?: string;
          instructions?: string;
        }>;
        medicalDisclaimer?: string;
      }>(rawText);

      const byId = new Map<string, { frequencyLabel?: string; purpose?: string; instructions?: string }>();
      if (Array.isArray(translatedObj.medications)) {
        for (const m of translatedObj.medications) {
          if (m && typeof m.id === 'string') {
            byId.set(m.id, m);
          }
        }
      }

      const updated: AnalyzedPrescription = {
        ...prescription,
        language: targetLanguage,
        clinicOrDoctorLabel: sanitizeString(
          translatedObj.clinicOrDoctorLabel,
          prescription.clinicOrDoctorLabel,
          140,
        ),
        diagnosisOrFocus: sanitizeString(
          translatedObj.diagnosisOrFocus,
          prescription.diagnosisOrFocus,
          240,
        ),
        generalAdvice:
          sanitizeStringArray(translatedObj.generalAdvice, 8).length > 0
            ? sanitizeStringArray(translatedObj.generalAdvice, 8)
            : prescription.generalAdvice,
        medications: prescription.medications.map((med) => {
          const matched = byId.get(med.id);
          if (!matched) return med;
          return {
            ...med,
            frequencyLabel: sanitizeString(matched.frequencyLabel, med.frequencyLabel, 140),
            purpose: sanitizeString(matched.purpose, med.purpose, 600),
            instructions: sanitizeString(matched.instructions, med.instructions, 600),
          };
        }),
        medicalDisclaimer: sanitizeString(
          translatedObj.medicalDisclaimer,
          prescription.medicalDisclaimer,
          1200,
        ),
      };

      setCachedRxTranslation(transKey, updated);
      return updated;
    };

    try {
      let pending = inFlightRxTranslations.get(transKey);
      if (!pending) {
        pending = runRxTranslation().finally(() => {
          inFlightRxTranslations.delete(transKey);
        });
        inFlightRxTranslations.set(transKey, pending);
      }

      const updated = await pending;
      res.json({ prescription: updated });
    } catch (error: unknown) {
      const classified = classifyGeminiError(error, targetLanguage);
      console.error(
        `[MediLens] Translate prescription error status=${classified.httpStatus} category=${classified.category}`,
      );
      if (classified.retryAfterSeconds && classified.httpStatus === 429) {
        res.setHeader('Retry-After', String(classified.retryAfterSeconds));
      }
      res.status(classified.httpStatus).json({
        error: classified.message,
        errorCategory: classified.category,
        rateLimitKind: classified.rateLimitKind,
        retryAfterSeconds: classified.retryAfterSeconds,
      });
    }
  });

  app.post('/api/analyze-health-resume', (req: Request, res: Response) => {
    upload.single('resume')(req, res, async (uploadErr: unknown) => {
      if (uploadErr) {
        if (uploadErr instanceof multer.MulterError && uploadErr.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({ error: 'File exceeds the 15 MB maximum upload limit.' });
          return;
        }
        if (uploadErr instanceof Error && uploadErr.message === 'UNSUPPORTED_FILE_TYPE') {
          res.status(400).json({
            error: 'Unsupported file type. Please upload a PDF, JPG, or PNG health resume.',
          });
          return;
        }
        res.status(400).json({ error: 'Could not read uploaded health resume file.' });
        return;
      }

      const file = req.file;
      if (!file) {
        res.status(400).json({
          error: 'Please attach a health summary or medical profile in PDF, JPG, or PNG format.',
        });
        return;
      }
      if (file.size === 0) {
        res.status(400).json({ error: 'The selected file is empty.' });
        return;
      }

      const detectedMimeType = detectFileFormatFromMagicBytes(file.buffer);
      if (!detectedMimeType) {
        res.status(400).json({
          error: 'Could not recognize a valid PDF, JPG, or PNG image in this file. Please upload a clearer photo or PDF.',
        });
        return;
      }

      const rawLang = typeof req.body?.language === 'string' ? req.body.language : 'en';
      const language: SupportedLanguage = VALID_LANGUAGES.has(rawLang as SupportedLanguage)
        ? (rawLang as SupportedLanguage)
        : 'en';

      const ai = getGeminiClient();
      if (!ai) {
        const classified = classifyGeminiError({ status: 401 }, language);
        res.status(503).json({
          errorCategory: classified.category,
          error: classified.message,
        });
        return;
      }

      const safeFileName = path.basename(file.originalname).slice(0, 120) || 'uploaded-health-resume';
      const contentHash = hashBuffer(file.buffer);
      const dedupeKey = `resume:${contentHash}:${language}`;

      const cached = getCachedResume(dedupeKey);
      if (cached) {
        res.json({
          profile: cached.profile,
          filledFields: cached.filledFields,
          fileName: safeFileName,
          cached: true,
        });
        return;
      }

      const languageLabel = LANGUAGE_LABELS[language];
      const modelName = getActiveGeminiModel();

      const runResumeExtraction = async (): Promise<{
        profile: ExtractedHealthProfile;
        filledFields: string[];
      }> => {
        const base64Data = file.buffer.toString('base64');
        const systemInstruction = [
          'You are MediLens AI, extracting structured patient demographics, vital signs, and medical baseline details from a user-uploaded health resume, clinical summary, intake sheet, or discharge note.',
          'Extract ONLY values visibly present in the document. Never invent numbers, blood types, allergies, or conditions.',
          'If height is written in feet/inches or meters, convert to heightCm. If weight is written in lbs, convert to weightKg. If temperature is in Fahrenheit, convert to Celsius (temperatureC).',
          'Normalize blood group to standard format like A+, O+, B-, AB+.',
          `Translate descriptive text fields (allergies, chronicConditions, notes) clearly into ${languageLabel} while preserving exact numbers, doctor names, and contact numbers.`,
        ].join(' ');

        const userPrompt = [
          `Extract all visible demographic and baseline vital fields into JSON.`,
          'Fields: patientName, age, gender ("female"|"male"|"other"), bloodGroup, heightCm, weightKg, spo2Percent, bpSystolic, bpDiastolic, heartRateBpm, temperatureC, bloodSugarMgDl, allergies, chronicConditions, primaryDoctor, emergencyContact, notes.',
          'Omit any field that is not clearly visible in the document.',
        ].join(' ');

        const mediaPart =
          detectedMimeType === 'application/pdf'
            ? ({ type: 'document', mime_type: 'application/pdf', data: base64Data } as const)
            : ({ type: 'image', mime_type: detectedMimeType, data: base64Data } as const);

        const interaction = await withSmartRetry(() =>
          ai.interactions.create({
            model: modelName,
            system_instruction: systemInstruction,
            input: [mediaPart, { type: 'text', text: userPrompt }],
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: EXTRACTED_DEMOGRAPHICS_SCHEMA,
            },
            store: false,
          }),
        );

        const rawText = extractInteractionText(interaction);
        if (!rawText) {
          throw new Error('MALFORMED_MODEL_JSON');
        }

        const parsed = parseJsonSafely<unknown>(rawText);
        const profile = sanitizeExtractedDemographics(parsed, true);
        if (!profile) {
          throw new Error('NO_HEALTH_PROFILE_FIELDS');
        }

        const filledFields = Object.keys(profile);
        const result = { profile, filledFields };
        setCachedResume(dedupeKey, result);
        return result;
      };

      try {
        let pending = inFlightResumes.get(dedupeKey);
        if (!pending) {
          pending = runResumeExtraction().finally(() => {
            inFlightResumes.delete(dedupeKey);
          });
          inFlightResumes.set(dedupeKey, pending);
        }

        const result = await pending;
        res.json({
          profile: result.profile,
          filledFields: result.filledFields,
          fileName: safeFileName,
        });
      } catch (error: unknown) {
        if (error instanceof Error && error.message === 'NO_HEALTH_PROFILE_FIELDS') {
          const localizedEmpty = {
            en: 'No readable demographic or vital sign fields were detected in this file. Please upload a clearer health summary, discharge note, or clinic card.',
            te: 'ఈ ఫైల్‌లో చదవగలిగే ఆరోగ్య ప్రొఫైల్ లేదా వైటల్ వివరాలు కనిపించలేదు. దయచేసి స్పష్టమైన పత్రాన్ని అప్‌లోడ్ చేయండి.',
            hi: 'इस फ़ाइल में पढ़ने योग्य जनसांख्यिकीय या वाइटल जानकारी नहीं मिली। कृपया स्पष्ट स्वास्थ्य सारांश अपलोड करें।',
          };
          res.status(422).json({
            errorCategory: 'no_profile_fields',
            error: localizedEmpty[language],
          });
          return;
        }

        const classified = classifyGeminiError(error, language);
        console.error(
          `[MediLens] Analyze health resume error status=${classified.httpStatus} category=${classified.category} detectedMime=${detectedMimeType} bytes=${file.size}`,
        );
        if (classified.retryAfterSeconds && classified.httpStatus === 429) {
          res.setHeader('Retry-After', String(classified.retryAfterSeconds));
        }
        res.status(classified.httpStatus).json({
          error: classified.message,
          errorCategory: classified.category,
          rateLimitKind: classified.rateLimitKind,
          retryAfterSeconds: classified.retryAfterSeconds,
        });
      }
    });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as
      | {
          report?: AnalyzedReport;
          healthResume?: Partial<PatientHealthResume>;
          medications?: MedicationScheduleItem[];
          history?: Array<{ role?: string; content?: string }>;
          question?: unknown;
          language?: unknown;
        }
      | undefined;

    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    if (!question || question.length > 2000) {
      res.status(400).json({ error: 'Please enter a valid question (up to 2000 characters).' });
      return;
    }

    const report = body?.report;
    const hasReport = Boolean(report && Array.isArray(report.parameters) && report.parameters.length > 0);
    const hasMedications = Array.isArray(body?.medications) && body.medications.length > 0;
    const hasResume = Boolean(
      body?.healthResume &&
        (body.healthResume.age ||
          body.healthResume.spo2Percent ||
          body.healthResume.bpSystolic ||
          body.healthResume.weightKg),
    );

    if (!hasReport && !hasMedications && !hasResume) {
      res.status(400).json({
        error: 'Please upload a report, add vitals to your Health Resume, or load a prescription before asking MediLens AI.',
      });
      return;
    }

    const rawLang = typeof body?.language === 'string' ? body.language : 'en';
    const defaultLanguage: SupportedLanguage = VALID_LANGUAGES.has(rawLang as SupportedLanguage)
      ? (rawLang as SupportedLanguage)
      : 'en';

    const qLower = question.toLowerCase();
    let effectiveLanguage: SupportedLanguage = defaultLanguage;
    if (/\b(?:in|into|to)\s+(?:[a-z]+\s+)?english\b|ఇంగ్లీష్|ఆంగ్ల|अंग्रेज़ी|अंग्रेजी/i.test(qLower)) {
      effectiveLanguage = 'en';
    } else if (/\b(?:in|into|to)\s+(?:[a-z]+\s+)?telugu\b|తెలుగులో|తెలుగు|तेलुगु/i.test(qLower)) {
      effectiveLanguage = 'te';
    } else if (/\b(?:in|into|to)\s+(?:[a-z]+\s+)?hindi\b|హిందీలో|హిందీ|हिन्दी|हिंदी/i.test(qLower)) {
      effectiveLanguage = 'hi';
    }

    const ai = getGeminiClient();
    if (!ai) {
      const classified = classifyGeminiError({ status: 401 }, effectiveLanguage);
      res.status(503).json({
        errorCategory: classified.category,
        error: classified.message,
      });
      return;
    }

    const reportContext = hasReport && report
      ? {
          title: report.reportTitle,
          lab: report.labName,
          date: report.reportDate,
          demo: report.isSampleDemo,
          params: report.parameters.map((p) => ({
            n: p.testName,
            v: p.measuredValue,
            u: p.unit,
            r: p.referenceRangeText,
            s: p.status,
          })),
          overview: report.summary.overview,
        }
      : null;

    const resumeContext = hasResume && body?.healthResume
      ? {
          age: body.healthResume.age ?? null,
          gender: body.healthResume.gender ?? null,
          bloodGroup: body.healthResume.bloodGroup ?? null,
          heightCm: body.healthResume.heightCm ?? null,
          weightKg: body.healthResume.weightKg ?? null,
          spo2Percent: body.healthResume.spo2Percent ?? null,
          bpSystolic: body.healthResume.bpSystolic ?? null,
          bpDiastolic: body.healthResume.bpDiastolic ?? null,
          heartRateBpm: body.healthResume.heartRateBpm ?? null,
          temperatureC: body.healthResume.temperatureC ?? null,
          allergies: body.healthResume.allergies ?? '',
          chronicConditions: body.healthResume.chronicConditions ?? '',
        }
      : null;

    const medsContext = hasMedications && body?.medications
      ? body.medications.slice(0, 25).map((m) => ({
          name: m.name,
          dosage: m.dosage,
          frequency: m.frequencyLabel,
          times: m.scheduleTimes,
          meal: m.mealTiming,
          purpose: m.purpose,
          active: m.active,
        }))
      : null;

    const recentHistory = Array.isArray(body?.history)
      ? body.history
          .filter(
            (m): m is { role: 'user' | 'assistant'; content: string } =>
              Boolean(
                m &&
                  (m.role === 'user' || m.role === 'assistant') &&
                  typeof m.content === 'string' &&
                  m.content.trim().length > 0,
              ),
          )
          .slice(-6)
      : [];

    const systemInstruction = [
      'You are Ask MediLens AI, a non-diagnostic health education assistant.',
      'Answer ONLY using the provided clinical JSON context below (report, vitals health resume, and medication timetable). State clearly if a detail is absent.',
      'Never diagnose, prescribe, change medication doses, or replace a clinician; always advise consulting a doctor or pharmacist for medication questions.',
      `RESPONSE LANGUAGE: ${LANGUAGE_LABELS[effectiveLanguage]}. ${MEDICAL_TRANSLATION_RULES[effectiveLanguage]}`,
      'Even if the JSON fields below are in another language, your reply MUST be written strictly in the RESPONSE LANGUAGE specified above.',
      'Preserve exact test names, medicine names, numeric values, units, and reference ranges.',
      reportContext ? `REPORT:${JSON.stringify(reportContext)}` : '',
      resumeContext ? `HEALTH_RESUME:${JSON.stringify(resumeContext)}` : '',
      medsContext ? `MEDICATIONS:${JSON.stringify(medsContext)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const inputTurns = [
      ...recentHistory.map((turn) =>
        turn.role === 'user'
          ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: turn.content.slice(0, 1200) }] }
          : { type: 'model_output' as const, content: [{ type: 'text' as const, text: turn.content.slice(0, 1500) }] },
      ),
      { type: 'user_input' as const, content: [{ type: 'text' as const, text: question }] },
    ];

    try {
      const modelName = getActiveGeminiModel();
      const interaction = await withSmartRetry(() =>
        ai.interactions.create({
          model: modelName,
          system_instruction: systemInstruction,
          input: inputTurns,
          store: false,
        }),
      );

      const answer = interaction.output_text?.trim();
      if (!answer) {
        throw new Error('MALFORMED_MODEL_JSON');
      }

      res.json({ reply: answer });
    } catch (error: unknown) {
      const classified = classifyGeminiError(error, effectiveLanguage);
      console.error(
        `[MediLens] Chat error status=${classified.httpStatus} category=${classified.category}`,
      );
      if (classified.retryAfterSeconds && classified.httpStatus === 429) {
        res.setHeader('Retry-After', String(classified.retryAfterSeconds));
      }
      res.status(classified.httpStatus).json({
        error: classified.message,
        errorCategory: classified.category,
        rateLimitKind: classified.rateLimitKind,
        retryAfterSeconds: classified.retryAfterSeconds,
      });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const errObj = err as { type?: string; status?: number; message?: string } | undefined;
    if (errObj?.type === 'entity.too.large' || errObj?.status === 413) {
      res.status(413).json({ error: 'The uploaded payload exceeds the allowed size limit.' });
      return;
    }
    console.error('[MediLens] Unhandled API error:', err instanceof Error ? err.message : 'Unknown error');
    res.status(500).json({
      errorCategory: 'unknown_upstream',
      error: 'Unable to process the request right now. Please try again.',
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`MediLens AI server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MediLens AI server:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
