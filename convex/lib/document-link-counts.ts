import type { Id } from '../functions/_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../functions/generated/server';

type DbCtx = Pick<QueryCtx, 'db'> | Pick<MutationCtx, 'db'>;

const LINK_COUNT_FIELD = {
  contacts: 'contactLinkCount',
  properties: 'propertyLinkCount',
  units: 'unitLinkCount',
  tags: 'tagLinkCount',
} as const;

const HAS_LINK_FIELD = {
  contacts: 'hasContactLinks',
  properties: 'hasPropertyLinks',
  units: 'hasUnitLinks',
  tags: 'hasTagLinks',
} as const;

export type LinkDimension = keyof typeof LINK_COUNT_FIELD;

export async function getDocumentUploadedAt(
  ctx: DbCtx,
  documentId: Id<'documents'>
): Promise<number> {
  const doc = await ctx.db.get(documentId);
  if (!doc) {
    throw new Error('Document not found while syncing junction metadata');
  }
  return doc.uploadedAt;
}

export async function syncDocumentLinkCounts(
  ctx: Pick<MutationCtx, 'db'>,
  documentId: Id<'documents'>
) {
  const doc = await ctx.db.get(documentId);
  if (!doc) return;

  const orgId = doc.orgId;
  const [contacts, properties, units, tags] = await Promise.all([
    ctx.db
      .query('documentContacts')
      .withIndex('by_document_and_org', (q) =>
        q.eq('orgId', orgId).eq('documentId', documentId)
      )
      .collect(),
    ctx.db
      .query('documentProperties')
      .withIndex('by_document_and_org', (q) =>
        q.eq('orgId', orgId).eq('documentId', documentId)
      )
      .collect(),
    ctx.db
      .query('documentUnits')
      .withIndex('by_document_and_org', (q) =>
        q.eq('orgId', orgId).eq('documentId', documentId)
      )
      .collect(),
    ctx.db
      .query('documentTags')
      .withIndex('by_document_and_org', (q) =>
        q.eq('orgId', orgId).eq('documentId', documentId)
      )
      .collect(),
  ]);

  await ctx.db.patch(documentId, {
    contactLinkCount: contacts.length,
    propertyLinkCount: properties.length,
    unitLinkCount: units.length,
    tagLinkCount: tags.length,
    hasContactLinks: contacts.length > 0,
    hasPropertyLinks: properties.length > 0,
    hasUnitLinks: units.length > 0,
    hasTagLinks: tags.length > 0,
  });
}

export function linkCountField(dimension: LinkDimension) {
  return LINK_COUNT_FIELD[dimension];
}

export function hasLinkField(dimension: LinkDimension) {
  return HAS_LINK_FIELD[dimension];
}
