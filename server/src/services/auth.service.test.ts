import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { resetMemoryStoreForTests } from '../storage/repository';
import { AuthService } from './auth.service';
import { ProjectService } from './project.service';

test('AuthService registers, hashes passwords, blocks duplicates, and signs valid JWTs', async () => {
  resetMemoryStoreForTests();

  const created = await AuthService.register({
    name: 'Grace Hopper',
    email: 'grace@example.com',
    password: 'compiler-password-99',
  });

  assert.equal(created.user.email, 'grace@example.com');
  assert.equal('password' in created.user, false);

  const payload = jwt.verify(created.token, env.JWT_SECRET) as { sub: string };
  assert.equal(payload.sub, created.user.id);

  // Duplicate email -> 409
  await assert.rejects(
    () =>
      AuthService.register({
        name: 'Grace Duplicate',
        email: 'grace@example.com',
        password: 'another-password-99',
      }),
    (err: { status?: number }) => err.status === 409
  );

  // Valid login -> 200
  const loggedIn = await AuthService.login({
    email: 'grace@example.com',
    password: 'compiler-password-99',
  });
  assert.equal(loggedIn.user.id, created.user.id);
  assert.equal('password' in loggedIn.user, false);

  // Wrong password -> 401
  await assert.rejects(
    () =>
      AuthService.login({
        email: 'grace@example.com',
        password: 'wrong-password',
      }),
    (err: { status?: number }) => err.status === 401
  );
});

test('ProjectService enforces strict per-user isolation on read, update, and delete', async () => {
  resetMemoryStoreForTests();

  const alice = await AuthService.register({
    name: 'Alice',
    email: 'alice@example.com',
    password: 'password-alice-123',
  });
  const bob = await AuthService.register({
    name: 'Bob',
    email: 'bob@example.com',
    password: 'password-bob-123',
  });

  const project = await ProjectService.create(alice.user.id, {
    name: 'Alice Private Repo',
    description: 'Confidential service',
    defaultLanguage: 'python',
  });

  // Bob cannot view, update, or delete Alice's project (returns 404 to prevent existence leakage)
  await assert.rejects(
    () => ProjectService.getDetail(project.id, bob.user.id),
    (err: { status?: number }) => err.status === 404
  );
  await assert.rejects(
    () => ProjectService.update(project.id, bob.user.id, { name: 'Hacked' }),
    (err: { status?: number }) => err.status === 404
  );
  await assert.rejects(
    () => ProjectService.delete(project.id, bob.user.id),
    (err: { status?: number }) => err.status === 404
  );

  // Alice can rename and delete her own project
  const renamed = await ProjectService.update(project.id, alice.user.id, {
    name: 'Alice Renamed Repo',
  });
  assert.equal(renamed.name, 'Alice Renamed Repo');

  await ProjectService.delete(project.id, alice.user.id);
  const remaining = await ProjectService.list(alice.user.id);
  assert.equal(remaining.length, 0);
});
