import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { env, type SupportedLanguage } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import {
  buildReviewPrompt,
  REVIEW_SYSTEM_INSTRUCTION,
  validateReview,
  type StructuredReviewResult,
} from '../utils/prompt.js';

const REVIEW_TIMEOUT_MS = 18_000;
const FALLBACK_FREE_MODEL = 'gemini-3.1-flash-lite';

function createAiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new ApiError(502, 'Gemini API key is not configured on the server.');
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Gemini request timed out'));
    }, ms);
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function getErrorStatus(err: unknown): number | undefined {
  if (typeof err === 'object' && err !== null) {
    if ('status' in err && typeof (err as { status?: unknown }).status === 'number') {
      return (err as { status: number }).status;
    }
    if ('code' in err && typeof (err as { code?: unknown }).code === 'number') {
      return (err as { code: number }).code;
    }
  }
  return undefined;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'object' && err !== null && 'message' in err) {
    return String((err as { message?: unknown }).message ?? err);
  }
  return String(err);
}

function sanitizeUpstreamReason(raw: string): string {
  const compact = raw
    .replace(/AIza[0-9A-Za-z\-_]{10,}/g, '[REDACTED_KEY]')
    .replace(/\s+/g, ' ')
    .trim();

  const jsonStart = compact.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(compact.slice(jsonStart)) as {
        error?: { message?: string; status?: string; code?: number };
        message?: string;
      };
      const inner = parsed?.error?.message || parsed?.message;
      if (inner && typeof inner === 'string') {
        return inner.trim().slice(0, 220);
      }
    } catch {
      // Fall through to compact string
    }
  }

  return compact.slice(0, 220);
}

function isTransientOverload(status: number | undefined, msg: string): boolean {
  const lower = msg.toLowerCase();
  return (
    status === 503 ||
    status === 504 ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('timed out')
  );
}

async function requestReviewOnce(
  ai: GoogleGenAI,
  code: string,
  language: SupportedLanguage,
  modelName: string
): Promise<{ result: StructuredReviewResult; model: string }> {
  const response = await withTimeout(
    ai.models.generateContent({
      model: modelName,
      contents: buildReviewPrompt(code, language),
      config: {
        systemInstruction: REVIEW_SYSTEM_INSTRUCTION,
        ...(modelName === 'gemini-4-hydrogen'
          ? { thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM } }
          : {}),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: {
              type: Type.NUMBER,
              description: 'Overall code quality score from 0 to 100.',
            },
            explanation: {
              type: Type.STRING,
              description: 'Clear summary explaining what the code does and its current quality.',
            },
            readabilityIssues: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Specific readability, naming, structure, or maintainability issues.',
            },
            performanceSuggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Actionable time or memory complexity optimizations.',
            },
            bestPractices: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Language idioms, error handling, edge cases, and security best practices.',
            },
            optimizedCodeLines: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                'The refactored code split into an array of individual lines (one line per element) with proper leading indentation (2 spaces for JS/Java/C++/C, 4 spaces for Python). Never collapse multiple statements onto one line.',
            },
          },
          required: [
            'score',
            'explanation',
            'readabilityIssues',
            'performanceSuggestions',
            'bestPractices',
            'optimizedCodeLines',
          ],
        },
      },
    }),
    REVIEW_TIMEOUT_MS
  );

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty response');
  }

  // Strip optional markdown JSON fences if the model wrapped the JSON object
  const cleanedJson = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  const parsed = JSON.parse(cleanedJson);
  const validated = validateReview(parsed, language);
  return { result: validated, model: modelName };
}

export const GeminiService = {
  async reviewCode(
    code: string,
    language: SupportedLanguage
  ): Promise<{ result: StructuredReviewResult; model: string }> {
    const ai = createAiClient();
    const primaryModel = (process.env.GEMINI_MODEL || env.GEMINI_MODEL || 'gemini-4-hydrogen').trim();
    const attemptModels =
      primaryModel === FALLBACK_FREE_MODEL
        ? [primaryModel, primaryModel]
        : [primaryModel, FALLBACK_FREE_MODEL];

    let lastError: unknown;

    // Attempt primary model once, then retry (falling back to free-tier gemini-3.1-flash-lite if primary is overloaded/unavailable)
    for (let idx = 0; idx < attemptModels.length; idx++) {
      const modelName = attemptModels[idx];
      try {
        return await requestReviewOnce(ai, code, language, modelName);
      } catch (err) {
        lastError = err;
        if (err instanceof ApiError) {
          throw err;
        }

        const status = getErrorStatus(err);
        const msg = getErrorMessage(err);

        if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
          throw new ApiError(
            429,
            'Gemini API rate limit or quota reached. Please wait a moment and try again.'
          );
        }

        if (
          status === 401 ||
          status === 403 ||
          msg.includes('API_KEY_INVALID') ||
          msg.includes('API key not valid') ||
          msg.includes('PERMISSION_DENIED')
        ) {
          throw new ApiError(
            502,
            'Gemini API key was rejected. Verify GEMINI_API_KEY in Settings > Secrets or your Vercel environment.'
          );
        }

        if (status === 404 || msg.includes('NOT_FOUND')) {
          // If the primary model is unavailable on this key/tier, still allow fallback attempt once
          if (idx === 0 && attemptModels.length > 1 && attemptModels[1] !== modelName) {
            continue;
          }
          throw new ApiError(
            502,
            'Configured Gemini model is unavailable. Verify GEMINI_MODEL in your server environment.'
          );
        }

        if (idx < attemptModels.length - 1) {
          if (!isTransientOverload(status, msg)) {
            await new Promise((resolve) => setTimeout(resolve, 350));
          }
        }
      }
    }

    const reason = sanitizeUpstreamReason(getErrorMessage(lastError));
    console.error('[GeminiService] Review failed after retry:', reason);
    throw new ApiError(
      502,
      reason ? `AI review failed: ${reason}` : 'AI review failed, please try again'
    );
  },
};
