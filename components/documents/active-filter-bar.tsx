'use client';

import { FilterX, X } from 'lucide-react';

import { useFilterResolvedLabels } from '@/components/documents/use-filter-resolved-labels';
import { Button } from '@/components/ui/button';
import type { DocumentFiltersInput, FilterDimension } from '@convex/document-filters';
import { defaultDocumentFilters } from '@convex/document-filters';
import {
  buildActiveFilterChips,
  clearDimensionFilter,
} from '@/lib/document-filter-display';
import { cn } from '@/lib/utils';

type ActiveFilterBarProps = {
  filters: DocumentFiltersInput;
  onChange: (filters: DocumentFiltersInput) => void;
  disabled?: boolean;
  className?: string;
  variant?: 'inline' | 'panel';
};

export function ActiveFilterBar({
  filters,
  onChange,
  disabled = false,
  className,
  variant = 'inline',
}: ActiveFilterBarProps) {
  const { resolvedByDimension, isResolving } = useFilterResolvedLabels(filters);
  const chips = buildActiveFilterChips(filters, resolvedByDimension);

  if (chips.length === 0) {
    return null;
  }

  function clearDimension(dimension: FilterDimension) {
    onChange(clearDimensionFilter(filters, dimension));
  }

  return (
    <div
      className={cn(
        'space-y-2',
        variant === 'panel' &&
          'rounded-lg border border-primary/20 bg-primary/5 p-3',
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs font-medium text-muted-foreground">Active</p>
        {isResolving ? (
          <span className="text-xs text-muted-foreground">…</span>
        ) : null}
        <Button
          className="ml-auto"
          disabled={disabled}
          onClick={() => onChange(defaultDocumentFilters())}
          size="xs"
          type="button"
          variant="ghost"
        >
          <FilterX aria-hidden className="size-3.5" />
          Clear
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {chips.map((chip) => (
          <span
            className={cn(
              'inline-flex max-w-full items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px]',
              chip.incomplete
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
                : 'border-border bg-background'
            )}
            key={chip.dimension}
          >
            <span className="min-w-0 truncate">
              <span className="font-medium">{chip.label}</span>
              {chip.detail ? (
                <span className="text-muted-foreground"> · {chip.detail}</span>
              ) : null}
            </span>
            <button
              aria-label={`Remove ${chip.label} filter`}
              className="shrink-0 rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              disabled={disabled}
              onClick={() => clearDimension(chip.dimension)}
              type="button"
            >
              <X aria-hidden className="size-3" />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}
