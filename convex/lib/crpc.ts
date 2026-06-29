import { CRPCError } from 'kitcn/server';
import type { Id } from '../functions/_generated/dataModel';
import { internal } from '../functions/_generated/api';
import type { ActionCtx, MutationCtx, QueryCtx } from '../functions/generated/server';
import { initCRPC } from '../functions/generated/server';

const c = initCRPC
  .meta<{
    auth?: 'optional' | 'required';
  }>()
  .create();

type IdentityUser = {
  id: string;
  email?: string | null;
  name?: string | null;
};

function requireAuth<T>(user: T | null): T {
  if (!user) {
    throw new CRPCError({ code: 'UNAUTHORIZED', message: 'Not authenticated' });
  }

  return user;
}

async function getIdentityUser(
  ctx: QueryCtx | MutationCtx | ActionCtx
): Promise<IdentityUser | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    return null;
  }

  return {
    id: identity.subject,
    email: identity.email,
    name: identity.name,
  };
}

export const publicQuery = c.query;
export const publicAction = c.action;
export const publicMutation = c.mutation;

export const privateQuery = c.query.internal();
export const privateMutation = c.mutation.internal();
export const privateAction = c.action.internal();

export const optionalAuthQuery = c.query
  .meta({ auth: 'optional' })
  .use(async ({ ctx, next }) => {
    const user = await getIdentityUser(ctx);

    return next({
      ctx: {
        ...ctx,
        user,
        userId: user?.id ?? null,
      },
    });
  });

export const authQuery = c.query
  .meta({ auth: 'required' })
  .use(async ({ ctx, next }) => {
    const user = requireAuth(await getIdentityUser(ctx));

    return next({
      ctx: {
        ...ctx,
        user,
        userId: user.id,
      },
    });
  });

export const optionalAuthMutation = c.mutation
  .meta({ auth: 'optional' })
  .use(async ({ ctx, next }) => {
    const user = await getIdentityUser(ctx);

    return next({
      ctx: {
        ...ctx,
        user,
        userId: user?.id ?? null,
      },
    });
  });

export const authMutation = c.mutation
  .meta({ auth: 'required' })
  .use(async ({ ctx, next }) => {
    const user = requireAuth(await getIdentityUser(ctx));

    return next({
      ctx: {
        ...ctx,
        user,
        userId: user.id,
      },
    });
  });

export const authAction = c.action
  .meta({ auth: 'required' })
  .use(async ({ ctx, next }) => {
    const user = requireAuth(await getIdentityUser(ctx));

    return next({
      ctx: {
        ...ctx,
        user,
        userId: user.id,
      },
    });
  });

async function resolveOrgId(
  ctx: QueryCtx | MutationCtx,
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

export const orgQuery = authQuery.use(async ({ ctx, next }) => {
  const orgId = await resolveOrgId(ctx, ctx.userId);

  return next({ ctx: { ...ctx, orgId } });
});

export const orgMutation = authMutation.use(async ({ ctx, next }) => {
  const orgId = await resolveOrgId(ctx, ctx.userId);

  return next({ ctx: { ...ctx, orgId } });
});

export const orgAction = authAction.use(async ({ ctx, next }) => {
  const orgId = await ctx.runQuery(internal.org_scope.resolveOrgIdQuery, {
    userId: ctx.userId,
  });

  return next({ ctx: { ...ctx, orgId } });
});

export const publicRoute = c.httpAction;
export const authRoute = c.httpAction.use(async ({ ctx, next }) => {
  const user = requireAuth(await getIdentityUser(ctx));

  return next({
    ctx: {
      ...ctx,
      user,
      userId: user.id,
    },
  });
});
export const optionalAuthRoute = c.httpAction.use(async ({ ctx, next }) => {
  const user = await getIdentityUser(ctx);

  return next({
    ctx: {
      ...ctx,
      user,
      userId: user?.id ?? null,
    },
  });
});
export const router = c.router;
