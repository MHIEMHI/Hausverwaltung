import { CRPCError } from 'kitcn/server';
import { z } from 'zod';

import { privateQuery } from '../lib/crpc';
import type { Id } from './_generated/dataModel';

export const resolveOrgIdQuery = privateQuery
  .input(z.object({ userId: z.string() }))
  .output(z.string())
  .query(async ({ ctx, input }) => {
    const userIdTyped = input.userId as Id<'user'>;

    const sessions = await ctx.db
      .query('session')
      .withIndex('userId', (q) => q.eq('userId', input.userId))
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
  });
