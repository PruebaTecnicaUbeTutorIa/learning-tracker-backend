import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import setupTestDatabase from './global-setup.js';

const harness = vi.hoisted(() => ({
  spawnSync: vi.fn(),
  assessmentDeleteMany: vi.fn(),
  topicDeleteMany: vi.fn(),
  studentDeleteMany: vi.fn(),
  disconnect: vi.fn(),
}));

vi.mock('node:child_process', () => ({ spawnSync: harness.spawnSync }));

vi.mock('../src/database/prisma.js', () => ({
  prisma: {
    assessment: { deleteMany: harness.assessmentDeleteMany },
    topic: { deleteMany: harness.topicDeleteMany },
    student: { deleteMany: harness.studentDeleteMany },
    $disconnect: harness.disconnect,
  },
}));

const developmentUrl = 'postgresql://verifier:dummy@localhost:5432/learning_tracker?schema=public';
const testUrl = 'postgresql://verifier:dummy@localhost:5432/learning_tracker_test?schema=public';

function expectNoSideEffects(): void {
  expect(harness.spawnSync).not.toHaveBeenCalled();
  expect(harness.assessmentDeleteMany).not.toHaveBeenCalled();
  expect(harness.topicDeleteMany).not.toHaveBeenCalled();
  expect(harness.studentDeleteMany).not.toHaveBeenCalled();
  expect(harness.disconnect).not.toHaveBeenCalled();
  expect(process.env.DATABASE_URL).toBe(developmentUrl);
}

describe('test database destructive-operation guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('DATABASE_URL', developmentUrl);
    harness.spawnSync.mockReturnValue({ status: 0 });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    {
      name: 'missing TEST_DATABASE_URL without development fallback',
      value: '',
      message: 'TEST_DATABASE_URL is required. DATABASE_URL is never used as a fallback.',
    },
    {
      name: 'malformed TEST_DATABASE_URL',
      value: 'not a PostgreSQL URL',
      message: 'TEST_DATABASE_URL must be a valid PostgreSQL URL.',
    },
    {
      name: 'development database',
      value: developmentUrl,
      message: 'Tests may only use the PostgreSQL database named learning_tracker_test.',
    },
  ])('rejects $name before any command, import, or cleanup', async ({ value, message }) => {
    vi.stubEnv('TEST_DATABASE_URL', value);

    await expect(setupTestDatabase()).rejects.toThrow(message);
    expectNoSideEffects();
  });

  it('rejects a non-test NODE_ENV before running commands or cleanup', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('TEST_DATABASE_URL', testUrl);

    await expect(setupTestDatabase()).rejects.toThrow('Integration tests require NODE_ENV=test.');
    expectNoSideEffects();
  });

  it('uses the validated test URL for both child commands and ordered cleanup', async () => {
    vi.stubEnv('TEST_DATABASE_URL', testUrl);

    await setupTestDatabase();

    expect(process.env.DATABASE_URL).toBe(testUrl);
    expect(harness.spawnSync).toHaveBeenCalledTimes(2);
    expect(harness.spawnSync.mock.calls[0]?.[1]).toEqual([
      expect.stringContaining('prisma'),
      'migrate',
      'deploy',
    ]);
    expect(harness.spawnSync.mock.calls[1]?.[1]).toEqual([
      expect.stringContaining('tsx'),
      'prisma/seed.ts',
    ]);
    for (const [, , options] of harness.spawnSync.mock.calls) {
      expect(options?.env).toMatchObject({ DATABASE_URL: testUrl, NODE_ENV: 'test' });
    }

    expect(harness.assessmentDeleteMany).toHaveBeenCalledOnce();
    expect(harness.topicDeleteMany).toHaveBeenCalledOnce();
    expect(harness.studentDeleteMany).toHaveBeenCalledOnce();
    expect(harness.assessmentDeleteMany.mock.invocationCallOrder[0]).toBeLessThan(
      harness.topicDeleteMany.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
    expect(harness.topicDeleteMany.mock.invocationCallOrder[0]).toBeLessThan(
      harness.studentDeleteMany.mock.invocationCallOrder[0] ?? Number.POSITIVE_INFINITY,
    );
    expect(harness.studentDeleteMany.mock.invocationCallOrder[0]).toBeLessThan(
      harness.spawnSync.mock.invocationCallOrder[1] ?? Number.POSITIVE_INFINITY,
    );
    expect(harness.disconnect).toHaveBeenCalledOnce();
  });
});
