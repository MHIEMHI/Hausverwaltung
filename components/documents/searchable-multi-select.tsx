'use client';

import { Check, ChevronDown, Building2, DoorOpen, Loader2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { matchesSearchText } from '@convex/search-text';
import { filterPropertyUnitGroups } from '@/lib/relation-property-groups';
import { cn } from '@/lib/utils';

export type RelationOption = {
  id: string;
  label: string;
  kind?: 'contacts' | 'properties' | 'units' | 'tags';
  propertyId?: string;
  propertyName?: string;
};

export type RelationOptionGroup = {
  label: string;
  options?: RelationOption[];
  propertyGroups?: RelationPropertyGroup[];
};

export type RelationPropertyGroup = {
  property: RelationOption;
  units: RelationOption[];
};

function optionDisplayLabel(option: RelationOption) {
  if (option.propertyName) {
    return `${option.label} · ${option.propertyName}`;
  }
  return option.label;
}

type SearchableMultiSelectProps = {
  label: string;
  placeholder?: string;
  options: RelationOption[];
  optionGroups?: RelationOptionGroup[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  emptyMessage?: string;
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  searchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
  isLoading?: boolean;
  isFetching?: boolean;
  isFetchingMore?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
};

type DropdownPosition = {
  top: number;
  left: number;
  width: number;
};

const DROPDOWN_GAP_PX = 4;
const DROPDOWN_MAX_HEIGHT_PX = 320;

const kindLabels: Record<NonNullable<RelationOption['kind']>, string> = {
  contacts: 'Contact',
  properties: 'Property',
  units: 'Unit',
  tags: 'Tag',
};

function optionSearchHaystack(option: RelationOption): string {
  const parts = [option.label];
  if (option.propertyName) {
    parts.push(option.propertyName);
  }
  if (option.kind) {
    parts.push(kindLabels[option.kind]);
  }
  return parts.join(' ');
}

function selectedOptionLabel(option: RelationOption | undefined, id: string) {
  if (option) {
    return optionDisplayLabel(option);
  }
  return `…${id.slice(-6)}`;
}

function OptionRowButton({
  option,
  selected,
  toggle,
  variant = 'default',
}: {
  option: RelationOption;
  selected: boolean;
  toggle: (id: string) => void;
  variant?: 'default' | 'property' | 'unit';
}) {
  const isProperty = variant === 'property';
  const isUnit = variant === 'unit';

  return (
    <button
      aria-selected={selected}
      className={cn(
        'relative flex w-full cursor-default items-center rounded-md text-left text-sm outline-none select-none hover:bg-muted focus:bg-muted focus:text-foreground',
        isProperty && 'gap-2 px-2.5 py-2 font-medium',
        isUnit && 'gap-2 py-1.5 pr-8 pl-5 text-[13px]',
        !isProperty && !isUnit && 'py-1.5 pr-8 pl-2',
        selected &&
          (isProperty
            ? 'bg-emerald-500/10 text-emerald-900 hover:bg-emerald-500/15 dark:text-emerald-100'
            : isUnit
              ? 'bg-violet-500/10 font-medium text-violet-900 hover:bg-violet-500/15 dark:text-violet-100'
              : 'bg-muted/70 font-medium')
      )}
      onClick={() => toggle(option.id)}
      role="option"
      type="button"
    >
      {isProperty ? (
        <Building2
          aria-hidden
          className={cn(
            'size-4 shrink-0',
            selected ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'
          )}
        />
      ) : isUnit ? (
        <DoorOpen
          aria-hidden
          className={cn(
            'size-3.5 shrink-0',
            selected ? 'text-violet-600 dark:text-violet-400' : 'text-muted-foreground'
          )}
        />
      ) : null}

      {option.propertyName && !isProperty && !isUnit ? (
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate font-medium">{option.label}</span>
          <span className="truncate text-xs text-muted-foreground">
            {option.propertyName}
          </span>
        </span>
      ) : option.kind && !isProperty && !isUnit ? (
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate font-medium">{option.label}</span>
          <span className="truncate text-xs text-muted-foreground">
            {kindLabels[option.kind]}
          </span>
        </span>
      ) : (
        <span className="truncate">{option.label}</span>
      )}
      {selected ? (
        <Check
          aria-hidden
          className={cn(
            'absolute right-2 size-4',
            isProperty && 'text-emerald-600 dark:text-emerald-400',
            isUnit && 'text-violet-600 dark:text-violet-400',
            !isProperty && !isUnit && 'text-primary'
          )}
        />
      ) : null}
    </button>
  );
}

function renderOptionButton(
  option: RelationOption,
  selected: boolean,
  toggle: (id: string) => void,
  variant: 'default' | 'property' | 'unit' = 'default'
) {
  return (
    <li key={option.id} role="presentation">
      <OptionRowButton
        option={option}
        selected={selected}
        toggle={toggle}
        variant={variant}
      />
    </li>
  );
}

function renderPropertyUnitGroup(
  group: RelationPropertyGroup,
  selectedIds: string[],
  toggle: (id: string) => void
) {
  const propertySelected = selectedIds.includes(group.property.id);

  if (group.units.length === 0) {
    return renderOptionButton(
      group.property,
      propertySelected,
      toggle,
      'property'
    );
  }

  return (
    <li key={`property-group-${group.property.id}`} className="mb-2" role="presentation">
      <div className="mx-1 overflow-hidden rounded-lg border border-border/60 bg-gradient-to-b from-muted/20 to-background shadow-sm">
        <OptionRowButton
          option={group.property}
          selected={propertySelected}
          toggle={toggle}
          variant="property"
        />
        <ul
          aria-label={`Units in ${group.property.label}`}
          className="ml-3.5 border-l-2 border-violet-500/20 py-1"
          role="group"
        >
          {group.units.map((unit) =>
            renderOptionButton(
              unit,
              selectedIds.includes(unit.id),
              toggle,
              'unit'
            )
          )}
        </ul>
      </div>
    </li>
  );
}

export function SearchableMultiSelect({
  label,
  placeholder = 'Select…',
  options,
  optionGroups,
  selectedIds,
  onChange,
  emptyMessage = 'No options',
  disabled = false,
  open: openProp,
  onOpenChange,
  searchQuery,
  onSearchQueryChange,
  isLoading = false,
  isFetching = false,
  isFetchingMore = false,
  hasMore = false,
  onLoadMore,
}: SearchableMultiSelectProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [uncontrolledQuery, setUncontrolledQuery] = useState('');
  const [dropdownPosition, setDropdownPosition] = useState<DropdownPosition | null>(
    null
  );
  const open = openProp ?? uncontrolledOpen;
  const query = searchQuery ?? uncontrolledQuery;

  const setOpen = (next: boolean) => {
    if (openProp === undefined) {
      setUncontrolledOpen(next);
    }
    onOpenChange?.(next);
  };

  const setQuery = (next: string) => {
    if (searchQuery === undefined) {
      setUncontrolledQuery(next);
    }
    onSearchQueryChange?.(next);
  };

  const filteredGroups = useMemo(() => {
    const groups =
      optionGroups ??
      [{ label, options } satisfies RelationOptionGroup];

    if (!query.trim()) {
      return groups;
    }

    return groups
      .map((group) => {
        if (group.propertyGroups) {
          const propertyGroups = filterPropertyUnitGroups(
            group.propertyGroups,
            query
          );
          if (propertyGroups.length === 0) {
            return null;
          }
          return { ...group, propertyGroups };
        }

        const options = (group.options ?? []).filter((option) =>
          matchesSearchText(optionSearchHaystack(option), query)
        );
        if (options.length === 0) {
          return null;
        }
        return { ...group, options };
      })
      .filter((group): group is RelationOptionGroup => group != null);
  }, [optionGroups, query, label]);

  const filtered = useMemo(
    () =>
      filteredGroups.flatMap((group) => {
        if (group.propertyGroups) {
          return group.propertyGroups.flatMap((propertyGroup) => [
            propertyGroup.property,
            ...propertyGroup.units,
          ]);
        }
        return group.options ?? [];
      }),
    [filteredGroups]
  );

  const hasPropertyGroups = filteredGroups.some(
    (group) => (group.propertyGroups?.length ?? 0) > 0
  );

  useEffect(() => {
    if (!open) {
      setDropdownPosition(null);
      if (searchQuery === undefined) {
        setUncontrolledQuery('');
      }
      return;
    }

    function updateDropdownPosition() {
      const trigger = triggerRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();

      setDropdownPosition({
        top: rect.bottom + DROPDOWN_GAP_PX,
        left: rect.left,
        width: rect.width,
      });
    }

    updateDropdownPosition();
    window.addEventListener('resize', updateDropdownPosition);
    window.addEventListener('scroll', updateDropdownPosition, true);

    return () => {
      window.removeEventListener('resize', updateDropdownPosition);
      window.removeEventListener('scroll', updateDropdownPosition, true);
    };
  }, [open, searchQuery]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (dropdownRef.current?.contains(target)) return;
      setOpen(false);
    }

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open || !hasMore || !onLoadMore) return;

    const list = listRef.current;
    if (!list) return;

    function handleScroll() {
      if (!list) return;
      const remaining =
        list.scrollHeight - list.scrollTop - list.clientHeight;
      if (remaining < 48 && !isFetchingMore) {
        onLoadMore?.();
      }
    }

    list.addEventListener('scroll', handleScroll, { passive: true });
    return () => list.removeEventListener('scroll', handleScroll);
  }, [open, hasMore, onLoadMore, isFetchingMore]);

  function toggle(id: string) {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((value) => value !== id)
        : [...selectedIds, id]
    );
  }

  function remove(id: string) {
    onChange(selectedIds.filter((value) => value !== id));
  }

  const optionById = useMemo(() => {
    const map = new Map<string, RelationOption>();
    for (const option of options) {
      map.set(option.id, option);
    }
    return map;
  }, [options]);

  const selectedEntries = selectedIds.map((id) => ({
    id,
    option: optionById.get(id),
  }));

  const isServerSearch = onSearchQueryChange !== undefined;
  const showInitialLoading =
    (isLoading || (isServerSearch && isFetching && !isFetchingMore)) &&
    filtered.length === 0;
  const showEmpty =
    !showInitialLoading &&
    filtered.length === 0 &&
    !isFetching &&
    !isFetchingMore;

  const dropdownPanel = open && dropdownPosition ? (
    <div
      className="fixed z-50 overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10"
      ref={dropdownRef}
      style={{
        top: dropdownPosition.top,
        left: dropdownPosition.left,
        width: dropdownPosition.width,
        maxHeight: DROPDOWN_MAX_HEIGHT_PX,
      }}
    >
      <div className="border-b border-border/60 p-2">
        <Input
          autoFocus
          className="h-8"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => event.stopPropagation()}
          placeholder={`Search ${label.toLowerCase()}…`}
          value={query}
        />
      </div>

      <ul
        aria-label={label}
        aria-multiselectable
        className="max-h-48 overflow-y-auto p-1"
        ref={listRef}
        role="listbox"
      >
        {showInitialLoading ? (
          <li className="flex items-center justify-center gap-2 px-2 py-6 text-xs text-muted-foreground">
            <Loader2 aria-hidden className="size-4 animate-spin" />
            Loading…
          </li>
        ) : showEmpty ? (
          <li className="px-2 py-6 text-center text-xs text-muted-foreground">
            {emptyMessage}
          </li>
        ) : hasPropertyGroups ? (
          filteredGroups.flatMap((group) => {
            if (group.propertyGroups?.length) {
              return [
                <li
                  className="pointer-events-none px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                  key={`${group.label}-heading`}
                  role="presentation"
                >
                  {group.label}
                </li>,
                ...group.propertyGroups.map((propertyGroup) =>
                  renderPropertyUnitGroup(propertyGroup, selectedIds, toggle)
                ),
              ];
            }

            return [
              <li
                className="pointer-events-none px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                key={`${group.label}-heading`}
                role="presentation"
              >
                {group.label}
              </li>,
              ...(group.options ?? []).map((option) =>
                renderOptionButton(
                  option,
                  selectedIds.includes(option.id),
                  toggle
                )
              ),
            ];
          })
        ) : optionGroups && optionGroups.length > 0 ? (
          filteredGroups.flatMap((group) => [
            <li
              className="pointer-events-none px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
              key={`${group.label}-heading`}
              role="presentation"
            >
              {group.label}
            </li>,
            ...(group.options ?? []).map((option) =>
              renderOptionButton(
                option,
                selectedIds.includes(option.id),
                toggle
              )
            ),
          ])
        ) : (
          filtered.map((option) =>
            renderOptionButton(
              option,
              selectedIds.includes(option.id),
              toggle
            )
          )
        )}

        {isFetchingMore ? (
          <li className="flex items-center justify-center gap-2 px-2 py-2 text-xs text-muted-foreground">
            <Loader2 aria-hidden className="size-3.5 animate-spin" />
            Loading more…
          </li>
        ) : null}
      </ul>

      {selectedIds.length > 0 ? (
        <div className="flex items-center justify-between border-t border-border/60 bg-muted/20 px-2 py-1.5">
          <span className="text-xs text-muted-foreground">
            {selectedIds.length} selected
            {isFetching && !showInitialLoading ? ' · refreshing…' : ''}
          </span>
          <button
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
            onClick={() => onChange([])}
            type="button"
          >
            Clear all
          </button>
        </div>
      ) : isFetching && !showInitialLoading ? (
        <div className="border-t border-border/60 bg-muted/20 px-2 py-1.5 text-xs text-muted-foreground">
          Refreshing…
        </div>
      ) : null}
    </div>
  ) : null;

  return (
    <div className="space-y-1.5" ref={rootRef}>
      <Label className="text-xs text-muted-foreground">{label}</Label>

      <div className="relative" ref={triggerRef}>
        <div
          aria-expanded={open}
          aria-haspopup="listbox"
          className={cn(
            'flex min-h-9 w-full items-start gap-1.5 rounded-lg border border-input bg-background px-2 py-1.5 text-sm transition-colors outline-none focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30',
            disabled && 'cursor-not-allowed opacity-50'
          )}
          role="combobox"
        >
          <div
            className={cn(
              'flex min-w-0 flex-1 cursor-pointer items-start',
              selectedIds.length === 0 && 'min-h-5 items-center'
            )}
            onClick={() => {
              if (!disabled) setOpen(!open);
            }}
            onKeyDown={(event) => {
              if (disabled) return;
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setOpen(!open);
              }
            }}
            role="button"
            tabIndex={disabled ? -1 : 0}
          >
            {selectedEntries.length > 0 ? (
              <span className="flex max-h-24 min-w-0 flex-1 flex-wrap gap-1 overflow-y-auto pr-1">
                {selectedEntries.map(({ id, option }) => (
                  <span
                    className="inline-flex max-w-full items-center gap-0.5 rounded-md bg-primary/10 py-0.5 pr-0.5 pl-1.5 text-xs font-medium text-foreground ring-1 ring-primary/15"
                    key={id}
                  >
                    <span className="truncate">
                      {selectedOptionLabel(option, id)}
                    </span>
                    <button
                      aria-label={`Remove ${selectedOptionLabel(option, id)}`}
                      className="shrink-0 rounded-sm p-0.5 text-muted-foreground hover:bg-primary/15 hover:text-foreground"
                      disabled={disabled}
                      onClick={(event) => {
                        event.stopPropagation();
                        remove(id);
                      }}
                      type="button"
                    >
                      <X aria-hidden className="size-3" />
                    </button>
                  </span>
                ))}
              </span>
            ) : (
              <span className="truncate text-muted-foreground">{placeholder}</span>
            )}
          </div>

          <button
            aria-label={`Open ${label} options`}
            className="mt-0.5 shrink-0 rounded-sm p-0.5 text-muted-foreground hover:text-foreground disabled:cursor-not-allowed"
            disabled={disabled}
            onClick={() => setOpen(!open)}
            type="button"
          >
            {isFetching && !open ? (
              <Loader2 aria-hidden className="size-4 animate-spin" />
            ) : (
              <ChevronDown
                aria-hidden
                className={cn(
                  'size-4 transition-transform',
                  open && 'rotate-180'
                )}
              />
            )}
          </button>
        </div>

        {typeof document !== 'undefined' && dropdownPanel
          ? createPortal(dropdownPanel, document.body)
          : null}
      </div>
    </div>
  );
}
