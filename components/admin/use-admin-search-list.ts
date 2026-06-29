'use client';

import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { useCRPCClient } from '@/lib/convex/crpc';
import { useDebouncedValue } from '@/lib/use-debounced-value';

const ADMIN_SEARCH_DEBOUNCE_MS = 250;
const ADMIN_PAGE_SIZE = 50;

type AdminSearchListConfig<TItem> = {
  entityKey: string;
  search: (
    client: ReturnType<typeof useCRPCClient>,
    args: { query?: string; cursor?: string; limit: number }
  ) => Promise<{
    items: TItem[];
    nextCursor: string | null;
    hasMore: boolean;
    matchCount: number;
    matchCountCapped: boolean;
  }>;
  count: (
    client: ReturnType<typeof useCRPCClient>
  ) => Promise<{ totalCount: number }>;
};

export function useAdminSearchList<TItem>({
  entityKey,
  search,
  count,
}: AdminSearchListConfig<TItem>) {
  const crpcClient = useCRPCClient();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebouncedValue(searchQuery, ADMIN_SEARCH_DEBOUNCE_MS);
  const normalizedSearch = debouncedSearch.trim();
  const isFiltering = normalizedSearch.length > 0;

  const countQuery = useQuery({
    queryKey: [entityKey, 'count'],
    queryFn: () => count(crpcClient),
    staleTime: 30_000,
  });

  const listQuery = useInfiniteQuery({
    queryKey: [entityKey, 'search', normalizedSearch],
    queryFn: ({ pageParam }) =>
      search(crpcClient, {
        query: normalizedSearch || undefined,
        cursor: (pageParam as string | null | undefined) ?? undefined,
        limit: ADMIN_PAGE_SIZE,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextCursor : undefined,
    staleTime: 10_000,
  });

  const items = useMemo(
    () => listQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [listQuery.data?.pages]
  );

  const firstPage = listQuery.data?.pages[0];
  const totalCount = countQuery.data?.totalCount ?? 0;
  const filteredCount = isFiltering
    ? firstPage?.matchCountCapped
      ? `${firstPage.matchCount.toLocaleString()}+`
      : (firstPage?.matchCount ?? items.length)
    : totalCount;

  async function invalidateList() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: [entityKey, 'count'] }),
      queryClient.invalidateQueries({ queryKey: [entityKey, 'search'] }),
    ]);
  }

  return {
    searchQuery,
    setSearchQuery,
    items,
    totalCount,
    filteredCount,
    isFiltering,
    isLoading: listQuery.isLoading || countQuery.isLoading,
    isFetching: listQuery.isFetching,
    hasMore: listQuery.hasNextPage ?? false,
    loadMore: () => {
      if (listQuery.hasNextPage && !listQuery.isFetchingNextPage) {
        void listQuery.fetchNextPage();
      }
    },
    isLoadingMore: listQuery.isFetchingNextPage,
    invalidateList,
  };
}
