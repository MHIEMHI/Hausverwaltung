'use client';

import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';

import type { RelationOption } from '@/components/documents/searchable-multi-select';
import { useCRPCClient } from '@/lib/convex/crpc';
import {
  filterRelationCatalogItems,
  loadOrgRelationCatalog,
  orgRelationCatalogKey,
} from '@/lib/relation-catalog';
import {
  findCachedRelationOptions,
  fetchRelationOptionsPage,
  getCachedDefaultRelationOptions,
  getCachedRelationOptionsQuery,
} from '@/lib/relation-options-cache';
import {
  RELATION_OPTIONS_GC_TIME_MS,
  RELATION_OPTIONS_PAGE_SIZE,
  RELATION_OPTIONS_SEARCH_DEBOUNCE_MS,
  RELATION_OPTIONS_STALE_TIME_MS,
  relationOptionsQueryKey,
  relationOptionsResolveKey,
  type RelationOptionKind,
} from '@/lib/relation-options-query';
import { useDebouncedValue } from '@/lib/use-debounced-value';
import type { UnitRelationOption } from '@/lib/document-relation-rules';

type UseRelationOptionSourceArgs = {
  kind: RelationOptionKind;
  orgId: string | null | undefined;
  open: boolean;
  search: string;
  selectedIds: string[];
  propertyIds?: string[];
  requirePropertyIds?: boolean;
};

function mergeOptions(
  pages: Array<{ items: RelationOption[] }> | undefined,
  resolved: RelationOption[]
) {
  const map = new Map<string, RelationOption>();
  for (const item of resolved) {
    map.set(item.id, item);
  }
  for (const page of pages ?? []) {
    for (const item of page.items) {
      map.set(item.id, item);
    }
  }
  return map;
}

function filterUnitOptionsByProperties(
  options: RelationOption[],
  propertyIds: string[],
  requirePropertyIds: boolean
) {
  if (!requirePropertyIds || propertyIds.length === 0) {
    return options;
  }

  const allowedProperties = new Set(propertyIds);
  return options.filter(
    (option) =>
      option.propertyId != null && allowedProperties.has(option.propertyId)
  );
}

export function useRelationOptionSource({
  kind,
  orgId,
  open,
  search,
  selectedIds,
  propertyIds = [],
  requirePropertyIds = false,
}: UseRelationOptionSourceArgs) {
  const crpcClient = useCRPCClient();
  const queryClient = useQueryClient();
  const debouncedSearch = useDebouncedValue(
    search,
    RELATION_OPTIONS_SEARCH_DEBOUNCE_MS
  );
  const normalizedSearch = debouncedSearch.trim();
  const isSearchPending = search.trim() !== debouncedSearch.trim();
  const unitsEnabled =
    kind !== 'units' || !requirePropertyIds || propertyIds.length > 0;
  const propertyIdsKey = propertyIds.join(',');

  const catalogQuery = useQuery({
    queryKey: orgRelationCatalogKey(orgId, kind),
    queryFn: () => loadOrgRelationCatalog(crpcClient, kind),
    enabled: Boolean(orgId),
    staleTime: RELATION_OPTIONS_STALE_TIME_MS,
    gcTime: RELATION_OPTIONS_GC_TIME_MS,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const catalogComplete = catalogQuery.data?.complete ?? false;

  const [catalogVisibleCount, setCatalogVisibleCount] = useState(
    RELATION_OPTIONS_PAGE_SIZE
  );

  useEffect(() => {
    setCatalogVisibleCount(RELATION_OPTIONS_PAGE_SIZE);
  }, [normalizedSearch, propertyIdsKey, requirePropertyIds]);

  const catalogFiltered = useMemo(() => {
    if (!catalogComplete || !catalogQuery.data) {
      return null;
    }

    return filterRelationCatalogItems(
      catalogQuery.data.items,
      normalizedSearch,
      kind,
      propertyIds,
      requirePropertyIds
    );
  }, [
    catalogComplete,
    catalogQuery.data,
    kind,
    normalizedSearch,
    propertyIds,
    requirePropertyIds,
  ]);

  const searchQuery = useInfiniteQuery({
    queryKey: relationOptionsQueryKey(
      orgId,
      kind,
      normalizedSearch,
      propertyIds,
      requirePropertyIds
    ),
    queryFn: ({ pageParam }) =>
      fetchRelationOptionsPage(crpcClient, kind, {
        search: normalizedSearch,
        cursor: pageParam as string | null,
        propertyIds,
        requirePropertyIds,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextCursor : undefined,
    enabled: Boolean(orgId) && unitsEnabled && open && !catalogComplete,
    placeholderData: () =>
      getCachedRelationOptionsQuery(
        queryClient,
        orgId,
        kind,
        normalizedSearch,
        propertyIds,
        requirePropertyIds
      ) ??
      (normalizedSearch !== ''
        ? getCachedRelationOptionsQuery(
            queryClient,
            orgId,
            kind,
            '',
            propertyIds,
            requirePropertyIds
          )
        : undefined),
    staleTime: RELATION_OPTIONS_STALE_TIME_MS,
    gcTime: RELATION_OPTIONS_GC_TIME_MS,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const cachedBrowseOptions = useMemo(
    () =>
      normalizedSearch === ''
        ? getCachedDefaultRelationOptions(
            queryClient,
            orgId,
            kind,
            propertyIds,
            requirePropertyIds
          )
        : [],
    [queryClient, orgId, kind, normalizedSearch, propertyIds, requirePropertyIds]
  );

  const cachedSelectedOptions = useMemo(
    () => findCachedRelationOptions(queryClient, orgId, kind, selectedIds),
    [queryClient, orgId, kind, selectedIds]
  );

  const loadedIds = useMemo(() => {
    const ids = new Set<string>();
    if (catalogFiltered) {
      for (const item of catalogFiltered.slice(0, catalogVisibleCount)) {
        ids.add(item.id);
      }
    } else {
      for (const page of searchQuery.data?.pages ?? []) {
        for (const item of page.items) {
          ids.add(item.id);
        }
      }
    }
    for (const item of cachedSelectedOptions) {
      ids.add(item.id);
    }
    return ids;
  }, [
    cachedSelectedOptions,
    catalogFiltered,
    catalogVisibleCount,
    searchQuery.data?.pages,
  ]);

  const missingSelectedIds = useMemo(
    () => selectedIds.filter((id) => !loadedIds.has(id)),
    [loadedIds, selectedIds]
  );

  const resolveQuery = useQuery({
    queryKey: relationOptionsResolveKey(orgId, kind, missingSelectedIds),
    queryFn: () =>
      crpcClient[kind].resolveOptions.query({ ids: missingSelectedIds }),
    enabled: Boolean(orgId) && missingSelectedIds.length > 0,
    staleTime: RELATION_OPTIONS_STALE_TIME_MS,
    gcTime: RELATION_OPTIONS_GC_TIME_MS,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const options = useMemo(() => {
    const browseItems = catalogFiltered
      ? catalogFiltered.slice(0, catalogVisibleCount)
      : undefined;

    const map = mergeOptions(
      browseItems ? [{ items: browseItems }] : searchQuery.data?.pages,
      [...cachedBrowseOptions, ...cachedSelectedOptions, ...(resolveQuery.data ?? [])]
    );
    const merged = [...map.values()].sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
    );

    if (kind !== 'units') {
      return merged;
    }

    return filterUnitOptionsByProperties(
      merged,
      propertyIds,
      requirePropertyIds
    );
  }, [
    cachedBrowseOptions,
    cachedSelectedOptions,
    catalogFiltered,
    catalogVisibleCount,
    kind,
    propertyIds,
    requirePropertyIds,
    resolveQuery.data,
    searchQuery.data?.pages,
  ]);

  const unitOptions = useMemo((): UnitRelationOption[] => {
    if (kind !== 'units') return [];
    return options.flatMap((option) =>
      option.propertyId
        ? [{ id: option.id, label: option.label, propertyId: option.propertyId }]
        : []
    );
  }, [kind, options]);

  const catalogHasMore =
    catalogFiltered != null && catalogVisibleCount < catalogFiltered.length;

  const isLoading =
    ((catalogQuery.isLoading && !catalogQuery.data) ||
      (searchQuery.isLoading && !catalogComplete) ||
      isSearchPending) &&
    options.length === 0;

  return {
    options,
    unitOptions,
    isLoading,
    isFetching:
      catalogQuery.isFetching ||
      searchQuery.isFetching ||
      isSearchPending ||
      resolveQuery.isFetching,
    isSearchPending,
    hasMore: catalogFiltered ? catalogHasMore : (searchQuery.hasNextPage ?? false),
    loadMore: () => {
      if (catalogFiltered) {
        if (catalogHasMore) {
          setCatalogVisibleCount(
            (current) => current + RELATION_OPTIONS_PAGE_SIZE
          );
        }
        return;
      }

      if (searchQuery.hasNextPage && !searchQuery.isFetchingNextPage) {
        void searchQuery.fetchNextPage();
      }
    },
    isFetchingMore: catalogFiltered ? false : searchQuery.isFetchingNextPage,
    isResolving: resolveQuery.isFetching,
  };
}
