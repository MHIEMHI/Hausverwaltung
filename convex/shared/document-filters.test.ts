import { describe, expect, it } from 'bun:test';

import {
  defaultDocumentFilters,
  dimensionSelectedIds,
  documentFiltersInput,
  dimensionFilterInput,
  filterHasSpecificSelection,
  filterRequiresSelection,
  filterSelectionIncomplete,
  filtersAreActive,
  type DimensionFilterInput,
} from './document-filters';

describe('defaultDocumentFilters', () => {
  it('returns all dimensions in all mode', () => {
    const filters = defaultDocumentFilters();

    expect(filters.contacts.mode).toBe('all');
    expect(filters.properties.mode).toBe('all');
    expect(filters.units.mode).toBe('all');
    expect(filters.tags.mode).toBe('all');
    expect(filtersAreActive(filters)).toBe(false);
  });
});

describe('dimensionSelectedIds', () => {
  it('returns ids for ids and any modes', () => {
    expect(
      dimensionSelectedIds({ mode: 'ids', ids: ['a', 'b'] })
    ).toEqual(['a', 'b']);
    expect(
      dimensionSelectedIds({ mode: 'any', ids: ['x'] })
    ).toEqual(['x']);
  });

  it('returns empty array for all and none modes', () => {
    expect(dimensionSelectedIds({ mode: 'all' })).toEqual([]);
    expect(dimensionSelectedIds({ mode: 'none' })).toEqual([]);
  });
});

describe('filter predicates', () => {
  it('detects specific selection', () => {
    expect(filterHasSpecificSelection({ mode: 'all' })).toBe(false);
    expect(filterHasSpecificSelection({ mode: 'none' })).toBe(false);
    expect(filterHasSpecificSelection({ mode: 'any', ids: [] })).toBe(false);
    expect(
      filterHasSpecificSelection({ mode: 'ids', ids: ['1'] })
    ).toBe(true);
  });

  it('detects modes that require selection', () => {
    expect(filterRequiresSelection({ mode: 'all' })).toBe(false);
    expect(filterRequiresSelection({ mode: 'none' })).toBe(false);
    expect(filterRequiresSelection({ mode: 'any', ids: [] })).toBe(false);
    expect(filterRequiresSelection({ mode: 'ids', ids: ['1'] })).toBe(true);
  });

  it('detects incomplete selection', () => {
    expect(filterSelectionIncomplete({ mode: 'any', ids: [] })).toBe(false);
    expect(filterSelectionIncomplete({ mode: 'ids', ids: [] })).toBe(true);

    expect(filterSelectionIncomplete({ mode: 'all' })).toBe(false);
    expect(filterSelectionIncomplete({ mode: 'none' })).toBe(false);
    expect(
      filterSelectionIncomplete({ mode: 'ids', ids: ['1'] })
    ).toBe(false);
    expect(
      filterSelectionIncomplete({ mode: 'any', ids: ['1'] })
    ).toBe(false);
  });
});

describe('filtersAreActive', () => {
  it('is true when any dimension is not in all mode', () => {
    const filters = defaultDocumentFilters();

    expect(filtersAreActive(filters)).toBe(false);
    expect(
      filtersAreActive({
        ...filters,
        tags: { mode: 'none' },
      })
    ).toBe(true);
    expect(
      filtersAreActive({
        ...filters,
        contacts: { mode: 'ids', ids: ['c1'] },
      })
    ).toBe(true);
  });
});

describe('dimensionFilterInput schema', () => {
  it('accepts all filter modes', () => {
    expect(dimensionFilterInput.parse({ mode: 'all' })).toEqual({ mode: 'all' });
    expect(dimensionFilterInput.parse({ mode: 'none' })).toEqual({
      mode: 'none',
    });
    expect(
      dimensionFilterInput.parse({ mode: 'any', ids: ['a'] })
    ).toEqual({ mode: 'any', ids: ['a'] });
    expect(
      dimensionFilterInput.parse({ mode: 'ids', ids: ['a', 'b'] })
    ).toEqual({ mode: 'ids', ids: ['a', 'b'] });
  });

  it('defaults any mode ids to an empty array', () => {
    expect(dimensionFilterInput.parse({ mode: 'any' })).toEqual({
      mode: 'any',
      ids: [],
    });
  });

  it('rejects too many ids', () => {
    const ids = Array.from({ length: 101 }, (_, index) => String(index));

    expect(() =>
      dimensionFilterInput.parse({ mode: 'ids', ids })
    ).toThrow();
  });
});

describe('documentFiltersInput schema', () => {
  it('defaults missing dimensions to all mode', () => {
    expect(documentFiltersInput.parse({})).toEqual(defaultDocumentFilters());
  });

  it('parses a mixed filter payload', () => {
    const parsed = documentFiltersInput.parse({
      contacts: { mode: 'any', ids: ['c1'] },
      properties: { mode: 'none' },
      units: { mode: 'all' },
      tags: { mode: 'ids', ids: ['t1', 't2'] },
    });

    expect(parsed.contacts).toEqual({ mode: 'any', ids: ['c1'] });
    expect(parsed.properties).toEqual({ mode: 'none' });
    expect(parsed.units).toEqual({ mode: 'all' });
    expect(parsed.tags).toEqual({ mode: 'ids', ids: ['t1', 't2'] });
  });
});
