import type {
  DimensionFilterInput,
  DocumentFiltersInput,
  FilterDimension,
} from '@convex/document-filters';
import { FILTER_DIMENSIONS, filterSelectionIncomplete } from '@convex/document-filters';
import { syncUnitsFilterWithProperties } from '@/lib/document-filter-ui';

export const DIMENSION_LABELS: Record<FilterDimension, string> = {
  contacts: 'Contacts',
  properties: 'Properties',
  units: 'Units',
  tags: 'Tags',
};

export const MODE_LABELS: Record<DimensionFilterInput['mode'], string> = {
  all: 'No filter',
  any: 'Any linked',
  none: 'No linked',
  ids: 'All of selected',
};

const DIMENSION_SINGULAR: Record<FilterDimension, string> = {
  contacts: 'contact',
  properties: 'property',
  units: 'unit',
  tags: 'tag',
};

export function dimensionSingular(dimension: FilterDimension) {
  return DIMENSION_SINGULAR[dimension];
}

export function dimensionFilterModeLabels(dimension: FilterDimension) {
  const plural = DIMENSION_LABELS[dimension].toLowerCase();

  return {
    all: 'All',
    none: 'None',
    any: 'Any',
    ids: 'Pick',
    pickerLabel: `Choose ${plural}`,
    pickerPlaceholder: `Pick one or more…`,
    anyHint: 'Match documents with at least one link, or pick specific items',
    pickHint: 'Match documents linked to all selected items',
  };
}

export type ActiveFilterChip = {
  dimension: FilterDimension;
  label: string;
  detail?: string;
  incomplete?: boolean;
};

export function isDimensionFilterActive(filter: DimensionFilterInput): boolean {
  if (filter.mode === 'all') return false;
  if (filter.mode === 'none') return true;
  if (filter.mode === 'any') return true;
  if (filter.mode === 'ids') {
    return filter.ids.length > 0;
  }
  return false;
}

export function countActiveFilterDimensions(
  filters: DocumentFiltersInput
): number {
  return FILTER_DIMENSIONS.filter((dimension) =>
    isDimensionFilterActive(filters[dimension])
  ).length;
}

export function dimensionFilterChip(
  dimension: FilterDimension,
  filter: DimensionFilterInput,
  resolvedLabels: string[] = []
): ActiveFilterChip | null {
  if (filter.mode === 'all') return null;

  const name = DIMENSION_LABELS[dimension];

  if (filter.mode === 'any') {
    if (filter.ids.length === 0) {
      return {
        dimension,
        label: name,
        detail: `Has at least one ${DIMENSION_SINGULAR[dimension]}`,
      };
    }

    if (resolvedLabels.length > 0) {
      const detail =
        resolvedLabels.length <= 2
          ? resolvedLabels.join(' · ')
          : `${resolvedLabels.length} selected: ${resolvedLabels.slice(0, 2).join(' · ')} +${resolvedLabels.length - 2} more`;

      return { dimension, label: name, detail: `Any of · ${detail}` };
    }

    return {
      dimension,
      label: name,
      detail: `Any of · ${filter.ids.length} selected`,
    };
  }

  if (filter.mode === 'none') {
    return {
      dimension,
      label: name,
      detail: `No linked ${DIMENSION_SINGULAR[dimension]}s`,
    };
  }

  if (filter.ids.length === 0) {
    return {
      dimension,
      label: name,
      detail: `Choose ${DIMENSION_LABELS[dimension].toLowerCase()}`,
      incomplete: true,
    };
  }

  if (resolvedLabels.length > 0) {
    const detail =
      resolvedLabels.length <= 2
        ? resolvedLabels.join(' · ')
        : `${resolvedLabels.length} selected: ${resolvedLabels.slice(0, 2).join(' · ')} +${resolvedLabels.length - 2} more`;

    return { dimension, label: name, detail: `All of · ${detail}` };
  }

  return {
    dimension,
    label: name,
    detail: `All of · ${filter.ids.length} selected`,
  };
}

export function buildActiveFilterChips(
  filters: DocumentFiltersInput,
  resolvedByDimension: Partial<Record<FilterDimension, string[]>> = {}
): ActiveFilterChip[] {
  return FILTER_DIMENSIONS.flatMap((dimension) => {
    const chip = dimensionFilterChip(
      dimension,
      filters[dimension],
      resolvedByDimension[dimension] ?? []
    );
    return chip ? [chip] : [];
  });
}

export function hasIncompleteIdFilters(filters: DocumentFiltersInput): boolean {
  return FILTER_DIMENSIONS.some((dimension) =>
    filterSelectionIncomplete(filters[dimension])
  );
}

export function clearDimensionFilter(
  filters: DocumentFiltersInput,
  dimension: FilterDimension
): DocumentFiltersInput {
  const cleared = { ...filters, [dimension]: { mode: 'all' as const } };
  if (dimension === 'properties') {
    return syncUnitsFilterWithProperties(cleared);
  }
  return cleared;
}
