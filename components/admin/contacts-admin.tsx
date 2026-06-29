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

const emptyForm = { firstName: '', lastName: '' };

export function ContactsAdmin() {
  const crpc = useCRPC();
  const create = useMutation(crpc.contacts.create.mutationOptions());
  const update = useMutation(crpc.contacts.update.mutationOptions());
  const remove = useMutation(crpc.contacts.remove.mutationOptions());

  const {
    searchQuery,
    setSearchQuery,
    items: contacts,
    totalCount,
    filteredCount,
    isFiltering,
    isLoading,
    hasMore,
    loadMore,
    isLoadingMore,
    invalidateList,
  } = useAdminSearchList({
    entityKey: 'contacts',
    search: (client, args) => client.contacts.search.query(args),
    count: (client) => client.contacts.count.query({}),
  });

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const isSaving = create.isPending || update.isPending;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    if (!firstName || !lastName) return;

    if (editingId) {
      await update.mutateAsync({ id: editingId, firstName, lastName });
    } else {
      await create.mutateAsync({ firstName, lastName });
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
      description="Add people who can be linked to documents and units."
      filteredCount={filteredCount}
      form={
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="contact-first-name">First name</Label>
              <Input
                id="contact-first-name"
                onChange={(event) =>
                  setForm((f) => ({ ...f, firstName: event.target.value }))
                }
                placeholder="Anna"
                value={form.firstName}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contact-last-name">Last name</Label>
              <Input
                id="contact-last-name"
                onChange={(event) =>
                  setForm((f) => ({ ...f, lastName: event.target.value }))
                }
                placeholder="Schmidt"
                value={form.lastName}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={isSaving} size="sm" type="submit">
              <Plus aria-hidden className="size-4" />
              {editingId ? 'Save changes' : 'Add contact'}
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
      searchId="contacts-admin-search"
      searchPlaceholder="Search contacts…"
      searchQuery={searchQuery}
      title="Contacts"
    >
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="pl-4">First name</TableHead>
            <TableHead>Last name</TableHead>
            <TableHead className="w-40 pr-4 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {contacts.map((contact) => (
            <TableRow key={contact.id}>
              <TableCell className="pl-4 font-medium">{contact.firstName}</TableCell>
              <TableCell>{contact.lastName}</TableCell>
              <TableCell className="pr-4">
                <AdminTableActions
                  deletePending={remove.isPending}
                  onDelete={() => void handleDelete(contact.id)}
                  onEdit={() => {
                    setEditingId(contact.id);
                    setForm({
                      firstName: contact.firstName,
                      lastName: contact.lastName,
                    });
                  }}
                />
              </TableCell>
            </TableRow>
          ))}
          {!isLoading && totalCount === 0 ? (
            <TableRow>
              <TableCell className="py-8 text-center text-muted-foreground" colSpan={3}>
                No contacts yet. Add your first contact above.
              </TableCell>
            </TableRow>
          ) : !isLoading && isFiltering && contacts.length === 0 ? (
            <TableRow>
              <TableCell className="py-8 text-center text-muted-foreground" colSpan={3}>
                No contacts match your search.
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </AdminSection>
  );
}
