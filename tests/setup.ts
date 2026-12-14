import { afterAll } from 'vitest';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl) {
  throw new Error('TEST_DATABASE_URL is required by test workers.');
}

// Global setup validates the URL before any destructive operation.
process.env.DATABASE_URL = testDatabaseUrl;

afterAll(async () => {
  const { prisma } = await import('../src/database/prisma.js');
  await prisma.$disconnect();
});
