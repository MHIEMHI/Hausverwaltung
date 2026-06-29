'use client';

import { useEffect, useMemo, useState } from 'react';

import {
  GROUPED_RELATION_KINDS,
  useCombinedRelationOptionSource,
  type GroupedRelationSelection,
} from '@/components/documents/use-combined-relation-option-source';
import { SearchableMultiSelect } from '@/components/documents/searchable-multi-select';
import type { RelationIdsInput } from '@convex/document-relations';
import {
  applyRelationChange,
  type UnitRelationOption,
} from '@/lib/document-relation-rules';
import { useWorkspaceOrg } from '@/lib/use-workspace-org';

export type { GroupedRelationSelection };

/** @deprecated use GroupedRelationSelection */
export type CombinedEntitySelection = Pick<
  GroupedRelationSelection,
  'contacts' | 'properties' | 'tags'
>;

type GroupedRelationMultiSelectProps = {
  label: string;
  placeholder: string;
  emptyMessage: string;
  value: RelationIdsInput;
  onChange: (value: RelationIdsInput) => void;
  unitsCatalog: UnitRelationOption[];
  onUnitsCatalogChange?: (units: UnitRelationOption[]) => void;
  requireUnitPropertyIds?: boolean;
  includeUnits?: boolean;
  disabled?: boolean;
};

export function selectionFromRelationIds(
  value: RelationIdsInput
): GroupedRelationSelection {
  return {
    contacts: value.contactIds,
    tags: value.tagIds,
    properties: value.propertyIds,
    units: value.unitIds,
  };
}

export function flattenGroupedSelection(value: GroupedRelationSelection) {
  return GROUPED_RELATION_KINDS.flatMap((kind) => value[kind]);
}

export function GroupedRelationMultiSelect({
  label,
  placeholder,
  emptyMessage,
  value,
  onChange,
  unitsCatalog,
  onUnitsCatalogChange,
  requireUnitPropertyIds = false,
  includeUnits = true,
  disabled = false,
}: GroupedRelationMultiSelectProps) {
  const { activeOrganizationId } = useWorkspaceOrg();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const selection = useMemo(() => selectionFromRelationIds(value), [value]);

  const source = useCombinedRelationOptionSource({
    orgId: activeOrganizationId,
    open,
    search,
    selection,
    unitPropertyIds: value.propertyIds,
    requireUnitPropertyIds,
    includeUnits,
    onUnitOptionsLoaded: onUnitsCatalogChange,
  });

  const catalog = useMemo(() => {
    const map = new Map(unitsCatalog.map((unit) => [unit.id, unit]));
    for (const unit of source.unitOptions) {
      map.set(unit.id, unit);
    }
    return [...map.values()];
  }, [source.unitOptions, unitsCatalog]);

  const selectedIds = useMemo(() => flattenGroupedSelection(selection), [selection]);

  useEffect(() => {
    if (!open) {
      setSearch('');
    }
  }, [open]);

  function handleChange(nextSelectedIds: string[]) {
    const selectedSet = new Set(nextSelectedIds);
    const nextSelection: GroupedRelationSelection = {
      contacts: [],
      tags: [],
      properties: [],
      units: [],
    };

    for (const option of source.options) {
      if (!option.kind || !selectedSet.has(option.id)) {
        continue;
      }
      nextSelection[option.kind].push(option.id);
    }

    for (const kind of GROUPED_RELATION_KINDS) {
      for (const id of selection[kind]) {
        if (selectedSet.has(id) && !nextSelection[kind].includes(id)) {
          nextSelection[kind].push(id);
        }
      }
    }

    let next = applyRelationChange(value, catalog, {
      contactIds: nextSelection.contacts,
      tagIds: nextSelection.tags,
      propertyIds: nextSelection.properties,
      unitIds: nextSelection.units,
    });

    for (const unitId of nextSelection.units) {
      const unit = catalog.find((row) => row.id === unitId);
      if (!unit || next.propertyIds.includes(unit.propertyId)) {
        continue;
      }
      next = applyRelationChange(next, catalog, {
        propertyIds: [...next.propertyIds, unit.propertyId],
      });
    }

    onChange(next);
  }

  return (
    <SearchableMultiSelect
      disabled={disabled}
      emptyMessage={emptyMessage}
      hasMore={source.hasMore}
      isFetching={source.isFetching || source.isResolving}
      isFetchingMore={source.isFetchingMore}
      isLoading={source.isLoading}
      label={label}
      onChange={handleChange}
      onLoadMore={source.loadMore}
      onOpenChange={setOpen}
      onSearchQueryChange={setSearch}
      open={open}
      optionGroups={source.optionGroups}
      options={source.options}
      placeholder={placeholder}
      searchQuery={search}
      selectedIds={selectedIds}
    />
  );
}

/** Filter sidebar picker — contacts, tags, and properties only. */
export function CombinedEntityMultiSelect({
  label,
  placeholder,
  emptyMessage,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  placeholder: string;
  emptyMessage: string;
  value: CombinedEntitySelection;
  onChange: (value: CombinedEntitySelection) => void;
  disabled?: boolean;
}) {
  const relationValue: RelationIdsInput = {
    contactIds: value.contacts,
    propertyIds: value.properties,
    unitIds: [],
    tagIds: value.tags,
  };

  return (
    <GroupedRelationMultiSelect
      disabled={disabled}
      emptyMessage={emptyMessage}
      includeUnits={false}
      label={label}
      onChange={(next) =>
        onChange({
          contacts: next.contactIds,
          properties: next.propertyIds,
          tags: next.tagIds,
        })
      }
      placeholder={placeholder}
      unitsCatalog={[]}
      value={relationValue}
    />
  );
}

export function flattenCombinedSelection(value: CombinedEntitySelection) {
  return [...value.contacts, ...value.properties, ...value.tags];
}
