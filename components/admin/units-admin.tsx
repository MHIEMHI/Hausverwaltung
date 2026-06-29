'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';

import { AdminSection } from '@/components/admin/admin-section';
import { AdminTableActions } from '@/components/admin/admin-table-actions';
import { useAdminSearchList } from '@/components/admin/use-admin-search-list';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCRPC } from '@/lib/convex/crpc';

const emptyForm = { name: '', propertyId: '' };

export function UnitsAdmin() {
  const crpc = useCRPC();
  const properties = useQuery(crpc.properties.list.queryOptions());
  const create = useMutation(crpc.units.create.mutationOptions());
  const update = useMutation(crpc.units.update.mutationOptions());
  const remove = useMutation(crpc.units.remove.mutationOptions());

  const {
    searchQuery,
    setSearchQuery,
    items: units,
    totalCount,
    filteredCount,
    isFiltering,
    isLoading,
    hasMore,
    loadMore,
    isLoadingMore,
    invalidateList,
  } = useAdminSearchList({
    entityKey: 'units',
    search: (client, args) => client.units.search.query(args),
    count: (client) => client.units.count.query({}),
  });

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const hasProperties = (properties.data?.length ?? 0) > 0;
  const isSaving = create.isPending || update.isPending;
  const propertyItems = useMemo(
    () =>
      properties.data?.map((property) => ({
        value: property.id,
        label: property.name,
      })) ?? [],
    [properties.data]
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = form.name.trim();
    if (!name || !form.propertyId) return;

    if (editingId) {
      await update.mutateAsync({
        id: editingId,
        name,
        propertyId: form.propertyId,
      });
    } else {
      await create.mutateAsync({ name, propertyId: form.propertyId });
    }
    setForm(emptyForm);
    setEditingId(null);
    await invalidateList();
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function handleDelete(id: string) {
    await remove.mutateAsync({ id });
    await invalidateList();
  }

  return (
    <AdminSection
      count={totalCount}
      description="Assign each unit to exactly one property."
      filteredCount={filteredCount}
      emptyHint={
        !hasProperties
          ? 'Create a property first — units must belong to a property.'
          : undefined
      }
      form={
        hasProperties ? (
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="unit-name">Unit name / identifier</Label>
                <Input
                  id="unit-name"
                  onChange={(event) =>
                    setForm((f) => ({ ...f, name: event.target.value }))
                  }
                  placeholder="Apartment 3B"
                  value={form.name}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit-property">Property</Label>
                <Select
                  items={propertyItems}
                  onValueChange={(propertyId) =>
                    setForm((f) => ({ ...f, propertyId: propertyId ?? '' }))
                  }
                  value={form.propertyId || null}
                >
                  <SelectTrigger className="w-full" id="unit-property">
                    <SelectValue placeholder="Select property…" />
                  </SelectTrigger>
                  <SelectContent>
                    {properties.data?.map((property) => (
                      <SelectItem key={property.id} value={property.id}>
                        {property.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button disabled={isSaving} size="sm" type="submit">
                <Plus aria-hidden className="size-4" />
                {editingId ? 'Save changes' : 'Add unit'}
              </Button>
              {editingId ? (
                <Button onClick={cancelEdit} size="sm" type="button" variant="ghost">
                  Cancel
                </Button>
              ) : null}
            </div>
          </form>
        ) : null
      }
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      onLoadMore={loadMore}
      onSearchQueryChange={setSearchQuery}
      searchId="units-admin-search"
      searchPlaceholder="Search units or properties…"
      searchQuery={searchQuery}
      title="Units"
    >
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="pl-4">Unit</TableHead>
            <TableHead>Property</TableHead>
            <TableHead className="w-40 pr-4 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {units.map((unit) => (
            <TableRow key={unit.id}>
              <TableCell className="pl-4 font-medium">{unit.name}</TableCell>
              <TableCell className="text-muted-foreground">{unit.propertyName}</TableCell>
              <TableCell className="pr-4">
                <AdminTableActions
                  deletePending={remove.isPending}
                  onDelete={() => void handleDelete(unit.id)}
                  onEdit={() => {
                    setEditingId(unit.id);
                    setForm({ name: unit.name, propertyId: unit.propertyId });
                  }}
                />
              </TableCell>
            </TableRow>
          ))}
          {!isLoading && totalCount === 0 ? (
            <TableRow>
              <TableCell className="py-8 text-center text-muted-foreground" colSpan={3}>
                No units yet. Add your first unit above.
              </TableCell>
            </TableRow>
          ) : !isLoading && isFiltering && units.length === 0 ? (
            <TableRow>
              <TableCell className="py-8 text-center text-muted-foreground" colSpan={3}>
                No units match your search.
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </AdminSection>
  );
}
