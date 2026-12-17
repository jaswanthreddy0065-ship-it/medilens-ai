import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';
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

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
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

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error: unknown) {
      lastError = error;
      const status =
        typeof error === 'object' && error !== null && 'status' in error
          ? Number((error as { status?: unknown }).status)
          : 0;
      const isRetryable = status === 429 || status === 503 || status === 504;
      if (!isRetryable || attempt >= maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

function classifyGeminiError(error: unknown): { httpStatus: number; message: string } {
  const errObj = typeof error === 'object' && error !== null ? (error as Record<string, unknown>) : {};
  const status = typeof errObj.status === 'number' ? errObj.status : 0;
  const rawMessage = typeof errObj.message === 'string' ? errObj.message : '';

  if (rawMessage === 'NO_LAB_PARAMETERS_FOUND') {
    return {
      httpStatus: 422,
      message:
        'No readable laboratory test parameters were detected in this file. Please upload a clearer PDF, JPG, or PNG image of a medical lab report.',
    };
  }
  if (rawMessage === 'MALFORMED_MODEL_JSON' || rawMessage === 'INVALID_MODEL_STRUCTURE' || rawMessage === 'MISSING_PARAMETERS_ARRAY') {
    return {
      httpStatus: 502,
      message:
        'The AI response could not be validated into structured lab parameters. Please try again with a clearer image or PDF.',
    };
  }
  if (status === 400 && rawMessage.includes('API_KEY')) {
    return {
      httpStatus: 503,
      message: 'The configured Gemini API key appears invalid. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 403) {
    return {
      httpStatus: 503,
      message: 'Gemini API access was denied. Please check your GEMINI_API_KEY permissions in Settings > Secrets.',
    };
  }
  if (status === 429) {
    return {
      httpStatus: 429,
      message: 'The AI service is currently rate-limited. Please wait a moment and try again.',
    };
  }
  return {
    httpStatus: 502,
    message: 'Unable to complete the AI analysis right now. Please retry in a moment.',
  };
}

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
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or explore the Fictional Sample Demo Report.',
        });
        return;
      }

      const languageLabel = LANGUAGE_LABELS[language];
      const base64Data = file.buffer.toString('base64');

      const systemInstruction = [
        'You are MediLens AI, a careful medical laboratory report parser and plain-language health educator.',
        'Extract laboratory test parameters ONLY from the provided medical document.',
        'STRICT ACCURACY RULES:',
        '1. NEVER invent, estimate, or fill in missing measured values, units, or reference ranges.',
        '2. If any value, unit, or reference range is illegible, cut off, or missing, explicitly set that field to "Unavailable", omit numericValue/referenceMin/referenceMax, and set confidence to "uncertain".',
        '3. Set status to "within_range", "above_range", "below_range", or "unavailable" strictly by comparing the measured value against the laboratory reference range stated in the report.',
        '4. Preserve medical test names, exact measured values, units, and stated reference ranges accurately.',
        '5. Do NOT include any personal identifying information (patient full name, phone number, address, patient ID, doctor signature) anywhere in your JSON output.',
        '6. MEDICAL SAFETY: Never diagnose diseases, never prescribe or suggest medications, and clearly state limitations and that reference ranges vary across laboratories.',
        `7. LANGUAGE: Write reportTitle, patientContextNote, category, simpleExplanation, importantContext, summary.overview, summary.keyObservations, summary.questionsForDoctor, summary.limitationsAndCaveats, and medicalDisclaimer in ${languageLabel}. Keep testName, measuredValue, unit, and referenceRangeText accurate in standard clinical notation.`,
      ].join('\n');

      const userPrompt = [
        `Analyze this medical laboratory report and return structured JSON matching the schema in ${languageLabel}.`,
        'For each parameter found:',
        '- Provide a simple, compassionate explanation of what the test measures in everyday language.',
        '- Provide important context and limitations (e.g., hydration, fasting state, lab variation, why a single reading is not a diagnosis).',
        '- If a range is a single-sided threshold like "< 200", populate referenceMax: 200 and omit referenceMin. If "> 40", populate referenceMin: 40 and omit referenceMax. If "12.0 - 15.5", populate both referenceMin and referenceMax.',
        '- If the uploaded file is NOT a medical laboratory report or has no readable lab values, return an empty parameters array.',
      ].join('\n');

      const mediaPart =
        file.mimetype === 'application/pdf'
          ? ({ type: 'document', mime_type: 'application/pdf', data: base64Data } as const)
          : ({ type: 'image', mime_type: file.mimetype, data: base64Data } as const);

      try {
        const interaction = await withRetry(() =>
          ai.interactions.create({
            model: 'gemini-4-hydrogen',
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

        const safeFileName = path.basename(file.originalname).slice(0, 120) || 'uploaded-report';
        const analyzed = parseAndValidateReportPayload(rawText, {
          fileName: safeFileName,
          fileSizeBytes: file.size,
          mimeType: file.mimetype,
          language,
        });

        res.json({ report: analyzed });
      } catch (error: unknown) {
        const classified = classifyGeminiError(error);
        console.error(`[MediLens] Analyze error status=${classified.httpStatus}`);
        res.status(classified.httpStatus).json({ error: classified.message });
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
      res.status(503).json({
        error: 'Gemini API key is not configured on the server to translate this report.',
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
        category: p.category,
        simpleExplanation: p.simpleExplanation,
        importantContext: p.importantContext,
      })),
      summary: report.summary,
      medicalDisclaimer: report.medicalDisclaimer,
    };

    try {
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: 'gemini-4-hydrogen',
          system_instruction: [
            `Translate the provided medical report explanations into ${LANGUAGE_LABELS[targetLanguage]}.`,
            'Preserve exact medical test names, numeric values, and clinical units accurately without altering measurements.',
            'Keep every parameter id identical so items map back cleanly.',
            'Maintain a calm, non-diagnostic educational tone.',
          ].join('\n'),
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

      const translatedObj = JSON.parse(rawText) as {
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

      res.json({ report: updatedReport });
    } catch (error: unknown) {
      const classified = classifyGeminiError(error);
      console.error(`[MediLens] Translate error status=${classified.httpStatus}`);
      res.status(classified.httpStatus).json({ error: classified.message });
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
    const language: SupportedLanguage = VALID_LANGUAGES.has(rawLang as SupportedLanguage)
      ? (rawLang as SupportedLanguage)
      : 'en';

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to chat with MediLens AI.',
      });
      return;
    }

    const reportContext = {
      reportTitle: report.reportTitle,
      labName: report.labName,
      reportDate: report.reportDate,
      isSampleDemo: report.isSampleDemo,
      parameters: report.parameters.map((p) => ({
        testName: p.testName,
        measuredValue: p.measuredValue,
        unit: p.unit,
        referenceRangeText: p.referenceRangeText,
        status: p.status,
        confidence: p.confidence,
      })),
      summaryOverview: report.summary.overview,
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
          .slice(-8)
      : [];

    const systemInstruction = [
      'You are Ask MediLens AI, a calm, supportive health education assistant.',
      'Use ONLY the analyzed laboratory report context provided below to answer the user.',
      'MEDICAL SAFETY RULES (MANDATORY):',
      '- NEVER diagnose diseases or tell the user they have a specific condition.',
      '- NEVER prescribe, recommend, or adjust medications, supplements, or dosages.',
      '- NEVER claim to replace a physician or licensed healthcare provider.',
      '- Clearly explain that laboratory reference ranges vary between labs and depend on age, sex, medications, and clinical history.',
      '- If the user asks about something not present in the report, state clearly that it is not included in this report.',
      '- Encourage discussing any out-of-range or concerning results with a qualified healthcare professional, and suggest helpful questions they can ask their doctor when relevant.',
      `LANGUAGE RULE: Default response language is ${LANGUAGE_LABELS[language]}. However, if the user explicitly asks in their question to respond in a specific language (e.g., "Explain this in Telugu", "Explain in Hindi", "Explain in simple English"), answer in the language they requested while preserving medical test names, values, and units accurately.`,
      '',
      `ANALYZED REPORT CONTEXT (JSON): ${JSON.stringify(reportContext)}`,
    ].join('\n');

    const inputTurns = [
      ...recentHistory.map((turn) =>
        turn.role === 'user'
          ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: turn.content.slice(0, 1500) }] }
          : { type: 'model_output' as const, content: [{ type: 'text' as const, text: turn.content.slice(0, 2000) }] },
      ),
      { type: 'user_input' as const, content: [{ type: 'text' as const, text: question }] },
    ];

    try {
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: 'gemini-4-hydrogen',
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
      const classified = classifyGeminiError(error);
      console.error(`[MediLens] Chat error status=${classified.httpStatus}`);
      res.status(classified.httpStatus).json({ error: classified.message });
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
