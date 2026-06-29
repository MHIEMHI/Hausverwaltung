import type { Doc } from '../functions/_generated/dataModel';
import type { QueryCtx } from '../functions/generated/server';

export const DOCUMENT_COUNT_BATCH_SIZE = 500;

const COUNT_BATCH_SIZE = DOCUMENT_COUNT_BATCH_SIZE;

export async function fetchDocumentBatch(
  ctx: QueryCtx,
  orgId: string,
  cursor: number | undefined
): Promise<Doc<'documents'>[]> {
  if (cursor != null) {
    return ctx.db
      .query('documents')
      .withIndex('by_org_and_uploaded_at', (q) =>
        q.eq('orgId', orgId).lt('uploadedAt', cursor)
      )
      .order('desc')
      .take(COUNT_BATCH_SIZE);
  }

  return ctx.db
    .query('documents')
    .withIndex('by_org_and_uploaded_at', (q) => q.eq('orgId', orgId))
    .order('desc')
    .take(COUNT_BATCH_SIZE);
}

export async function countOrgDocuments(
  ctx: QueryCtx,
  orgId: string
): Promise<number> {
  let totalCount = 0;
  let cursor: number | undefined;

  while (true) {
    const batch = await fetchDocumentBatch(ctx, orgId, cursor);

    if (batch.length === 0) {
      break;
    }

    totalCount += batch.length;

    if (batch.length < COUNT_BATCH_SIZE) {
      break;
    }

    cursor = batch.at(-1)!.uploadedAt;
  }

  return totalCount;
}

export async function countOrgSeedDocuments(
  ctx: QueryCtx,
  orgId: string
): Promise<number> {
  let seededCount = 0;
  let cursor: number | undefined;

  while (true) {
    const batch = await fetchDocumentBatch(ctx, orgId, cursor);

    if (batch.length === 0) {
      break;
    }

    for (const doc of batch) {
      if (doc.storageKey.includes('/seed/')) {
        seededCount++;
      }
    }

    if (batch.length < COUNT_BATCH_SIZE) {
      break;
    }

    cursor = batch.at(-1)!.uploadedAt;
  }

  return seededCount;
}
