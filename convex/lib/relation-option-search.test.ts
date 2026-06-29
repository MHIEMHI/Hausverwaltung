import { describe, expect, it } from 'bun:test';

import {
  matchesQuery,
  paginateOptions,
  resolveOptionItems,
  scanMatchingOptions,
} from './relation-option-search';

const items = [
  { id: '1', label: 'Alpha Tower' },
  { id: '2', label: 'Beta House' },
  { id: '3', label: 'Gamma Plaza' },
  { id: '4', label: 'Delta Court' },
];

describe('matchesQuery', () => {
  it('matches all rows when query is empty', () => {
    expect(matchesQuery('Anything', undefined)).toBe(true);
    expect(matchesQuery('Anything', '')).toBe(true);
    expect(matchesQuery('Anything', '   ')).toBe(true);
  });

  it('matches case-insensitively on substring', () => {
    expect(matchesQuery('Alpha Tower', 'tower')).toBe(true);
    expect(matchesQuery('Alpha Tower', 'TOWER')).toBe(true);
    expect(matchesQuery('Alpha Tower', 'OMEG')).toBe(false);
  });
});

describe('paginateOptions', () => {
  it('returns the first page', () => {
    const result = paginateOptions(items, undefined, 2);

    expect(result.page.map((item) => item.id)).toEqual(['1', '2']);
    expect(result.hasMore).toBe(true);
    expect(result.nextCursor).toBe('2');
  });

  it('continues from cursor', () => {
    const result = paginateOptions(items, '2', 2);

    expect(result.page.map((item) => item.id)).toEqual(['3', '4']);
    expect(result.hasMore).toBe(false);
    expect(result.nextCursor).toBeNull();
  });
});

describe('scanMatchingOptions', () => {
  it('filters by query before paginating', () => {
    const result = scanMatchingOptions(items, 'a', undefined, 10);

    expect(result.page.map((item) => item.id)).toEqual(['1', '2', '3', '4']);
    expect(result.hasMore).toBe(false);
  });

  it('paginates filtered results', () => {
    const result = scanMatchingOptions(items, 'a', undefined, 2);

    expect(result.page.map((item) => item.id)).toEqual(['1', '2']);
    expect(result.hasMore).toBe(true);
    expect(result.nextCursor).toBe('2');
  });
});

describe('resolveOptionItems', () => {
  it('loads and drops missing ids', async () => {
    const load = async (id: string) =>
      id === 'missing' ? null : items.find((item) => item.id === id) ?? null;

    const resolved = await resolveOptionItems(['2', 'missing', '1'], load);

    expect(resolved.map((item) => item.id)).toEqual(['2', '1']);
  });
});
