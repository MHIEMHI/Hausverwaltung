/** TanStack Query cache tuning for relation dropdowns (5 min fresh, 30 min retained). */
export const RELATION_OPTIONS_STALE_TIME_MS = 5 * 60 * 1000;
export const RELATION_OPTIONS_GC_TIME_MS = 30 * 60 * 1000;
export const RELATION_OPTIONS_PAGE_SIZE = 25;
export const RELATION_OPTIONS_SEARCH_DEBOUNCE_MS = 300;

export type RelationOptionKind = 'contacts' | 'properties' | 'units' | 'tags';

export function relationOptionsQueryKey(
  orgId: string | null | undefined,
  kind: RelationOptionKind,
  search: string,
  propertyIds: string[] = [],
  requirePropertyIds = false
) {
  return [
    'relation-options',
    orgId,
    kind,
    search,
    [...propertyIds].sort().join(','),
    requirePropertyIds,
  ] as const;
}

export function relationOptionsResolveKey(
  orgId: string | null | undefined,
  kind: RelationOptionKind,
  ids: string[]
) {
  return [
    'relation-options-resolve',
    orgId,
    kind,
    [...ids].sort().join(','),
  ] as const;
}
