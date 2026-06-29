import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import type { RelationOption } from '@/components/documents/searchable-multi-select';
import type { useCRPCClient } from '@/lib/convex/crpc';
import {
  loadOrgRelationCatalog,
  orgRelationCatalogKey,
  type OrgRelationCatalog,
} from '@/lib/relation-catalog';
import {
  RELATION_OPTIONS_PAGE_SIZE,
  RELATION_OPTIONS_STALE_TIME_MS,
  relationOptionsQueryKey,
  type RelationOptionKind,
} from '@/lib/relation-options-query';

type RelationSearchPage = {
  items: RelationOption[];
  nextCursor: string | null;
  hasMore: boolean;
};

type CrpcClient = ReturnType<typeof useCRPCClient>;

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

export function getOrgRelationCatalog(
  queryClient: QueryClient,
  orgId: string | null | undefined,
  kind: RelationOptionKind
): OrgRelationCatalog | undefined {
  if (!orgId) {
    return undefined;
  }

  return queryClient.getQueryData<OrgRelationCatalog>(
    orgRelationCatalogKey(orgId, kind)
  );
}

export function getCachedRelationOptionsQuery(
  queryClient: QueryClient,
  orgId: string | null | undefined,
  kind: RelationOptionKind,
  search: string,
  propertyIds: string[] = [],
  requirePropertyIds = false
): InfiniteData<RelationSearchPage> | undefined {
  if (!orgId) {
    return undefined;
  }

  return queryClient.getQueryData<InfiniteData<RelationSearchPage>>(
    relationOptionsQueryKey(orgId, kind, search, propertyIds, requirePropertyIds)
  );
}

export function getCachedDefaultRelationOptions(
  queryClient: QueryClient,
  orgId: string | null | undefined,
  kind: RelationOptionKind,
  propertyIds: string[] = [],
  requirePropertyIds = false
): RelationOption[] {
  const catalog = getOrgRelationCatalog(queryClient, orgId, kind);
  if (catalog?.complete) {
    return filterUnitOptionsByProperties(
      catalog.items,
      propertyIds,
      requirePropertyIds
    );
  }

  const data = getCachedRelationOptionsQuery(
    queryClient,
    orgId,
    kind,
    '',
    propertyIds,
    requirePropertyIds
  );

  const items: RelationOption[] = [];
  const seen = new Set<string>();

  for (const page of data?.pages ?? []) {
    for (const item of page.items) {
      if (seen.has(item.id)) {
        continue;
      }
      seen.add(item.id);
      items.push(item);
    }
  }

  return items;
}

export function findCachedRelationOptions(
  queryClient: QueryClient,
  orgId: string | null | undefined,
  kind: RelationOptionKind,
  ids: string[]
): RelationOption[] {
  if (!orgId || ids.length === 0) {
    return [];
  }

  const idSet = new Set(ids);
  const found = new Map<string, RelationOption>();

  const catalog = getOrgRelationCatalog(queryClient, orgId, kind);
  if (catalog) {
    for (const item of catalog.items) {
      if (idSet.has(item.id)) {
        found.set(item.id, item);
      }
    }
  }

  for (const [, data] of queryClient.getQueriesData<
    InfiniteData<RelationSearchPage>
  >({
    queryKey: ['relation-options', orgId, kind],
  })) {
    for (const page of data?.pages ?? []) {
      for (const item of page.items) {
        if (idSet.has(item.id)) {
          found.set(item.id, item);
        }
      }
    }
  }

  for (const [, data] of queryClient.getQueriesData<RelationOption[]>({
    queryKey: ['relation-options-resolve', orgId, kind],
  })) {
    for (const item of data ?? []) {
      if (idSet.has(item.id)) {
        found.set(item.id, item);
      }
    }
  }

  return ids
    .map((id) => found.get(id))
    .filter((item): item is RelationOption => item != null);
}

export type RelationLabelOption = {
  id: string;
  label: string;
  propertyId?: string;
  propertyName?: string;
};

export function resolveRelationItems(
  ids: string[],
  labelById: Map<string, string>,
  fallback: RelationLabelOption[] = []
): RelationLabelOption[] {
  const fallbackById = new Map(fallback.map((item) => [item.id, item]));

  return ids.flatMap((id) => {
    const cached = fallbackById.get(id);
    const label = labelById.get(id) ?? cached?.label;
    return label
      ? [
          {
            id,
            label,
            propertyId: cached?.propertyId,
            propertyName: cached?.propertyName,
          },
        ]
      : [];
  });
}

export async function fetchRelationOptionsPage(
  crpcClient: CrpcClient,
  kind: RelationOptionKind,
  {
    search = '',
    cursor = null,
    propertyIds = [],
    requirePropertyIds = false,
  }: {
    search?: string;
    cursor?: string | null;
    propertyIds?: string[];
    requirePropertyIds?: boolean;
  } = {}
): Promise<RelationSearchPage> {
  const normalizedSearch = search.trim();

  if (kind === 'units') {
    return crpcClient.units.searchOptions.query({
      query: normalizedSearch || undefined,
      cursor: cursor ?? undefined,
      limit: RELATION_OPTIONS_PAGE_SIZE,
      propertyIds,
      requirePropertyIds,
    });
  }

  return crpcClient[kind].searchOptions.query({
    query: normalizedSearch || undefined,
    cursor: cursor ?? undefined,
    limit: RELATION_OPTIONS_PAGE_SIZE,
  });
}

export function prefetchOrgRelationCatalog(
  queryClient: QueryClient,
  crpcClient: CrpcClient,
  orgId: string,
  kind: RelationOptionKind
) {
  void queryClient.prefetchQuery({
    queryKey: orgRelationCatalogKey(orgId, kind),
    queryFn: () => loadOrgRelationCatalog(crpcClient, kind),
    staleTime: RELATION_OPTIONS_STALE_TIME_MS,
  });
}

export function prefetchOrgRelationCatalogs(
  queryClient: QueryClient,
  crpcClient: CrpcClient,
  orgId: string,
  kinds: RelationOptionKind[] = ['contacts', 'properties', 'tags', 'units']
) {
  for (const kind of kinds) {
    prefetchOrgRelationCatalog(queryClient, crpcClient, orgId, kind);
  }
}

/** @deprecated Use prefetchOrgRelationCatalogs — kept for callers that only need browse prefetch. */
export function prefetchDefaultRelationOptions(
  queryClient: QueryClient,
  crpcClient: CrpcClient,
  orgId: string,
  kinds: RelationOptionKind[] = ['contacts', 'properties', 'tags', 'units']
) {
  prefetchOrgRelationCatalogs(queryClient, crpcClient, orgId, kinds);
}

/** @deprecated Units are included in the org catalog prefetch. */
export function prefetchUnitRelationOptions(
  _queryClient: QueryClient,
  _crpcClient: CrpcClient,
  _orgId: string,
  _propertyIds: string[]
) {}
