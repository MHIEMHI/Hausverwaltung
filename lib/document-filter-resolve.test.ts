import { describe, expect, it } from 'bun:test';

import { defaultDocumentFilters } from '@convex/document-filters';

import { getFilterResolveTargets } from './document-filter-resolve';

describe('getFilterResolveTargets', () => {
  it('returns empty list when no id-based filters are active', () => {
    expect(getFilterResolveTargets(defaultDocumentFilters())).toEqual([]);
    expect(
      getFilterResolveTargets({
        ...defaultDocumentFilters(),
        tags: { mode: 'none' },
      })
    ).toEqual([]);
  });

  it('includes any and ids modes with selected ids', () => {
    const targets = getFilterResolveTargets({
      ...defaultDocumentFilters(),
      contacts: { mode: 'any', ids: ['c1'] },
      properties: { mode: 'ids', ids: ['p1', 'p2'] },
    });

    expect(targets).toEqual([
      { dimension: 'contacts', ids: ['c1'] },
      { dimension: 'properties', ids: ['p1', 'p2'] },
    ]);
  });

  it('skips any/ids modes with empty id lists', () => {
    expect(
      getFilterResolveTargets({
        ...defaultDocumentFilters(),
        units: { mode: 'any', ids: [] },
        tags: { mode: 'ids', ids: [] },
      })
    ).toEqual([]);
  });
});
