import { CRPCError } from 'kitcn/server';
import { z } from 'zod';

import { authMutation, privateMutation } from '../lib/crpc';
import { getOrgDocumentCount } from '../lib/org-document-count';
import { DEMO_ORG_NAME } from '../shared/demo-presets';
import { internal } from './_generated/api';
import type { Id } from './_generated/dataModel';

const DEMO_ORG_SLUG = 'hausverwaltung-demo';

export const activate = authMutation
  .input(z.object({ organizationId: z.string() }))
  .output(
    z.object({
      organizationId: z.string(),
      organizationName: z.string(),
    })
  )
  .mutation(async ({ ctx, input }) => {
    const userId = ctx.userId as Id<'user'>;
    const organizationId = input.organizationId as Id<'organization'>;

    const org = await ctx.db.get(organizationId);
    if (!org) {
      throw new CRPCError({
        code: 'NOT_FOUND',
        message: 'Organization not found',
      });
    }

    const membership = await ctx.db
      .query('member')
      .withIndex('organizationId_userId', (q) =>
        q.eq('organizationId', organizationId).eq('userId', userId)
      )
      .first();

    if (!membership) {
      throw new CRPCError({
        code: 'FORBIDDEN',
        message: 'You are not a member of this organization',
      });
    }

    const sessions = await ctx.db
      .query('session')
      .withIndex('userId', (q) => q.eq('userId', ctx.userId))
      .collect();

    for (const session of sessions) {
      await ctx.db.patch(session._id, { activeOrganizationId: organizationId });
    }

    const cachedCount = await getOrgDocumentCount(ctx, organizationId);
    if (cachedCount == null) {
      await ctx.scheduler.runAfter(0, internal.documents.refreshOrgDocumentCount, {
        orgId: organizationId,
      });
    }

    return {
      organizationId: org._id,
      organizationName: org.name,
    };
  });

export const renameOrg = privateMutation
  .input(
    z.object({
      organizationId: z.string(),
      name: z.string().trim().min(1).max(150),
      slug: z.string().trim().min(1).max(150),
    })
  )
  .mutation(async ({ ctx, input }) => {
    const org = await ctx.db.get(input.organizationId as Id<'organization'>);
    if (!org) {
      throw new CRPCError({
        code: 'NOT_FOUND',
        message: `Organization "${input.organizationId}" not found`,
      });
    }

    await ctx.db.patch(input.organizationId as Id<'organization'>, {
      name: input.name,
      slug: input.slug,
    });

    return { organizationId: input.organizationId, name: input.name, slug: input.slug };
  });

export const joinByName = authMutation
  .input(z.object({ name: z.string().trim().min(1).max(150) }))
  .output(
    z.object({
      organizationId: z.string(),
      organizationName: z.string(),
    })
  )
  .mutation(async ({ ctx, input }) => {
    const org = await ctx.db
      .query('organization')
      .withIndex('name', (q) => q.eq('name', input.name))
      .first();

    if (!org) {
      throw new CRPCError({
        code: 'NOT_FOUND',
        message: `No organization named "${input.name}"`,
      });
    }

    const userId = ctx.userId as Id<'user'>;
    const existing = await ctx.db
      .query('member')
      .withIndex('organizationId_userId', (q) =>
        q.eq('organizationId', org._id).eq('userId', userId)
      )
      .first();

    if (!existing) {
      await ctx.db.insert('member', {
        organizationId: org._id,
        userId,
        role: 'member',
        createdAt: Date.now(),
      });
    }

    return {
      organizationId: org._id,
      organizationName: org.name,
    };
  });

export const seedDemo = authMutation
  .output(
    z.object({
      organizationId: z.string(),
      organizationName: z.string(),
      created: z.boolean(),
    })
  )
  .mutation(async ({ ctx }) => {
    const userId = ctx.userId as Id<'user'>;

    let org = await ctx.db
      .query('organization')
      .withIndex('name', (q) => q.eq('name', DEMO_ORG_NAME))
      .first();

    let created = false;

    if (!org) {
      const organizationId = await ctx.db.insert('organization', {
        name: DEMO_ORG_NAME,
        slug: DEMO_ORG_SLUG,
        createdAt: Date.now(),
        metadata: { demo: true },
      });
      org = await ctx.db.get(organizationId);
      created = true;

      const orgId = organizationId as string;

      const parkblickId = await ctx.db.insert('properties', {
        orgId,
        name: 'Parkblick Residenz',
      });
      const musterId = await ctx.db.insert('properties', {
        orgId,
        name: 'Musterstraße 12',
      });

      await ctx.db.insert('units', {
        orgId,
        name: 'Whg 1 · EG links',
        propertyId: parkblickId,
      });
      await ctx.db.insert('units', {
        orgId,
        name: 'Whg 2 · 1. OG',
        propertyId: parkblickId,
      });
      await ctx.db.insert('units', {
        orgId,
        name: 'Whg 3 · DG',
        propertyId: musterId,
      });

      await ctx.db.insert('contacts', {
        orgId,
        firstName: 'Max',
        lastName: 'Müller',
      });
      await ctx.db.insert('contacts', {
        orgId,
        firstName: 'Anna',
        lastName: 'Schmidt',
      });
      await ctx.db.insert('contacts', {
        orgId,
        firstName: 'Thomas',
        lastName: 'Weber',
      });

      for (const tagName of ['Wartung', 'Mietvertrag', 'Abrechnung', 'Schaden']) {
        await ctx.db.insert('tags', { orgId, name: tagName });
      }
    }

    if (!org) {
      throw new CRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to create demo organization',
      });
    }

    const existingMember = await ctx.db
      .query('member')
      .withIndex('organizationId_userId', (q) =>
        q.eq('organizationId', org._id).eq('userId', userId)
      )
      .first();

    if (!existingMember) {
      await ctx.db.insert('member', {
        organizationId: org._id,
        userId,
        role: created ? 'owner' : 'member',
        createdAt: Date.now(),
      });
    }

    return {
      organizationId: org._id,
      organizationName: org.name,
      created,
    };
  });
