import { describe, expect, it } from 'bun:test';

import { buildSeedDocumentRelations } from './seed-document-relations';

const entities = {
  contactIds: ['c1', 'c2', 'c3'],
  propertyIds: ['p1', 'p2'],
  unitIds: ['u1', 'u2', 'u3'],
  tagIds: ['t1', 't2'],
};

const unitPropertyByUnitId = new Map<string, string>([
  ['u1', 'p1'],
  ['u2', 'p1'],
  ['u3', 'p2'],
]);

describe('buildSeedDocumentRelations', () => {
  it('returns unlinked relations for early pattern indices', () => {
    for (let index = 0; index < 4; index++) {
      expect(
        buildSeedDocumentRelations(index, entities, unitPropertyByUnitId)
      ).toEqual({
        contactIds: [],
        propertyIds: [],
        unitIds: [],
        tagIds: [],
      });
    }
  });

  it('always satisfies the unit–property constraint', () => {
    for (let index = 0; index < 64; index++) {
      const relations = buildSeedDocumentRelations(
        index,
        entities,
        unitPropertyByUnitId
      );
      const selectedProperties = new Set(relations.propertyIds);

      for (const unitId of relations.unitIds) {
        const propertyId = unitPropertyByUnitId.get(unitId);
        expect(propertyId).toBeDefined();
        expect(selectedProperties.has(propertyId!)).toBe(true);
      }
    }
  });

  it('is deterministic for the same index', () => {
    const first = buildSeedDocumentRelations(10, entities, unitPropertyByUnitId);
    const second = buildSeedDocumentRelations(10, entities, unitPropertyByUnitId);

    expect(first).toEqual(second);
  });
});
