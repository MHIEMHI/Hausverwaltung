import { z } from 'zod';

export const orgIdSchema = z.string().trim().min(1);

/** Maps the authenticated user to their org scope until multi-org is added. */
export function orgIdForUser(userId: string): string {
  return userId;
}

export function assertOrgMatch(
  doc: { orgId: string } | null,
  orgId: string,
  label = 'Record'
): asserts doc is { orgId: string } {
  if (!doc || doc.orgId !== orgId) {
    throw new Error(`${label} not found`);
  }
}
