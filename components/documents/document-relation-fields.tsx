'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, DoorOpen } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { AsyncRelationMultiSelect } from '@/components/documents/async-relation-multi-select';
import type { RelationIdsInput } from '@convex/document-relations';
import { useCRPCClient } from '@/lib/convex/crpc';
import {
  applyRelationChange,
  normalizeRelationIds,
  relationIdsEqual,
  UNIT_PROPERTY_CONSTRAINT_MESSAGE,
  validateRelationIds,
  type UnitRelationOption,
} from '@/lib/document-relation-rules';
import { findCachedRelationOptions } from '@/lib/relation-options-cache';
import {
  RELATION_OPTIONS_GC_TIME_MS,
  RELATION_OPTIONS_STALE_TIME_MS,
  relationOptionsResolveKey,
} from '@/lib/relation-options-query';
import { useWorkspaceOrg } from '@/lib/use-workspace-org';

export type RelationOption = {
  id: string;
  label: string;
  propertyId?: string;
  propertyName?: string;
};

export type { UnitRelationOption };

type DocumentRelationFieldsProps = {
  value: RelationIdsInput;
  onChange: (value: RelationIdsInput) => void;
  disabled?: boolean;
  onValidationChange?: (message: string | null) => void;
  onUnitsCatalogChange?: (units: UnitRelationOption[]) => void;
};

export const emptyRelationIds = (): RelationIdsInput => ({
  contactIds: [],
  propertyIds: [],
  unitIds: [],
  tagIds: [],
});

function mergeUnitCatalog(
  current: UnitRelationOption[],
  incoming: UnitRelationOption[]
) {
  if (incoming.length === 0) return current;
  const map = new Map(current.map((unit) => [unit.id, unit]));
  for (const unit of incoming) {
    map.set(unit.id, unit);
  }
  const next = [...map.values()];
  return next.length === current.length &&
    next.every((unit, index) => unit.id === current[index]?.id)
    ? current
    : next;
}

export function DocumentRelationFields({
  value,
  onChange,
  disabled = false,
  onValidationChange,
  onUnitsCatalogChange,
}: DocumentRelationFieldsProps) {
  const crpcClient = useCRPCClient();
  const queryClient = useQueryClient();
  const { activeOrganizationId } = useWorkspaceOrg();
  const [unitsCatalog, setUnitsCatalog] = useState<UnitRelationOption[]>([]);

  function updateUnitsCatalog(updater: (current: UnitRelationOption[]) => UnitRelationOption[]) {
    setUnitsCatalog(updater);
  }

  const cachedSelectedUnits = useMemo(
    () =>
      findCachedRelationOptions(
        queryClient,
        activeOrganizationId,
        'units',
        value.unitIds
      ),
    [activeOrganizationId, queryClient, value.unitIds]
  );

  const missingUnitIds = useMemo(() => {
    const cachedIds = new Set(cachedSelectedUnits.map((unit) => unit.id));
    return value.unitIds.filter((id) => !cachedIds.has(id));
  }, [cachedSelectedUnits, value.unitIds]);

  const selectedUnitsResolve = useQuery({
    queryKey: relationOptionsResolveKey(
      activeOrganizationId,
      'units',
      missingUnitIds
    ),
    queryFn: () =>
      crpcClient.units.resolveOptions.query({ ids: missingUnitIds }),
    enabled: Boolean(activeOrganizationId) && missingUnitIds.length > 0,
    staleTime: RELATION_OPTIONS_STALE_TIME_MS,
    gcTime: RELATION_OPTIONS_GC_TIME_MS,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
  });

  const resolvedUnits = useMemo(
    () =>
      [...cachedSelectedUnits, ...(selectedUnitsResolve.data ?? [])].flatMap(
        (item) =>
          item.propertyId
            ? [{ id: item.id, label: item.label, propertyId: item.propertyId }]
            : []
      ),
    [cachedSelectedUnits, selectedUnitsResolve.data]
  );

  useEffect(() => {
    updateUnitsCatalog((current) => mergeUnitCatalog(current, resolvedUnits));
  }, [resolvedUnits]);

  useEffect(() => {
    onUnitsCatalogChange?.(unitsCatalog);
  }, [onUnitsCatalogChange, unitsCatalog]);

  const handleUnitsLoaded = useCallback((batch: UnitRelationOption[]) => {
    updateUnitsCatalog((current) => mergeUnitCatalog(current, batch));
  }, []);

  const validation = validateRelationIds(value, unitsCatalog);
  const unitConstraintError = validation.valid ? null : validation.message;

  useEffect(() => {
    const normalized = normalizeRelationIds(value, unitsCatalog);
    if (!relationIdsEqual(value, normalized)) {
      onChange(normalized);
    }
  }, [value, unitsCatalog, onChange]);

  useEffect(() => {
    onValidationChange?.(unitConstraintError);
  }, [unitConstraintError, onValidationChange]);

  function handleFieldChange(patch: Partial<RelationIdsInput>) {
    onChange(applyRelationChange(value, unitsCatalog, patch));
  }

  const hasSelectedProperties = value.propertyIds.length > 0;

  return (
    <div className="space-y-3">
      <AsyncRelationMultiSelect
        disabled={disabled}
        emptyMessage="No contacts — add them in Admin first"
        kind="contacts"
        label="Contacts"
        onChange={(ids) => handleFieldChange({ contactIds: ids })}
        placeholder="Search contacts…"
        selectedIds={value.contactIds}
      />
      <AsyncRelationMultiSelect
        disabled={disabled}
        emptyMessage="No tags — add them in Admin first"
        kind="tags"
        label="Tags"
        onChange={(ids) => handleFieldChange({ tagIds: ids })}
        placeholder="Search tags…"
        selectedIds={value.tagIds}
      />
      <AsyncRelationMultiSelect
        disabled={disabled}
        emptyMessage="No properties — add them in Admin first"
        kind="properties"
        label="Properties"
        onChange={(ids) => handleFieldChange({ propertyIds: ids })}
        placeholder="Search properties…"
        selectedIds={value.propertyIds}
      />
      <AsyncRelationMultiSelect
        disabled={disabled || !hasSelectedProperties}
        emptyMessage={
          hasSelectedProperties
            ? 'No units for the selected properties'
            : 'Select properties first'
        }
        kind="units"
        label="Units"
        onChange={(unitIds) => handleFieldChange({ unitIds })}
        onUnitOptionsLoaded={handleUnitsLoaded}
        placeholder={
          hasSelectedProperties ? 'Search units…' : 'Select properties first…'
        }
        propertyIds={value.propertyIds}
        requirePropertyIds
        selectedIds={value.unitIds}
      />
      {unitConstraintError ? (
        <p className="text-xs text-destructive">{unitConstraintError}</p>
      ) : !hasSelectedProperties ? (
        <p className="text-xs text-muted-foreground">
          Select one or more properties before adding units.
        </p>
      ) : null}
    </div>
  );
}

const relationKindStyles: Record<string, string> = {
  Contact: 'bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-300',
  Property: 'bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-300',
  Unit: 'bg-violet-500/10 text-violet-700 ring-violet-500/20 dark:text-violet-300',
  Tag: 'bg-amber-500/10 text-amber-800 ring-amber-500/20 dark:text-amber-300',
};

type RelationBadgeItem = RelationOption & {
  kind: 'Contact' | 'Property' | 'Unit' | 'Tag';
};

function RelationBadge({
  item,
}: {
  item: RelationBadgeItem;
}) {
  return (
    <span
      className={`inline-flex max-w-full items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${relationKindStyles[item.kind]}`}
    >
      <span className="truncate">{item.label}</span>
    </span>
  );
}

function RelationBadgeSection({
  label,
  items,
}: {
  label: string;
  items: RelationBadgeItem[];
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="w-full space-y-1.5">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <div className="flex w-full flex-wrap gap-1.5">
        {items.map((item) => (
          <RelationBadge item={item} key={`${item.kind}-${item.id}`} />
        ))}
      </div>
    </div>
  );
}

function PropertyUnitBadgeSection({
  properties,
  units,
  linkCounts,
}: {
  properties: RelationOption[];
  units: RelationOption[];
  linkCounts?: { properties: number; units: number };
}) {
  const propertyCards = useMemo(() => {
    const byId = new Map(properties.map((property) => [property.id, property]));

    for (const unit of units) {
      if (!unit.propertyId || byId.has(unit.propertyId)) {
        continue;
      }
      byId.set(unit.propertyId, {
        id: unit.propertyId,
        label: unit.propertyName ?? 'Property',
      });
    }

    const cards = [...byId.values()].sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
    );

    if (cards.length === 0 && linkCounts?.properties) {
      cards.push({
        id: 'property-count',
        label: `${linkCounts.properties} propert${linkCounts.properties === 1 ? 'y' : 'ies'}`,
      });
    }

    return cards;
  }, [linkCounts?.properties, properties, units]);

  const unitsByProperty = useMemo(() => {
    const map = new Map<string, RelationOption[]>();
    for (const unit of units) {
      if (!unit.propertyId) {
        continue;
      }
      const list = map.get(unit.propertyId) ?? [];
      list.push(unit);
      map.set(unit.propertyId, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) =>
        a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
      );
    }
    return map;
  }, [units]);

  const orphanUnits = units.filter((unit) => !unit.propertyId);

  const { propertiesOnly, propertiesWithUnits } = useMemo(() => {
    const only: RelationOption[] = [];
    const withUnits: Array<{ property: RelationOption; units: RelationOption[] }> =
      [];

    for (const property of propertyCards) {
      const propertyUnits =
        property.id === 'property-count'
          ? []
          : (unitsByProperty.get(property.id) ?? []);

      if (propertyUnits.length === 0) {
        only.push(property);
      } else {
        withUnits.push({ property, units: propertyUnits });
      }
    }

    return { propertiesOnly: only, propertiesWithUnits: withUnits };
  }, [propertyCards, unitsByProperty]);

  if (
    propertyCards.length === 0 &&
    orphanUnits.length === 0 &&
    !linkCounts?.units
  ) {
    return null;
  }

  return (
    <div className="w-full space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        Properties & units
      </p>

      {propertiesOnly.length > 0 ? (
        <div className="flex w-full flex-wrap gap-1.5">
          {propertiesOnly.map((property) => (
            <span
              className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-500/15 ring-inset dark:text-emerald-300"
              key={property.id}
            >
              <Building2 aria-hidden className="size-3 shrink-0 opacity-80" />
              <span className="truncate">{property.label}</span>
            </span>
          ))}
        </div>
      ) : null}

      {propertiesWithUnits.length > 0 ? (
        <div className="flex w-full flex-col gap-1.5">
          {propertiesWithUnits.map(({ property, units: propertyUnits }) => (
            <div
              className="flex w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5 rounded-lg border border-border/60 bg-muted/15 px-2.5 py-2"
              key={property.id}
            >
              <span className="inline-flex max-w-full shrink-0 items-center gap-1.5 text-sm font-medium leading-none">
                <Building2
                  aria-hidden
                  className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                />
                <span className="truncate">{property.label}</span>
              </span>
              {propertyUnits.length > 0 ? (
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  {propertyUnits.map((unit) => (
                    <span
                      className="inline-flex max-w-full items-center gap-1 rounded-md bg-violet-500/10 px-1.5 py-0.5 text-xs font-medium text-violet-800 ring-1 ring-violet-500/15 ring-inset dark:text-violet-300"
                      key={unit.id}
                    >
                      <DoorOpen
                        aria-hidden
                        className="size-3 shrink-0 opacity-80"
                      />
                      <span className="truncate">{unit.label}</span>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}

      {orphanUnits.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {orphanUnits.map((unit) => (
            <RelationBadge item={{ ...unit, kind: 'Unit' }} key={unit.id} />
          ))}
        </div>
      ) : null}

      {properties.length === 0 &&
      units.length === 0 &&
      (linkCounts?.units ?? 0) > 0 ? (
        <span className="inline-flex items-center rounded-md bg-violet-500/10 px-2 py-0.5 text-xs font-medium text-violet-800 ring-1 ring-violet-500/20 ring-inset dark:text-violet-300">
          {linkCounts!.units} unit{linkCounts!.units === 1 ? '' : 's'}
        </span>
      ) : null}
    </div>
  );
}

export function RelationBadges({
  contacts,
  properties,
  units,
  tags,
  linkCounts,
}: {
  contacts: RelationOption[];
  properties: RelationOption[];
  units: RelationOption[];
  tags: RelationOption[];
  linkCounts?: {
    contacts: number;
    properties: number;
    units: number;
    tags: number;
  };
}) {
  const contactItems =
    contacts.length > 0
      ? contacts.map((item) => ({
          ...item,
          kind: 'Contact' as const,
        }))
      : (linkCounts?.contacts ?? 0) > 0
        ? [
            {
              id: 'contact-count',
              label: `${linkCounts!.contacts} linked`,
              kind: 'Contact' as const,
            },
          ]
        : [];
  const tagItems =
    tags.length > 0
      ? tags.map((item) => ({ ...item, kind: 'Tag' as const }))
      : (linkCounts?.tags ?? 0) > 0
        ? [
            {
              id: 'tag-count',
              label: `${linkCounts!.tags} linked`,
              kind: 'Tag' as const,
            },
          ]
        : [];
  const hasLocation =
    properties.length > 0 ||
    units.length > 0 ||
    (linkCounts?.properties ?? 0) > 0 ||
    (linkCounts?.units ?? 0) > 0;

  if (contactItems.length === 0 && tagItems.length === 0 && !hasLocation) {
    return (
      <p className="text-xs text-muted-foreground">No linked entities</p>
    );
  }

  return (
    <div className="w-full space-y-3">
      <RelationBadgeSection items={contactItems} label="Contacts" />
      <RelationBadgeSection items={tagItems} label="Tags" />
      <PropertyUnitBadgeSection
        linkCounts={
          linkCounts
            ? { properties: linkCounts.properties, units: linkCounts.units }
            : undefined
        }
        properties={properties}
        units={units}
      />
    </div>
  );
}

export { UNIT_PROPERTY_CONSTRAINT_MESSAGE };
