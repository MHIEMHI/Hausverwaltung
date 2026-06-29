import { matchesSearchText } from '@convex/search-text';

import type {
  RelationOption,
  RelationPropertyGroup,
} from '@/components/documents/searchable-multi-select';

export function buildPropertyUnitGroups(
  properties: RelationOption[],
  units: RelationOption[]
): RelationPropertyGroup[] {
  const propertyById = new Map(properties.map((property) => [property.id, property]));
  const unitsByProperty = new Map<string, RelationOption[]>();

  for (const unit of units) {
    if (!unit.propertyId) {
      continue;
    }
    const list = unitsByProperty.get(unit.propertyId) ?? [];
    list.push(unit);
    unitsByProperty.set(unit.propertyId, list);
  }

  const allPropertyIds = new Set([
    ...properties.map((property) => property.id),
    ...unitsByProperty.keys(),
  ]);

  const groups: RelationPropertyGroup[] = [];

  for (const propertyId of allPropertyIds) {
    const property =
      propertyById.get(propertyId) ??
      ({
        id: propertyId,
        label:
          unitsByProperty.get(propertyId)?.[0]?.propertyName ?? 'Unknown property',
        kind: 'properties',
      } satisfies RelationOption);

    const propertyUnits = [...(unitsByProperty.get(propertyId) ?? [])].sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
    );

    groups.push({ property, units: propertyUnits });
  }

  return groups.sort((a, b) =>
    a.property.label.localeCompare(b.property.label, undefined, {
      sensitivity: 'base',
    })
  );
}

function propertyGroupHaystack(group: RelationPropertyGroup): string {
  return [group.property.label, 'Property'].join(' ');
}

function unitHaystack(unit: RelationOption): string {
  return [unit.label, unit.propertyName ?? '', 'Unit'].join(' ');
}

export function filterPropertyUnitGroups(
  groups: RelationPropertyGroup[],
  query: string
): RelationPropertyGroup[] {
  if (!query.trim()) {
    return groups;
  }

  return groups.flatMap((group) => {
    const propertyMatches = matchesSearchText(propertyGroupHaystack(group), query);
    const matchingUnits = group.units.filter((unit) =>
      matchesSearchText(unitHaystack(unit), query)
    );

    if (propertyMatches) {
      return [group];
    }

    if (matchingUnits.length > 0) {
      return [{ property: group.property, units: matchingUnits }];
    }

    return [];
  });
}
