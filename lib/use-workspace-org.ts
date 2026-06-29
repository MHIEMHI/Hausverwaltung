'use client';

import { useEffect } from 'react';

import { authClient } from '@/lib/convex/auth-client';

const PENDING_ORG_KEY = 'hausverwaltung:pending-org-id';

export function useWorkspaceOrg() {
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const { data: organizations, isPending: orgsPending } =
    authClient.useListOrganizations();

  const sessionOrgId = session?.session?.activeOrganizationId ?? null;
  const pendingOrgId =
    typeof window !== 'undefined'
      ? window.sessionStorage.getItem(PENDING_ORG_KEY)
      : null;
  const activeOrganizationId = sessionOrgId ?? pendingOrgId;
  const activeOrg =
    organizations?.find((org) => org.id === activeOrganizationId) ?? null;

  useEffect(() => {
    if (sessionOrgId && pendingOrgId && sessionOrgId === pendingOrgId) {
      window.sessionStorage.removeItem(PENDING_ORG_KEY);
    }
  }, [pendingOrgId, sessionOrgId]);

  return {
    activeOrg,
    activeOrganizationId,
    organizations,
    isPending: sessionPending || orgsPending,
  };
}

export function setPendingOrgId(organizationId: string) {
  window.sessionStorage.setItem(PENDING_ORG_KEY, organizationId);
}

export function clearPendingOrgId() {
  window.sessionStorage.removeItem(PENDING_ORG_KEY);
}
