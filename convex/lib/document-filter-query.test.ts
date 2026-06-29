import { describe, expect, it } from 'bun:test';

import {
  parseFilterCursor,
  serializeFilterCursor,
  type FilterListCursor,
} from './document-filter-query';

describe('parseFilterCursor / serializeFilterCursor', () => {
  it('returns null for empty input', () => {
    expect(parseFilterCursor(null)).toBeNull();
    expect(parseFilterCursor(undefined)).toBeNull();
    expect(parseFilterCursor('')).toBeNull();
    expect(serializeFilterCursor(null)).toBeNull();
  });

  it('round-trips documents strategy cursors', () => {
    const cursor: FilterListCursor = {
      strategy: 'documents',
      paginationCursor: '1710000000000',
    };

    const serialized = serializeFilterCursor(cursor);
    expect(parseFilterCursor(serialized)).toEqual(cursor);
  });

  it('round-trips junction strategy cursors', () => {
    const cursor: FilterListCursor = {
      strategy: 'junction',
      dimension: 'properties',
      orIndex: 1,
      entityIds: ['p1', 'p2'],
      junctionCursor: '{"uploadedAt":1710000000000,"documentId":"doc_1"}',
      returnedIds: ['doc_1', 'doc_2'],
    };

    const serialized = serializeFilterCursor(cursor);
    expect(parseFilterCursor(serialized)).toEqual(cursor);
  });
});
