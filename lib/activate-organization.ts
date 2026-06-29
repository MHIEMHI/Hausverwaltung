import { authClient } from '@/lib/convex/auth-client';
import { setPendingOrgId } from '@/lib/use-workspace-org';

type ActivateResult = {
  organizationId: string;
  organizationName: string;
};

export async function activateOrganization(
  activate: (args: { organizationId: string }) => Promise<ActivateResult>,
  organizationId: string
) {
  const activated = await activate({ organizationId });

  const setActiveResult = await authClient.organization.setActive({
    organizationId,
  });

  if (setActiveResult.error) {
    throw new Error(
      setActiveResult.error.message ?? 'Could not activate organization'
    );
  }

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const session = await authClient.getSession({
      query: { disableCookieCache: true },
    });

    if (session.data?.session?.activeOrganizationId === organizationId) {
      return activated;
    }

    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  return activated;
}

export function goToAppLanding(path = '/documents', organizationId?: string) {
  if (organizationId) {
    setPendingOrgId(organizationId);
  }
  window.location.assign(path);
}
