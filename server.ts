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
  AnalyzedReport,
  MedicalParameter,
  ParameterConfidence,
  ParameterStatus,
  SupportedLanguage,
} from './src/types/medical.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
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

function hasValidMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  if (mimeType === 'application/pdf') {
    // %PDF-
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mimeType === 'image/jpeg') {
    // FF D8 FF
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    // 89 50 4E 47 0D 0A 1A 0A
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  return false;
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

function parseAndValidateReportPayload(
  rawJsonText: string,
  meta: {
    fileName: string;
    fileSizeBytes: number;
    mimeType: string;
    language: SupportedLanguage;
  },
): AnalyzedReport {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    throw new Error('MALFORMED_MODEL_JSON');
  }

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

// Error classification and smart retry live in ./server/geminiService.ts

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(new Error('UNSUPPORTED_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

async function startServer() {
  const app = express();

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
          res.status(400).json({ error: 'File exceeds the 10 MB maximum upload limit.' });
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

      if (!hasValidMagicBytes(file.buffer, file.mimetype)) {
        res.status(400).json({
          error: 'File contents do not match the declared PDF, JPG, or PNG format.',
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
          'Include brief simpleExplanation, importantContext, summary, and disclaimer.',
          'Return empty parameters array if not a readable lab report.',
        ].join(' ');

        const mediaPart =
          file.mimetype === 'application/pdf'
            ? ({ type: 'document', mime_type: 'application/pdf', data: base64Data } as const)
            : ({ type: 'image', mime_type: file.mimetype, data: base64Data } as const);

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

        const rawText = interaction.output_text?.trim();
        if (!rawText) {
          throw new Error('MALFORMED_MODEL_JSON');
        }

        const analyzed = parseAndValidateReportPayload(rawText, {
          fileName: safeFileName,
          fileSizeBytes: file.size,
          mimeType: file.mimetype,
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
          `[MediLens] Analyze error status=${classified.httpStatus} category=${classified.category}`,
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

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('MALFORMED_MODEL_JSON');
      }

      let translatedObj: {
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
      };

      try {
        translatedObj = JSON.parse(rawText);
      } catch {
        throw new Error('MALFORMED_MODEL_JSON');
      }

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

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as
      | {
          report?: AnalyzedReport;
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
    if (!report || !Array.isArray(report.parameters) || report.parameters.length === 0) {
      res.status(400).json({
        error: 'Please upload a report or load the sample report before asking MediLens AI.',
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

    const reportContext = {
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
    };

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
      'Answer ONLY using the report JSON below. State clearly if a detail is absent.',
      'Never diagnose, prescribe, or replace a clinician; note lab range variation and advise discussing concerns with a doctor.',
      `RESPONSE LANGUAGE: ${LANGUAGE_LABELS[effectiveLanguage]}. ${MEDICAL_TRANSLATION_RULES[effectiveLanguage]}`,
      'Even if the report JSON fields below are in another language, your reply MUST be written strictly in the RESPONSE LANGUAGE specified above.',
      'Preserve exact test names, numeric values, units, and reference ranges.',
      `REPORT:${JSON.stringify(reportContext)}`,
    ].join('\n');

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
