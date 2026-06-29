import { describe, expect, it } from 'bun:test';

import { defaultDocumentFilters } from '@convex/document-filters';

import {
  applyDimensionFilterMode,
  areUnitsFilterDisabled,
  filterShowsPicker,
  isUnitsPickerBlocked,
  propertyFilterIdsForUnits,
  shouldNarrowUnitsByProperty,
  syncUnitsFilterWithProperties,
  updateDimensionFilter,
} from './document-filter-ui';

describe('updateDimensionFilter', () => {
  it('updates a single dimension immutably', () => {
    const filters = defaultDocumentFilters();
    const next = updateDimensionFilter(filters, 'tags', { mode: 'none' });

    expect(next.tags).toEqual({ mode: 'none' });
    expect(filters.tags).toEqual({ mode: 'all' });
  });
});

describe('filterShowsPicker', () => {
  it('shows picker for any and ids modes', () => {
    expect(filterShowsPicker({ mode: 'any', ids: [] })).toBe(true);
    expect(filterShowsPicker({ mode: 'ids', ids: ['t1'] })).toBe(true);
  });

  it('hides picker for all and none modes', () => {
    expect(filterShowsPicker({ mode: 'all' })).toBe(false);
    expect(filterShowsPicker({ mode: 'none' })).toBe(false);
  });
});

describe('shouldNarrowUnitsByProperty', () => {
  it('narrows units when properties use any/ids with selections', () => {
    expect(
      shouldNarrowUnitsByProperty({
        ...defaultDocumentFilters(),
        properties: { mode: 'any', ids: ['p1'] },
      })
    ).toBe(true);
    expect(
      shouldNarrowUnitsByProperty({
        ...defaultDocumentFilters(),
        properties: { mode: 'ids', ids: ['p1', 'p2'] },
      })
    ).toBe(true);
  });

  it('does not narrow for all, none, or empty selections', () => {
    expect(shouldNarrowUnitsByProperty(defaultDocumentFilters())).toBe(false);
    expect(
      shouldNarrowUnitsByProperty({
        ...defaultDocumentFilters(),
        properties: { mode: 'none' },
      })
    ).toBe(false);
    expect(
      shouldNarrowUnitsByProperty({
        ...defaultDocumentFilters(),
        properties: { mode: 'any', ids: [] },
      })
    ).toBe(false);
  });
});

describe('propertyFilterIdsForUnits', () => {
  it('returns property ids only when narrowing is active', () => {
    const filters = {
      ...defaultDocumentFilters(),
      properties: { mode: 'ids', ids: ['p1', 'p2'] },
    };

    expect(propertyFilterIdsForUnits(filters)).toEqual(['p1', 'p2']);
    expect(propertyFilterIdsForUnits(defaultDocumentFilters())).toBeUndefined();
  });
});

describe('applyDimensionFilterMode', () => {
  it('preserves ids when switching between any and ids', () => {
    const filters = {
      ...defaultDocumentFilters(),
      contacts: { mode: 'any', ids: ['c1', 'c2'] },
    };

    const toIds = applyDimensionFilterMode(
      filters,
      'contacts',
      'ids',
      filters.contacts
    );
    expect(toIds.contacts).toEqual({ mode: 'ids', ids: ['c1', 'c2'] });

    const toAny = applyDimensionFilterMode(
      toIds,
      'contacts',
      'any',
      toIds.contacts
    );
    expect(toAny.contacts).toEqual({ mode: 'any', ids: ['c1', 'c2'] });
  });

  it('clears ids when switching from all/none to any or ids', () => {
    const filters = defaultDocumentFilters();

    expect(
      applyDimensionFilterMode(filters, 'tags', 'any', filters.tags).tags
    ).toEqual({ mode: 'any', ids: [] });
    expect(
      applyDimensionFilterMode(filters, 'tags', 'ids', filters.tags).tags
    ).toEqual({ mode: 'ids', ids: [] });
  });

  it('sets all and none modes without ids', () => {
    const filters = {
      ...defaultDocumentFilters(),
      units: { mode: 'ids', ids: ['u1'] },
    };

    expect(
      applyDimensionFilterMode(filters, 'units', 'none', filters.units).units
    ).toEqual({ mode: 'none' });
    expect(
      applyDimensionFilterMode(filters, 'units', 'all', filters.units).units
    ).toEqual({ mode: 'all' });
  });

  it('resets units when properties is set to none', () => {
    const filters = {
      ...defaultDocumentFilters(),
      properties: { mode: 'ids', ids: ['p1'] },
      units: { mode: 'any', ids: ['u1'] },
    };

    expect(
      applyDimensionFilterMode(
        filters,
        'properties',
        'none',
        filters.properties
      )
    ).toEqual({
      ...defaultDocumentFilters(),
      properties: { mode: 'none' },
    });
  });
});

describe('areUnitsFilterDisabled', () => {
  it('is true only when properties use none mode', () => {
    expect(
      areUnitsFilterDisabled({
        ...defaultDocumentFilters(),
        properties: { mode: 'none' },
      })
    ).toBe(true);
    expect(areUnitsFilterDisabled(defaultDocumentFilters())).toBe(false);
    expect(
      areUnitsFilterDisabled({
        ...defaultDocumentFilters(),
        properties: { mode: 'any', ids: ['p1'] },
      })
    ).toBe(false);
  });
});

describe('isUnitsPickerBlocked', () => {
  it('requires property picks before units when properties use any/ids', () => {
    expect(
      isUnitsPickerBlocked({
        ...defaultDocumentFilters(),
        properties: { mode: 'any', ids: [] },
      })
    ).toBe(true);
    expect(
      isUnitsPickerBlocked({
        ...defaultDocumentFilters(),
        properties: { mode: 'ids', ids: [] },
      })
    ).toBe(true);
    expect(
      isUnitsPickerBlocked({
        ...defaultDocumentFilters(),
        properties: { mode: 'any', ids: ['p1'] },
      })
    ).toBe(false);
  });

  it('does not block standalone units when properties are all', () => {
    expect(isUnitsPickerBlocked(defaultDocumentFilters())).toBe(false);
  });
});

describe('syncUnitsFilterWithProperties', () => {
  it('prunes unit ids that do not belong to selected properties', () => {
    const filters = {
      ...defaultDocumentFilters(),
      properties: { mode: 'ids', ids: ['p1'] },
      units: { mode: 'ids', ids: ['u1', 'u2'] },
    };
    const unitRefs = [
      { id: 'u1', label: 'Unit 1', propertyId: 'p1' },
      { id: 'u2', label: 'Unit 2', propertyId: 'p2' },
    ];

    expect(syncUnitsFilterWithProperties(filters, unitRefs)).toEqual({
      ...filters,
      units: { mode: 'ids', ids: ['u1'] },
    });
  });

  it('keeps unit ids that are not yet resolved in the catalog', () => {
    const filters = {
      ...defaultDocumentFilters(),
      properties: { mode: 'ids', ids: ['p1'] },
      units: { mode: 'ids', ids: ['u1', 'u2'] },
    };
    const unitRefs = [{ id: 'u1', label: 'Unit 1', propertyId: 'p1' }];

    expect(syncUnitsFilterWithProperties(filters, unitRefs)).toEqual(filters);
  });
});
