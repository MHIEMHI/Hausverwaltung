import { CRPCError } from 'kitcn/server';
import { z } from 'zod';

import { privateQuery } from '../lib/crpc';
import type { Id } from './_generated/dataModel';
import type { QueryCtx } from './generated/server';

async function resolveOrgIdForUser(
  ctx: QueryCtx,
  userId: string
): Promise<string> {
  const userIdTyped = userId as Id<'user'>;

  const sessions = await ctx.db
    .query('session')
    .withIndex('userId', (q) => q.eq('userId', userId))
    .order('desc')
    .take(10);

  for (const session of sessions) {
    if (!session.activeOrganizationId) {
      continue;
    }

    const membership = await ctx.db
      .query('member')
      .withIndex('organizationId_userId', (q) =>
        q
          .eq('organizationId', session.activeOrganizationId!)
          .eq('userId', userIdTyped)
      )
      .first();

    if (membership) {
      return session.activeOrganizationId as string;
    }
  }

  throw new CRPCError({
    code: 'FORBIDDEN',
    message: 'Select an organization to continue',
  });
}

async function requireOrgMember(
  ctx: QueryCtx,
  userId: string,
  organizationId: string
): Promise<string> {
  const membership = await ctx.db
    .query('member')
    .withIndex('organizationId_userId', (q) =>
      q
        .eq('organizationId', organizationId as Id<'organization'>)
        .eq('userId', userId as Id<'user'>)
    )
    .first();

  if (!membership) {
    throw new CRPCError({
      code: 'FORBIDDEN',
      message: 'You are not a member of this organization',
    });
  }

  return organizationId;
}

export const resolveOrgIdQuery = privateQuery
  .input(z.object({ userId: z.string() }))
  .output(z.string())
  .query(async ({ ctx, input }) => {
    return resolveOrgIdForUser(ctx, input.userId);
  });

export const requireOrgMemberQuery = privateQuery
  .input(
    z.object({
      userId: z.string(),
      organizationId: z.string(),
    })
  )
  .output(z.string())
  .query(async ({ ctx, input }) => {
    return requireOrgMember(ctx, input.userId, input.organizationId);
  });
