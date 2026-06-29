import type { RelationIdsInput } from '@convex/document-relations';
import {
  isUnitPropertyConstraintSatisfied,
  UNIT_PROPERTY_CONSTRAINT_MESSAGE,
  type UnitPropertyRef,
} from '@convex/document-relations';

export type UnitRelationOption = UnitPropertyRef & {
  label: string;
};

export { UNIT_PROPERTY_CONSTRAINT_MESSAGE };

export function pruneUnitsForProperties(
  unitIds: string[],
  propertyIds: string[],
  units: UnitRelationOption[],
  options: { keepUnknown?: boolean } = {}
): string[] {
  const allowedProperties = new Set(propertyIds);
  return unitIds.filter((unitId) => {
    const unit = units.find((row) => row.id === unitId);
    if (unit === undefined) {
      return options.keepUnknown ?? false;
    }
    return allowedProperties.has(unit.propertyId);
  });
}

export function normalizeRelationIds(
  value: RelationIdsInput,
  units: UnitRelationOption[]
): RelationIdsInput {
  return {
    ...value,
    unitIds: pruneUnitsForProperties(
      value.unitIds,
      value.propertyIds,
      units
    ),
  };
}

export function applyRelationChange(
  value: RelationIdsInput,
  units: UnitRelationOption[],
  patch: Partial<RelationIdsInput>
): RelationIdsInput {
  const propertyIds = patch.propertyIds ?? value.propertyIds;
  let unitIds = patch.unitIds ?? value.unitIds;

  if (patch.propertyIds !== undefined && patch.unitIds === undefined) {
    unitIds = pruneUnitsForProperties(unitIds, propertyIds, units);
  }

  if (patch.unitIds !== undefined) {
    unitIds = pruneUnitsForProperties(patch.unitIds, propertyIds, units);
  }

  return normalizeRelationIds(
    {
      contactIds: patch.contactIds ?? value.contactIds,
      propertyIds,
      unitIds,
      tagIds: patch.tagIds ?? value.tagIds,
    },
    units
  );
}

export function visibleUnitsForProperties(
  units: UnitRelationOption[],
  propertyIds: string[]
): UnitRelationOption[] {
  if (propertyIds.length === 0) {
    return [];
  }
  const allowed = new Set(propertyIds);
  return units.filter((unit) => allowed.has(unit.propertyId));
}

export function validateRelationIds(
  value: RelationIdsInput,
  units: UnitRelationOption[]
): { valid: true } | { valid: false; message: string } {
  const normalized = normalizeRelationIds(value, units);

  if (!isUnitPropertyConstraintSatisfied(
    normalized.propertyIds,
    normalized.unitIds,
    units
  )) {
    return { valid: false, message: UNIT_PROPERTY_CONSTRAINT_MESSAGE };
  }

  return { valid: true };
}

function sortedIds(ids: readonly string[]) {
  return [...ids].sort();
}

export function relationIdsEqual(a: RelationIdsInput, b: RelationIdsInput) {
  return (
    JSON.stringify(sortedIds(a.contactIds)) ===
      JSON.stringify(sortedIds(b.contactIds)) &&
    JSON.stringify(sortedIds(a.propertyIds)) ===
      JSON.stringify(sortedIds(b.propertyIds)) &&
    JSON.stringify(sortedIds(a.unitIds)) ===
      JSON.stringify(sortedIds(b.unitIds)) &&
    JSON.stringify(sortedIds(a.tagIds)) === JSON.stringify(sortedIds(b.tagIds))
  );
}
