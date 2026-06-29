import { describe, expect, it } from 'bun:test';

import {
  applyRelationChange,
  normalizeRelationIds,
  pruneUnitsForProperties,
  relationIdsEqual,
  validateRelationIds,
  visibleUnitsForProperties,
  type UnitRelationOption,
} from './document-relation-rules';

const units: UnitRelationOption[] = [
  { id: 'u1', propertyId: 'p1', label: 'Unit 1' },
  { id: 'u2', propertyId: 'p1', label: 'Unit 2' },
  { id: 'u3', propertyId: 'p2', label: 'Unit 3' },
];

describe('pruneUnitsForProperties', () => {
  it('keeps units whose property is selected', () => {
    expect(pruneUnitsForProperties(['u1', 'u3'], ['p1'], units)).toEqual([
      'u1',
    ]);
  });

  it('drops unknown unit ids', () => {
    expect(pruneUnitsForProperties(['missing'], ['p1'], units)).toEqual([]);
  });

  it('keeps unknown unit ids when requested', () => {
    expect(
      pruneUnitsForProperties(['missing', 'u1'], ['p1'], units, {
        keepUnknown: true,
      })
    ).toEqual(['missing', 'u1']);
  });
});

describe('normalizeRelationIds', () => {
  it('prunes invalid units based on selected properties', () => {
    const normalized = normalizeRelationIds(
      {
        contactIds: [],
        propertyIds: ['p1'],
        unitIds: ['u1', 'u3'],
        tagIds: [],
      },
      units
    );

    expect(normalized.unitIds).toEqual(['u1']);
  });
});

describe('applyRelationChange', () => {
  it('prunes units when properties change without explicit unit patch', () => {
    const value = {
      contactIds: [],
      propertyIds: ['p1', 'p2'],
      unitIds: ['u1', 'u3'],
      tagIds: [],
    };

    const next = applyRelationChange(value, units, { propertyIds: ['p1'] });

    expect(next.propertyIds).toEqual(['p1']);
    expect(next.unitIds).toEqual(['u1']);
  });

  it('prunes explicitly patched units against selected properties', () => {
    const value = {
      contactIds: [],
      propertyIds: ['p1'],
      unitIds: ['u1'],
      tagIds: [],
    };

    const next = applyRelationChange(value, units, {
      unitIds: ['u1', 'u3'],
    });

    expect(next.unitIds).toEqual(['u1']);
  });
});

describe('visibleUnitsForProperties', () => {
  it('returns empty list when no properties are selected', () => {
    expect(visibleUnitsForProperties(units, [])).toEqual([]);
  });

  it('returns units for selected properties', () => {
    expect(visibleUnitsForProperties(units, ['p2'])).toEqual([units[2]]);
  });
});

describe('validateRelationIds', () => {
  it('accepts valid relations', () => {
    expect(
      validateRelationIds(
        {
          contactIds: [],
          propertyIds: ['p1'],
          unitIds: ['u1'],
          tagIds: [],
        },
        units
      )
    ).toEqual({ valid: true });
  });

  it('normalizes invalid units before validating', () => {
    const result = validateRelationIds(
      {
        contactIds: [],
        propertyIds: ['p1'],
        unitIds: ['u3'],
        tagIds: [],
      },
      units
    );

    expect(result).toEqual({ valid: true });
  });
});

describe('relationIdsEqual', () => {
  it('compares ids order-independently', () => {
    const a = {
      contactIds: ['c2', 'c1'],
      propertyIds: ['p1'],
      unitIds: [],
      tagIds: [],
    };
    const b = {
      contactIds: ['c1', 'c2'],
      propertyIds: ['p1'],
      unitIds: [],
      tagIds: [],
    };

    expect(relationIdsEqual(a, b)).toBe(true);
  });

  it('detects differences', () => {
    const base = {
      contactIds: ['c1'],
      propertyIds: ['p1'],
      unitIds: [],
      tagIds: [],
    };

    expect(
      relationIdsEqual(base, { ...base, contactIds: ['c2'] })
    ).toBe(false);
  });
});
