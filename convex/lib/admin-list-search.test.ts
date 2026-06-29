import { describe, expect, it } from 'bun:test';

import { searchAdminList } from './admin-list-search';

type AdminRow = {
  id: string;
  name: string;
  email: string;
};

const rows: AdminRow[] = [
  { id: '1', name: 'Alice Admin', email: 'alice@example.com' },
  { id: '2', name: 'Bob Builder', email: 'bob@example.com' },
  { id: '3', name: 'Carol Clerk', email: 'carol@example.com' },
];

describe('searchAdminList', () => {
  it('returns all rows when query is empty', () => {
    const result = searchAdminList(
      rows,
      undefined,
      undefined,
      10,
      (row) => `${row.name} ${row.email}`
    );

    expect(result.items).toEqual(rows);
    expect(result.matchCount).toBe(3);
    expect(result.matchCountCapped).toBe(false);
  });

  it('searches across configured fields', () => {
    const result = searchAdminList(
      rows,
      'bob@',
      undefined,
      10,
      (row) => `${row.name} ${row.email}`
    );

    expect(result.items).toEqual([rows[1]]);
    expect(result.matchCount).toBe(1);
  });

  it('paginates search results', () => {
    const result = searchAdminList(
      rows,
      'a',
      undefined,
      1,
      (row) => row.name
    );

    expect(result.items).toEqual([rows[0]]);
    expect(result.hasMore).toBe(true);
    expect(result.nextCursor).toBe('1');
  });

  it('marks matchCountCapped when scan limit is reached', () => {
    const manyRows = Array.from({ length: 500 }, (_, index) => ({
      id: String(index + 1),
      name: `Match ${index + 1}`,
      email: `user${index + 1}@example.com`,
    }));

    const result = searchAdminList(
      manyRows,
      'match',
      undefined,
      10,
      (row) => row.name
    );

    expect(result.matchCount).toBe(500);
    expect(result.matchCountCapped).toBe(true);
  });
});
