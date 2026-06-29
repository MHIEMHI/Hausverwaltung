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

const propertyRow = z.object({
  id: z.string(),
  name: z.string(),
});

export const list = orgQuery
  .output(z.array(propertyRow))
  .query(async ({ ctx }) => {
    const rows = await ctx.db
      .query('properties')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .order('desc')
      .take(500);

    return rows.map((row) => ({ id: row._id, name: row.name }));
  });

export const count = orgQuery
  .output(adminEntityCountOutput)
  .query(async ({ ctx }) => {
    const rows = await ctx.db
      .query('properties')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .collect();

    return { totalCount: rows.length };
  });

export const search = orgQuery
  .input(adminListSearchInput)
  .output(adminListSearchOutput(propertyRow))
  .query(async ({ ctx, input }) => {
    const rows = await ctx.db
      .query('properties')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .order('desc')
      .take(500);

    const mapped = rows.map((row) => ({
      id: row._id as string,
      name: row.name,
    }));

    return searchAdminList(
      mapped,
      input.query,
      input.cursor,
      input.limit,
      (row) => row.name
    );
  });

export const listOptions = orgQuery
  .input(relationOptionListInput)
  .output(relationOptionSearchOutput)
  .query(async ({ ctx, input }) => {
    const result = await ctx.db
      .query('properties')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .order('desc')
      .paginate({
        numItems: input.limit,
        cursor: input.cursor ?? null,
      });

    return {
      items: result.page.map((row) => ({
        id: row._id as string,
        label: row.name,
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
      .query('properties')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .order('desc')
      .take(240);

    const mapped = rows.map((row) => ({
      id: row._id as string,
      label: row.name,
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
      const row = await ctx.db.get(id as Id<'properties'>);
      if (!row || row.orgId !== ctx.orgId) {
        return null;
      }

      return { id: row._id as string, label: row.name };
    })
  );

export const create = orgMutation
  .input(z.object({ name: z.string().trim().min(1).max(150) }))
  .output(z.string())
  .mutation(
    async ({ ctx, input }) =>
      await ctx.db.insert('properties', {
        orgId: ctx.orgId,
        name: input.name,
      })
  );

export const update = orgMutation
  .input(z.object({ id: z.string(), name: z.string().trim().min(1).max(150) }))
  .output(z.null())
  .mutation(async ({ ctx, input }) => {
    const id = input.id as Id<'properties'>;
    const doc = await ctx.db.get(id);
    if (!doc || doc.orgId !== ctx.orgId) {
      throw new CRPCError({ code: 'NOT_FOUND', message: 'Property not found' });
    }

    await ctx.db.patch(id, { name: input.name });
    return null;
  });

export const remove = orgMutation
  .input(z.object({ id: z.string() }))
  .output(z.null())
  .mutation(async ({ ctx, input }) => {
    const id = input.id as Id<'properties'>;
    const doc = await ctx.db.get(id);
    if (!doc || doc.orgId !== ctx.orgId) {
      throw new CRPCError({ code: 'NOT_FOUND', message: 'Property not found' });
    }

    await ctx.db.delete(id);
    return null;
  });
