import { CRPCError } from 'kitcn/server';
import type { MutationCtx, QueryCtx } from '../functions/generated/server';
import type { Doc, Id } from '../functions/_generated/dataModel';
import type { LabeledRelations, LabeledUnit, RelationIdsInput } from '../shared/document-relations';
import {
  expandPropertyIdsForUnits,
  findUnitPropertyViolations,
  UNIT_PROPERTY_CONSTRAINT_MESSAGE,
} from '../shared/document-relations';
import {
  getDocumentUploadedAt,
  syncDocumentLinkCounts,
} from './document-link-counts';

type OrgCtx = QueryCtx | MutationCtx;
type MutationDbCtx = Pick<MutationCtx, 'db'>;

async function loadUnitPropertyRefs(
  ctx: OrgCtx,
  orgId: string,
  unitIds: readonly string[]
): Promise<Array<{ id: string; propertyId: string }>> {
  const refs: Array<{ id: string; propertyId: string }> = [];
  for (const unitId of unitIds) {
    const row = await ctx.db.get(unitId as Id<'units'>);
    if (row && row.orgId === orgId) {
      refs.push({ id: unitId, propertyId: row.propertyId as string });
    }
  }
  return refs;
}

export async function normalizeRelationIdsWithUnitProperties(
  ctx: OrgCtx,
  orgId: string,
  input: RelationIdsInput
): Promise<RelationIdsInput> {
  const unitRefs = await loadUnitPropertyRefs(ctx, orgId, input.unitIds);
  return {
    ...input,
    propertyIds: expandPropertyIdsForUnits(input.propertyIds, unitRefs),
  };
}

async function assertRelationIds(
  ctx: OrgCtx,
  orgId: string,
  input: RelationIdsInput
) {
  for (const contactId of input.contactIds) {
    const row = await ctx.db.get(contactId as Id<'contacts'>);
    if (!row || row.orgId !== orgId) {
      throw new CRPCError({
        code: 'BAD_REQUEST',
        message: 'Invalid contact selection',
      });
    }
  }
  for (const propertyId of input.propertyIds) {
    const row = await ctx.db.get(propertyId as Id<'properties'>);
    if (!row || row.orgId !== orgId) {
      throw new CRPCError({
        code: 'BAD_REQUEST',
        message: 'Invalid property selection',
      });
    }
  }
  const unitRefs: Array<{ id: string; propertyId: string }> = [];
  for (const unitId of input.unitIds) {
    const row = await ctx.db.get(unitId as Id<'units'>);
    if (!row || row.orgId !== orgId) {
      throw new CRPCError({
        code: 'BAD_REQUEST',
        message: 'Invalid unit selection',
      });
    }
    unitRefs.push({ id: unitId, propertyId: row.propertyId as string });
  }

  if (
    findUnitPropertyViolations(input.propertyIds, input.unitIds, unitRefs)
      .length > 0
  ) {
    throw new CRPCError({
      code: 'BAD_REQUEST',
      message: UNIT_PROPERTY_CONSTRAINT_MESSAGE,
    });
  }

  for (const tagId of input.tagIds) {
    const row = await ctx.db.get(tagId as Id<'tags'>);
    if (!row || row.orgId !== orgId) {
      throw new CRPCError({
        code: 'BAD_REQUEST',
        message: 'Invalid tag selection',
      });
    }
  }
}

export async function replaceDocumentRelations(
  ctx: MutationCtx,
  orgId: string,
  documentId: Id<'documents'>,
  input: RelationIdsInput
) {
  const normalized = await normalizeRelationIdsWithUnitProperties(
    ctx,
    orgId,
    input
  );
  await assertRelationIds(ctx, orgId, normalized);

  const junctionQueries = [
    {
      table: 'documentContacts' as const,
      ids: normalized.contactIds,
      field: 'contactId' as const,
    },
    {
      table: 'documentProperties' as const,
      ids: normalized.propertyIds,
      field: 'propertyId' as const,
    },
    {
      table: 'documentUnits' as const,
      ids: normalized.unitIds,
      field: 'unitId' as const,
    },
    {
      table: 'documentTags' as const,
      ids: normalized.tagIds,
      field: 'tagId' as const,
    },
  ];

  for (const { table } of junctionQueries) {
    const existing = await ctx.db
      .query(table)
      .withIndex('by_document_and_org', (q) =>
        q.eq('orgId', orgId).eq('documentId', documentId)
      )
      .collect();

    for (const row of existing) {
      await ctx.db.delete(row._id);
    }
  }

  const documentUploadedAt = await getDocumentUploadedAt(ctx, documentId);

  for (const contactId of normalized.contactIds) {
    await ctx.db.insert('documentContacts', {
      orgId,
      documentId,
      contactId: contactId as Id<'contacts'>,
      documentUploadedAt,
    });
  }
  for (const propertyId of normalized.propertyIds) {
    await ctx.db.insert('documentProperties', {
      orgId,
      documentId,
      propertyId: propertyId as Id<'properties'>,
      documentUploadedAt,
    });
  }
  for (const unitId of normalized.unitIds) {
    await ctx.db.insert('documentUnits', {
      orgId,
      documentId,
      unitId: unitId as Id<'units'>,
      documentUploadedAt,
    });
  }
  for (const tagId of normalized.tagIds) {
    await ctx.db.insert('documentTags', {
      orgId,
      documentId,
      tagId: tagId as Id<'tags'>,
      documentUploadedAt,
    });
  }

  await syncDocumentLinkCounts(ctx, documentId);
}

export async function deleteDocumentRelations(
  ctx: MutationCtx,
  orgId: string,
  documentId: Id<'documents'>
) {
  const tables = [
    'documentContacts',
    'documentProperties',
    'documentUnits',
    'documentTags',
  ] as const;

  for (const table of tables) {
    const existing = await ctx.db
      .query(table)
      .withIndex('by_document_and_org', (q) =>
        q.eq('orgId', orgId).eq('documentId', documentId)
      )
      .collect();

    for (const row of existing) {
      await ctx.db.delete(row._id);
    }
  }

  await syncDocumentLinkCounts(ctx, documentId);
}

export async function loadDocumentRelations(
  ctx: OrgCtx,
  orgId: string,
  documentId: Id<'documents'>,
  caches?: RelationCaches
): Promise<LabeledRelations> {
  const cache = caches ?? (await buildRelationCaches(ctx, orgId));

  const contactLinks = await ctx.db
    .query('documentContacts')
    .withIndex('by_document_and_org', (q) =>
      q.eq('orgId', orgId).eq('documentId', documentId)
    )
    .collect();
  const propertyLinks = await ctx.db
    .query('documentProperties')
    .withIndex('by_document_and_org', (q) =>
      q.eq('orgId', orgId).eq('documentId', documentId)
    )
    .collect();
  const unitLinks = await ctx.db
    .query('documentUnits')
    .withIndex('by_document_and_org', (q) =>
      q.eq('orgId', orgId).eq('documentId', documentId)
    )
    .collect();
  const tagLinks = await ctx.db
    .query('documentTags')
    .withIndex('by_document_and_org', (q) =>
      q.eq('orgId', orgId).eq('documentId', documentId)
    )
    .collect();

  const contactIds = contactLinks.map((row) => row.contactId as string);
  const propertyIds = propertyLinks.map((row) => row.propertyId as string);
  const unitIds = unitLinks.map((row) => row.unitId as string);
  const tagIds = tagLinks.map((row) => row.tagId as string);

  await Promise.all([
    hydrateMissingEntityLabels(
      ctx,
      orgId,
      contactIds,
      cache.contacts,
      'contacts',
      (row) => `${row.firstName} ${row.lastName}`
    ),
    hydrateMissingEntityLabels(
      ctx,
      orgId,
      tagIds,
      cache.tags,
      'tags',
      (row) => row.name
    ),
    hydrateMissingEntityLabels(
      ctx,
      orgId,
      propertyIds,
      cache.properties,
      'properties',
      (row) => row.name
    ),
    hydrateMissingUnitLabels(
      ctx,
      orgId,
      unitIds,
      cache.units,
      cache.properties
    ),
  ]);

  return finalizeLabeledRelations(
    {
      contactIds,
      propertyIds,
      unitIds,
      tagIds,
    },
    cache
  );
}

export type RelationCaches = {
  contacts: Map<string, { id: string; label: string }>;
  properties: Map<string, { id: string; label: string }>;
  units: Map<string, LabeledUnit>;
  tags: Map<string, { id: string; label: string }>;
};

async function hydrateMissingUnitLabels(
  ctx: OrgCtx,
  orgId: string,
  ids: Iterable<string>,
  unitCache: Map<string, LabeledUnit>,
  propertyCache: Map<string, { id: string; label: string }>
) {
  const missing = [...new Set(ids)].filter((id) => !unitCache.has(id));

  await Promise.all(
    missing.map(async (id) => {
      const row = await ctx.db.get(id as Id<'units'>);
      if (!row || row.orgId !== orgId) {
        return;
      }

      let propertyName = propertyCache.get(row.propertyId as string)?.label;
      if (!propertyName) {
        const property = await ctx.db.get(row.propertyId);
        if (property && property.orgId === orgId) {
          propertyCache.set(row.propertyId as string, {
            id: row.propertyId as string,
            label: property.name,
          });
          propertyName = property.name;
        }
      }

      unitCache.set(id, {
        id: row._id as string,
        label: row.name,
        propertyId: row.propertyId as string,
        propertyName,
      });
    })
  );
}

function finalizeLabeledRelations(
  relationIds: Pick<
    LabeledRelations,
    'contactIds' | 'propertyIds' | 'unitIds' | 'tagIds'
  >,
  cache: RelationCaches
): LabeledRelations {
  const units = relationIds.unitIds
    .map((id) => cache.units.get(id))
    .filter((unit): unit is LabeledUnit => unit != null);

  const propertyIdSet = new Set(relationIds.propertyIds);
  for (const unit of units) {
    propertyIdSet.add(unit.propertyId);
  }

  const propertyIds = [...propertyIdSet];

  return {
    contactIds: relationIds.contactIds,
    propertyIds,
    unitIds: relationIds.unitIds,
    tagIds: relationIds.tagIds,
    contacts: relationIds.contactIds
      .map((id) => cache.contacts.get(id))
      .filter(Boolean) as Array<{ id: string; label: string }>,
    properties: propertyIds
      .map((id) => cache.properties.get(id))
      .filter(Boolean) as Array<{ id: string; label: string }>,
    units,
    tags: relationIds.tagIds
      .map((id) => cache.tags.get(id))
      .filter(Boolean) as Array<{ id: string; label: string }>,
  };
}

async function hydrateMissingEntityLabels<
  TableName extends 'contacts' | 'properties' | 'units' | 'tags',
>(
  ctx: OrgCtx,
  orgId: string,
  ids: Iterable<string>,
  cache: Map<string, { id: string; label: string }>,
  table: TableName,
  labelFor: (row: Doc<TableName>) => string
) {
  const missing = [...new Set(ids)].filter((id) => !cache.has(id));

  await Promise.all(
    missing.map(async (id) => {
      const row = await ctx.db.get(id as Id<TableName>);
      if (!row || row.orgId !== orgId) {
        return;
      }

      cache.set(id, {
        id: row._id as string,
        label: labelFor(row),
      });
    })
  );
}

export async function buildRelationCaches(
  ctx: OrgCtx,
  orgId: string
): Promise<RelationCaches> {
  const [contacts, properties, units, tags] = await Promise.all([
    ctx.db
      .query('contacts')
      .withIndex('by_org', (q) => q.eq('orgId', orgId))
      .take(500),
    ctx.db
      .query('properties')
      .withIndex('by_org', (q) => q.eq('orgId', orgId))
      .take(200),
    ctx.db
      .query('units')
      .withIndex('by_org', (q) => q.eq('orgId', orgId))
      .take(500),
    ctx.db
      .query('tags')
      .withIndex('by_org', (q) => q.eq('orgId', orgId))
      .take(200),
  ]);

  return {
    contacts: new Map(
      contacts.map((row) => [
        row._id,
        {
          id: row._id,
          label: `${row.firstName} ${row.lastName}`,
        },
      ])
    ),
    properties: new Map(
      properties.map((row) => [row._id, { id: row._id, label: row.name }])
    ),
    units: new Map(
      units.map((row) => {
        const propertyName =
          properties.find((property) => property._id === row.propertyId)?.name ??
          'Unknown property';
        return [
          row._id,
          {
            id: row._id as string,
            label: row.name,
            propertyId: row.propertyId as string,
            propertyName,
          },
        ];
      })
    ),
    tags: new Map(
      tags.map((row) => [row._id, { id: row._id, label: row.name }])
    ),
  };
}

export async function loadDocumentRelationIds(
  ctx: OrgCtx,
  orgId: string,
  documentIds: Id<'documents'>[]
): Promise<Map<string, LabeledRelations>> {
  if (documentIds.length === 0) {
    return new Map();
  }

  const [contactsByDocument, propertiesByDocument, unitsByDocument, tagsByDocument] =
    await Promise.all([
      Promise.all(
        documentIds.map(async (documentId) => {
          const rows = await ctx.db
            .query('documentContacts')
            .withIndex('by_document_and_org', (q) =>
              q.eq('orgId', orgId).eq('documentId', documentId)
            )
            .collect();
          return [
            documentId,
            rows.map((row) => row.contactId as string),
          ] as const;
        })
      ),
      Promise.all(
        documentIds.map(async (documentId) => {
          const rows = await ctx.db
            .query('documentProperties')
            .withIndex('by_document_and_org', (q) =>
              q.eq('orgId', orgId).eq('documentId', documentId)
            )
            .collect();
          return [
            documentId,
            rows.map((row) => row.propertyId as string),
          ] as const;
        })
      ),
      Promise.all(
        documentIds.map(async (documentId) => {
          const rows = await ctx.db
            .query('documentUnits')
            .withIndex('by_document_and_org', (q) =>
              q.eq('orgId', orgId).eq('documentId', documentId)
            )
            .collect();
          return [
            documentId,
            rows.map((row) => row.unitId as string),
          ] as const;
        })
      ),
      Promise.all(
        documentIds.map(async (documentId) => {
          const rows = await ctx.db
            .query('documentTags')
            .withIndex('by_document_and_org', (q) =>
              q.eq('orgId', orgId).eq('documentId', documentId)
            )
            .collect();
          return [
            documentId,
            rows.map((row) => row.tagId as string),
          ] as const;
        })
      ),
    ]);

  const contactsById = new Map(contactsByDocument);
  const propertiesById = new Map(propertiesByDocument);
  const unitsById = new Map(unitsByDocument);
  const tagsById = new Map(tagsByDocument);
  const result = new Map<string, LabeledRelations>();

  for (const documentId of documentIds) {
    const contactIds = contactsById.get(documentId) ?? [];
    const propertyIds = propertiesById.get(documentId) ?? [];
    const unitIds = unitsById.get(documentId) ?? [];
    const tagIds = tagsById.get(documentId) ?? [];

    result.set(documentId, {
      contactIds,
      propertyIds,
      unitIds,
      tagIds,
      contacts: [],
      properties: [],
      units: [],
      tags: [],
    });
  }

  return result;
}

export async function loadRelationsForDocuments(
  ctx: OrgCtx,
  orgId: string,
  documentIds: Id<'documents'>[],
  caches: RelationCaches
): Promise<Map<string, LabeledRelations>> {
  if (documentIds.length === 0) {
    return new Map();
  }

  const relationIds = await loadDocumentRelationIds(ctx, orgId, documentIds);

  await Promise.all([
    hydrateMissingEntityLabels(
      ctx,
      orgId,
      [...relationIds.values()].flatMap((relation) => relation.contactIds),
      caches.contacts,
      'contacts',
      (row) => `${row.firstName} ${row.lastName}`
    ),
    hydrateMissingEntityLabels(
      ctx,
      orgId,
      [...relationIds.values()].flatMap((relation) => relation.tagIds),
      caches.tags,
      'tags',
      (row) => row.name
    ),
    hydrateMissingEntityLabels(
      ctx,
      orgId,
      [...relationIds.values()].flatMap((relation) => relation.propertyIds),
      caches.properties,
      'properties',
      (row) => row.name
    ),
    hydrateMissingUnitLabels(
      ctx,
      orgId,
      [...relationIds.values()].flatMap((relation) => relation.unitIds),
      caches.units,
      caches.properties
    ),
  ]);

  const result = new Map<string, LabeledRelations>();

  for (const [documentId, relation] of relationIds) {
    result.set(
      documentId,
      finalizeLabeledRelations(
        {
          contactIds: relation.contactIds,
          propertyIds: relation.propertyIds,
          unitIds: relation.unitIds,
          tagIds: relation.tagIds,
        },
        caches
      )
    );
  }

  return result;
}

export async function repairOrgDocumentRelationLinks(
  ctx: MutationCtx,
  orgId: string
): Promise<number> {
  const documents = await ctx.db
    .query('documents')
    .withIndex('by_org', (q) => q.eq('orgId', orgId))
    .collect();

  let repaired = 0;

  for (const document of documents) {
    const relationIds = await loadDocumentRelationIds(ctx, orgId, [document._id]);
    const relation = relationIds.get(document._id);
    if (!relation) {
      continue;
    }

    const current: RelationIdsInput = {
      contactIds: relation.contactIds,
      propertyIds: relation.propertyIds,
      unitIds: relation.unitIds,
      tagIds: relation.tagIds,
    };
    const normalized = await normalizeRelationIdsWithUnitProperties(
      ctx,
      orgId,
      current
    );
    const missingPropertyLinks = normalized.propertyIds.some(
      (propertyId) => !current.propertyIds.includes(propertyId)
    );

    if (!missingPropertyLinks) {
      continue;
    }

    await replaceDocumentRelations(ctx, orgId, document._id, current);
    repaired += 1;
  }

  return repaired;
}

async function deleteJunctionRows(
  ctx: MutationDbCtx,
  table:
    | 'documentContacts'
    | 'documentProperties'
    | 'documentUnits'
    | 'documentTags',
  orgId: string,
  field: 'contactId' | 'propertyId' | 'unitId' | 'tagId',
  entityId: string
) {
  const collectAndDelete = async (
    table:
      | 'documentContacts'
      | 'documentProperties'
      | 'documentUnits'
      | 'documentTags',
    rows: Array<{ _id: string; documentId: Id<'documents'> }>
  ) => {
    const documentIds = new Set<Id<'documents'>>();
    for (const row of rows) {
      documentIds.add(row.documentId);
      await ctx.db.delete(table, row._id as Id<typeof table>);
    }
    for (const documentId of documentIds) {
      await syncDocumentLinkCounts(ctx, documentId);
    }
  };

  if (table === 'documentContacts') {
    const rows = await ctx.db
      .query('documentContacts')
      .withIndex('by_contact_and_org', (q) =>
        q.eq('orgId', orgId).eq('contactId', entityId as Id<'contacts'>)
      )
      .collect();
    await collectAndDelete('documentContacts', rows);
    return;
  }

  if (table === 'documentProperties') {
    const rows = await ctx.db
      .query('documentProperties')
      .withIndex('by_property_and_org', (q) =>
        q.eq('orgId', orgId).eq('propertyId', entityId as Id<'properties'>)
      )
      .collect();
    await collectAndDelete('documentProperties', rows);
    return;
  }

  if (table === 'documentUnits') {
    const rows = await ctx.db
      .query('documentUnits')
      .withIndex('by_unit_and_org', (q) =>
        q.eq('orgId', orgId).eq('unitId', entityId as Id<'units'>)
      )
      .collect();
    await collectAndDelete('documentUnits', rows);
    return;
  }

  const rows = await ctx.db
    .query('documentTags')
    .withIndex('by_tag_and_org', (q) =>
      q.eq('orgId', orgId).eq('tagId', entityId as Id<'tags'>)
    )
    .collect();
  await collectAndDelete('documentTags', rows);
}

export async function cascadeDeleteContactRelations(
  ctx: MutationDbCtx,
  orgId: string,
  contactId: Id<'contacts'>
) {
  await deleteJunctionRows(
    ctx,
    'documentContacts',
    orgId,
    'contactId',
    contactId
  );
}

export async function cascadeDeleteTagRelations(
  ctx: MutationDbCtx,
  orgId: string,
  tagId: Id<'tags'>
) {
  await deleteJunctionRows(ctx, 'documentTags', orgId, 'tagId', tagId);
}

export async function cascadeDeleteUnitRelations(
  ctx: MutationDbCtx,
  orgId: string,
  unitId: Id<'units'>
) {
  await deleteJunctionRows(ctx, 'documentUnits', orgId, 'unitId', unitId);
}

export async function cascadeDeletePropertyRelations(
  ctx: MutationDbCtx,
  orgId: string,
  propertyId: Id<'properties'>
) {
  await deleteJunctionRows(
    ctx,
    'documentProperties',
    orgId,
    'propertyId',
    propertyId
  );

  const units = await ctx.db
    .query('units')
    .withIndex('by_property_and_org', (q) =>
      q.eq('orgId', orgId).eq('propertyId', propertyId)
    )
    .collect();

  for (const unit of units) {
    await cascadeDeleteUnitRelations(ctx, orgId, unit._id);
    await ctx.db.delete(unit._id);
  }
}
