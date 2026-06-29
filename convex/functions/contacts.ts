import { CRPCError } from 'kitcn/server';
import { z } from 'zod';

import {
  adminEntityCountOutput,
  adminListSearchInput,
  adminListSearchOutput,
  searchAdminList,
} from '../lib/admin-list-search';
import {
  resolveOptionItems,
  scanMatchingOptions,
  relationOptionListInput,
  relationOptionResolveInput,
  relationOptionResolveOutput,
  relationOptionSearchInput,
  relationOptionSearchOutput,
} from '../lib/relation-option-search';
import { orgMutation, orgQuery } from '../lib/crpc';
import type { Id } from './_generated/dataModel';

const contactRow = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
});

export const list = orgQuery
  .output(z.array(contactRow))
  .query(async ({ ctx }) => {
    const rows = await ctx.db
      .query('contacts')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .order('desc')
      .take(200);

    return rows.map((row) => ({
      id: row._id,
      firstName: row.firstName,
      lastName: row.lastName,
    }));
  });

export const count = orgQuery
  .output(adminEntityCountOutput)
  .query(async ({ ctx }) => {
    const rows = await ctx.db
      .query('contacts')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .collect();

    return { totalCount: rows.length };
  });

export const search = orgQuery
  .input(adminListSearchInput)
  .output(adminListSearchOutput(contactRow))
  .query(async ({ ctx, input }) => {
    const rows = await ctx.db
      .query('contacts')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .order('desc')
      .take(500);

    const mapped = rows.map((row) => ({
      id: row._id as string,
      firstName: row.firstName,
      lastName: row.lastName,
    }));

    return searchAdminList(
      mapped,
      input.query,
      input.cursor,
      input.limit,
      (row) => `${row.firstName} ${row.lastName}`
    );
  });

export const listOptions = orgQuery
  .input(relationOptionListInput)
  .output(relationOptionSearchOutput)
  .query(async ({ ctx, input }) => {
    const result = await ctx.db
      .query('contacts')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .order('desc')
      .paginate({
        numItems: input.limit,
        cursor: input.cursor ?? null,
      });

    return {
      items: result.page.map((row) => ({
        id: row._id as string,
        label: `${row.firstName} ${row.lastName}`,
      })),
      nextCursor: result.isDone ? null : result.continueCursor,
      hasMore: !result.isDone,
    };
  });

export const searchOptions = orgQuery
  .input(relationOptionSearchInput)
  .output(relationOptionSearchOutput)
  .query(async ({ ctx, input }) => {
    const rows = await ctx.db
      .query('contacts')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .order('desc')
      .take(240);

    const mapped = rows.map((row) => ({
      id: row._id as string,
      label: `${row.firstName} ${row.lastName}`,
    }));

    const { page, nextCursor, hasMore } = scanMatchingOptions(
      mapped,
      input.query,
      input.cursor,
      input.limit
    );

    return { items: page, nextCursor, hasMore };
  });

export const resolveOptions = orgQuery
  .input(relationOptionResolveInput)
  .output(relationOptionResolveOutput)
  .query(async ({ ctx, input }) =>
    resolveOptionItems(input.ids, async (id) => {
      const row = await ctx.db.get(id as Id<'contacts'>);
      if (!row || row.orgId !== ctx.orgId) {
        return null;
      }

      return {
        id: row._id as string,
        label: `${row.firstName} ${row.lastName}`,
      };
    })
  );

export const create = orgMutation
  .input(
    z.object({
      firstName: z.string().trim().min(1).max(100),
      lastName: z.string().trim().min(1).max(100),
    })
  )
  .output(z.string())
  .mutation(
    async ({ ctx, input }) =>
      await ctx.db.insert('contacts', {
        orgId: ctx.orgId,
        firstName: input.firstName,
        lastName: input.lastName,
      })
  );

export const update = orgMutation
  .input(
    z.object({
      id: z.string(),
      firstName: z.string().trim().min(1).max(100),
      lastName: z.string().trim().min(1).max(100),
    })
  )
  .output(z.null())
  .mutation(async ({ ctx, input }) => {
    const id = input.id as Id<'contacts'>;
    const doc = await ctx.db.get(id);
    if (!doc || doc.orgId !== ctx.orgId) {
      throw new CRPCError({ code: 'NOT_FOUND', message: 'Contact not found' });
    }

    await ctx.db.patch(id, {
      firstName: input.firstName,
      lastName: input.lastName,
    });
    return null;
  });

export const remove = orgMutation
  .input(z.object({ id: z.string() }))
  .output(z.null())
  .mutation(async ({ ctx, input }) => {
    const id = input.id as Id<'contacts'>;
    const doc = await ctx.db.get(id);
    if (!doc || doc.orgId !== ctx.orgId) {
      throw new CRPCError({ code: 'NOT_FOUND', message: 'Contact not found' });
    }

    await ctx.db.delete(id);
    return null;
  });
