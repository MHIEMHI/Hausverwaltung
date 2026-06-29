export function normalizeSearchText(value: string): string {
  return value.trim().toLocaleLowerCase();
}

export function matchesSearchText(
  haystack: string,
  query: string | undefined
): boolean {
  const normalizedQuery = normalizeSearchText(query ?? '');
  if (!normalizedQuery) {
    return true;
  }

  return normalizeSearchText(haystack).includes(normalizedQuery);
}
