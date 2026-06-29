import { matchesSearchText } from '@convex/search-text';

export function matchesAdminSearch(
  query: string,
  values: Array<string | null | undefined>
): boolean {
  if (!query.trim()) {
    return true;
  }

  return values.some((value) => matchesSearchText(value ?? '', query));
}
