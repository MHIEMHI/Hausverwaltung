import { describe, expect, it } from 'bun:test';

import { defaultDocumentFilters } from '@convex/document-filters';

import {
  buildActiveFilterChips,
  clearDimensionFilter,
  countActiveFilterDimensions,
  dimensionFilterChip,
  dimensionFilterModeLabels,
  dimensionSingular,
  hasIncompleteIdFilters,
  isDimensionFilterActive,
  MODE_LABELS,
} from './document-filter-display';

describe('dimensionFilterModeLabels', () => {
  it('returns dimension-specific picker labels', () => {
    expect(dimensionFilterModeLabels('contacts')).toEqual({
      all: 'All',
      none: 'None',
      any: 'Any',
      ids: 'Pick',
      pickerLabel: 'Choose contacts',
      pickerPlaceholder: 'Pick one or more…',
      anyHint: 'Match documents with at least one link, or pick specific items',
      pickHint: 'Match documents linked to all selected items',
    });
  });
});

describe('dimensionSingular', () => {
  it('returns singular dimension names', () => {
    expect(dimensionSingular('properties')).toBe('property');
    expect(dimensionSingular('units')).toBe('unit');
  });
});

describe('MODE_LABELS', () => {
  it('describes each filter mode for UI copy', () => {
    expect(MODE_LABELS.all).toBe('No filter');
    expect(MODE_LABELS.none).toBe('No linked');
    expect(MODE_LABELS.any).toBe('Any linked');
    expect(MODE_LABELS.ids).toBe('All of selected');
  });
});

describe('isDimensionFilterActive', () => {
  it('treats all mode as inactive', () => {
    expect(isDimensionFilterActive({ mode: 'all' })).toBe(false);
  });

  it('treats none mode as active', () => {
    expect(isDimensionFilterActive({ mode: 'none' })).toBe(true);
  });

  it('treats any mode as active even without ids', () => {
    expect(isDimensionFilterActive({ mode: 'any', ids: [] })).toBe(true);
    expect(isDimensionFilterActive({ mode: 'any', ids: ['a'] })).toBe(true);
    expect(isDimensionFilterActive({ mode: 'ids', ids: [] })).toBe(false);
    expect(isDimensionFilterActive({ mode: 'ids', ids: ['a'] })).toBe(true);
  });
});

describe('dimensionFilterChip', () => {
  it('returns null for all mode', () => {
    expect(dimensionFilterChip('tags', { mode: 'all' })).toBeNull();
  });

  it('describes any mode without ids as link presence', () => {
    expect(dimensionFilterChip('contacts', { mode: 'any', ids: [] })).toEqual({
      dimension: 'contacts',
      label: 'Contacts',
      detail: 'Has at least one contact',
    });
  });

  it('marks incomplete ids filters', () => {
    expect(dimensionFilterChip('contacts', { mode: 'ids', ids: [] })).toEqual({
      dimension: 'contacts',
      label: 'Contacts',
      detail: 'Choose contacts',
      incomplete: true,
    });
  });

  it('formats none mode chips', () => {
    expect(dimensionFilterChip('units', { mode: 'none' })).toEqual({
      dimension: 'units',
      label: 'Units',
      detail: 'No linked units',
    });
  });

  it('joins resolved labels for any mode', () => {
    expect(
      dimensionFilterChip('properties', { mode: 'any', ids: ['p1', 'p2'] }, [
        'Main St',
        'Side St',
      ])
    ).toEqual({
      dimension: 'properties',
      label: 'Properties',
      detail: 'Any of · Main St · Side St',
    });
  });

  it('truncates long resolved label lists', () => {
    const chip = dimensionFilterChip(
      'tags',
      { mode: 'ids', ids: ['t1', 't2', 't3'] },
      ['Alpha', 'Beta', 'Gamma']
    );

    expect(chip?.detail).toBe(
      'All of · 3 selected: Alpha · Beta +1 more'
    );
  });
});

describe('buildActiveFilterChips', () => {
  it('collects chips for active dimensions only', () => {
    const filters = {
      ...defaultDocumentFilters(),
      tags: { mode: 'none' },
      contacts: { mode: 'ids', ids: ['c1'] },
    };

    const chips = buildActiveFilterChips(filters, {
      contacts: ['Alice'],
    });

    expect(chips).toHaveLength(2);
    expect(chips.map((chip) => chip.dimension)).toEqual(['contacts', 'tags']);
  });
});

describe('countActiveFilterDimensions', () => {
  it('counts dimensions with active filters', () => {
    const filters = {
      ...defaultDocumentFilters(),
      properties: { mode: 'none' },
      units: { mode: 'any', ids: ['u1'] },
    };

    expect(countActiveFilterDimensions(filters)).toBe(2);
  });
});

describe('hasIncompleteIdFilters', () => {
  it('detects ids mode with empty id lists', () => {
    const filters = {
      ...defaultDocumentFilters(),
      tags: { mode: 'ids', ids: [] },
    };

    expect(hasIncompleteIdFilters(filters)).toBe(true);
    expect(
      hasIncompleteIdFilters({
        ...defaultDocumentFilters(),
        tags: { mode: 'any', ids: [] },
      })
    ).toBe(false);
    expect(hasIncompleteIdFilters(defaultDocumentFilters())).toBe(false);
  });
});

describe('clearDimensionFilter', () => {
  it('resets a single dimension to all mode', () => {
    const filters = {
      ...defaultDocumentFilters(),
      contacts: { mode: 'ids', ids: ['c1'] },
    };

    const cleared = clearDimensionFilter(filters, 'contacts');

    expect(cleared.contacts).toEqual({ mode: 'all' });
    expect(cleared.properties).toEqual(filters.properties);
  });
});
