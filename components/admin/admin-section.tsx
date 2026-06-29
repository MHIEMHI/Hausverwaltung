'use client';

import type { ReactNode } from 'react';

import { AdminTableSearch } from '@/components/admin/admin-table-search';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';

type AdminSectionProps = {
  title: string;
  description: string;
  count?: number;
  filteredCount?: number | string;
  searchId: string;
  searchPlaceholder?: string;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  form: ReactNode;
  children: ReactNode;
  emptyHint?: ReactNode;
  hasMore?: boolean;
  onLoadMore?: () => void;
  isLoadingMore?: boolean;
  isLoading?: boolean;
};

export function AdminSection({
  title,
  description,
  count,
  filteredCount,
  searchId,
  searchPlaceholder,
  searchQuery,
  onSearchQueryChange,
  form,
  children,
  emptyHint,
  hasMore = false,
  onLoadMore,
  isLoadingMore = false,
  isLoading = false,
}: AdminSectionProps) {
  const isFiltering = searchQuery.trim().length > 0;
  const countLabel =
    count === undefined
      ? null
      : isFiltering && filteredCount !== undefined
        ? `${typeof filteredCount === 'number' ? filteredCount.toLocaleString() : filteredCount} of ${count.toLocaleString()}`
        : count.toLocaleString();

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-lg">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {countLabel != null ? (
            <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground ring-1 ring-border">
              {countLabel} {count === 1 ? 'record' : 'records'}
            </span>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-6">
        <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
          {form}
        </div>

        {emptyHint ? (
          <p className="text-sm text-muted-foreground">{emptyHint}</p>
        ) : null}

        <Separator />

        <AdminTableSearch
          id={searchId}
          onChange={onSearchQueryChange}
          placeholder={searchPlaceholder ?? 'Search…'}
          value={searchQuery}
        />

        <div className="overflow-hidden rounded-lg border border-border/60">
          {children}
        </div>

        {hasMore ? (
          <div className="flex justify-center">
            <Button
              disabled={isLoading || isLoadingMore}
              onClick={onLoadMore}
              size="sm"
              type="button"
              variant="outline"
            >
              {isLoadingMore ? 'Loading…' : 'Load more'}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
