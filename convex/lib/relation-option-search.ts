import { z } from 'zod';

import { matchesSearchText } from '../shared/search-text';

export const relationOptionItem = z.object({
  id: z.string(),
  label: z.string(),
  propertyId: z.string().optional(),
  propertyName: z.string().optional(),
});

export const relationOptionSearchInput = z.object({
  query: z.string().trim().max(100).optional(),
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(50).default(25),
});

export const relationOptionSearchOutput = z.object({
  items: z.array(relationOptionItem),
  nextCursor: z.string().nullable(),
  hasMore: z.boolean(),
});

/** Paginated org catalog fetch (client merges pages at org load). */
export const relationOptionListInput = z.object({
  cursor: z.string().nullable().optional(),
  limit: z.number().int().min(1).max(1000).default(1000),
});

export const relationOptionResolveInput = z.object({
  ids: z.array(z.string()).max(50),
});

export const relationOptionResolveOutput = z.array(relationOptionItem);

const DEFAULT_SCAN_LIMIT = 120;
const SEARCH_SCAN_LIMIT = 240;

export function paginateOptions<T extends { id: string }>(
  items: T[],
  cursor: string | undefined,
  limit: number
): { page: T[]; nextCursor: string | null; hasMore: boolean } {
  const start = cursor
    ? Math.max(0, items.findIndex((item) => item.id === cursor) + 1)
    : 0;
  const slice = items.slice(start, start + limit + 1);
  const hasMore = slice.length > limit;
  const page = hasMore ? slice.slice(0, limit) : slice;
  const nextCursor = hasMore ? (page.at(-1)?.id ?? null) : null;

  return { page, nextCursor, hasMore };
}

export function matchesQuery(label: string, query: string | undefined) {
  return matchesSearchText(label, query);
}

export function scanMatchingOptions<T extends { id: string; label: string }>(
  rows: T[],
  query: string | undefined,
  cursor: string | undefined,
  limit: number
) {
  const scanLimit = query ? SEARCH_SCAN_LIMIT : DEFAULT_SCAN_LIMIT;
  const trimmed = rows.slice(0, scanLimit);
  const matched = trimmed.filter((item) => matchesQuery(item.label, query));

  return paginateOptions(matched, cursor, limit);
}

export async function resolveOptionItems<T extends { id: string; label: string }>(
  ids: string[],
  load: (id: string) => Promise<T | null>
): Promise<T[]> {
  const rows = await Promise.all(ids.map((id) => load(id)));
  const resolved: T[] = [];
  for (const row of rows) {
    if (row != null) {
      resolved.push(row);
    }
  }
  return resolved;
}
