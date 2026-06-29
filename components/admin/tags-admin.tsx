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

export function TagsAdmin() {
  const crpc = useCRPC();
  const create = useMutation(crpc.tags.create.mutationOptions());
  const update = useMutation(crpc.tags.update.mutationOptions());
  const remove = useMutation(crpc.tags.remove.mutationOptions());

  const {
    searchQuery,
    setSearchQuery,
    items: tags,
    totalCount,
    filteredCount,
    isFiltering,
    isLoading,
    hasMore,
    loadMore,
    isLoadingMore,
    invalidateList,
  } = useAdminSearchList({
    entityKey: 'tags',
    search: (client, args) => client.tags.search.query(args),
    count: (client) => client.tags.count.query({}),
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
      description="Use tags to group and filter documents across your library."
      filteredCount={filteredCount}
      form={
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2 sm:max-w-md">
            <Label htmlFor="tag-name">Tag name</Label>
            <Input
              id="tag-name"
              onChange={(event) => setName(event.target.value)}
              placeholder="Lease agreement"
              value={name}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={isSaving} size="sm" type="submit">
              <Plus aria-hidden className="size-4" />
              {editingId ? 'Save changes' : 'Add tag'}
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
      searchId="tags-admin-search"
      searchPlaceholder="Search tags…"
      searchQuery={searchQuery}
      title="Tags"
    >
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="pl-4">Name</TableHead>
            <TableHead className="w-40 pr-4 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tags.map((tag) => (
            <TableRow key={tag.id}>
              <TableCell className="pl-4 font-medium">{tag.name}</TableCell>
              <TableCell className="pr-4">
                <AdminTableActions
                  deletePending={remove.isPending}
                  onDelete={() => void handleDelete(tag.id)}
                  onEdit={() => {
                    setEditingId(tag.id);
                    setName(tag.name);
                  }}
                />
              </TableCell>
            </TableRow>
          ))}
          {!isLoading && totalCount === 0 ? (
            <TableRow>
              <TableCell className="py-8 text-center text-muted-foreground" colSpan={2}>
                No tags yet. Add your first tag above.
              </TableCell>
            </TableRow>
          ) : !isLoading && isFiltering && tags.length === 0 ? (
            <TableRow>
              <TableCell className="py-8 text-center text-muted-foreground" colSpan={2}>
                No tags match your search.
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </AdminSection>
  );
}
