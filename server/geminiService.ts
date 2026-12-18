import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';

export type RateLimitKind = 'request_per_minute' | 'token_per_minute' | 'daily_quota' | 'unknown';

export type GeminiErrorCategory =
  | 'temporary_rate_limit'
  | 'daily_quota_exhausted'
  | 'invalid_api_key'
  | 'model_unavailable'
  | 'network_failure'
  | 'no_lab_parameters'
  | 'malformed_response'
  | 'unknown_upstream';

export interface ClassifiedGeminiError {
  httpStatus: number;
  category: GeminiErrorCategory;
  rateLimitKind?: RateLimitKind;
  retryAfterSeconds?: number;
  message: string;
}

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export function getActiveGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured || DEFAULT_GEMINI_MODEL;
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function readHeaderValue(headers: unknown, headerName: string): string | null {
  if (!headers) return null;
  const target = headerName.toLowerCase();

  if (typeof (headers as { get?: unknown }).get === 'function') {
    const val = (headers as { get: (name: string) => string | null }).get(headerName);
    return typeof val === 'string' && val.trim() ? val.trim() : null;
  }

  if (typeof headers === 'object') {
    for (const [k, v] of Object.entries(headers as Record<string, unknown>)) {
      if (k.toLowerCase() === target && typeof v === 'string' && v.trim()) {
        return v.trim();
      }
    }
  }
  return null;
}

export function parseRetryAfterSeconds(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const errObj = error as Record<string, unknown>;
  const rawHeader = readHeaderValue(errObj.headers, 'retry-after');
  if (rawHeader) {
    const numeric = Number(rawHeader);
    if (Number.isFinite(numeric) && numeric >= 0) {
      return Math.ceil(numeric);
    }
    const parsedDate = Date.parse(rawHeader);
    if (!Number.isNaN(parsedDate)) {
      const diffSec = Math.ceil((parsedDate - Date.now()) / 1000);
      return diffSec > 0 ? diffSec : 1;
    }
  }

  const msg = typeof errObj.message === 'string' ? errObj.message : '';
  const matchHm = msg.match(/retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?/i);
  if (matchHm && (matchHm[1] || matchHm[2] || matchHm[3])) {
    const h = Number(matchHm[1] || 0);
    const m = Number(matchHm[2] || 0);
    const s = Number(matchHm[3] || 0);
    const total = Math.ceil(h * 3600 + m * 60 + s);
    if (total > 0) return total;
  }

  return undefined;
}

function getErrorDetails(error: unknown): {
  status: number;
  code: string;
  name: string;
  message: string;
} {
  if (!error || typeof error !== 'object') {
    return {
      status: 0,
      code: '',
      name: '',
      message: typeof error === 'string' ? error : '',
    };
  }
  const obj = error as Record<string, unknown>;
  const nestedError =
    obj.error && typeof obj.error === 'object' ? (obj.error as Record<string, unknown>) : null;

  const status =
    typeof obj.status === 'number'
      ? obj.status
      : typeof nestedError?.code === 'number'
        ? nestedError.code
        : 0;
  const code =
    typeof obj.code === 'string'
      ? obj.code
      : typeof nestedError?.status === 'string'
        ? nestedError.status
        : '';
  const name = typeof obj.name === 'string' ? obj.name : '';
  const message =
    typeof obj.message === 'string'
      ? obj.message
      : typeof nestedError?.message === 'string'
        ? nestedError.message
        : '';

  return { status, code, name, message };
}

export function isRateLimitError(error: unknown): boolean {
  const { status, code, name, message } = getErrorDetails(error);
  const upperMsg = message.toUpperCase();
  const upperCode = code.toUpperCase();
  return (
    status === 429 ||
    name === 'RateLimitError' ||
    upperCode === 'RESOURCE_EXHAUSTED' ||
    upperMsg.includes('RESOURCE_EXHAUSTED') ||
    upperMsg.includes('RATE LIMIT') ||
    upperMsg.includes('429 ')
  );
}

export function detectRateLimitKind(error: unknown): RateLimitKind {
  const { message } = getErrorDetails(error);
  const lower = message.toLowerCase();
  const retryAfter = parseRetryAfterSeconds(error);

  if (
    lower.includes('per day') ||
    lower.includes('daily') ||
    lower.includes('requestsperday') ||
    lower.includes('rpd') ||
    (retryAfter !== undefined && retryAfter >= 300)
  ) {
    return 'daily_quota';
  }

  if (
    lower.includes('token') ||
    lower.includes('tpm') ||
    lower.includes('tokens per minute') ||
    lower.includes('inputtokensperminute')
  ) {
    return 'token_per_minute';
  }

  if (
    lower.includes('per minute') ||
    lower.includes('rpm') ||
    lower.includes('requests per minute') ||
    lower.includes('requestsperminute')
  ) {
    return 'request_per_minute';
  }

  return 'unknown';
}

export function isNetworkError(error: unknown): boolean {
  const { code, message } = getErrorDetails(error);
  const upperCode = code.toUpperCase();
  const lowerMsg = message.toLowerCase();
  const causeCode =
    error &&
    typeof error === 'object' &&
    'cause' in error &&
    (error as { cause?: { code?: unknown } }).cause?.code;
  const causeStr = typeof causeCode === 'string' ? causeCode.toUpperCase() : '';

  const networkCodes = new Set([
    'ENOTFOUND',
    'ECONNREFUSED',
    'ECONNRESET',
    'ETIMEDOUT',
    'EAI_AGAIN',
    'EHOSTUNREACH',
    'UND_ERR_CONNECT_TIMEOUT',
  ]);

  return (
    networkCodes.has(upperCode) ||
    networkCodes.has(causeStr) ||
    lowerMsg.includes('fetch failed') ||
    lowerMsg.includes('network error') ||
    lowerMsg.includes('econnreset') ||
    lowerMsg.includes('etimedout') ||
    lowerMsg.includes('enotfound')
  );
}

export function classifyGeminiError(
  error: unknown,
  language: 'en' | 'te' | 'hi' = 'en',
): ClassifiedGeminiError {
  const { status, code, message } = getErrorDetails(error);
  const upperMsg = message.toUpperCase();
  const upperCode = code.toUpperCase();

  if (message === 'NO_LAB_PARAMETERS_FOUND') {
    const localized = {
      en: 'No readable laboratory test parameters were detected in this file. Please upload a clearer PDF, JPG, or PNG image of a medical lab report.',
      te: 'ఈ ఫైల్‌లో చదవగలిగే ప్రయోగశాల పరీక్ష విలువలు కనిపించలేదు. దయచేసి స్పష్టమైన PDF, JPG లేదా PNG వైద్య నివేదికను అప్‌లోడ్ చేయండి.',
      hi: 'इस फ़ाइल में पढ़ने योग्य प्रयोगशाला जांच मान नहीं मिले। कृपया स्पष्ट PDF, JPG या PNG मेडिकल रिपोर्ट अपलोड करें।',
    };
    return {
      httpStatus: 422,
      category: 'no_lab_parameters',
      message: localized[language],
    };
  }

  if (
    message === 'MALFORMED_MODEL_JSON' ||
    message === 'INVALID_MODEL_STRUCTURE' ||
    message === 'MISSING_PARAMETERS_ARRAY' ||
    message === 'MISSING_MEDICATIONS_ARRAY'
  ) {
    const localized = {
      en: 'The AI response could not be validated into structured medical data. Please try again with a clearer image or PDF.',
      te: 'AI ప్రతిస్పందనను వైద్య డేటాగా ధృవీకరించలేకపోయాము. దయచేసి స్పష్టమైన ఫైల్‌తో మళ్లీ ప్రయత్నించండి.',
      hi: 'AI उत्तर को संरचित चिकित्सा डेटा में सत्यापित नहीं किया जा सका। कृपया स्पष्ट फ़ाइल के साथ पुनः प्रयास करें।',
    };
    return {
      httpStatus: 502,
      category: 'malformed_response',
      message: localized[language],
    };
  }

  if (isRateLimitError(error)) {
    const kind = detectRateLimitKind(error);
    const retryAfterSeconds = parseRetryAfterSeconds(error);

    if (kind === 'daily_quota') {
      const localized = {
        en: 'Daily quota exhausted: API quota has been reached for today.',
        te: 'రోజువారీ కోటా పూర్తయింది: ఈ రోజు API వినియోగ పరిమితి ముగిసింది.',
        hi: 'दैनिक कोटा समाप्त हो गया है: आज की API उपयोग सीमा पूरी हो चुकी है।',
      };
      return {
        httpStatus: 429,
        category: 'daily_quota_exhausted',
        rateLimitKind: kind,
        retryAfterSeconds,
        message: localized[language],
      };
    }

    const localized = {
      en:
        kind === 'token_per_minute'
          ? 'Temporary rate limit: Token-per-minute limit reached. Please wait and retry.'
          : kind === 'request_per_minute'
            ? 'Temporary rate limit: Request-per-minute limit reached. Please wait and retry.'
            : 'Temporary rate limit: Please wait a moment and retry.',
      te: 'తాత్కాలిక రేట్ పరిమితి: దయచేసి కొద్దిసేపు ఆగి మళ్లీ ప్రయత్నించండి.',
      hi: 'अस्थायी दर सीमा: कृपया थोड़ी देर प्रतीक्षा करें और पुनः प्रयास करें।',
    };

    return {
      httpStatus: 429,
      category: 'temporary_rate_limit',
      rateLimitKind: kind,
      retryAfterSeconds,
      message: localized[language],
    };
  }

  if (
    status === 401 ||
    status === 403 ||
    (status === 400 && (upperMsg.includes('API_KEY') || upperMsg.includes('API KEY'))) ||
    upperCode === 'PERMISSION_DENIED' ||
    upperCode === 'UNAUTHENTICATED' ||
    upperMsg.includes('API_KEY_INVALID')
  ) {
    const localized = {
      en: 'Invalid API key: Check API configuration in Settings > Secrets.',
      te: 'చెల్లని API కీ: Settings > Secrets లో API కీ కాన్ఫిగరేషన్‌ను తనిఖీ చేయండి.',
      hi: 'अमान्य API कुंजी: Settings > Secrets में API कॉन्फ़िगरेशन जांचें।',
    };
    return {
      httpStatus: 503,
      category: 'invalid_api_key',
      message: localized[language],
    };
  }

  if (
    status === 404 ||
    upperCode === 'NOT_FOUND' ||
    (upperMsg.includes('MODEL') &&
      (upperMsg.includes('NOT FOUND') ||
        upperMsg.includes('UNAVAILABLE') ||
        upperMsg.includes('NOT SUPPORTED')))
  ) {
    const localized = {
      en: 'Model unavailable: Select a supported Gemini model.',
      te: 'మోడల్ అందుబాటులో లేదు: మద్దతు ఉన్న Gemini మోడల్‌ను ఎంచుకోండి.',
      hi: 'मॉडल उपलब्ध नहीं है: समर्थित Gemini मॉडल चुनें।',
    };
    return {
      httpStatus: 502,
      category: 'model_unavailable',
      message: localized[language],
    };
  }

  if (isNetworkError(error)) {
    const localized = {
      en: 'Network failure: Check your connection and try again.',
      te: 'నెట్‌వర్క్ లోపం: దయచేసి మీ ఇంటర్నెట్ కనెక్షన్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
      hi: 'नेटवर्क त्रुटि: कृपया अपना कनेक्शन जांचें और पुनः प्रयास करें।',
    };
    return {
      httpStatus: 503,
      category: 'network_failure',
      message: localized[language],
    };
  }

  const fallback = {
    en: 'Unable to complete the AI analysis right now. Please retry in a moment.',
    te: 'ప్రస్తుతం AI విశ్లేషణను పూర్తి చేయలేకపోయాము. దయచేసి కొద్దిసేపట్లో మళ్లీ ప్రయత్నించండి.',
    hi: 'अभी AI विश्लेषण पूरा नहीं हो सका। कृपया कुछ क्षणों में पुनः प्रयास करें।',
  };
  return {
    httpStatus: 502,
    category: 'unknown_upstream',
    message: fallback[language],
  };
}

export interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function withSmartRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const maxRetries = options.maxRetries ?? 2;
  const baseDelayMs = options.baseDelayMs ?? 1000;
  const maxDelayMs = options.maxDelayMs ?? 12000;
  const sleep = options.sleep ?? defaultSleep;
  const random = options.random ?? Math.random;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: unknown) {
      lastError = error;
      if (attempt >= maxRetries) {
        throw error;
      }

      const { status } = getErrorDetails(error);
      const rateLimited = isRateLimitError(error);

      if (rateLimited) {
        const kind = detectRateLimitKind(error);
        // Never retry when daily quota is exhausted
        if (kind === 'daily_quota') {
          throw error;
        }

        const retryAfterSec = parseRetryAfterSeconds(error);
        // If server specifies a long wait (> 60s), don't block the HTTP request
        if (retryAfterSec !== undefined && retryAfterSec > 60) {
          throw error;
        }

        const expDelay = baseDelayMs * 2 ** attempt;
        const headerDelay = retryAfterSec !== undefined ? retryAfterSec * 1000 : 0;
        const jitter = Math.floor(random() * 400);
        const delayMs = Math.min(maxDelayMs, Math.max(expDelay, headerDelay) + jitter);
        await sleep(delayMs);
        continue;
      }

      const isTransientServerOrNet =
        status === 503 || status === 504 || isNetworkError(error);
      if (!isTransientServerOrNet) {
        throw error;
      }

      const expDelay = baseDelayMs * 2 ** attempt;
      const jitter = Math.floor(random() * 350);
      await sleep(Math.min(maxDelayMs, expDelay + jitter));
    }
  }

  throw lastError;
}

export function hashBuffer(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}
