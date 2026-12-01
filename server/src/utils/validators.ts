import { z } from 'zod';
import { SUPPORTED_LANGUAGES } from '../config/env.js';

export const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export const MAX_CODE_LENGTH = 20_000;

export const objectIdSchema = z
  .string()
  .trim()
  .regex(OBJECT_ID_REGEX, 'Invalid resource ID format');

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name must be at most 80 characters'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address')
    .max(120, 'Email is too long'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must be at most 100 characters'),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(100, 'Password is too long'),
});

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Project name is required')
    .max(80, 'Project name must be at most 80 characters'),
  description: z
    .string()
    .trim()
    .max(400, 'Description must be at most 400 characters')
    .optional()
    .default(''),
  defaultLanguage: z.enum(SUPPORTED_LANGUAGES).optional().default('javascript'),
});

export const updateProjectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Project name cannot be empty')
      .max(80, 'Project name must be at most 80 characters')
      .optional(),
    description: z
      .string()
      .trim()
      .max(400, 'Description must be at most 400 characters')
      .optional(),
    defaultLanguage: z.enum(SUPPORTED_LANGUAGES).optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.description !== undefined ||
      data.defaultLanguage !== undefined,
    { message: 'At least one field must be provided to update' }
  );

export const createReviewSchema = z.object({
  projectId: objectIdSchema,
  language: z.enum(SUPPORTED_LANGUAGES, {
    message: `language must be one of ${SUPPORTED_LANGUAGES.join(', ')}`,
  }),
  code: z
    .string()
    .refine((val) => val.trim().length > 0, {
      message: 'Please paste or write some code before requesting a review',
    })
    .refine((val) => val.length <= MAX_CODE_LENGTH, {
      message: `Code exceeds the maximum limit of ${MAX_CODE_LENGTH.toLocaleString()} characters`,
    }),
});

export const listReviewsQuerySchema = z.object({
  projectId: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined))
    .refine((val) => val === undefined || OBJECT_ID_REGEX.test(val), {
      message: 'Invalid projectId filter format',
    }),
  page: z
    .string()
    .optional()
    .transform((v) => {
      const parsed = Number(v || '1');
      return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
    }),
  limit: z
    .string()
    .optional()
    .transform((v) => {
      const parsed = Number(v || '10');
      if (!Number.isInteger(parsed) || parsed < 1) return 10;
      return Math.min(parsed, 50);
    }),
});
