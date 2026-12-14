import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { expect, it } from 'vitest';

const root = process.cwd();
const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));
const lock = JSON.parse(readFileSync(resolve(root, 'package-lock.json'), 'utf8'));
const isBackend = manifest.name === '@learning-tracker/backend';
const documentation = [
  'README.md',
  'CONTRIBUTING.md',
  'docs/GIT_WORKFLOW.md',
  'docs/ARCHITECTURE.md',
  'docs/API.md',
].filter((file) => existsSync(resolve(root, file)));

it('has standalone package and lockfile roots', () => {
  expect(['@learning-tracker/backend', '@learning-tracker/frontend']).toContain(manifest.name);
  expect(manifest.workspaces).toBeUndefined();
  expect(lock.packages[''].workspaces).toBeUndefined();
  expect(lock.packages[''].dependencies).toEqual(manifest.dependencies);
  expect(lock.packages[''].devDependencies).toEqual(manifest.devDependencies);
});

it('contains all standalone execution and quality scripts', () => {
  const scripts = [
    'dev',
    'build',
    'lint',
    'typecheck',
    'test',
    'format',
    'format:check',
    ...(isBackend ? ['start', 'db:generate', 'db:migrate', 'db:seed'] : ['preview', 'test:watch']),
  ];

  for (const script of scripts) {
    expect(manifest.scripts).toHaveProperty(script);
  }
});

it('contains local lint, formatting and TypeScript tooling', () => {
  for (const tool of ['eslint', 'prettier', 'typescript', 'typescript-eslint']) {
    expect(manifest.devDependencies).toHaveProperty(tool);
  }
});

it.each(documentation)('%s documents only available npm scripts', (file) => {
  const contents = readFileSync(resolve(root, file), 'utf8');
  const unavailable = [...contents.matchAll(/\bnpm run ([a-z0-9:-]+)/gi)]
    .map((match) => match[1] ?? '')
    .filter((script) => !Object.hasOwn(manifest.scripts, script));

  expect(unavailable).toEqual([]);
});

it.each(documentation)('%s has valid local Markdown file links', (file) => {
  const contents = readFileSync(resolve(root, file), 'utf8');
  const broken = [...contents.matchAll(/\[[^\]]+\]\(([^)\s]+\.md)(?:#[^)]+)?\)/g)]
    .map((match) => match[1] ?? '')
    .filter((link) => !existsSync(resolve(dirname(resolve(root, file)), link)));

  expect(broken).toEqual([]);
});

it('does not use monorepo paths in local editing examples', () => {
  const contents = documentation
    .map((file) => readFileSync(resolve(root, file), 'utf8'))
    .join('\n');
  const ownPrefix = isBackend ? 'backend' : 'frontend';

  expect(contents).not.toMatch(/git add (?:frontend|backend)\//);
  expect(contents).not.toMatch(new RegExp(`\`${ownPrefix}/(?:src|tests|prisma)/`));
});

it.each(isBackend ? ['.env', '.env.test', 'src/generated/prisma/client.ts'] : ['.env'])(
  '%s is ignored and untracked',
  (file) => {
    expect(() =>
      execFileSync('git', ['check-ignore', '--', file], { cwd: root, stdio: 'pipe' }),
    ).not.toThrow();

    const tracked = execFileSync('git', ['ls-files', '--', file], {
      cwd: root,
      encoding: 'utf8',
    }).trim();

    expect(tracked).toBe('');
  },
);
