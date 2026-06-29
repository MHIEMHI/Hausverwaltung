'use client';

import type {
  DimensionFilterInput,
  DocumentFiltersInput,
  FilterDimension,
} from '@convex/document-filters';
import { defaultDocumentFilters, dimensionSelectedIds, filterSelectionIncomplete } from '@convex/document-filters';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { AsyncRelationMultiSelect } from '@/components/documents/async-relation-multi-select';
import { Button } from '@/components/ui/button';
import {
  DIMENSION_LABELS,
  dimensionFilterModeLabels,
  isDimensionFilterActive,
} from '@/lib/document-filter-display';
import type { UnitRelationOption } from '@/lib/document-relation-rules';
import {
  applyDimensionFilterMode,
  areUnitsFilterDisabled,
  filterShowsPicker,
  isUnitsPickerBlocked,
  propertyFilterIdsForUnits,
  syncUnitsFilterWithProperties,
  updateDimensionFilter,
  type FilterUiMode,
} from '@/lib/document-filter-ui';
import { findCachedRelationOptions } from '@/lib/relation-options-cache';
import type { RelationOptionKind } from '@/lib/relation-options-query';
import { useWorkspaceOrg } from '@/lib/use-workspace-org';
import { cn } from '@/lib/utils';

const DIMENSION_KIND: Record<FilterDimension, RelationOptionKind> = {
  contacts: 'contacts',
  properties: 'properties',
  units: 'units',
  tags: 'tags',
};

const FILTER_ROWS: FilterDimension[] = [
  'contacts',
  'tags',
  'properties',
  'units',
];

type DocumentFilterSidebarProps = {
  value: DocumentFiltersInput;
  onChange: (value: DocumentFiltersInput) => void;
  disabled?: boolean;
};

type FilterCommit = (
  next: DocumentFiltersInput,
  sourceDimension?: FilterDimension
) => void;

function uiModeFromFilter(filter: DimensionFilterInput): FilterUiMode | null {
  if (filter.mode === 'all') return 'all';
  if (filter.mode === 'none') return 'none';
  if (filter.mode === 'any') return 'any';
  if (filter.mode === 'ids') return 'ids';
  return null;
}

function DimensionFilterRow({
  dimension,
  filter,
  disabled,
  onChange,
  value,
  propertyIds,
  unitsDisabled = false,
  unitsBlocked = false,
}: {
  dimension: FilterDimension;
  filter: DimensionFilterInput;
  disabled: boolean;
  onChange: FilterCommit;
  value: DocumentFiltersInput;
  propertyIds?: string[];
  unitsDisabled?: boolean;
  unitsBlocked?: boolean;
}) {
  const labels = dimensionFilterModeLabels(dimension);
  const uiMode = uiModeFromFilter(filter);
  const isActive = isDimensionFilterActive(filter);
  const isIncomplete = filterSelectionIncomplete(filter);
  const rowDisabled = disabled || unitsDisabled || unitsBlocked;
  const showPicker =
    !unitsDisabled && !unitsBlocked && filterShowsPicker(filter);
  const selectedIds = dimensionSelectedIds(filter);
  const narrowUnitsByProperty =
    dimension === 'units' && (propertyIds?.length ?? 0) > 0;
  const selectionHint =
    unitsDisabled
      ? null
      : filter.mode === 'any'
      ? labels.anyHint
      : filter.mode === 'ids'
        ? labels.pickHint
        : null;
  const modeOptions: Array<{ value: FilterUiMode; label: string }> = [
    { value: 'all', label: labels.all },
    { value: 'none', label: labels.none },
    { value: 'any', label: labels.any },
    { value: 'ids', label: labels.ids },
  ];

  function setMode(nextMode: FilterUiMode) {
    onChange(
      applyDimensionFilterMode(value, dimension, nextMode, filter),
      dimension
    );
  }

  return (
    <div
      className={cn(
        'space-y-1.5 py-2',
        isActive && 'rounded-md bg-primary/5 px-1.5 -mx-1.5',
        isIncomplete && 'rounded-md bg-amber-500/5 px-1.5 -mx-1.5',
        unitsDisabled && 'opacity-60'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="shrink-0 text-xs font-medium">
          {DIMENSION_LABELS[dimension]}
        </span>
        <div
          className="flex min-w-0 flex-1 justify-end gap-0.5 rounded-md bg-muted/50 p-0.5"
          role="radiogroup"
        >
          {modeOptions.map((option) => {
            const selected = uiMode === option.value;
            return (
              <button
                aria-checked={selected}
                aria-label={`${DIMENSION_LABELS[dimension]}: ${option.label}`}
                className={cn(
                  'min-w-0 rounded px-1.5 py-0.5 text-[10px] font-medium leading-tight transition-colors',
                  selected
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
                disabled={rowDisabled}
                key={option.value}
                onClick={() => setMode(option.value)}
                role="radio"
                type="button"
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {unitsDisabled ? (
        <p className="text-[10px] leading-snug text-muted-foreground">
          Unavailable while filtering for documents with no linked properties.
        </p>
      ) : unitsBlocked ? (
        <p className="text-[10px] leading-snug text-muted-foreground">
          Select one or more properties above before choosing units.
        </p>
      ) : null}

      {showPicker ? (
        <div className="space-y-1">
          {narrowUnitsByProperty ? (
            <p className="text-[10px] leading-snug text-muted-foreground">
              Showing units from the selected properties only.
            </p>
          ) : null}
          {selectionHint ? (
            <p className="text-[10px] leading-snug text-muted-foreground">
              {selectionHint}
            </p>
          ) : null}
          <AsyncRelationMultiSelect
            disabled={rowDisabled}
            emptyMessage={
              narrowUnitsByProperty
                ? 'No units for the selected properties'
                : `No ${DIMENSION_LABELS[dimension].toLowerCase()}`
            }
            kind={DIMENSION_KIND[dimension]}
            label={isIncomplete ? 'Choose items' : labels.pickerLabel}
            onChange={(ids) =>
              onChange(
                updateDimensionFilter(value, dimension, {
                  mode: filter.mode === 'ids' ? 'ids' : 'any',
                  ids,
                }),
                dimension
              )
            }
            placeholder={
              narrowUnitsByProperty
                ? 'Search units for selected properties…'
                : labels.pickerPlaceholder
            }
            propertyIds={propertyIds}
            requirePropertyIds={narrowUnitsByProperty}
            selectedIds={selectedIds}
          />
        </div>
      ) : null}
    </div>
  );
}

export function DocumentFilterSidebar({
  value,
  onChange,
  disabled = false,
}: DocumentFilterSidebarProps) {
  const queryClient = useQueryClient();
  const { activeOrganizationId } = useWorkspaceOrg();
  const unitPropertyIds = propertyFilterIdsForUnits(value);
  const unitsDisabled = areUnitsFilterDisabled(value);
  const unitsBlocked = isUnitsPickerBlocked(value);

  const unitRefs = useMemo((): UnitRelationOption[] => {
    const unitIds = dimensionSelectedIds(value.units);
    return findCachedRelationOptions(
      queryClient,
      activeOrganizationId,
      'units',
      unitIds
    ).flatMap((option) =>
      option.propertyId
        ? [{ id: option.id, label: option.label, propertyId: option.propertyId }]
        : []
    );
  }, [activeOrganizationId, queryClient, value.units]);

  function commit(next: DocumentFiltersInput, sourceDimension?: FilterDimension) {
    if (sourceDimension === 'units') {
      onChange(next);
      return;
    }

    onChange(syncUnitsFilterWithProperties(next, unitRefs));
  }

  return (
    <aside className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">Combined with AND</p>
        <Button
          disabled={disabled}
          onClick={() => onChange(defaultDocumentFilters())}
          size="xs"
          type="button"
          variant="ghost"
        >
          Reset
        </Button>
      </div>

      <div className="divide-y divide-border/60 rounded-md border border-border/60 px-2">
        {FILTER_ROWS.map((dimension) => (
          <DimensionFilterRow
            dimension={dimension}
            disabled={disabled}
            filter={value[dimension]}
            key={dimension}
            onChange={commit}
            propertyIds={
              dimension === 'units' ? unitPropertyIds : undefined
            }
            unitsDisabled={dimension === 'units' && unitsDisabled}
            unitsBlocked={dimension === 'units' && unitsBlocked}
            value={value}
          />
        ))}
      </div>
    </aside>
  );
}

export { defaultDocumentFilters };
