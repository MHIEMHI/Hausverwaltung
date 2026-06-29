import { matchesSearchText } from '@convex/search-text';

import type { RelationOption } from '@/components/documents/searchable-multi-select';
import type { useCRPCClient } from '@/lib/convex/crpc';
import type { RelationOptionKind } from '@/lib/relation-options-query';

export const RELATION_CATALOG_PAGE_SIZE = 1000;

export const RELATION_CATALOG_MAX_ITEMS: Record<RelationOptionKind, number> = {
  contacts: 10_000,
  properties: 500,
  units: 15_000,
  tags: 500,
};

export type OrgRelationCatalog = {
  items: RelationOption[];
  complete: boolean;
  loadedAt: number;
};

type CrpcClient = ReturnType<typeof useCRPCClient>;

type RelationCatalogPage = {
  items: RelationOption[];
  nextCursor: string | null;
  hasMore: boolean;
};

export function orgRelationCatalogKey(
  orgId: string | null | undefined,
  kind: RelationOptionKind
) {
  return ['relation-catalog', orgId, kind] as const;
}

export async function fetchRelationCatalogPage(
  crpcClient: CrpcClient,
  kind: RelationOptionKind,
  cursor: string | null = null
): Promise<RelationCatalogPage> {
  return crpcClient[kind].listOptions.query({
    cursor,
    limit: RELATION_CATALOG_PAGE_SIZE,
  });
}

export async function loadOrgRelationCatalog(
  crpcClient: CrpcClient,
  kind: RelationOptionKind
): Promise<OrgRelationCatalog> {
  const maxItems = RELATION_CATALOG_MAX_ITEMS[kind];
  const items: RelationOption[] = [];
  let cursor: string | null = null;
  let complete = false;

  while (items.length < maxItems) {
    const page = await fetchRelationCatalogPage(crpcClient, kind, cursor);
    const remaining = maxItems - items.length;
    items.push(...page.items.slice(0, remaining));

    if (!page.hasMore || items.length >= maxItems) {
      complete = !page.hasMore;
      break;
    }

    cursor = page.nextCursor;
  }

  return { items, complete, loadedAt: Date.now() };
}

export function filterRelationCatalogItems(
  items: RelationOption[],
  search: string,
  kind: RelationOptionKind,
  propertyIds: string[] = [],
  requirePropertyIds = false
): RelationOption[] {
  let filtered = items.filter(
    (item) =>
      matchesSearchText(item.label, search) ||
      (item.propertyName != null && matchesSearchText(item.propertyName, search))
  );

  if (kind === 'units' && requirePropertyIds && propertyIds.length > 0) {
    const allowedProperties = new Set(propertyIds);
    filtered = filtered.filter(
      (option) =>
        option.propertyId != null && allowedProperties.has(option.propertyId)
    );
  }

  return filtered.sort((a, b) =>
    a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
  );
}
