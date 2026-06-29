'use client';

import { useQueries } from '@tanstack/react-query';
import type { DocumentFiltersInput } from '@convex/document-filters';

import { useCRPCClient } from '@/lib/convex/crpc';
import { getFilterResolveTargets } from '@/lib/document-filter-resolve';
import {
  RELATION_OPTIONS_GC_TIME_MS,
  RELATION_OPTIONS_STALE_TIME_MS,
  relationOptionsResolveKey,
  type RelationOptionKind,
} from '@/lib/relation-options-query';
import { useWorkspaceOrg } from '@/lib/use-workspace-org';

const DIMENSION_KIND = {
  contacts: 'contacts',
  properties: 'properties',
  units: 'units',
  tags: 'tags',
} as const satisfies Record<
  ReturnType<typeof getFilterResolveTargets>[number]['dimension'],
  RelationOptionKind
>;

export function useFilterResolvedLabels(filters: DocumentFiltersInput) {
  const crpcClient = useCRPCClient();
  const { activeOrganizationId } = useWorkspaceOrg();

  const resolveTargets = getFilterResolveTargets(filters);

  const queries = useQueries({
    queries: resolveTargets.map(({ dimension, ids }) => ({
      queryKey: relationOptionsResolveKey(activeOrganizationId, DIMENSION_KIND[dimension], ids),
      queryFn: () =>
        crpcClient[DIMENSION_KIND[dimension]].resolveOptions.query({ ids }),
      enabled: Boolean(activeOrganizationId) && ids.length > 0,
      staleTime: RELATION_OPTIONS_STALE_TIME_MS,
      gcTime: RELATION_OPTIONS_GC_TIME_MS,
    })),
  });

  const resolvedByDimension: Partial<
    Record<(typeof resolveTargets)[number]['dimension'], string[]>
  > = {};

  resolveTargets.forEach(({ dimension }, index) => {
    const data = queries[index]?.data;
    if (data) {
      resolvedByDimension[dimension] = data.map((item) => item.label);
    }
  });

  const isResolving = queries.some((query) => query.isLoading);

  return { resolvedByDimension, isResolving };
}
