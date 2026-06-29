import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const defaults = {
  contactCount: 200,
  propertyCount: 60,
  unitCount: 300,
  tagCount: 80,
  documentCount: 10_000,
  batchSize: 100,
} as const;

function convexRun<T>(functionName: string, args: Record<string, unknown>): T {
  const result = spawnSync(
    'bunx',
    ['convex', 'run', functionName, JSON.stringify(args)],
    {
      cwd: rootDir,
      encoding: 'utf-8',
    }
  );

  const output = result.stdout.trim();
  if (!output) {
    console.error(result.stderr || 'No output from convex run');
    throw new Error(`convex run ${functionName} failed`);
  }

  try {
    return JSON.parse(output) as T;
  } catch {
    console.error(output);
    throw new Error(`convex run ${functionName} returned invalid JSON`);
  }
}

const orgId =
  convexRun<string | null>('documents:demoOrganizationId', {}) ??
  convexRun<string | null>('documents:firstOrganizationId', {});

if (!orgId) {
  throw new Error(
    'No organization found. Sign in, load the demo org, and try again.'
  );
}

const progress = convexRun<{
  orgId: string;
  seededCount: number;
  totalCount: number;
}>('documents:seedProgress', { orgId });

console.log(
  `Seeding organization ${orgId} (${progress.seededCount}/${defaults.documentCount} seed documents present)…`
);

if (progress.seededCount >= defaults.documentCount) {
  const refreshedCount = convexRun<number>('documents:refreshOrgDocumentCount', {
    orgId,
  });
  console.log('Already seeded.', progress);
  console.log(`Cached document count: ${refreshedCount.toLocaleString()}`);
  process.exit(0);
}

const entities = convexRun<{
  contactIds: string[];
  propertyIds: string[];
  unitIds: string[];
  tagIds: string[];
}>('documents:seedEnsureEntities', {
  orgId,
  contactCount: defaults.contactCount,
  propertyCount: defaults.propertyCount,
  unitCount: defaults.unitCount,
  tagCount: defaults.tagCount,
});

const startBatchIndex = Math.floor(progress.seededCount / defaults.batchSize);
const batchCount = Math.ceil(defaults.documentCount / defaults.batchSize);
let documents = progress.seededCount;

for (let batchIndex = startBatchIndex; batchIndex < batchCount; batchIndex++) {
  const remaining = defaults.documentCount - documents;
  const batchSize = Math.min(defaults.batchSize, remaining);
  const result = convexRun<{ inserted: number }>('documents:seedDocumentBatch', {
    orgId,
    batchIndex,
    batchSize,
  });

  documents += result.inserted;
  console.log(
    `Batch ${batchIndex + 1}/${batchCount}: +${result.inserted} (${documents}/${defaults.documentCount})`
  );
}

console.log('Done.', {
  orgId,
  contacts: entities.contactIds.length,
  properties: entities.propertyIds.length,
  units: entities.unitIds.length,
  tags: entities.tagIds.length,
  documents,
});

const refreshedCount = convexRun<number>('documents:refreshOrgDocumentCount', {
  orgId,
});
console.log(`Cached document count: ${refreshedCount.toLocaleString()}`);
