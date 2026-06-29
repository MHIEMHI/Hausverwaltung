'use client';

import { Pencil, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';

type AdminTableActionsProps = {
  onEdit: () => void;
  onDelete: () => void;
  deletePending?: boolean;
};

export function AdminTableActions({
  onEdit,
  onDelete,
  deletePending,
}: AdminTableActionsProps) {
  return (
    <div className="flex justify-end gap-1">
      <Button onClick={onEdit} size="xs" type="button" variant="outline">
        <Pencil aria-hidden className="size-3.5" />
        Edit
      </Button>
      <Button
        disabled={deletePending}
        onClick={onDelete}
        size="xs"
        type="button"
        variant="destructive"
      >
        <Trash2 aria-hidden className="size-3.5" />
        Delete
      </Button>
    </div>
  );
}
