import { z } from 'zod';

export const UNIT_PROPERTY_CONSTRAINT_MESSAGE =
  'Each selected unit must belong to a property that is also selected';

export type UnitPropertyRef = { id: string; propertyId: string };

export function findUnitPropertyViolations(
  propertyIds: readonly string[],
  unitIds: readonly string[],
  units: readonly UnitPropertyRef[]
): string[] {
  const selectedProperties = new Set(propertyIds);
  return unitIds.filter((unitId) => {
    const unit = units.find((row) => row.id === unitId);
    return unit === undefined || !selectedProperties.has(unit.propertyId);
  });
}

export function isUnitPropertyConstraintSatisfied(
  propertyIds: readonly string[],
  unitIds: readonly string[],
  units: readonly UnitPropertyRef[]
): boolean {
  return (
    findUnitPropertyViolations(propertyIds, unitIds, units).length === 0
  );
}

export function expandPropertyIdsForUnits(
  propertyIds: readonly string[],
  units: readonly UnitPropertyRef[]
): string[] {
  const expanded = new Set(propertyIds);
  for (const unit of units) {
    expanded.add(unit.propertyId);
  }
  return [...expanded];
}

export const relationIdsInput = z.object({
  contactIds: z.array(z.string()).default([]),
  propertyIds: z.array(z.string()).default([]),
  unitIds: z.array(z.string()).default([]),
  tagIds: z.array(z.string()).default([]),
});

export type RelationIdsInput = z.infer<typeof relationIdsInput>;

export const labeledUnitOutput = z.object({
  id: z.string(),
  label: z.string(),
  propertyId: z.string(),
  propertyName: z.string().optional(),
});

export type LabeledUnit = z.infer<typeof labeledUnitOutput>;

export const labeledRelationOutput = z.object({
  contactIds: z.array(z.string()),
  propertyIds: z.array(z.string()),
  unitIds: z.array(z.string()),
  tagIds: z.array(z.string()),
  contacts: z.array(
    z.object({ id: z.string(), label: z.string() })
  ),
  properties: z.array(
    z.object({ id: z.string(), label: z.string() })
  ),
  units: z.array(labeledUnitOutput),
  tags: z.array(z.object({ id: z.string(), label: z.string() })),
});

export type LabeledRelations = z.infer<typeof labeledRelationOutput>;

export const emptyLabeledRelations = (): LabeledRelations => ({
  contactIds: [],
  propertyIds: [],
  unitIds: [],
  tagIds: [],
  contacts: [],
  properties: [],
  units: [],
  tags: [],
});
