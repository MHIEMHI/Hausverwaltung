import type { Id } from '../functions/_generated/dataModel';

export function toCreatedAt(row: { _creationTime: number }): Date {
  return new Date(row._creationTime);
}

export async function assertPropertyInOrg(
  db: {
    get: (
      table: 'properties',
      id: Id<'properties'>
    ) => Promise<{ orgId: string; name: string } | null>;
  },
  propertyId: Id<'properties'>,
  orgId: string
) {
  const property = await db.get('properties', propertyId);
  if (!property || property.orgId !== orgId) {
    throw new Error('Property not found');
  }

  return property;
}
