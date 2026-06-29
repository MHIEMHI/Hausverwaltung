import type { Id } from '../functions/_generated/dataModel';
import { z } from 'zod';

import { orgIdSchema } from './org';

export const idSchema = z.string().trim().min(1);

export const contactIdSchema = idSchema.transform((id) => id as Id<'contacts'>);
export const propertyIdSchema = idSchema.transform((id) => id as Id<'properties'>);
export const tagIdSchema = idSchema.transform((id) => id as Id<'tags'>);
export const unitIdSchema = idSchema.transform((id) => id as Id<'units'>);

export const orgScopedInput = z.object({
  orgId: orgIdSchema,
});

export const orgScopedIdInput = orgScopedInput.extend({
  id: idSchema,
});

export const idInput = z.object({
  id: idSchema,
});

export const contactFieldsSchema = z.object({
  firstName: z.string().trim().min(1).max(120),
  lastName: z.string().trim().min(1).max(120),
});

export const propertyFieldsSchema = z.object({
  name: z.string().trim().min(1).max(200),
});

export const tagFieldsSchema = z.object({
  name: z.string().trim().min(1).max(80),
});

export const unitFieldsSchema = z.object({
  name: z.string().trim().min(1).max(200),
  propertyId: propertyIdSchema,
});

export const contactUpdateInput = contactFieldsSchema.extend({
  id: contactIdSchema,
});

export const propertyUpdateInput = propertyFieldsSchema.extend({
  id: propertyIdSchema,
});

export const tagUpdateInput = tagFieldsSchema.extend({
  id: tagIdSchema,
});

export const unitUpdateInput = unitFieldsSchema.extend({
  id: unitIdSchema,
});

export const contactSchema = contactFieldsSchema.extend({
  id: idSchema,
  createdAt: z.date(),
});

export const propertySchema = propertyFieldsSchema.extend({
  id: idSchema,
  createdAt: z.date(),
});

export const tagSchema = tagFieldsSchema.extend({
  id: idSchema,
  createdAt: z.date(),
});

export const unitSchema = unitFieldsSchema.extend({
  id: idSchema,
  propertyId: idSchema,
  propertyName: z.string(),
  createdAt: z.date(),
});
