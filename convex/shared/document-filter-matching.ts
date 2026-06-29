import type { DimensionFilterInput } from './document-filters';

export type DocumentLinkSnapshot = {
  hasContactLinks?: boolean | null;
  hasPropertyLinks?: boolean | null;
  hasUnitLinks?: boolean | null;
  hasTagLinks?: boolean | null;
  contactLinkCount?: number | null;
  propertyLinkCount?: number | null;
  unitLinkCount?: number | null;
  tagLinkCount?: number | null;
};

export type LinkDimension = 'contacts' | 'properties' | 'units' | 'tags';

export function documentHasLinks(
  doc: DocumentLinkSnapshot,
  dimension: LinkDimension
): boolean {
  const count =
    dimension === 'contacts'
      ? doc.contactLinkCount ?? 0
      : dimension === 'properties'
        ? doc.propertyLinkCount ?? 0
        : dimension === 'units'
          ? doc.unitLinkCount ?? 0
          : doc.tagLinkCount ?? 0;

  switch (dimension) {
    case 'contacts':
      return doc.hasContactLinks === true || count > 0;
    case 'properties':
      return doc.hasPropertyLinks === true || count > 0;
    case 'units':
      return doc.hasUnitLinks === true || count > 0;
    case 'tags':
      return doc.hasTagLinks === true || count > 0;
  }
}

export function documentMatchesCountFilter(
  doc: DocumentLinkSnapshot,
  dimension: LinkDimension,
  filter: DimensionFilterInput
): boolean {
  if (filter.mode === 'all') return true;

  const linked = documentHasLinks(doc, dimension);
  if (filter.mode === 'any') return linked;
  if (filter.mode === 'none') return !linked;

  return false;
}
