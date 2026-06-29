import { isSchedulerCtx } from 'kitcn/server';

import type { Id } from '../functions/_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../functions/generated/server';

import {
  countOrgDocuments,
  DOCUMENT_COUNT_BATCH_SIZE,
  fetchDocumentBatch,
} from './document-count';

type OrgMetadata = Record<string, unknown> & {
  documentCount?: number;
};

function readDocumentCount(metadata: unknown): number | null {
  if (metadata == null || typeof metadata !== 'object') {
    return null;
  }

  const count = (metadata as OrgMetadata).documentCount;
  return typeof count === 'number' && count >= 0 ? count : null;
}

export async function getOrgDocumentCount(
  ctx: QueryCtx | MutationCtx,
  orgId: string
): Promise<number | null> {
  const org = await ctx.db.get(orgId as Id<'organization'>);
  if (!org) {
    return null;
  }

  return readDocumentCount(org.metadata);
}

export async function getOrgDocumentCountFast(
  ctx: QueryCtx | MutationCtx,
  orgId: string
): Promise<number> {
  const cached = await getOrgDocumentCount(ctx, orgId);
  if (cached != null) {
    return cached;
  }

  // Full-table scans time out in queries on large orgs; persist counts from mutations.
  if (!isSchedulerCtx(ctx)) {
    const batch = await fetchDocumentBatch(ctx, orgId, undefined);
    return batch.length;
  }

  const count = await countOrgDocuments(ctx, orgId);
  await setOrgDocumentCount(ctx, orgId, count);
  return count;
}

export function isUncachedDocumentCountPartial(count: number): boolean {
  return count >= DOCUMENT_COUNT_BATCH_SIZE;
}

export async function setOrgDocumentCount(
  ctx: MutationCtx,
  orgId: string,
  count: number
): Promise<void> {
  const org = await ctx.db.get(orgId as Id<'organization'>);
  if (!org) {
    return;
  }

  const metadata: OrgMetadata = {
    ...(typeof org.metadata === 'object' && org.metadata != null
      ? (org.metadata as OrgMetadata)
      : {}),
    documentCount: Math.max(0, count),
  };

  await ctx.db.patch(orgId as Id<'organization'>, { metadata });
}

export async function adjustOrgDocumentCount(
  ctx: MutationCtx,
  orgId: string,
  delta: number
): Promise<void> {
  if (delta === 0) {
    return;
  }

  const current = await getOrgDocumentCount(ctx, orgId);
  if (current != null) {
    await setOrgDocumentCount(ctx, orgId, current + delta);
    return;
  }

  await setOrgDocumentCount(
    ctx,
    orgId,
    (await countOrgDocuments(ctx, orgId)) + delta
  );
}
