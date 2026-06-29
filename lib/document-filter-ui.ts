import type {
  DimensionFilterInput,
  DocumentFiltersInput,
  FilterDimension,
} from '@convex/document-filters';
import { dimensionSelectedIds } from '@convex/document-filters';

import {
  pruneUnitsForProperties,
  type UnitRelationOption,
} from '@/lib/document-relation-rules';

export type FilterUiMode = 'all' | 'none' | 'any' | 'ids';

export function areUnitsFilterDisabled(filters: DocumentFiltersInput): boolean {
  return filters.properties.mode === 'none';
}

export function unitsPickerRequiresPropertySelection(
  filters: DocumentFiltersInput
): boolean {
  const propertyFilter = filters.properties;
  return propertyFilter.mode === 'any' || propertyFilter.mode === 'ids';
}

export function isUnitsPickerBlocked(filters: DocumentFiltersInput): boolean {
  if (areUnitsFilterDisabled(filters)) {
    return true;
  }

  if (!unitsPickerRequiresPropertySelection(filters)) {
    return false;
  }

  return dimensionSelectedIds(filters.properties).length === 0;
}

export function updateDimensionFilter(
  value: DocumentFiltersInput,
  dimension: FilterDimension,
  next: DimensionFilterInput
): DocumentFiltersInput {
  return { ...value, [dimension]: next };
}

export function filterShowsPicker(filter: DimensionFilterInput): boolean {
  return filter.mode === 'any' || filter.mode === 'ids';
}

export function shouldNarrowUnitsByProperty(
  filters: DocumentFiltersInput
): boolean {
  const propertyFilter = filters.properties;
  const propertyFilterIds = dimensionSelectedIds(propertyFilter);

  return (
    propertyFilter.mode !== 'all' &&
    propertyFilter.mode !== 'none' &&
    propertyFilterIds.length > 0
  );
}

export function propertyFilterIdsForUnits(
  filters: DocumentFiltersInput
): string[] | undefined {
  return shouldNarrowUnitsByProperty(filters)
    ? dimensionSelectedIds(filters.properties)
    : undefined;
}

export function syncUnitsFilterWithProperties(
  filters: DocumentFiltersInput,
  unitRefs: UnitRelationOption[] = []
): DocumentFiltersInput {
  if (areUnitsFilterDisabled(filters)) {
    if (filters.units.mode === 'all') {
      return filters;
    }
    return { ...filters, units: { mode: 'all' } };
  }

  const propertyIds = dimensionSelectedIds(filters.properties);
  const unitsFilter = filters.units;

  if (
    unitsFilter.mode !== 'any' &&
    unitsFilter.mode !== 'ids'
  ) {
    return filters;
  }

  if (unitsFilter.ids.length === 0 || propertyIds.length === 0) {
    return filters;
  }

  if (unitRefs.length === 0) {
    return filters;
  }

  const prunedIds = pruneUnitsForProperties(
    unitsFilter.ids,
    propertyIds,
    unitRefs,
    { keepUnknown: true }
  );

  if (
    prunedIds.length === unitsFilter.ids.length &&
    prunedIds.every((id, index) => id === unitsFilter.ids[index])
  ) {
    return filters;
  }

  return {
    ...filters,
    units: { ...unitsFilter, ids: prunedIds },
  };
}

export function applyDimensionFilterMode(
  value: DocumentFiltersInput,
  dimension: FilterDimension,
  nextMode: FilterUiMode,
  currentFilter: DimensionFilterInput
): DocumentFiltersInput {
  let next: DocumentFiltersInput;

  if (nextMode === 'ids') {
    next = updateDimensionFilter(value, dimension, {
      mode: 'ids',
      ids:
        currentFilter.mode === 'ids' || currentFilter.mode === 'any'
          ? currentFilter.ids
          : [],
    });
  } else if (nextMode === 'any') {
    next = updateDimensionFilter(value, dimension, {
      mode: 'any',
      ids:
        currentFilter.mode === 'ids' || currentFilter.mode === 'any'
          ? currentFilter.ids
          : [],
    });
  } else {
    next = updateDimensionFilter(value, dimension, { mode: nextMode });
  }

  if (dimension === 'properties') {
    return syncUnitsFilterWithProperties(next);
  }

  return next;
}
