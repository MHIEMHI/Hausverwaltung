import type { RelationIdsInput } from './document-relations';

function pickMany<T>(items: readonly T[], count: number, seed: number): T[] {
  if (count <= 0 || items.length === 0) {
    return [];
  }

  const result = new Set<T>();
  for (let offset = 0; result.size < count && offset < items.length * 3; offset++) {
    result.add(items[(seed + offset) % items.length]!);
  }

  return [...result].slice(0, count);
}

function pickUnitsForProperties(
  unitIds: readonly string[],
  propertyIds: string[],
  unitPropertyByUnitId: Map<string, string>,
  count: number,
  seed: number
): string[] {
  if (propertyIds.length === 0 || count <= 0) {
    return [];
  }

  const eligible = unitIds.filter((unitId) => {
    const propertyId = unitPropertyByUnitId.get(unitId);
    return propertyId !== undefined && propertyIds.includes(propertyId);
  });

  return pickMany(eligible, count, seed);
}

/**
 * Deterministic relation mix for seed documents:
 * - unlinked (no contacts, tags, properties, or units)
 * - single link in one dimension only
 * - sparse (a few links)
 * - many (several links per dimension)
 */
export function buildSeedDocumentRelations(
  index: number,
  entities: {
    contactIds: string[];
    propertyIds: string[];
    unitIds: string[];
    tagIds: string[];
  },
  unitPropertyByUnitId: Map<string, string>
): RelationIdsInput {
  const { contactIds, propertyIds, unitIds, tagIds } = entities;
  const pattern = index % 32;

  if (pattern < 4) {
    return { contactIds: [], propertyIds: [], unitIds: [], tagIds: [] };
  }

  if (pattern === 4) {
    return {
      contactIds: pickMany(contactIds, 1, index).map(String),
      propertyIds: [],
      unitIds: [],
      tagIds: [],
    };
  }

  if (pattern === 5) {
    return {
      contactIds: [],
      propertyIds: [],
      unitIds: [],
      tagIds: pickMany(tagIds, 1, index).map(String),
    };
  }

  if (pattern === 6) {
    return {
      contactIds: [],
      propertyIds: pickMany(propertyIds, 1, index).map(String),
      unitIds: [],
      tagIds: [],
    };
  }

  if (pattern === 7) {
    const unitId = unitIds[index % unitIds.length];
    if (!unitId) {
      return { contactIds: [], propertyIds: [], unitIds: [], tagIds: [] };
    }

    const propertyId = unitPropertyByUnitId.get(unitId);
    return {
      contactIds: [],
      propertyIds: propertyId ? [propertyId] : [],
      unitIds: [unitId],
      tagIds: [],
    };
  }

  if (pattern < 14) {
    const properties = pickMany(propertyIds, 1, index + 3).map(String);
    return {
      contactIds: pickMany(contactIds, pattern % 2 === 0 ? 1 : 0, index).map(
        String
      ),
      propertyIds: properties,
      unitIds: pickUnitsForProperties(
        unitIds,
        properties,
        unitPropertyByUnitId,
        pattern % 3 === 0 ? 1 : 0,
        index + 5
      ).map(String),
      tagIds: pickMany(tagIds, pattern % 4 === 0 ? 1 : 0, index + 7).map(
        String
      ),
    };
  }

  const properties = pickMany(propertyIds, 1 + (index % 3), index + 11).map(
    String
  );

  return {
    contactIds: pickMany(contactIds, 2 + (index % 6), index).map(String),
    propertyIds: properties,
    unitIds: pickUnitsForProperties(
      unitIds,
      properties,
      unitPropertyByUnitId,
      1 + (index % 4),
      index + 17
    ).map(String),
    tagIds: pickMany(tagIds, 2 + (index % 5), index + 23).map(String),
  };
}
