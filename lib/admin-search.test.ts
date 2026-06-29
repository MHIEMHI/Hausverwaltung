import { describe, expect, it } from 'bun:test';

import { matchesAdminSearch } from './admin-search';

describe('matchesAdminSearch', () => {
  it('matches all rows when query is blank', () => {
    expect(matchesAdminSearch('', ['Alice', null])).toBe(true);
    expect(matchesAdminSearch('   ', ['Bob'])).toBe(true);
  });

  it('matches case-insensitive substrings across values', () => {
    expect(matchesAdminSearch('ALICE', ['Alice Admin', 'Bob'])).toBe(true);
    expect(matchesAdminSearch('bob', ['Alice', 'bob@example.com'])).toBe(
      true
    );
  });

  it('returns false when no value matches', () => {
    expect(matchesAdminSearch('zzz', ['Alice', undefined, ''])).toBe(false);
  });
});
