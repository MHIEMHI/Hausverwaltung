import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const refreshAll = process.argv.includes('--all');

function convexRun<T>(functionName: string, args: Record<string, unknown> = {}): T {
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

const demoOrgId = convexRun<string | null>('documents:demoOrganizationId', {});
const firstOrgId = convexRun<string | null>('documents:firstOrganizationId', {});

const orgIds = refreshAll
  ? convexRun<string[]>('documents:listOrganizationIds', {})
  : [demoOrgId ?? firstOrgId].filter((orgId): orgId is string => Boolean(orgId));

if (orgIds.length === 0) {
  throw new Error(
    'No organization found. Sign in, load the demo org, and try again.'
  );
}

console.log(
  `Refreshing cached document counts for ${orgIds.length} organization${orgIds.length === 1 ? '' : 's'}…`
);

for (const orgId of orgIds) {
  const count = convexRun<number>('documents:refreshOrgDocumentCount', { orgId });
  console.log(`${orgId}: ${count.toLocaleString()} documents`);
}

console.log('Done.');
