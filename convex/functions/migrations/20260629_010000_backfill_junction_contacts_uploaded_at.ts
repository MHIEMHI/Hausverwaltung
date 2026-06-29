import type { Id } from '../_generated/dataModel';
import { defineMigration } from '../generated/migrations.gen';

export const migration = defineMigration({
  id: '20260629_010000_backfill_junction_contacts_uploaded_at',
  description: 'Backfill documentUploadedAt on documentContacts from parent document',
  up: {
    table: 'documentContacts',
    migrateOne: async (ctx, row) => {
      if (row.documentUploadedAt != null) return;

      const document = await ctx.db.get(row.documentId as Id<'documents'>);
      return {
        documentUploadedAt: document?.uploadedAt ?? 0,
      };
    },
  },
});
