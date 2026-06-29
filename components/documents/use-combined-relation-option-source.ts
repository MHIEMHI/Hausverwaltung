'use client';

import { useEffect, useMemo } from 'react';

import {
  buildPropertyUnitGroups,
} from '@/lib/relation-property-groups';
import type { RelationOption } from '@/components/documents/searchable-multi-select';
import type { UnitRelationOption } from '@/lib/document-relation-rules';
import { useRelationOptionSource } from '@/components/documents/use-relation-option-source';
import type { RelationOptionKind } from '@/lib/relation-options-query';

export const GROUPED_RELATION_KINDS = [
  'contacts',
  'tags',
  'properties',
  'units',
] as const satisfies readonly RelationOptionKind[];

export type GroupedRelationKind = (typeof GROUPED_RELATION_KINDS)[number];

export type GroupedRelationSelection = Record<GroupedRelationKind, string[]>;

/** @deprecated use GROUPED_RELATION_KINDS */
export const COMBINED_ENTITY_KINDS = [
  'contacts',
  'properties',
  'tags',
] as const satisfies readonly RelationOptionKind[];

export type CombinedEntityKind = (typeof COMBINED_ENTITY_KINDS)[number];

export type CombinedEntitySelection = Pick<
  GroupedRelationSelection,
  'contacts' | 'properties' | 'tags'
>;

type UseCombinedRelationOptionSourceArgs = {
  orgId: string | null | undefined;
  open: boolean;
  search: string;
  selection: GroupedRelationSelection;
  unitPropertyIds?: string[];
  requireUnitPropertyIds?: boolean;
  includeUnits?: boolean;
  onUnitOptionsLoaded?: (options: UnitRelationOption[]) => void;
};

function annotateOptions(
  options: RelationOption[],
  kind: GroupedRelationKind
) {
  return options.map((option) => ({ ...option, kind }));
}

function useKindOptionSource({
  kind,
  orgId,
  open,
  search,
  selectedIds,
  propertyIds = [],
  requirePropertyIds = false,
}: {
  kind: GroupedRelationKind;
  orgId: string | null | undefined;
  open: boolean;
  search: string;
  selectedIds: string[];
  propertyIds?: string[];
  requirePropertyIds?: boolean;
}) {
  const result = useRelationOptionSource({
    kind,
    orgId,
    open,
    search,
    selectedIds,
    propertyIds,
    requirePropertyIds,
  });

  const options = useMemo(
    () => annotateOptions(result.options, kind),
    [kind, result.options]
  );

  return { ...result, options };
}

export function useCombinedRelationOptionSource({
  orgId,
  open,
  search,
  selection,
  unitPropertyIds = selection.properties,
  requireUnitPropertyIds = false,
  includeUnits = true,
  onUnitOptionsLoaded,
}: UseCombinedRelationOptionSourceArgs) {
  const contacts = useKindOptionSource({
    kind: 'contacts',
    orgId,
    open,
    search,
    selectedIds: selection.contacts,
  });
  const tags = useKindOptionSource({
    kind: 'tags',
    orgId,
    open,
    search,
    selectedIds: selection.tags,
  });
  const properties = useKindOptionSource({
    kind: 'properties',
    orgId,
    open,
    search,
    selectedIds: selection.properties,
  });
  const units = useKindOptionSource({
    kind: 'units',
    orgId,
    open: open && includeUnits,
    search,
    selectedIds: selection.units,
    propertyIds: unitPropertyIds,
    requirePropertyIds: requireUnitPropertyIds,
  });

  const unitOptions = useMemo(
    (): UnitRelationOption[] =>
      units.options.flatMap((option) =>
        option.propertyId
          ? [{ id: option.id, label: option.label, propertyId: option.propertyId }]
          : []
      ),
    [units.options]
  );

  useEffect(() => {
    if (unitOptions.length > 0) {
      onUnitOptionsLoaded?.(unitOptions);
    }
  }, [onUnitOptionsLoaded, unitOptions]);

  const optionsByKind = useMemo(
    () => ({
      contacts: contacts.options,
      tags: tags.options,
      properties: properties.options,
      units: units.options,
    }),
    [contacts.options, properties.options, tags.options, units.options]
  );

  const optionGroups = useMemo(() => {
    const contactsGroup = {
      label: 'Contacts',
      options: optionsByKind.contacts,
    };
    const tagsGroup = {
      label: 'Tags',
      options: optionsByKind.tags,
    };

    if (includeUnits) {
      return [
        contactsGroup,
        tagsGroup,
        {
          label: 'Properties & units',
          propertyGroups: buildPropertyUnitGroups(
            optionsByKind.properties,
            optionsByKind.units
          ),
        },
      ];
    }

    return [
      contactsGroup,
      tagsGroup,
      {
        label: 'Properties',
        options: optionsByKind.properties,
      },
    ];
  }, [includeUnits, optionsByKind]);

  const options = useMemo(
    () => optionGroups.flatMap((group) => group.options),
    [optionGroups]
  );

  return {
    optionGroups,
    options,
    unitOptions,
    isLoading:
      contacts.isLoading ||
      tags.isLoading ||
      properties.isLoading ||
      (includeUnits && units.isLoading),
    isFetching:
      contacts.isFetching ||
      tags.isFetching ||
      properties.isFetching ||
      (includeUnits && units.isFetching),
    hasMore:
      contacts.hasMore ||
      tags.hasMore ||
      properties.hasMore ||
      (includeUnits && units.hasMore),
    loadMore: () => {
      if (contacts.hasMore) contacts.loadMore();
      if (tags.hasMore) tags.loadMore();
      if (properties.hasMore) properties.loadMore();
      if (includeUnits && units.hasMore) units.loadMore();
    },
    isFetchingMore:
      contacts.isFetchingMore ||
      tags.isFetchingMore ||
      properties.isFetchingMore ||
      (includeUnits && units.isFetchingMore),
    isResolving:
      contacts.isResolving ||
      tags.isResolving ||
      properties.isResolving ||
      (includeUnits && units.isResolving),
  };
}
