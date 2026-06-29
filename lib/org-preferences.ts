const DEFAULT_ORG_STORAGE_KEY = 'hausverwaltung.defaultOrgId';

export function getDefaultOrgId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.localStorage.getItem(DEFAULT_ORG_STORAGE_KEY);
}

export function setDefaultOrgId(organizationId: string) {
  window.localStorage.setItem(DEFAULT_ORG_STORAGE_KEY, organizationId);
}

export function clearDefaultOrgId() {
  window.localStorage.removeItem(DEFAULT_ORG_STORAGE_KEY);
}
