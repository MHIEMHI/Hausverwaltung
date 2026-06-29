import { CRPCError } from 'kitcn/server';
import { z } from 'zod';

import {
  buildRelationCaches,
  deleteDocumentRelations,
  loadDocumentRelationIds,
  loadDocumentRelations,
  loadRelationsForDocuments,
  repairOrgDocumentRelationLinks,
  replaceDocumentRelations,
} from '../lib/document-relations';
import {
  countOrgDocuments,
  countOrgSeedDocuments,
} from '../lib/document-count';
import {
  adjustOrgDocumentCount,
  getOrgDocumentCount,
  setOrgDocumentCount,
} from '../lib/org-document-count';
import {
  countFilteredDocuments,
  queryDocumentPageAtIndex,
  queryFilteredDocuments,
  queryFilteredDocumentsAtIndex,
  queryLastDocumentPage,
} from '../lib/document-filter-query';
import { orgAction, orgMutation, orgQuery, authAction, privateAction, privateMutation, privateQuery } from '../lib/crpc';
import {
  defaultDocumentFilters,
  documentFiltersInput,
  filtersAreActive,
} from '../shared/document-filters';
import {
  DEMO_LIBRARY_PRESET,
  DEMO_ORG_NAME,
} from '../shared/demo-presets';
import {
  emptyLabeledRelations,
  labeledRelationOutput,
  relationIdsInput,
} from '../shared/document-relations';
import {
  fromDbFileCategory,
  toDbFileCategory,
} from '../shared/classify-file-type';
import {
  pickSeedSample,
  SEED_FIRST_NAMES,
  SEED_LAST_NAMES,
  SEED_PROPERTY_NAMES,
  SEED_TAG_NAMES,
  SEED_UNIT_LABELS,
  seedPreviewUrl,
} from '../shared/seed-document-samples';
import { buildSeedDocumentRelations } from '../shared/seed-document-relations';
import { internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import type { ActionCtx, QueryCtx } from './generated/server';

const documentCoreOutput = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  category: z.enum([
    'Image',
    'Video',
    'PDF',
    'Audio',
    'Document',
    'Other',
  ]),
  uploadedAt: z.number(),
  storageKey: z.string(),
  previewUrl: z.string(),
  originalFileName: z.string(),
  mimeType: z.string(),
  fileSizeBytes: z.number(),
  isSeedData: z.boolean(),
});

const documentLinkSummaryOutput = z.object({
  contactLinkCount: z.number(),
  propertyLinkCount: z.number(),
  unitLinkCount: z.number(),
  tagLinkCount: z.number(),
  hasContactLinks: z.boolean(),
  hasPropertyLinks: z.boolean(),
  hasUnitLinks: z.boolean(),
  hasTagLinks: z.boolean(),
});

const documentListItemOutput = documentCoreOutput.merge(documentLinkSummaryOutput);

const documentOutput = documentListItemOutput.merge(labeledRelationOutput);

const listOutput = z.object({
  items: z.array(documentOutput),
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
  filtersActive: z.boolean(),
});

function mapDocumentRowCore(row: Doc<'documents'>) {
  return {
    id: row._id,
    title: row.title,
    description: row.description ?? null,
    category: fromDbFileCategory(
      row.fileCategory as Parameters<typeof fromDbFileCategory>[0]
    ),
    uploadedAt: row.uploadedAt,
    storageKey: row.storageKey,
    previewUrl: row.previewUrl,
    originalFileName: row.originalFileName,
    mimeType: row.mimeType,
    fileSizeBytes: row.fileSizeBytes,
    isSeedData: row.storageKey.includes('/seed/'),
    contactLinkCount: row.contactLinkCount ?? 0,
    propertyLinkCount: row.propertyLinkCount ?? 0,
    unitLinkCount: row.unitLinkCount ?? 0,
    tagLinkCount: row.tagLinkCount ?? 0,
    hasContactLinks: row.hasContactLinks === true,
    hasPropertyLinks: row.hasPropertyLinks === true,
    hasUnitLinks: row.hasUnitLinks === true,
    hasTagLinks: row.hasTagLinks === true,
  };
}

function mapDocumentPageLight(rows: Doc<'documents'>[]) {
  return rows.map((row) => ({
    ...mapDocumentRowCore(row),
    ...emptyLabeledRelations(),
  }));
}

async function mapDocumentListPage(
  ctx: QueryCtx,
  orgId: string,
  rows: Doc<'documents'>[]
) {
  if (rows.length === 0) {
    return [];
  }

  const caches = await buildRelationCaches(ctx, orgId);
  const relations = await loadRelationsForDocuments(
    ctx,
    orgId,
    rows.map((row) => row._id),
    caches
  );

  return rows.map((row) => ({
    ...mapDocumentRowCore(row),
    ...(relations.get(row._id) ?? emptyLabeledRelations()),
  }));
}

async function mapDocumentPage(
  ctx: QueryCtx,
  orgId: string,
  rows: Doc<'documents'>[]
) {
  return Promise.all(
    rows.map(async (row) => ({
      ...mapDocumentRowCore(row),
      ...(await loadDocumentRelations(ctx, orgId, row._id)),
    }))
  );
}

export const listFiltered = orgQuery
  .input(
    z.object({
      filters: documentFiltersInput,
      cursor: z.string().nullable().optional(),
      limit: z.number().int().min(1).max(100).default(25),
      pageIndex: z.number().int().min(0).optional(),
      position: z.enum(['start', 'end']).optional().default('start'),
    })
  )
  .output(listOutput)
  .query(async ({ ctx, input }) => {
    const filtersActive = filtersAreActive(input.filters);

    const { rows, hasMore, nextCursor } =
      input.pageIndex != null
        ? filtersActive
          ? await queryFilteredDocumentsAtIndex(
              ctx,
              ctx.orgId,
              input.filters,
              input.limit,
              input.pageIndex
            )
          : await queryDocumentPageAtIndex(
              ctx,
              ctx.orgId,
              input.filters,
              input.limit,
              input.pageIndex
            )
        : input.position === 'end'
          ? await queryLastDocumentPage(
              ctx,
              ctx.orgId,
              input.filters,
              input.limit
            )
          : await queryFilteredDocuments(
              ctx,
              ctx.orgId,
              input.filters,
              input.limit,
              input.cursor
            );

    return {
      items: await mapDocumentListPage(ctx, ctx.orgId, rows),
      nextCursor,
      hasMore,
      filtersActive,
    };
  });

export const list = orgQuery
  .input(
    z.object({
      cursor: z.string().optional(),
      limit: z.number().int().min(1).max(100).default(25),
    })
  )
  .output(listOutput)
  .query(async ({ ctx, input }) => {
    const pageSize = input.limit + 1;
    const rows = input.cursor
      ? await ctx.db
          .query('documents')
          .withIndex('by_org_and_uploaded_at', (q) =>
            q.eq('orgId', ctx.orgId).lt('uploadedAt', Number(input.cursor))
          )
          .order('desc')
          .take(pageSize)
      : await ctx.db
          .query('documents')
          .withIndex('by_org_and_uploaded_at', (q) => q.eq('orgId', ctx.orgId))
          .order('desc')
          .take(pageSize);

    const hasMore = rows.length > input.limit;
    const page = hasMore ? rows.slice(0, input.limit) : rows;
    const nextCursor = hasMore ? String(page.at(-1)?.uploadedAt ?? '') : null;

    return {
      items: mapDocumentPageLight(page),
      nextCursor,
      hasMore,
      filtersActive: false,
    };
  });

export const count = orgQuery
  .input(
    z.object({
      filters: documentFiltersInput.optional(),
    })
  )
  .output(
    z.object({
      totalCount: z.number(),
      countCapped: z.boolean(),
    })
  )
  .query(async ({ ctx, input }) => {
    const filters = input.filters ?? defaultDocumentFilters();
    return countFilteredDocuments(ctx, ctx.orgId, filters);
  });

export const scheduleDocumentCountRefresh = orgMutation
  .output(z.object({ scheduled: z.boolean() }))
  .mutation(async ({ ctx }) => {
    const cached = await getOrgDocumentCount(ctx, ctx.orgId);
    if (cached != null) {
      return { scheduled: false };
    }

    await ctx.scheduler.runAfter(0, internal.documents.refreshOrgDocumentCount, {
      orgId: ctx.orgId,
    });

    return { scheduled: true };
  });

export const refreshOrgDocumentCount = privateMutation
  .input(z.object({ orgId: z.string() }))
  .output(z.number())
  .mutation(async ({ ctx, input }) => {
    const count = await countOrgDocuments(ctx, input.orgId);
    await setOrgDocumentCount(ctx, input.orgId, count);
    return count;
  });

export const listOrganizationIds = privateQuery
  .output(z.array(z.string()))
  .query(async ({ ctx }) => {
    const organizations = await ctx.db.query('organization').collect();
    return organizations.map((organization) => organization._id);
  });

export const get = orgQuery
  .input(z.object({ id: z.string() }))
  .output(documentOutput.nullable())
  .query(async ({ ctx, input }) => {
    const doc = await ctx.db.get(input.id as Id<'documents'>);
    if (!doc || doc.orgId !== ctx.orgId) {
      return null;
    }

    const relations = await loadDocumentRelations(ctx, ctx.orgId, doc._id);

    return {
      ...mapDocumentRowCore(doc),
      ...relations,
    };
  });

export const save = orgMutation
  .input(
    z
      .object({
        id: z.string(),
        title: z.string().trim().min(1).max(200).optional(),
        description: z.string().trim().max(2000).nullable().optional(),
      })
      .merge(relationIdsInput)
  )
  .output(z.null())
  .mutation(async ({ ctx, input }) => {
    const id = input.id as Id<'documents'>;
    const doc = await ctx.db.get(id);
    if (!doc || doc.orgId !== ctx.orgId) {
      throw new CRPCError({
        code: 'NOT_FOUND',
        message: 'Document not found',
      });
    }

    const patch: { title?: string; description?: string | undefined } = {};
    if (input.title !== undefined) patch.title = input.title;
    if (input.description !== undefined) {
      patch.description = input.description ?? undefined;
    }
    if (Object.keys(patch).length > 0) {
      await ctx.db.patch(id, patch);
    }

    await replaceDocumentRelations(ctx, ctx.orgId, id, {
      contactIds: input.contactIds,
      propertyIds: input.propertyIds,
      unitIds: input.unitIds,
      tagIds: input.tagIds,
    });

    return null;
  });

export const repairRelationLinks = orgMutation
  .output(z.object({ repaired: z.number() }))
  .mutation(async ({ ctx }) => ({
    repaired: await repairOrgDocumentRelationLinks(ctx, ctx.orgId),
  }));

export const insertRecord = privateMutation
  .input(
    z
      .object({
        orgId: z.string(),
        title: z.string(),
        description: z.string().optional(),
        fileCategory: z.enum([
          'image',
          'video',
          'pdf',
          'audio',
          'document',
          'other',
        ]),
        storageKey: z.string(),
        previewUrl: z.string(),
        originalFileName: z.string(),
        mimeType: z.string(),
        fileSizeBytes: z.number().int().positive(),
        uploadedAt: z.number().optional(),
      })
      .merge(relationIdsInput)
  )
  .output(z.string())
  .mutation(async ({ ctx, input }) => {
    const documentId = await ctx.db.insert('documents', {
      orgId: input.orgId,
      title: input.title,
      description: input.description,
      fileCategory: input.fileCategory,
      uploadedAt: input.uploadedAt ?? Date.now(),
      storageKey: input.storageKey,
      previewUrl: input.previewUrl,
      originalFileName: input.originalFileName,
      mimeType: input.mimeType,
      fileSizeBytes: input.fileSizeBytes,
      contactLinkCount: 0,
      propertyLinkCount: 0,
      unitLinkCount: 0,
      tagLinkCount: 0,
      hasContactLinks: false,
      hasPropertyLinks: false,
      hasUnitLinks: false,
      hasTagLinks: false,
    });

    await replaceDocumentRelations(ctx, input.orgId, documentId, {
      contactIds: input.contactIds,
      propertyIds: input.propertyIds,
      unitIds: input.unitIds,
      tagIds: input.tagIds,
    });

    await adjustOrgDocumentCount(ctx, input.orgId, 1);

    return documentId;
  });

export const getRecord = privateQuery
  .input(z.object({ id: z.string(), orgId: z.string() }))
  .output(
    z
      .object({
        storageKey: z.string(),
        mimeType: z.string(),
        originalFileName: z.string(),
      })
      .nullable()
  )
  .query(async ({ ctx, input }) => {
    const doc = await ctx.db.get(input.id as Id<'documents'>);
    if (!doc || doc.orgId !== input.orgId) {
      return null;
    }

    return {
      storageKey: doc.storageKey,
      mimeType: doc.mimeType,
      originalFileName: doc.originalFileName,
    };
  });

export const updatePreviewUrl = privateMutation
  .input(
    z.object({
      id: z.string(),
      orgId: z.string(),
      previewUrl: z.string(),
    })
  )
  .output(z.null())
  .mutation(async ({ ctx, input }) => {
    const id = input.id as Id<'documents'>;
    const doc = await ctx.db.get(id);
    if (!doc || doc.orgId !== input.orgId) {
      throw new CRPCError({
        code: 'NOT_FOUND',
        message: 'Document not found',
      });
    }

    await ctx.db.patch(id, { previewUrl: input.previewUrl });
    return null;
  });

export const seedEnsureEntities = privateMutation
  .input(
    z.object({
      orgId: z.string(),
      contactCount: z.number().int().min(0).max(500),
      propertyCount: z.number().int().min(0).max(100),
      unitCount: z.number().int().min(0).max(500),
      tagCount: z.number().int().min(0).max(100),
    })
  )
  .output(
    z.object({
      contactIds: z.array(z.string()),
      propertyIds: z.array(z.string()),
      unitIds: z.array(z.string()),
      tagIds: z.array(z.string()),
    })
  )
  .mutation(async ({ ctx, input }) => {
    let contactIds = (
      await ctx.db
        .query('contacts')
        .withIndex('by_org', (q) => q.eq('orgId', input.orgId))
        .take(500)
    ).map((row) => row._id as string);

    for (let index = contactIds.length; index < input.contactCount; index++) {
      const id = await ctx.db.insert('contacts', {
        orgId: input.orgId,
        firstName: SEED_FIRST_NAMES[index % SEED_FIRST_NAMES.length]!,
        lastName:
          SEED_LAST_NAMES[
            Math.floor(index / SEED_FIRST_NAMES.length) %
              SEED_LAST_NAMES.length
          ]!,
      });
      contactIds.push(id);
    }
    contactIds = contactIds.slice(0, input.contactCount);

    let propertyIds = (
      await ctx.db
        .query('properties')
        .withIndex('by_org', (q) => q.eq('orgId', input.orgId))
        .take(200)
    ).map((row) => row._id as string);

    for (let index = propertyIds.length; index < input.propertyCount; index++) {
      const id = await ctx.db.insert('properties', {
        orgId: input.orgId,
        name: `${SEED_PROPERTY_NAMES[index % SEED_PROPERTY_NAMES.length]!} ${Math.floor(index / SEED_PROPERTY_NAMES.length) + 1}`,
      });
      propertyIds.push(id);
    }
    propertyIds = propertyIds.slice(0, input.propertyCount);

    let unitIds = (
      await ctx.db
        .query('units')
        .withIndex('by_org', (q) => q.eq('orgId', input.orgId))
        .take(500)
    ).map((row) => row._id as string);

    for (let index = unitIds.length; index < input.unitCount; index++) {
      const propertyId = propertyIds[index % propertyIds.length]!;
      const id = await ctx.db.insert('units', {
        orgId: input.orgId,
        name: `${SEED_UNIT_LABELS[index % SEED_UNIT_LABELS.length]!} #${index + 1}`,
        propertyId: propertyId as Id<'properties'>,
      });
      unitIds.push(id);
    }
    unitIds = unitIds.slice(0, input.unitCount);

    let tagIds = (
      await ctx.db
        .query('tags')
        .withIndex('by_org', (q) => q.eq('orgId', input.orgId))
        .take(200)
    ).map((row) => row._id as string);

    for (let index = tagIds.length; index < input.tagCount; index++) {
      const id = await ctx.db.insert('tags', {
        orgId: input.orgId,
        name: `${SEED_TAG_NAMES[index % SEED_TAG_NAMES.length]!}${index >= SEED_TAG_NAMES.length ? ` ${index + 1}` : ''}`,
      });
      tagIds.push(id);
    }
    tagIds = tagIds.slice(0, input.tagCount);

    return { contactIds, propertyIds, unitIds, tagIds };
  });

export const seedDocumentBatch = privateMutation
  .input(
    z.object({
      orgId: z.string(),
      batchIndex: z.number().int().min(0),
      batchSize: z.number().int().min(1).max(200),
    })
  )
  .output(z.object({ inserted: z.number() }))
  .mutation(async ({ ctx, input }) => {
    let inserted = 0;
    const baseIndex = input.batchIndex * input.batchSize;

    const [contactRows, propertyRows, unitRows, tagRows] = await Promise.all([
      ctx.db
        .query('contacts')
        .withIndex('by_org', (q) => q.eq('orgId', input.orgId))
        .take(500),
      ctx.db
        .query('properties')
        .withIndex('by_org', (q) => q.eq('orgId', input.orgId))
        .take(200),
      ctx.db
        .query('units')
        .withIndex('by_org', (q) => q.eq('orgId', input.orgId))
        .take(2000),
      ctx.db
        .query('tags')
        .withIndex('by_org', (q) => q.eq('orgId', input.orgId))
        .take(200),
    ]);

    const contactIds = contactRows.map((row) => row._id as string);
    const propertyIds = propertyRows.map((row) => row._id as string);
    const unitIds = unitRows.map((row) => row._id as string);
    const tagIds = tagRows.map((row) => row._id as string);
    const unitPropertyByUnitId = new Map(
      unitRows.map((row) => [row._id as string, row.propertyId as string])
    );

    for (let offset = 0; offset < input.batchSize; offset++) {
      const index = baseIndex + offset;
      const sample = pickSeedSample(index);
      const fileName = `${sample.titlePrefix.toLowerCase().replace(/\s+/g, '-')}-${index + 1}.${sample.extension}`;
      const storageKey = `${input.orgId}/seed/${index + 1}/${fileName}`;
      const previewUrl = seedPreviewUrl(sample.category, index + 1);
      const uploadedAt = Date.now() - index * 60_000;

      const relations = buildSeedDocumentRelations(
        index,
        {
          contactIds,
          propertyIds,
          unitIds,
          tagIds,
        },
        unitPropertyByUnitId
      );

      const documentId = await ctx.db.insert('documents', {
        orgId: input.orgId,
        title: `${sample.titlePrefix} #${index + 1}`,
        description: `Seed document (${sample.category}) for testing filters and relations.`,
        fileCategory: sample.category,
        uploadedAt,
        storageKey,
        previewUrl,
        originalFileName: fileName,
        mimeType: sample.mimeType,
        fileSizeBytes: 25_000 + (index % 900_000),
        contactLinkCount: 0,
        propertyLinkCount: 0,
        unitLinkCount: 0,
        tagLinkCount: 0,
        hasContactLinks: false,
        hasPropertyLinks: false,
        hasUnitLinks: false,
        hasTagLinks: false,
      });

      await replaceDocumentRelations(ctx, input.orgId, documentId, relations);

      inserted++;
    }

    return { inserted };
  });

const seedLibraryInput = z.object({
  orgId: z.string().optional(),
  contactCount: z.number().int().min(1).max(500).default(200),
  propertyCount: z.number().int().min(1).max(100).default(60),
  unitCount: z.number().int().min(1).max(500).default(300),
  tagCount: z.number().int().min(1).max(100).default(80),
  documentCount: z.number().int().min(1).max(10000).default(10000),
  batchSize: z.number().int().min(10).max(200).default(100),
});

const seedLibraryOutput = z.object({
  orgId: z.string(),
  contacts: z.number(),
  properties: z.number(),
  units: z.number(),
  tags: z.number(),
  documents: z.number(),
});

const seedDemoLibraryOutput = seedLibraryOutput.omit({ orgId: true }).extend({
  skipped: z.boolean(),
});

export const firstOrganizationId = privateQuery
  .output(z.string().nullable())
  .query(async ({ ctx }) => {
    const organization = await ctx.db.query('organization').first();
    return organization?._id ?? null;
  });

export const demoOrganizationId = privateQuery
  .output(z.string().nullable())
  .query(async ({ ctx }) => {
    const organization = await ctx.db
      .query('organization')
      .withIndex('name', (q) => q.eq('name', DEMO_ORG_NAME))
      .first();

    return organization?._id ?? null;
  });

export const seedProgress = privateQuery
  .input(z.object({ orgId: z.string() }))
  .output(
    z.object({
      orgId: z.string(),
      seededCount: z.number(),
      totalCount: z.number(),
    })
  )
  .query(async ({ ctx, input }) => {
    const [seededCount, totalCount] = await Promise.all([
      countOrgSeedDocuments(ctx, input.orgId),
      countOrgDocuments(ctx, input.orgId),
    ]);

    return {
      orgId: input.orgId,
      seededCount,
      totalCount,
    };
  });

async function runSeedLibrary(
  ctx: { runMutation: ActionCtx['runMutation']; runQuery: ActionCtx['runQuery'] },
  orgId: string,
  input: z.infer<typeof seedLibraryInput>,
  options: { startDocumentCount?: number } = {}
) {
  const startDocumentCount = options.startDocumentCount ?? 0;

  const entities = await ctx.runMutation(internal.documents.seedEnsureEntities, {
    orgId,
    contactCount: input.contactCount,
    propertyCount: input.propertyCount,
    unitCount: input.unitCount,
    tagCount: input.tagCount,
  });

  if (startDocumentCount >= input.documentCount) {
    await ctx.runMutation(internal.documents.refreshOrgDocumentCount, { orgId });

    return {
      orgId,
      contacts: entities.contactIds.length,
      properties: entities.propertyIds.length,
      units: entities.unitIds.length,
      tags: entities.tagIds.length,
      documents: startDocumentCount,
    };
  }

  const startBatchIndex = Math.floor(startDocumentCount / input.batchSize);
  const batchCount = Math.ceil(input.documentCount / input.batchSize);
  let documents = startDocumentCount;

  for (let batchIndex = startBatchIndex; batchIndex < batchCount; batchIndex++) {
    const remaining = input.documentCount - documents;
    const batchSize = Math.min(input.batchSize, remaining);
    const result = await ctx.runMutation(internal.documents.seedDocumentBatch, {
      orgId,
      batchIndex,
      batchSize,
    });
    documents += result.inserted;
  }

  await ctx.runMutation(internal.documents.refreshOrgDocumentCount, { orgId });

  return {
    orgId,
    contacts: entities.contactIds.length,
    properties: entities.propertyIds.length,
    units: entities.unitIds.length,
    tags: entities.tagIds.length,
    documents,
  };
}

export const seedLibrary = privateAction
  .input(seedLibraryInput)
  .output(seedLibraryOutput)
  .action(async ({ ctx, input }) => {
    const orgId =
      input.orgId ??
      (await ctx.runQuery(internal.documents.demoOrganizationId, {})) ??
      (await ctx.runQuery(internal.documents.firstOrganizationId, {}));

    if (!orgId) {
      throw new CRPCError({
        code: 'NOT_FOUND',
        message: 'No organization found to seed',
      });
    }

    return runSeedLibrary(ctx, orgId, input);
  });

export const seedTestData = orgAction
  .input(seedLibraryInput.omit({ orgId: true }))
  .output(seedLibraryOutput.omit({ orgId: true }))
  .action(async ({ ctx, input }) => {
    const result = await runSeedLibrary(ctx, ctx.orgId, {
      ...input,
      orgId: ctx.orgId,
    });

    return {
      contacts: result.contacts,
      properties: result.properties,
      units: result.units,
      tags: result.tags,
      documents: result.documents,
    };
  });

export const seedDemoLibrary = authAction
  .input(z.object({ organizationId: z.string().optional() }))
  .output(seedDemoLibraryOutput)
  .action(async ({ ctx, input }) => {
    const orgId = input.organizationId
      ? await ctx.runQuery(internal.org_scope.requireOrgMemberQuery, {
          userId: ctx.userId,
          organizationId: input.organizationId,
        })
      : await ctx.runQuery(internal.org_scope.resolveOrgIdQuery, {
          userId: ctx.userId,
        });

    const progress = await ctx.runQuery(internal.documents.seedProgress, {
      orgId,
    });

    if (progress.seededCount >= DEMO_LIBRARY_PRESET.documentCount) {
      await ctx.runMutation(internal.documents.refreshOrgDocumentCount, {
        orgId,
      });

      return {
        skipped: true,
        contacts: 0,
        properties: 0,
        units: 0,
        tags: 0,
        documents: progress.seededCount,
      };
    }

    const result = await runSeedLibrary(
      ctx,
      orgId,
      {
        ...DEMO_LIBRARY_PRESET,
        orgId,
      },
      { startDocumentCount: progress.seededCount }
    );

    return {
      skipped: false,
      contacts: result.contacts,
      properties: result.properties,
      units: result.units,
      tags: result.tags,
      documents: result.documents,
    };
  });

export const remove = orgMutation
  .input(z.object({ id: z.string() }))
  .output(z.null())
  .mutation(async ({ ctx, input }) => {
    const id = input.id as Id<'documents'>;
    const doc = await ctx.db.get(id);
    if (!doc || doc.orgId !== ctx.orgId) {
      throw new CRPCError({
        code: 'NOT_FOUND',
        message: 'Document not found',
      });
    }

    await deleteDocumentRelations(ctx, ctx.orgId, id);
    await ctx.db.delete(id);
    await adjustOrgDocumentCount(ctx, ctx.orgId, -1);
    return null;
  });

export { toDbFileCategory };
