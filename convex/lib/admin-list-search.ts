import { z } from 'zod';

import { matchesQuery, paginateOptions } from './relation-option-search';

export const adminListSearchInput = z.object({
  query: z.string().trim().max(100).optional(),
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(50),
});

export const adminListSearchMeta = z.object({
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
  matchCount: z.number(),
  matchCountCapped: z.boolean(),
});

export function adminListSearchOutput<T extends z.ZodType>(itemSchema: T) {
  return adminListSearchMeta.extend({
    items: z.array(itemSchema),
  });
}

export const adminEntityCountOutput = z.object({
  totalCount: z.number(),
});

const DEFAULT_SCAN_LIMIT = 240;
const SEARCH_SCAN_LIMIT = 500;

export function searchAdminList<T extends { id: string }>(
  rows: T[],
  query: string | undefined,
  cursor: string | undefined,
  limit: number,
  getSearchText: (row: T) => string
) {
  const scanLimit = query ? SEARCH_SCAN_LIMIT : DEFAULT_SCAN_LIMIT;
  const scanned = rows.slice(0, scanLimit);
  const matched = scanned.filter((row) =>
    matchesQuery(getSearchText(row), query)
  );
  const { page, nextCursor, hasMore } = paginateOptions(matched, cursor, limit);
  const matchCountCapped =
    Boolean(query) &&
    scanned.length === scanLimit &&
    matched.length >= scanLimit;

  return {
    items: page,
    nextCursor,
    hasMore,
    matchCount: matched.length,
    matchCountCapped,
  };
}
