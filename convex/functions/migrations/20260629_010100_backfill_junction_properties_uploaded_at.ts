import type { Id } from '../_generated/dataModel';
import { defineMigration } from '../generated/migrations.gen';

export const migration = defineMigration({
  id: '20260629_010100_backfill_junction_properties_uploaded_at',
  description: 'Backfill documentUploadedAt on documentProperties from parent document',
  up: {
    table: 'documentProperties',
    migrateOne: async (ctx, row) => {
      if (row.documentUploadedAt != null) return;

      const document = await ctx.db.get(row.documentId as Id<'documents'>);
      return {
        documentUploadedAt: document?.uploadedAt ?? 0,
      };
    },
  },
});
