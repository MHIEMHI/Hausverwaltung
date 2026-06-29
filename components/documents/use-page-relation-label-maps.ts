'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import {
  findCachedRelationOptions,
  type RelationLabelOption,
} from '@/lib/relation-options-cache';
import { useCRPCClient } from '@/lib/convex/crpc';
import {
  RELATION_OPTIONS_GC_TIME_MS,
  RELATION_OPTIONS_STALE_TIME_MS,
  relationOptionsResolveKey,
  type RelationOptionKind,
} from '@/lib/relation-options-query';
import { useWorkspaceOrg } from '@/lib/use-workspace-org';

type DocumentRelationSeed = {
  contactIds: string[];
  propertyIds: string[];
  unitIds: string[];
  tagIds: string[];
  contacts: RelationLabelOption[];
  properties: RelationLabelOption[];
  units: RelationLabelOption[];
  tags: RelationLabelOption[];
};

export type PageRelationLabelMaps = Record<
  RelationOptionKind,
  Map<string, RelationLabelOption>
>;

function uniqueIds(ids: string[]) {
  return [...new Set(ids)];
}

function collectSeedLabels(
  docs: DocumentRelationSeed[],
  kind: RelationOptionKind
) {
  const map = new Map<string, RelationLabelOption>();
  for (const doc of docs) {
    for (const item of doc[kind]) {
      map.set(item.id, item);
    }
  }
  return [...map.values()];
}

function useKindLabelMap(
  orgId: string | null | undefined,
  kind: RelationOptionKind,
  ids: string[],
  seed: RelationLabelOption[]
) {
  const queryClient = useQueryClient();
  const crpcClient = useCRPCClient();

  const cached = useMemo(
    () => findCachedRelationOptions(queryClient, orgId, kind, ids),
    [queryClient, orgId, kind, ids]
  );

  const coveredIds = useMemo(() => {
    const next = new Set<string>();
    for (const item of [...cached, ...seed]) {
      next.add(item.id);
    }
    return next;
  }, [cached, seed]);

  const missingIds = useMemo(
    () => ids.filter((id) => !coveredIds.has(id)),
    [coveredIds, ids]
  );

  const resolveQuery = useQuery({
    queryKey: relationOptionsResolveKey(orgId, kind, missingIds),
    queryFn: () => crpcClient[kind].resolveOptions.query({ ids: missingIds }),
    enabled: Boolean(orgId) && missingIds.length > 0,
    staleTime: RELATION_OPTIONS_STALE_TIME_MS,
    gcTime: RELATION_OPTIONS_GC_TIME_MS,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  return useMemo(() => {
    const map = new Map<string, RelationLabelOption>();
    for (const item of [...cached, ...seed, ...(resolveQuery.data ?? [])]) {
      map.set(item.id, {
        id: item.id,
        label: item.label,
        propertyId: 'propertyId' in item ? item.propertyId : undefined,
        propertyName: 'propertyName' in item ? item.propertyName : undefined,
      });
    }
    return map;
  }, [cached, resolveQuery.data, seed]);
}

export function resolveRelationItemsFromMaps(
  ids: string[],
  optionsById: Map<string, RelationLabelOption>,
  fallback: RelationLabelOption[] = []
): RelationLabelOption[] {
  const fallbackById = new Map(fallback.map((item) => [item.id, item]));

  return ids.flatMap((id) => {
    const resolved = optionsById.get(id) ?? fallbackById.get(id);
    return resolved ? [resolved] : [];
  });
}

export function usePageRelationLabelMaps(
  docs: DocumentRelationSeed[]
): PageRelationLabelMaps {
  const { activeOrganizationId } = useWorkspaceOrg();

  const contactIds = useMemo(
    () => uniqueIds(docs.flatMap((doc) => doc.contactIds)),
    [docs]
  );
  const propertyIds = useMemo(
    () => uniqueIds(docs.flatMap((doc) => doc.propertyIds)),
    [docs]
  );
  const unitIds = useMemo(
    () => uniqueIds(docs.flatMap((doc) => doc.unitIds)),
    [docs]
  );
  const tagIds = useMemo(
    () => uniqueIds(docs.flatMap((doc) => doc.tagIds)),
    [docs]
  );

  const contacts = useKindLabelMap(
    activeOrganizationId,
    'contacts',
    contactIds,
    collectSeedLabels(docs, 'contacts')
  );
  const properties = useKindLabelMap(
    activeOrganizationId,
    'properties',
    propertyIds,
    collectSeedLabels(docs, 'properties')
  );
  const units = useKindLabelMap(
    activeOrganizationId,
    'units',
    unitIds,
    collectSeedLabels(docs, 'units')
  );
  const tags = useKindLabelMap(
    activeOrganizationId,
    'tags',
    tagIds,
    collectSeedLabels(docs, 'tags')
  );

  return { contacts, properties, units, tags };
}
