import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');

export const SUPPORTED_LANGUAGES = ['javascript', 'python', 'java', 'cpp', 'c'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

function resolveJwtSecret(): string {
  const explicit = (process.env.JWT_SECRET || '').trim();
  if (explicit) {
    return explicit;
  }

  // Deterministically derive a 256-bit JWT signing key from existing server-side
  // secrets so multi-instance Vercel serverless functions verify tokens consistently
  // without requiring a separate JWT_SECRET environment variable.
  const serverSecretSeed =
    (process.env.MONGO_URI || '').trim() ||
    (process.env.GEMINI_API_KEY || '').trim();

  if (serverSecretSeed) {
    return crypto
      .createHmac('sha256', serverSecretSeed)
      .update('codelens-jwt-signing-key-v1')
      .digest('hex');
  }

  return ephemeralJwtSecret;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 3000,
  MONGO_URI: (process.env.MONGO_URI || '').trim(),
  JWT_SECRET: resolveJwtSecret(),
  JWT_EXPIRES_IN: (process.env.JWT_EXPIRES_IN || '7d').trim(),
  GEMINI_API_KEY: (process.env.GEMINI_API_KEY || '').trim(),
  GEMINI_MODEL: (process.env.GEMINI_MODEL || 'gemini-4-hydrogen').trim(),
  CLIENT_ORIGIN: (process.env.CLIENT_ORIGIN || '').trim(),
};

export function hasMongoUri(): boolean {
  return Boolean(env.MONGO_URI);
}
