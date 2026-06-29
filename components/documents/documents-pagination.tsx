'use client';

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function getVisiblePages(currentPage: number, totalPages: number) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set<number>([1, totalPages, currentPage]);

  for (const offset of [-2, -1, 1, 2]) {
    const page = currentPage + offset;
    if (page > 1 && page < totalPages) {
      pages.add(page);
    }
  }

  return [...pages].sort((left, right) => left - right);
}

type DocumentsPaginationProps = {
  pageIndex: number;
  pageSize: number;
  itemCount: number;
  totalCount: number | null;
  totalPages: number | null;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  canGoToPage?: (pageIndex: number) => boolean;
  onPageChange: (pageIndex: number) => void;
  disabled?: boolean;
  placement?: 'top' | 'bottom';
};

export function DocumentsPagination({
  pageIndex,
  pageSize,
  itemCount,
  totalCount,
  totalPages,
  hasNextPage,
  hasPreviousPage,
  canGoToPage,
  onPageChange,
  disabled = false,
  placement = 'bottom',
}: DocumentsPaginationProps) {
  const currentPage = pageIndex + 1;
  const rangeStart = itemCount === 0 ? 0 : pageIndex * pageSize + 1;
  const rangeEnd = pageIndex * pageSize + itemCount;
  const showJumpControls = totalPages != null && totalPages > 1;

  const summary =
    totalCount != null
      ? itemCount === 0
        ? `0 of ${totalCount.toLocaleString()} documents`
        : `Showing ${rangeStart.toLocaleString()}–${rangeEnd.toLocaleString()} of ${totalCount.toLocaleString()}`
      : itemCount === 0
        ? 'No documents on this page'
        : `Page ${currentPage.toLocaleString()} · ${itemCount.toLocaleString()} on this page`;

  if (itemCount === 0 && !hasPreviousPage && !hasNextPage) {
    return null;
  }

  const visiblePages =
    totalPages != null && totalPages > 0
      ? getVisiblePages(currentPage, totalPages)
      : [currentPage];

  function pageIsReachable(targetIndex: number) {
    if (canGoToPage) {
      return canGoToPage(targetIndex);
    }
    if (totalPages != null) {
      return targetIndex >= 0 && targetIndex < totalPages;
    }
    return targetIndex === pageIndex;
  }

  return (
    <nav
      aria-label="Document list pagination"
      className={cn(
        'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between',
        placement === 'top'
          ? 'border-b border-border/80 pb-4'
          : 'border-t border-border/80 pt-4'
      )}
    >
      <p className="text-sm text-muted-foreground">{summary}</p>

      <div className="flex flex-wrap items-center gap-1">
        {showJumpControls ? (
          <Button
            aria-label="First page"
            disabled={disabled || !hasPreviousPage}
            onClick={() => onPageChange(0)}
            size="sm"
            type="button"
            variant="outline"
          >
            <ChevronsLeft aria-hidden className="size-4" />
          </Button>
        ) : null}

        <Button
          disabled={disabled || !hasPreviousPage}
          onClick={() => onPageChange(pageIndex - 1)}
          size="sm"
          type="button"
          variant="outline"
        >
          <ChevronLeft aria-hidden className="size-4" />
          Previous
        </Button>

        <div className="flex items-center gap-1 px-1">
          {visiblePages.map((page, index) => {
            const previousPage = visiblePages[index - 1];
            const showEllipsis =
              previousPage != null && page - previousPage > 1;
            const targetIndex = page - 1;

            return (
              <span className="flex items-center gap-1" key={page}>
                {showEllipsis ? (
                  <span className="px-1 text-sm text-muted-foreground">…</span>
                ) : null}
                <Button
                  aria-current={page === currentPage ? 'page' : undefined}
                  aria-label={`Page ${page}`}
                  className={cn(
                    'min-w-8 px-2',
                    page === currentPage && 'pointer-events-none'
                  )}
                  disabled={
                    disabled ||
                    page === currentPage ||
                    !pageIsReachable(targetIndex)
                  }
                  onClick={() => onPageChange(targetIndex)}
                  size="sm"
                  type="button"
                  variant={page === currentPage ? 'default' : 'outline'}
                >
                  {page}
                </Button>
              </span>
            );
          })}
        </div>

        <Button
          disabled={disabled || !hasNextPage}
          onClick={() => onPageChange(pageIndex + 1)}
          size="sm"
          type="button"
          variant="outline"
        >
          Next
          <ChevronRight aria-hidden className="size-4" />
        </Button>

        {showJumpControls ? (
          <Button
            aria-label="Last page"
            disabled={disabled || !hasNextPage}
            onClick={() => onPageChange(totalPages - 1)}
            size="sm"
            type="button"
            variant="outline"
          >
            <ChevronsRight aria-hidden className="size-4" />
          </Button>
        ) : null}
      </div>
    </nav>
  );
}
