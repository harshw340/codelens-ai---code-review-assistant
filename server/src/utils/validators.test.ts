import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createProjectSchema,
  createReviewSchema,
  MAX_CODE_LENGTH,
  registerSchema,
} from './validators';

const VALID_ID = '507f1f77bcf86cd799439011';

test('registerSchema normalizes email and rejects short passwords', () => {
  const valid = registerSchema.safeParse({
    name: '  Ada Lovelace ',
    email: '  ADA@Example.COM ',
    password: 'securepassword123',
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.email, 'ada@example.com');
    assert.equal(valid.data.name, 'Ada Lovelace');
  }

  const weak = registerSchema.safeParse({
    name: 'Ada',
    email: 'ada@example.com',
    password: 'short',
  });
  assert.equal(weak.success, false);
});

test('createProjectSchema accepts valid languages and rejects unknown ones', () => {
  const ok = createProjectSchema.safeParse({
    name: 'Core API',
    description: 'REST handlers',
    defaultLanguage: 'python',
  });
  assert.equal(ok.success, true);

  const badLang = createProjectSchema.safeParse({
    name: 'Core API',
    defaultLanguage: 'rust',
  });
  assert.equal(badLang.success, false);
});

test('createReviewSchema enforces 5 language whitelist, ObjectId, and 20,000 char code limit', () => {
  for (const lang of ['javascript', 'python', 'java', 'cpp', 'c'] as const) {
    const res = createReviewSchema.safeParse({
      projectId: VALID_ID,
      language: lang,
      code: 'int main() { return 0; }',
    });
    assert.equal(res.success, true, `expected ${lang} to pass`);
  }

  const badId = createReviewSchema.safeParse({
    projectId: 'not-an-object-id',
    language: 'javascript',
    code: 'const x = 1;',
  });
  assert.equal(badId.success, false);

  const emptyCode = createReviewSchema.safeParse({
    projectId: VALID_ID,
    language: 'python',
    code: '    \n  ',
  });
  assert.equal(emptyCode.success, false);

  const tooLong = createReviewSchema.safeParse({
    projectId: VALID_ID,
    language: 'python',
    code: 'a'.repeat(MAX_CODE_LENGTH + 1),
  });
  assert.equal(tooLong.success, false);
});
