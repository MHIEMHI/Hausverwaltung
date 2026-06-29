'use client';

import { useQuery, useMutation } from '@tanstack/react-query';
import type { DocumentFiltersInput } from '@convex/document-filters';
import { filtersAreActive } from '@convex/document-filters';
import { FileStack, Loader2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import {
  defaultDocumentFilters,
  DocumentFilterSidebar,
} from '@/components/documents/document-filter-sidebar';
import { ActiveFilterBar } from '@/components/documents/active-filter-bar';
import { DocumentsPagination } from '@/components/documents/documents-pagination';
import { DocumentUploadDialog } from '@/components/documents/document-upload-dialog';
import {
  DocumentRow,
  useInvalidateDocuments,
} from '@/components/documents/document-row';
import { usePageRelationLabelMaps } from '@/components/documents/use-page-relation-label-maps';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useCRPC, useCRPCClient } from '@/lib/convex/crpc';
import {
  countActiveFilterDimensions,
  hasIncompleteIdFilters,
} from '@/lib/document-filter-display';
import { useWorkspaceOrg } from '@/lib/use-workspace-org';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 25;

function DocumentsFilterLoadingOverlay({
  label,
}: {
  label: string;
}) {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="pointer-events-auto absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-background/70 backdrop-blur-[1px]"
    >
      <div className="flex items-center gap-2 rounded-lg border bg-background px-4 py-3 text-sm shadow-sm">
        <Loader2 aria-hidden className="size-4 animate-spin" />
        {label}
      </div>
    </div>
  );
}

export function DocumentsUploadPanel() {
  const crpc = useCRPC();
  const crpcClient = useCRPCClient();
  const invalidateDocuments = useInvalidateDocuments();
  const { activeOrganizationId, isPending: orgLoading } = useWorkspaceOrg();

  const [uploadOpen, setUploadOpen] = useState(false);
  const [filters, setFilters] = useState<DocumentFiltersInput>(
    defaultDocumentFilters()
  );
  const [pageIndex, setPageIndex] = useState(0);
  const scheduledCountRefreshRef = useRef<string | null>(null);

  const queriesEnabled = Boolean(activeOrganizationId) && !orgLoading;
  const incompleteFilters = hasIncompleteIdFilters(filters);
  const filtersActive = filtersAreActive(filters);

  const scheduleCountRefresh = useMutation(
    crpc.documents.scheduleDocumentCountRefresh.mutationOptions()
  );
  const seedDemoLibrary = useMutation(
    crpc.documents.seedDemoLibrary.mutationOptions()
  );

  const countQuery = useQuery({
    queryKey: ['documents', 'count', activeOrganizationId, filters],
    queryFn: () => crpcClient.documents.count.query({ filters }),
    enabled: queriesEnabled && !incompleteFilters,
    staleTime: 60_000,
  });

  const listQuery = useQuery({
    queryKey: [
      'documents',
      'listFiltered',
      activeOrganizationId,
      filters,
      PAGE_SIZE,
      pageIndex,
    ],
    queryFn: () =>
      crpcClient.documents.listFiltered.query({
        filters,
        limit: PAGE_SIZE,
        pageIndex,
      }),
    enabled: queriesEnabled && !incompleteFilters,
  });

  useEffect(() => {
    setPageIndex(0);
  }, [filters, activeOrganizationId]);

  useEffect(() => {
    scheduledCountRefreshRef.current = null;
  }, [activeOrganizationId]);

  useEffect(() => {
    if (
      !activeOrganizationId ||
      filtersActive ||
      countQuery.data?.countCapped !== true ||
      scheduledCountRefreshRef.current === activeOrganizationId
    ) {
      return;
    }

    scheduledCountRefreshRef.current = activeOrganizationId;
    void scheduleCountRefresh.mutateAsync(undefined).catch(() => {
      scheduledCountRefreshRef.current = null;
    });
  }, [
    activeOrganizationId,
    countQuery.data?.countCapped,
    filtersActive,
    scheduleCountRefresh,
  ]);

  const items = listQuery.data?.items ?? [];
  const relationLabelMaps = usePageRelationLabelMaps(items);
  const activeFilterCount = countActiveFilterDimensions(filters);
  const totalCount = countQuery.data?.totalCount ?? 0;
  const countCapped = countQuery.data?.countCapped ?? false;
  const totalPages =
    totalCount > 0 ? Math.max(1, Math.ceil(totalCount / PAGE_SIZE)) : null;
  const hasNextPageFromApi = listQuery.data?.hasMore ?? false;
  const hasPreviousPage = pageIndex > 0;
  const hasNextPage =
    totalPages != null ? pageIndex + 1 < totalPages : hasNextPageFromApi;
  const isSeedingLibrary = seedDemoLibrary.isPending;
  const isServerBusy =
    queriesEnabled &&
    !incompleteFilters &&
    (listQuery.isFetching || isSeedingLibrary) &&
    (listQuery.isLoading || filtersActive || isSeedingLibrary);
  const isFrozen = orgLoading || isServerBusy;
  const loadingLabel = orgLoading
    ? 'Loading workspace…'
    : isSeedingLibrary
      ? 'Loading sample documents…'
      : filtersActive
        ? 'Applying filters…'
        : 'Loading documents…';

  function canGoToPage(index: number) {
    if (index < 0) {
      return false;
    }

    if (totalPages != null) {
      return index < totalPages;
    }

    if (index === 0) {
      return true;
    }

    if (index === pageIndex + 1 && hasNextPageFromApi) {
      return true;
    }

    return false;
  }

  function goToPage(index: number) {
    if (!canGoToPage(index)) {
      return;
    }

    setPageIndex(index);
  }

  const paginationProps = {
    canGoToPage,
    disabled: isFrozen,
    hasNextPage,
    hasPreviousPage,
    itemCount: items.length,
    onPageChange: goToPage,
    pageIndex,
    pageSize: PAGE_SIZE,
    totalCount: countQuery.data ? totalCount : null,
    totalPages,
  };

  const showPagination =
    items.length > 0 || hasPreviousPage || hasNextPage;

  async function refreshList() {
    setPageIndex(0);
    await invalidateDocuments();
    await Promise.all([listQuery.refetch(), countQuery.refetch()]);
  }

  async function handleLoadSampleDocuments() {
    await seedDemoLibrary.mutateAsync(undefined);
    await refreshList();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 rounded-xl bg-muted/40 px-4 py-3 ring-1 ring-border/60">
            <div className="flex size-9 items-center justify-center rounded-lg bg-background ring-1 ring-border/60">
              <FileStack aria-hidden className="size-4 text-muted-foreground" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {filtersActive ? 'Matching documents' : 'Total documents'}
              </p>
              <p className="text-2xl font-semibold tabular-nums leading-none">
                {isServerBusy && countQuery.data == null
                  ? '—'
                  : countCapped
                    ? `${totalCount.toLocaleString()}+`
                    : totalCount.toLocaleString()}
              </p>
            </div>
          </div>

          {filtersActive ? (
            <p className="text-sm text-muted-foreground">
              {activeFilterCount} active filter dimension
              {activeFilterCount === 1 ? '' : 's'} · server-side filtering
            </p>
          ) : null}
        </div>

        <Button onClick={() => setUploadOpen(true)} type="button">
          <Upload aria-hidden className="size-4" />
          Upload document
        </Button>
      </div>

      <DocumentUploadDialog
        onOpenChange={setUploadOpen}
        onUploaded={refreshList}
        open={uploadOpen}
      />

      <ActiveFilterBar
        disabled={orgLoading}
        filters={filters}
        onChange={setFilters}
      />

      <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <Card className="h-fit overflow-visible">
          <CardHeader className="border-b bg-muted/30 px-3 py-3">
            <CardTitle className="text-sm">Filters</CardTitle>
          </CardHeader>
          <CardContent className="px-3 py-3">
            <DocumentFilterSidebar
              disabled={orgLoading}
              onChange={setFilters}
              value={filters}
            />
          </CardContent>
        </Card>

        <Card
          aria-busy={isFrozen}
          className={cn('relative', isFrozen && 'pointer-events-none')}
        >
          {isFrozen ? (
            <DocumentsFilterLoadingOverlay label={loadingLabel} />
          ) : null}
          <CardHeader className="border-b bg-muted/30">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="text-lg">Library</CardTitle>
                <CardDescription>
                  {filtersActive
                    ? 'Filtered and paginated on the server.'
                    : 'All documents sorted by upload date.'}
                </CardDescription>
              </div>
              {totalPages != null && totalCount > 0 ? (
                <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground ring-1 ring-border">
                  Page {(pageIndex + 1).toLocaleString()} of{' '}
                  {totalPages.toLocaleString()}
                </span>
              ) : null}
            </div>
          </CardHeader>

          <CardContent className="space-y-4 pt-6">
            {listQuery.error ? (
              <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {listQuery.error instanceof Error
                  ? listQuery.error.message
                  : 'Failed to load documents'}
              </p>
            ) : null}

            {!isFrozen && items.length === 0 && !hasNextPage && !hasPreviousPage ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border/80 bg-muted/20 px-6 py-12 text-center">
                <div className="space-y-1">
                  <p className="font-medium">
                    {incompleteFilters
                      ? 'Finish setting up your filters'
                      : filtersActive
                        ? 'No matching documents'
                        : 'No documents yet'}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {incompleteFilters
                      ? 'Choose specific contacts, properties, units, or tags for Pick filters.'
                      : filtersActive
                        ? 'Try widening your filters or reset them.'
                        : 'Load the demo library or upload your first file to get started.'}
                  </p>
                </div>
                {incompleteFilters || filtersActive ? (
                  <Button
                    onClick={() => setFilters(defaultDocumentFilters())}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Reset filters
                  </Button>
                ) : (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button
                      disabled={isSeedingLibrary}
                      onClick={() => {
                        void handleLoadSampleDocuments();
                      }}
                      size="sm"
                      type="button"
                    >
                      {isSeedingLibrary ? (
                        <Loader2 aria-hidden className="size-4 animate-spin" />
                      ) : null}
                      Load sample documents
                    </Button>
                    <Button
                      onClick={() => setUploadOpen(true)}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      <Upload aria-hidden className="size-4" />
                      Upload document
                    </Button>
                  </div>
                )}
              </div>
            ) : null}

            {showPagination ? (
              <DocumentsPagination placement="top" {...paginationProps} />
            ) : null}

            <div className="grid gap-3">
              {items.map((doc) => (
                <DocumentRow
                  doc={doc}
                  key={doc.id}
                  onDeleted={refreshList}
                  onUpdated={refreshList}
                  relationLabelMaps={relationLabelMaps}
                />
              ))}
            </div>

            {showPagination ? (
              <DocumentsPagination placement="bottom" {...paginationProps} />
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
