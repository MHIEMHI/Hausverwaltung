'use client';

import { useEffect, useState } from 'react';

import { SearchableMultiSelect } from '@/components/documents/searchable-multi-select';
import { useRelationOptionSource } from '@/components/documents/use-relation-option-source';
import type { RelationOptionKind } from '@/lib/relation-options-query';
import type { UnitRelationOption } from '@/lib/document-relation-rules';
import { useWorkspaceOrg } from '@/lib/use-workspace-org';

type AsyncRelationMultiSelectProps = {
  kind: RelationOptionKind;
  label: string;
  placeholder: string;
  emptyMessage: string;
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
  propertyIds?: string[];
  requirePropertyIds?: boolean;
  onUnitOptionsLoaded?: (options: UnitRelationOption[]) => void;
};

export function AsyncRelationMultiSelect({
  kind,
  label,
  placeholder,
  emptyMessage,
  selectedIds,
  onChange,
  disabled = false,
  propertyIds = [],
  requirePropertyIds = false,
  onUnitOptionsLoaded,
}: AsyncRelationMultiSelectProps) {
  const { activeOrganizationId } = useWorkspaceOrg();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const source = useRelationOptionSource({
    kind,
    orgId: activeOrganizationId,
    open,
    search,
    selectedIds,
    propertyIds,
    requirePropertyIds,
  });

  useEffect(() => {
    if (kind === 'units' && source.unitOptions.length > 0) {
      onUnitOptionsLoaded?.(source.unitOptions);
    }
  }, [kind, onUnitOptionsLoaded, source.unitOptions]);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) {
      setSearch('');
    }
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
      onChange={onChange}
      onLoadMore={source.loadMore}
      onOpenChange={handleOpenChange}
      onSearchQueryChange={setSearch}
      open={open}
      options={source.options}
      placeholder={placeholder}
      searchQuery={search}
      selectedIds={selectedIds}
    />
  );
}
