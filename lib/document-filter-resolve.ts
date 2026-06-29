import type { DocumentFiltersInput, FilterDimension } from '@convex/document-filters';
import { FILTER_DIMENSIONS } from '@convex/document-filters';

export type FilterResolveTarget = {
  dimension: FilterDimension;
  ids: string[];
};

export function getFilterResolveTargets(
  filters: DocumentFiltersInput
): FilterResolveTarget[] {
  return FILTER_DIMENSIONS.flatMap((dimension) => {
    const filter = filters[dimension];
    if (filter.mode === 'ids' && filter.ids.length === 0) return [];
    if (filter.mode !== 'ids' && filter.mode !== 'any') return [];
    if (filter.ids.length === 0) return [];
    return [{ dimension, ids: filter.ids }];
  });
}
