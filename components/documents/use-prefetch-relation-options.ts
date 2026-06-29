'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useCRPCClient } from '@/lib/convex/crpc';
import { prefetchOrgRelationCatalogs } from '@/lib/relation-options-cache';
import type { RelationOptionKind } from '@/lib/relation-options-query';

type UsePrefetchRelationOptionsArgs = {
  orgId: string | null | undefined;
  kinds?: RelationOptionKind[];
  /** @deprecated Units are loaded with the org catalog. */
  unitPropertyIds?: string[];
  /** Wait until idle so primary page queries get network first. */
  defer?: boolean;
};

function runWhenIdle(task: () => void, timeoutMs = 4_000) {
  if (typeof requestIdleCallback !== 'undefined') {
    const id = requestIdleCallback(task, { timeout: timeoutMs });
    return () => cancelIdleCallback(id);
  }

  const timeoutId = window.setTimeout(task, 1_500);
  return () => window.clearTimeout(timeoutId);
}

export function usePrefetchRelationOptions({
  orgId,
  kinds = ['contacts', 'properties', 'tags', 'units'],
  defer = true,
}: UsePrefetchRelationOptionsArgs) {
  const queryClient = useQueryClient();
  const crpcClient = useCRPCClient();

  useEffect(() => {
    if (!orgId) {
      return;
    }

    const prefetch = () => {
      prefetchOrgRelationCatalogs(queryClient, crpcClient, orgId, kinds);
    };

    if (!defer) {
      prefetch();
      return;
    }

    return runWhenIdle(prefetch);
  }, [crpcClient, defer, kinds, orgId, queryClient]);
}
