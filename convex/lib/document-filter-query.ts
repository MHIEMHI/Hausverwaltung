import {
  DOCUMENT_COUNT_BATCH_SIZE,
  fetchDocumentBatch,
} from './document-count';
import { getOrgDocumentCount } from './org-document-count';
import type { Doc, Id } from '../functions/_generated/dataModel';
import type { QueryCtx } from '../functions/generated/server';
import type {
  DimensionFilterInput,
  DocumentFiltersInput,
  FilterDimension,
} from '../shared/document-filters';
import { filtersAreActive, filterHasSpecificSelection, filterUsesLinkPresenceOnly } from '../shared/document-filters';
import {
  documentHasLinks,
  documentMatchesCountFilter,
} from '../shared/document-filter-matching';
import {
  hasLinkField,
  linkCountField,
  type LinkDimension,
} from './document-link-counts';

type DocumentRow = Doc<'documents'>;

type DocumentFilterBuilder = Parameters<
  Parameters<
    ReturnType<QueryCtx['db']['query']>['filter']
  >[0]
>[0];

type FilterBuilderFor<_TableName extends string> = DocumentFilterBuilder;
type FilterExpression = ReturnType<DocumentFilterBuilder['eq']>;

const FILTER_DIMENSIONS: FilterDimension[] = [
  'contacts',
  'properties',
  'units',
  'tags',
];

const DRIVER_PRIORITY: FilterDimension[] = [
  'properties',
  'units',
  'tags',
  'contacts',
];

export type FilterListCursor =
  | {
      strategy: 'documents';
      paginationCursor: string | null;
    }
  | {
      strategy: 'junction';
      dimension: FilterDimension;
      orIndex: number;
      entityIds: string[];
      junctionCursor: string | null;
      returnedIds: string[];
    };

export function parseFilterCursor(
  raw: string | null | undefined
): FilterListCursor | null {
  if (!raw) return null;
  return JSON.parse(raw) as FilterListCursor;
}

export function serializeFilterCursor(
  cursor: FilterListCursor | null
): string | null {
  if (!cursor) return null;
  return JSON.stringify(cursor);
}

function hasSpecificSelection(filters: DocumentFiltersInput): boolean {
  return FILTER_DIMENSIONS.some((dimension) =>
    filterHasSpecificSelection(filters[dimension])
  );
}

function pickDriverDimension(filters: DocumentFiltersInput): FilterDimension {
  const candidates = DRIVER_PRIORITY.filter((dimension) =>
    filterHasSpecificSelection(filters[dimension])
  );
  if (candidates.length === 0) return 'properties';

  return candidates.reduce((best, dimension) => {
    const bestFilter = filters[best];
    const nextFilter = filters[dimension];
    if (!filterHasSpecificSelection(bestFilter)) return dimension;
    if (!filterHasSpecificSelection(nextFilter)) return best;
    return dimensionSelectedIds(nextFilter).length <
      dimensionSelectedIds(bestFilter).length
      ? dimension
      : best;
  });
}

function dimensionSelectedIds(filter: DimensionFilterInput): string[] {
  if (filter.mode === 'ids' || filter.mode === 'any') {
    return filter.ids;
  }
  return [];
}

function hasAnyOrNoneFilters(filters: DocumentFiltersInput): boolean {
  return FILTER_DIMENSIONS.some((dimension) => {
    const filter = filters[dimension];
    if (filter.mode === 'none') return true;
    return filter.mode === 'any' && filter.ids.length === 0;
  });
}

async function documentHasDirectContactLink(
  ctx: QueryCtx,
  orgId: string,
  documentId: Id<'documents'>
): Promise<boolean> {
  const link = await ctx.db
    .query('documentContacts')
    .withIndex('by_document_and_org', (q) =>
      q.eq('orgId', orgId).eq('documentId', documentId)
    )
    .first();

  return link !== null;
}

async function documentMatchesDimensionFilter(
  ctx: QueryCtx,
  orgId: string,
  doc: DocumentRow,
  dimension: LinkDimension,
  filter: DimensionFilterInput
): Promise<boolean> {
  if (filter.mode === 'all') return true;

  if (dimension === 'contacts' && (filter.mode === 'any' || filter.mode === 'none')) {
    const hasDirect = await documentHasDirectContactLink(ctx, orgId, doc._id);
    if (filter.mode === 'any') return hasDirect;
    return !hasDirect;
  }

  return documentMatchesCountFilter(doc, dimension, filter);
}

async function junctionLinkExists(
  ctx: QueryCtx,
  orgId: string,
  documentId: Id<'documents'>,
  dimension: LinkDimension,
  entityId: string
): Promise<boolean> {
  switch (dimension) {
    case 'contacts':
      return (
        (await ctx.db
          .query('documentContacts')
          .withIndex('unique_document_contact', (q) =>
            q
              .eq('orgId', orgId)
              .eq('documentId', documentId)
              .eq('contactId', entityId as Id<'contacts'>)
          )
          .unique()) !== null
      );
    case 'properties':
      return (
        (await ctx.db
          .query('documentProperties')
          .withIndex('unique_document_property', (q) =>
            q
              .eq('orgId', orgId)
              .eq('documentId', documentId)
              .eq('propertyId', entityId as Id<'properties'>)
          )
          .unique()) !== null
      );
    case 'units':
      return (
        (await ctx.db
          .query('documentUnits')
          .withIndex('unique_document_unit', (q) =>
            q
              .eq('orgId', orgId)
              .eq('documentId', documentId)
              .eq('unitId', entityId as Id<'units'>)
          )
          .unique()) !== null
      );
    case 'tags':
      return (
        (await ctx.db
          .query('documentTags')
          .withIndex('unique_document_tag', (q) =>
            q
              .eq('orgId', orgId)
              .eq('documentId', documentId)
              .eq('tagId', entityId as Id<'tags'>)
          )
          .unique()) !== null
      );
  }
}

async function documentHasAnySelectedId(
  ctx: QueryCtx,
  orgId: string,
  documentId: Id<'documents'>,
  dimension: LinkDimension,
  ids: string[]
): Promise<boolean> {
  for (const entityId of ids) {
    if (await junctionLinkExists(ctx, orgId, documentId, dimension, entityId)) {
      return true;
    }
  }

  return false;
}

async function documentHasAllSelectedIds(
  ctx: QueryCtx,
  orgId: string,
  documentId: Id<'documents'>,
  dimension: LinkDimension,
  ids: string[]
): Promise<boolean> {
  for (const entityId of ids) {
    if (
      !(await junctionLinkExists(ctx, orgId, documentId, dimension, entityId))
    ) {
      return false;
    }
  }

  return true;
}

async function documentMatchesSelectionFilter(
  ctx: QueryCtx,
  orgId: string,
  documentId: Id<'documents'>,
  dimension: LinkDimension,
  filter: DimensionFilterInput
): Promise<boolean> {
  if (filter.mode === 'any') {
    return documentHasAnySelectedId(
      ctx,
      orgId,
      documentId,
      dimension,
      filter.ids
    );
  }

  if (filter.mode === 'ids') {
    return documentHasAllSelectedIds(
      ctx,
      orgId,
      documentId,
      dimension,
      filter.ids
    );
  }

  return true;
}

async function documentMatchesAllFilters(
  ctx: QueryCtx,
  orgId: string,
  doc: DocumentRow,
  filters: DocumentFiltersInput
): Promise<boolean> {
  for (const dimension of FILTER_DIMENSIONS) {
    const filter = filters[dimension];
    if (filter.mode === 'all') continue;

    if (filter.mode === 'none' || filterUsesLinkPresenceOnly(filter)) {
      if (
        !(await documentMatchesDimensionFilter(ctx, orgId, doc, dimension, filter))
      ) {
        return false;
      }
      continue;
    }

    if (filter.mode === 'any' || filter.mode === 'ids') {
      if (
        !(await documentMatchesSelectionFilter(
          ctx,
          orgId,
          doc._id,
          dimension,
          filter
        ))
      ) {
        return false;
      }
      continue;
    }
  }

  return true;
}

const MAX_JUNCTION_BATCH = 128;

type UploadedLinkCursor = {
  uploadedAt: number;
  documentId: string;
};

function parseUploadedLinkCursor(
  raw: string | null | undefined
): UploadedLinkCursor | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UploadedLinkCursor;
  } catch {
    return null;
  }
}

function serializeUploadedLinkCursor(
  cursor: UploadedLinkCursor | null
): string | null {
  if (!cursor) return null;
  return JSON.stringify(cursor);
}

function compareUploadedLinksDesc(
  left: UploadedLinkCursor,
  right: UploadedLinkCursor
) {
  if (left.uploadedAt !== right.uploadedAt) {
    return left.uploadedAt - right.uploadedAt;
  }
  return String(left.documentId).localeCompare(String(right.documentId));
}

function linkIsBeforeCursor(
  link: UploadedLinkCursor,
  cursor: UploadedLinkCursor
) {
  return compareUploadedLinksDesc(link, cursor) < 0;
}

function countFilterIndex(dimension: LinkDimension) {
  switch (dimension) {
    case 'contacts':
      return 'by_org_has_contacts_uploaded' as const;
    case 'properties':
      return 'by_org_has_properties_uploaded' as const;
    case 'units':
      return 'by_org_has_units_uploaded' as const;
    case 'tags':
      return 'by_org_has_tags_uploaded' as const;
  }
}

function pickCountFilterDriver(filters: DocumentFiltersInput): LinkDimension {
  for (const dimension of DRIVER_PRIORITY) {
    const filter = filters[dimension];
    if (filter.mode === 'none') return dimension;
    if (filter.mode === 'any' && filter.ids.length === 0) return dimension;
  }

  return 'contacts';
}

function buildSecondaryCountFilterExpression(
  q: FilterBuilderFor<'documents'>,
  filters: DocumentFiltersInput,
  driver: LinkDimension
) {
  let expression: FilterExpression | null = null;

  for (const dimension of FILTER_DIMENSIONS) {
    if (dimension === driver) continue;

    const filter = filters[dimension];
    if (filter.mode === 'none') {
      const field = hasLinkField(dimension);
      const clause = q.neq(q.field(field), true);
      expression = expression ? q.and(expression, clause) : clause;
      continue;
    }

    if (filter.mode === 'any' && filter.ids.length === 0) {
      const field = hasLinkField(dimension);
      const clause = q.eq(q.field(field), true);
      expression = expression ? q.and(expression, clause) : clause;
    }
  }

  return expression;
}

function buildCountFilterClause(
  q: FilterBuilderFor<'documents'>,
  dimension: LinkDimension,
  filter: DimensionFilterInput
): FilterExpression | null {
  if (filter.mode === 'none') {
    const hasField = hasLinkField(dimension);
    const countField = linkCountField(dimension);

    return q.and(
      q.neq(q.field(hasField), true),
      q.lte(q.field(countField), 0)
    );
  }

  if (filter.mode !== 'any' || filter.ids.length > 0) {
    return null;
  }

  const hasField = hasLinkField(dimension);
  const countField = linkCountField(dimension);

  return q.or(
    q.eq(q.field(hasField), true),
    q.gt(q.field(countField), 0)
  );
}

async function fetchCountFilterCandidateBatch(
  ctx: QueryCtx,
  orgId: string,
  filters: DocumentFiltersInput,
  driver: LinkDimension,
  driverFilter: DimensionFilterInput,
  scanCursor: string | null,
  batchSize: number
) {
  const driverHasLinks =
    driverFilter.mode === 'any' && driverFilter.ids.length === 0;
  const indexName = countFilterIndex(driver);
  const indexedQuery = scanCursor
    ? ctx.db
        .query('documents')
        .withIndex(indexName, (q) =>
          q
            .eq('orgId', orgId)
            .eq(hasLinkField(driver), driverHasLinks)
            .lt('uploadedAt', Number(scanCursor))
        )
        .order('desc')
    : ctx.db
        .query('documents')
        .withIndex(indexName, (q) =>
          q.eq('orgId', orgId).eq(hasLinkField(driver), driverHasLinks)
        )
        .order('desc');

  return indexedQuery
    .filter((q) => {
      const driverClause = buildCountFilterClause(q, driver, driverFilter);
      const secondaryClause = buildSecondaryCountFilterExpression(
        q,
        filters,
        driver
      );

      if (driverClause == null) {
        return secondaryClause ?? q.eq(q.field('_id'), q.field('_id'));
      }

      if (secondaryClause == null) {
        return driverClause;
      }

      return q.and(driverClause, secondaryClause);
    })
    .take(batchSize);
}

async function queryDocumentsWithCountFilters(
  ctx: QueryCtx,
  orgId: string,
  filters: DocumentFiltersInput,
  limit: number,
  cursor: FilterListCursor | null
) {
  const uploadedAtCursor =
    cursor?.strategy === 'documents' ? cursor.paginationCursor : null;

  if (!hasAnyOrNoneFilters(filters)) {
    const pageSize = limit + 1;
    const rows = uploadedAtCursor
      ? await ctx.db
          .query('documents')
          .withIndex('by_org_and_uploaded_at', (q) =>
            q.eq('orgId', orgId).lt('uploadedAt', Number(uploadedAtCursor))
          )
          .order('desc')
          .take(pageSize)
      : await ctx.db
          .query('documents')
          .withIndex('by_org_and_uploaded_at', (q) => q.eq('orgId', orgId))
          .order('desc')
          .take(pageSize);

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;

    return {
      rows: page,
      hasMore,
      nextCursor: serializeFilterCursor(
        hasMore
          ? {
              strategy: 'documents',
              paginationCursor: String(page.at(-1)?.uploadedAt ?? ''),
            }
          : null
      ),
    };
  }

  const driver = pickCountFilterDriver(filters);
  const driverFilter = filters[driver];
  const rows: DocumentRow[] = [];
  let scanCursor = uploadedAtCursor;

  while (true) {
    const batchSize = Math.max(limit + 1, 32);
    const candidates = await fetchCountFilterCandidateBatch(
      ctx,
      orgId,
      filters,
      driver,
      driverFilter,
      scanCursor,
      batchSize
    );

    if (candidates.length === 0) {
      break;
    }

    for (const doc of candidates) {
      if (!(await documentMatchesAllFilters(ctx, orgId, doc, filters))) {
        continue;
      }

      rows.push(doc);
      if (rows.length >= limit + 1) {
        break;
      }
    }

    scanCursor = String(candidates.at(-1)!.uploadedAt);

    if (rows.length >= limit + 1 || candidates.length < batchSize) {
      break;
    }
  }

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return {
    rows: page,
    hasMore,
    nextCursor: serializeFilterCursor(
      hasMore
        ? {
            strategy: 'documents',
            paginationCursor: String(page.at(-1)?.uploadedAt ?? ''),
          }
        : null
    ),
  };
}

async function queryDocumentsViaJunction(
  ctx: QueryCtx,
  orgId: string,
  filters: DocumentFiltersInput,
  limit: number,
  cursor: FilterListCursor | null
) {
  const driver =
    cursor?.strategy === 'junction'
      ? cursor.dimension
      : pickDriverDimension(filters);
  const driverFilter = filters[driver];
  if (!filterHasSpecificSelection(driverFilter)) {
    throw new Error('Junction strategy requires a specific selection driver');
  }

  let orIndex = cursor?.strategy === 'junction' ? cursor.orIndex : 0;
  let junctionCursor =
    cursor?.strategy === 'junction' ? cursor.junctionCursor : null;
  const returnedIds = new Set(
    cursor?.strategy === 'junction' ? cursor.returnedIds : []
  );

  const rows: DocumentRow[] = [];
  const entityIds = dimensionSelectedIds(driverFilter);
  const junctionEntityIds =
    driverFilter.mode === 'ids' ? entityIds.slice(0, 1) : entityIds;

  async function fetchDriverLinkBatch(
    entityId: string,
    linkCursor: UploadedLinkCursor | null
  ) {
    type LinkRow = UploadedLinkCursor;

    const toLinkRow = (row: {
      documentId: Id<'documents'>;
      documentUploadedAt?: number | null;
    }): LinkRow | null => {
      if (row.documentUploadedAt == null) {
        return null;
      }

      return {
        documentId: row.documentId as string,
        uploadedAt: row.documentUploadedAt,
      };
    };

    const toLinkRows = (
      rows: Array<{
        documentId: Id<'documents'>;
        documentUploadedAt?: number | null;
      }>
    ) =>
      rows
        .map(toLinkRow)
        .filter((row): row is LinkRow => row !== null);

    const mergeUnique = (target: LinkRow[], source: LinkRow[]) => {
      const seen = new Set(target.map((row) => String(row.documentId)));
      for (const row of source) {
        if (seen.has(String(row.documentId))) continue;
        seen.add(String(row.documentId));
        target.push(row);
      }
    };

    const fetchContacts = async () => {
      const collected: LinkRow[] = [];

      if (linkCursor) {
        const older = await ctx.db
          .query('documentContacts')
          .withIndex('by_org_contact_uploaded', (q) =>
            q
              .eq('orgId', orgId)
              .eq('contactId', entityId as Id<'contacts'>)
              .lt('documentUploadedAt', linkCursor.uploadedAt)
          )
          .order('desc')
          .take(MAX_JUNCTION_BATCH + 1);
        mergeUnique(collected, toLinkRows(older));

        if (collected.length <= MAX_JUNCTION_BATCH) {
          const sameTimestamp = await ctx.db
            .query('documentContacts')
            .withIndex('by_org_contact_uploaded', (q) =>
              q
                .eq('orgId', orgId)
                .eq('contactId', entityId as Id<'contacts'>)
                .eq('documentUploadedAt', linkCursor.uploadedAt)
            )
            .order('desc')
            .take(MAX_JUNCTION_BATCH + 1);
          mergeUnique(
            collected,
            toLinkRows(sameTimestamp).filter((row) =>
              linkIsBeforeCursor(row, linkCursor)
            )
          );
        }
      } else {
        const initial = await ctx.db
          .query('documentContacts')
          .withIndex('by_org_contact_uploaded', (q) =>
            q.eq('orgId', orgId).eq('contactId', entityId as Id<'contacts'>)
          )
          .order('desc')
          .take(MAX_JUNCTION_BATCH + 1);
        mergeUnique(collected, toLinkRows(initial));
      }

      return collected;
    };

    const fetchProperties = async () => {
      const collected: LinkRow[] = [];

      if (linkCursor) {
        const older = await ctx.db
          .query('documentProperties')
          .withIndex('by_org_property_uploaded', (q) =>
            q
              .eq('orgId', orgId)
              .eq('propertyId', entityId as Id<'properties'>)
              .lt('documentUploadedAt', linkCursor.uploadedAt)
          )
          .order('desc')
          .take(MAX_JUNCTION_BATCH + 1);
        mergeUnique(collected, toLinkRows(older));

        if (collected.length <= MAX_JUNCTION_BATCH) {
          const sameTimestamp = await ctx.db
            .query('documentProperties')
            .withIndex('by_org_property_uploaded', (q) =>
              q
                .eq('orgId', orgId)
                .eq('propertyId', entityId as Id<'properties'>)
                .eq('documentUploadedAt', linkCursor.uploadedAt)
            )
            .order('desc')
            .take(MAX_JUNCTION_BATCH + 1);
          mergeUnique(
            collected,
            toLinkRows(sameTimestamp).filter((row) =>
              linkIsBeforeCursor(row, linkCursor)
            )
          );
        }
      } else {
        const initial = await ctx.db
          .query('documentProperties')
          .withIndex('by_org_property_uploaded', (q) =>
            q.eq('orgId', orgId).eq('propertyId', entityId as Id<'properties'>)
          )
          .order('desc')
          .take(MAX_JUNCTION_BATCH + 1);
        mergeUnique(collected, toLinkRows(initial));
      }

      return collected;
    };

    const fetchUnits = async () => {
      const collected: LinkRow[] = [];

      if (linkCursor) {
        const older = await ctx.db
          .query('documentUnits')
          .withIndex('by_org_unit_uploaded', (q) =>
            q
              .eq('orgId', orgId)
              .eq('unitId', entityId as Id<'units'>)
              .lt('documentUploadedAt', linkCursor.uploadedAt)
          )
          .order('desc')
          .take(MAX_JUNCTION_BATCH + 1);
        mergeUnique(collected, toLinkRows(older));

        if (collected.length <= MAX_JUNCTION_BATCH) {
          const sameTimestamp = await ctx.db
            .query('documentUnits')
            .withIndex('by_org_unit_uploaded', (q) =>
              q
                .eq('orgId', orgId)
                .eq('unitId', entityId as Id<'units'>)
                .eq('documentUploadedAt', linkCursor.uploadedAt)
            )
            .order('desc')
            .take(MAX_JUNCTION_BATCH + 1);
          mergeUnique(
            collected,
            toLinkRows(sameTimestamp).filter((row) =>
              linkIsBeforeCursor(row, linkCursor)
            )
          );
        }
      } else {
        const initial = await ctx.db
          .query('documentUnits')
          .withIndex('by_org_unit_uploaded', (q) =>
            q.eq('orgId', orgId).eq('unitId', entityId as Id<'units'>)
          )
          .order('desc')
          .take(MAX_JUNCTION_BATCH + 1);
        mergeUnique(collected, toLinkRows(initial));
      }

      return collected;
    };

    const fetchTags = async () => {
      const collected: LinkRow[] = [];

      if (linkCursor) {
        const older = await ctx.db
          .query('documentTags')
          .withIndex('by_org_tag_uploaded', (q) =>
            q
              .eq('orgId', orgId)
              .eq('tagId', entityId as Id<'tags'>)
              .lt('documentUploadedAt', linkCursor.uploadedAt)
          )
          .order('desc')
          .take(MAX_JUNCTION_BATCH + 1);
        mergeUnique(collected, toLinkRows(older));

        if (collected.length <= MAX_JUNCTION_BATCH) {
          const sameTimestamp = await ctx.db
            .query('documentTags')
            .withIndex('by_org_tag_uploaded', (q) =>
              q
                .eq('orgId', orgId)
                .eq('tagId', entityId as Id<'tags'>)
                .eq('documentUploadedAt', linkCursor.uploadedAt)
            )
            .order('desc')
            .take(MAX_JUNCTION_BATCH + 1);
          mergeUnique(
            collected,
            toLinkRows(sameTimestamp).filter((row) =>
              linkIsBeforeCursor(row, linkCursor)
            )
          );
        }
      } else {
        const initial = await ctx.db
          .query('documentTags')
          .withIndex('by_org_tag_uploaded', (q) =>
            q.eq('orgId', orgId).eq('tagId', entityId as Id<'tags'>)
          )
          .order('desc')
          .take(MAX_JUNCTION_BATCH + 1);
        mergeUnique(collected, toLinkRows(initial));
      }

      return collected;
    };

    const page =
      driver === 'contacts'
        ? await fetchContacts()
        : driver === 'properties'
          ? await fetchProperties()
          : driver === 'units'
            ? await fetchUnits()
            : await fetchTags();

    page.sort((left, right) => compareUploadedLinksDesc(right, left));

    const hasMore = page.length > MAX_JUNCTION_BATCH;
    const trimmed = hasMore ? page.slice(0, MAX_JUNCTION_BATCH) : page;
    const last = trimmed.at(-1);

    return {
      page: trimmed,
      hasMore,
      continueCursor:
        hasMore && last
          ? serializeUploadedLinkCursor({
              uploadedAt: last.uploadedAt,
              documentId: last.documentId,
            })
          : null,
    };
  }

  while (rows.length < limit && orIndex < entityIds.length) {
    const entityId = entityIds[orIndex]!;
    const linkCursor = parseUploadedLinkCursor(junctionCursor);

    const batch = await fetchDriverLinkBatch(entityId, linkCursor);

    for (const link of batch.page) {
      if (returnedIds.has(link.documentId as Id<'documents'>)) continue;

      const doc = await ctx.db.get(link.documentId as Id<'documents'>);
      if (!doc || doc.orgId !== orgId) continue;

      if (
        !(await documentMatchesAllFilters(ctx, orgId, doc, filters))
      ) {
        continue;
      }

      returnedIds.add(link.documentId as Id<'documents'>);
      rows.push(doc);
      if (rows.length >= limit) break;
    }

    if (rows.length >= limit) {
      const nextCursor: FilterListCursor = {
        strategy: 'junction',
        dimension: driver,
        orIndex,
        entityIds,
        junctionCursor: batch.continueCursor,
        returnedIds: [...returnedIds],
      };

      if (!batch.hasMore && orIndex + 1 < junctionEntityIds.length) {
        nextCursor.orIndex = orIndex + 1;
        nextCursor.junctionCursor = null;
      }

      return {
        rows,
        hasMore: true,
        nextCursor: serializeFilterCursor(nextCursor),
      };
    }

    if (batch.hasMore) {
      junctionCursor = batch.continueCursor;
      continue;
    }

    orIndex += 1;
    junctionCursor = null;
  }

  return {
    rows,
    hasMore: orIndex < junctionEntityIds.length || junctionCursor !== null,
    nextCursor:
      orIndex < junctionEntityIds.length || junctionCursor !== null
        ? serializeFilterCursor({
            strategy: 'junction',
            dimension: driver,
            orIndex,
            entityIds,
            junctionCursor,
            returnedIds: [...returnedIds],
          })
        : null,
  };
}

async function fetchDescDocumentBatch(
  ctx: QueryCtx,
  orgId: string,
  limit: number,
  paginationCursor: string | null
): Promise<DocumentRow[]> {
  if (paginationCursor) {
    return ctx.db
      .query('documents')
      .withIndex('by_org_and_uploaded_at', (q) =>
        q.eq('orgId', orgId).lt('uploadedAt', Number(paginationCursor))
      )
      .order('desc')
      .take(limit + 1);
  }

  return ctx.db
    .query('documents')
    .withIndex('by_org_and_uploaded_at', (q) => q.eq('orgId', orgId))
    .order('desc')
    .take(limit + 1);
}

export async function queryDocumentPageAtIndex(
  ctx: QueryCtx,
  orgId: string,
  filters: DocumentFiltersInput,
  limit: number,
  pageIndex: number
) {
  if (filtersAreActive(filters)) {
    return { rows: [], hasMore: false, nextCursor: null };
  }

  const cached = await getOrgDocumentCount(ctx, orgId);
  if (cached == null) {
    return queryFilteredDocumentsAtIndex(
      ctx,
      orgId,
      filters,
      limit,
      pageIndex
    );
  }

  const totalCount = cached;

  if (totalCount === 0) {
    return { rows: [], hasMore: false, nextCursor: null };
  }

  const totalPages = Math.ceil(totalCount / limit);

  if (pageIndex >= totalPages) {
    return { rows: [], hasMore: false, nextCursor: null };
  }

  const endRank = Math.min((pageIndex + 1) * limit, totalCount);
  const hasMore = endRank < totalCount;

  let pageRows: DocumentRow[];

  if (pageIndex === 0) {
    const batchSize = limit + 1;
    const rows = await ctx.db
      .query('documents')
      .withIndex('by_org_and_uploaded_at', (q) => q.eq('orgId', orgId))
      .order('desc')
      .take(batchSize);
    pageRows = rows.length > limit ? rows.slice(0, limit) : rows;
  } else if (pageIndex >= totalPages / 2) {
    const pageSize = endRank - pageIndex * limit;
    const skipAsc = totalCount - endRank;
    const fetched = await ctx.db
      .query('documents')
      .withIndex('by_org_and_uploaded_at', (q) => q.eq('orgId', orgId))
      .order('asc')
      .take(skipAsc + pageSize);
    pageRows = [...fetched.slice(skipAsc)].reverse();
  } else {
    let paginationCursor: string | null = null;

    for (let page = 0; page < pageIndex; page++) {
      const skipBatch = await fetchDescDocumentBatch(
        ctx,
        orgId,
        limit,
        paginationCursor
      );

      if (skipBatch.length <= limit) {
        return { rows: [], hasMore: false, nextCursor: null };
      }

      paginationCursor = String(skipBatch.at(limit - 1)!.uploadedAt);
    }

    const pageBatch = await fetchDescDocumentBatch(
      ctx,
      orgId,
      limit,
      paginationCursor
    );
    pageRows = pageBatch.length > limit ? pageBatch.slice(0, limit) : pageBatch;
  }

  return {
    rows: pageRows,
    hasMore,
    nextCursor: serializeFilterCursor(
      hasMore
        ? {
            strategy: 'documents',
            paginationCursor: String(pageRows.at(-1)?.uploadedAt ?? ''),
          }
        : null
    ),
  };
}

export async function queryLastDocumentPage(
  ctx: QueryCtx,
  orgId: string,
  filters: DocumentFiltersInput,
  limit: number
) {
  if (filtersAreActive(filters)) {
    return { rows: [], hasMore: false, nextCursor: null };
  }

  const cached = await getOrgDocumentCount(ctx, orgId);
  if (cached == null) {
    return queryFilteredDocuments(ctx, orgId, filters, limit, null);
  }

  const totalCount = cached;

  if (totalCount === 0) {
    return { rows: [], hasMore: false, nextCursor: null };
  }

  const lastPageIndex = Math.max(0, Math.ceil(totalCount / limit) - 1);
  return queryDocumentPageAtIndex(ctx, orgId, filters, limit, lastPageIndex);
}

export async function queryFilteredDocuments(
  ctx: QueryCtx,
  orgId: string,
  filters: DocumentFiltersInput,
  limit: number,
  cursorRaw: string | null | undefined
) {
  for (const dimension of FILTER_DIMENSIONS) {
    const filter = filters[dimension];
    if (filter.mode === 'ids' && filter.ids.length === 0) {
      return { rows: [], hasMore: false, nextCursor: null };
    }
  }

  const cursor = parseFilterCursor(cursorRaw);

  if (!hasSpecificSelection(filters)) {
    return queryDocumentsWithCountFilters(ctx, orgId, filters, limit, cursor);
  }

  return queryDocumentsViaJunction(ctx, orgId, filters, limit, cursor);
}

export async function queryFilteredDocumentsAtIndex(
  ctx: QueryCtx,
  orgId: string,
  filters: DocumentFiltersInput,
  limit: number,
  pageIndex: number
) {
  if (pageIndex <= 0) {
    return queryFilteredDocuments(ctx, orgId, filters, limit, null);
  }

  let cursor: string | null = null;

  for (let page = 0; page < pageIndex; page++) {
    const result = await queryFilteredDocuments(
      ctx,
      orgId,
      filters,
      limit,
      cursor
    );

    if (!result.hasMore) {
      return { rows: [], hasMore: false, nextCursor: null };
    }

    cursor = result.nextCursor;
  }

  return queryFilteredDocuments(ctx, orgId, filters, limit, cursor);
}

const FILTERED_COUNT_PAGE_SIZE = 100;
const FILTERED_COUNT_CAP = 5_001;
const FILTERED_COUNT_QUERY_MAX_PAGES = 3;

export type FilteredDocumentCount = {
  totalCount: number;
  countCapped: boolean;
};

export async function countFilteredDocuments(
  ctx: QueryCtx,
  orgId: string,
  filters: DocumentFiltersInput
): Promise<FilteredDocumentCount> {
  for (const dimension of FILTER_DIMENSIONS) {
    const filter = filters[dimension];
    if (filter.mode === 'ids' && filter.ids.length === 0) {
      return { totalCount: 0, countCapped: false };
    }
  }

  if (!filtersAreActive(filters)) {
    const cached = await getOrgDocumentCount(ctx, orgId);
    if (cached != null) {
      return { totalCount: cached, countCapped: false };
    }

    const batch = await fetchDocumentBatch(ctx, orgId, undefined);
    const totalCount = batch.length;
    return {
      totalCount,
      countCapped: totalCount >= DOCUMENT_COUNT_BATCH_SIZE,
    };
  }

  let totalCount = 0;
  let cursor: string | null = null;
  let pages = 0;
  let hasMore = true;

  while (
    totalCount < FILTERED_COUNT_CAP &&
    pages < FILTERED_COUNT_QUERY_MAX_PAGES
  ) {
    const page = await queryFilteredDocuments(
      ctx,
      orgId,
      filters,
      FILTERED_COUNT_PAGE_SIZE,
      cursor
    );

    totalCount += page.rows.length;
    pages += 1;

    if (!page.hasMore) {
      hasMore = false;
      break;
    }

    cursor = page.nextCursor;
  }

  return {
    totalCount,
    countCapped: hasMore || totalCount >= FILTERED_COUNT_CAP,
  };
}
