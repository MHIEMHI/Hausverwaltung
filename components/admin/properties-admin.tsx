'use client';

import { useMutation } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';

import { AdminSection } from '@/components/admin/admin-section';
import { AdminTableActions } from '@/components/admin/admin-table-actions';
import { useAdminSearchList } from '@/components/admin/use-admin-search-list';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCRPC } from '@/lib/convex/crpc';

export function PropertiesAdmin() {
  const crpc = useCRPC();
  const create = useMutation(crpc.properties.create.mutationOptions());
  const update = useMutation(crpc.properties.update.mutationOptions());
  const remove = useMutation(crpc.properties.remove.mutationOptions());

  const {
    searchQuery,
    setSearchQuery,
    items: properties,
    totalCount,
    filteredCount,
    isFiltering,
    isLoading,
    hasMore,
    loadMore,
    isLoadingMore,
    invalidateList,
  } = useAdminSearchList({
    entityKey: 'properties',
    search: (client, args) => client.properties.search.query(args),
    count: (client) => client.properties.count.query({}),
  });

  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const isSaving = create.isPending || update.isPending;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = name.trim();
    if (!value) return;

    if (editingId) {
      await update.mutateAsync({ id: editingId, name: value });
    } else {
      await create.mutateAsync({ name: value });
    }
    setName('');
    setEditingId(null);
    await invalidateList();
  }

  function cancelEdit() {
    setEditingId(null);
    setName('');
  }

  async function handleDelete(id: string) {
    await remove.mutateAsync({ id });
    await invalidateList();
  }

  return (
    <AdminSection
      count={totalCount}
      description="Define buildings or sites before adding units."
      filteredCount={filteredCount}
      form={
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2 sm:max-w-md">
            <Label htmlFor="property-name">Property name</Label>
            <Input
              id="property-name"
              onChange={(event) => setName(event.target.value)}
              placeholder="Musterstraße 12"
              value={name}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={isSaving} size="sm" type="submit">
              <Plus aria-hidden className="size-4" />
              {editingId ? 'Save changes' : 'Add property'}
            </Button>
            {editingId ? (
              <Button onClick={cancelEdit} size="sm" type="button" variant="ghost">
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      }
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      onLoadMore={loadMore}
      onSearchQueryChange={setSearchQuery}
      searchId="properties-admin-search"
      searchPlaceholder="Search properties…"
      searchQuery={searchQuery}
      title="Properties"
    >
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="pl-4">Name</TableHead>
            <TableHead className="w-40 pr-4 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {properties.map((property) => (
            <TableRow key={property.id}>
              <TableCell className="pl-4 font-medium">{property.name}</TableCell>
              <TableCell className="pr-4">
                <AdminTableActions
                  deletePending={remove.isPending}
                  onDelete={() => void handleDelete(property.id)}
                  onEdit={() => {
                    setEditingId(property.id);
                    setName(property.name);
                  }}
                />
              </TableCell>
            </TableRow>
          ))}
          {!isLoading && totalCount === 0 ? (
            <TableRow>
              <TableCell className="py-8 text-center text-muted-foreground" colSpan={2}>
                No properties yet. Add your first property above.
              </TableCell>
            </TableRow>
          ) : !isLoading && isFiltering && properties.length === 0 ? (
            <TableRow>
              <TableCell className="py-8 text-center text-muted-foreground" colSpan={2}>
                No properties match your search.
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </AdminSection>
  );
}
