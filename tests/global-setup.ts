import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { config } from 'dotenv';

const require = createRequire(import.meta.url);

function run(command: string, args: string[], databaseUrl: string): void {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: databaseUrl, NODE_ENV: 'test' },
    stdio: 'inherit',
  });

  if (result.error || result.status !== 0) {
    throw result.error ?? new Error(`Test setup command failed: ${args.join(' ')}`);
  }
}

export default async function setupTestDatabase(): Promise<void> {
  config({ path: resolve(process.cwd(), '.env.test') });

  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Integration tests require NODE_ENV=test.');
  }

  const testDatabaseUrl = process.env.TEST_DATABASE_URL;
  if (!testDatabaseUrl) {
    throw new Error('TEST_DATABASE_URL is required. DATABASE_URL is never used as a fallback.');
  }

  let databaseUrl: URL;
  try {
    databaseUrl = new URL(testDatabaseUrl);
  } catch {
    throw new Error('TEST_DATABASE_URL must be a valid PostgreSQL URL.');
  }

  if (databaseUrl.protocol !== 'postgresql:' || databaseUrl.pathname !== '/learning_tracker_test') {
    throw new Error('Tests may only use the PostgreSQL database named learning_tracker_test.');
  }

  process.env.DATABASE_URL = testDatabaseUrl;
  const childEnvironmentUrl = testDatabaseUrl;
  run(
    process.execPath,
    [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'],
    childEnvironmentUrl,
  );

  const { prisma } = await import('../src/database/prisma.js');
  try {
    await prisma.assessment.deleteMany();
    await prisma.topic.deleteMany();
    await prisma.student.deleteMany();
  } finally {
    await prisma.$disconnect();
  }

  run(process.execPath, [require.resolve('tsx/cli'), 'prisma/seed.ts'], childEnvironmentUrl);
}
