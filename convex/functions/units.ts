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

const unitsSearchInput = relationOptionSearchInput.extend({
  propertyIds: z.array(z.string()).default([]),
  requirePropertyIds: z.boolean().default(false),
});

async function assertPropertyInOrg(
  ctx: { db: { get: (id: Id<'properties'>) => Promise<{ orgId: string } | null> } },
  orgId: string,
  propertyId: Id<'properties'>
) {
  const property = await ctx.db.get(propertyId);
  if (!property || property.orgId !== orgId) {
    throw new CRPCError({
      code: 'BAD_REQUEST',
      message: 'Property does not belong to this organization',
    });
  }
}

const unitRow = z.object({
  id: z.string(),
  name: z.string(),
  propertyId: z.string(),
  propertyName: z.string(),
});

export const list = orgQuery
  .output(z.array(unitRow))
  .query(async ({ ctx }) => {
    const units = await ctx.db
      .query('units')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .order('desc')
      .take(500);

    const properties = await ctx.db
      .query('properties')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .take(500);
    const nameById = new Map(properties.map((p) => [p._id, p.name]));

    return units.map((unit) => ({
      id: unit._id,
      name: unit.name,
      propertyId: unit.propertyId,
      propertyName: nameById.get(unit.propertyId) ?? 'Unknown property',
    }));
  });

export const count = orgQuery
  .output(adminEntityCountOutput)
  .query(async ({ ctx }) => {
    const rows = await ctx.db
      .query('units')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .collect();

    return { totalCount: rows.length };
  });

export const search = orgQuery
  .input(adminListSearchInput)
  .output(adminListSearchOutput(unitRow))
  .query(async ({ ctx, input }) => {
    const units = await ctx.db
      .query('units')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .order('desc')
      .take(500);

    const properties = await ctx.db
      .query('properties')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .take(500);
    const nameById = new Map(properties.map((p) => [p._id, p.name]));

    const mapped = units.map((unit) => ({
      id: unit._id as string,
      name: unit.name,
      propertyId: unit.propertyId as string,
      propertyName: nameById.get(unit.propertyId) ?? 'Unknown property',
    }));

    return searchAdminList(
      mapped,
      input.query,
      input.cursor,
      input.limit,
      (row) => `${row.name} ${row.propertyName}`
    );
  });

export const listOptions = orgQuery
  .input(relationOptionListInput)
  .output(relationOptionSearchOutput)
  .query(async ({ ctx, input }) => {
    const [result, properties] = await Promise.all([
      ctx.db
        .query('units')
        .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
        .order('desc')
        .paginate({
          numItems: input.limit,
          cursor: input.cursor ?? null,
        }),
      ctx.db
        .query('properties')
        .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
        .take(500),
    ]);
    const nameById = new Map(properties.map((property) => [property._id, property.name]));

    return {
      items: result.page.map((unit) => {
        const propertyName = nameById.get(unit.propertyId) ?? 'Unknown property';
        return {
          id: unit._id as string,
          label: unit.name,
          propertyId: unit.propertyId as string,
          propertyName,
        };
      }),
      nextCursor: result.isDone ? null : result.continueCursor,
      hasMore: !result.isDone,
    };
  });

export const searchOptions = orgQuery
  .input(unitsSearchInput)
  .output(relationOptionSearchOutput)
  .query(async ({ ctx, input }) => {
    if (input.requirePropertyIds && input.propertyIds.length === 0) {
      return { items: [], nextCursor: null, hasMore: false };
    }

    const allowedProperties =
      input.propertyIds.length > 0 ? new Set(input.propertyIds) : null;
    const units = await ctx.db
      .query('units')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .order('desc')
      .take(240);

    const properties = await ctx.db
      .query('properties')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .take(120);
    const nameById = new Map(properties.map((p) => [p._id, p.name]));

    const mapped = units
      .filter(
        (unit) =>
          !allowedProperties ||
          allowedProperties.has(unit.propertyId as string)
      )
      .map((unit) => {
        const propertyName =
          nameById.get(unit.propertyId) ?? 'Unknown property';
        return {
          id: unit._id as string,
          label: unit.name,
          propertyId: unit.propertyId as string,
          propertyName,
        };
      });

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
  .query(async ({ ctx, input }) => {
    const properties = await ctx.db
      .query('properties')
      .withIndex('by_org', (q) => q.eq('orgId', ctx.orgId))
      .take(120);
    const nameById = new Map(properties.map((p) => [p._id, p.name]));

    return resolveOptionItems(input.ids, async (id) => {
      const row = await ctx.db.get(id as Id<'units'>);
      if (!row || row.orgId !== ctx.orgId) {
        return null;
      }

      const propertyName = nameById.get(row.propertyId) ?? 'Unknown property';
      return {
        id: row._id as string,
        label: row.name,
        propertyId: row.propertyId as string,
        propertyName,
      };
    });
  });

export const create = orgMutation
  .input(
    z.object({
      name: z.string().trim().min(1).max(150),
      propertyId: z.string(),
    })
  )
  .output(z.string())
  .mutation(async ({ ctx, input }) => {
    const propertyId = input.propertyId as Id<'properties'>;
    await assertPropertyInOrg(ctx, ctx.orgId, propertyId);

    return await ctx.db.insert('units', {
      orgId: ctx.orgId,
      name: input.name,
      propertyId,
    });
  });

export const update = orgMutation
  .input(
    z.object({
      id: z.string(),
      name: z.string().trim().min(1).max(150),
      propertyId: z.string(),
    })
  )
  .output(z.null())
  .mutation(async ({ ctx, input }) => {
    const id = input.id as Id<'units'>;
    const doc = await ctx.db.get(id);
    if (!doc || doc.orgId !== ctx.orgId) {
      throw new CRPCError({ code: 'NOT_FOUND', message: 'Unit not found' });
    }

    const propertyId = input.propertyId as Id<'properties'>;
    await assertPropertyInOrg(ctx, ctx.orgId, propertyId);

    await ctx.db.patch(id, { name: input.name, propertyId });
    return null;
  });

export const remove = orgMutation
  .input(z.object({ id: z.string() }))
  .output(z.null())
  .mutation(async ({ ctx, input }) => {
    const id = input.id as Id<'units'>;
    const doc = await ctx.db.get(id);
    if (!doc || doc.orgId !== ctx.orgId) {
      throw new CRPCError({ code: 'NOT_FOUND', message: 'Unit not found' });
    }

    await ctx.db.delete(id);
    return null;
  });
