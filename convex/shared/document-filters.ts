import { z } from 'zod';

export const dimensionFilterInput = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('all') }),
  z.object({
    mode: z.literal('any'),
    ids: z.array(z.string()).max(100).default([]),
  }),
  z.object({ mode: z.literal('none') }),
  z.object({
    mode: z.literal('ids'),
    ids: z.array(z.string()).max(100),
  }),
]);

export type DimensionFilterInput = z.infer<typeof dimensionFilterInput>;

export const documentFiltersInput = z.object({
  contacts: dimensionFilterInput.default({ mode: 'all' }),
  properties: dimensionFilterInput.default({ mode: 'all' }),
  units: dimensionFilterInput.default({ mode: 'all' }),
  tags: dimensionFilterInput.default({ mode: 'all' }),
});

export type DocumentFiltersInput = z.infer<typeof documentFiltersInput>;

export const defaultDocumentFilters = (): DocumentFiltersInput => ({
  contacts: { mode: 'all' },
  properties: { mode: 'all' },
  units: { mode: 'all' },
  tags: { mode: 'all' },
});

export function dimensionSelectedIds(
  filter: DimensionFilterInput
): string[] {
  if (filter.mode === 'ids' || filter.mode === 'any') {
    return filter.ids;
  }
  return [];
}

export function filterHasSpecificSelection(
  filter: DimensionFilterInput
): boolean {
  return (
    (filter.mode === 'ids' || filter.mode === 'any') && filter.ids.length > 0
  );
}

export function filterRequiresSelection(
  filter: DimensionFilterInput
): boolean {
  return filter.mode === 'ids';
}

export function filterUsesLinkPresenceOnly(
  filter: DimensionFilterInput
): boolean {
  return filter.mode === 'any' && filter.ids.length === 0;
}

export function filterSelectionIncomplete(
  filter: DimensionFilterInput
): boolean {
  return filter.mode === 'ids' && filter.ids.length === 0;
}

export type FilterDimension = keyof DocumentFiltersInput;

export const FILTER_DIMENSIONS: FilterDimension[] = [
  'contacts',
  'properties',
  'units',
  'tags',
];

export function filtersAreActive(filters: DocumentFiltersInput): boolean {
  return FILTER_DIMENSIONS.some((dimension) => filters[dimension].mode !== 'all');
}
