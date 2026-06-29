import type { Id } from '../_generated/dataModel';
import { defineMigration } from '../generated/migrations.gen';

export const migration = defineMigration({
  id: '20260629_010300_backfill_junction_tags_uploaded_at',
  description: 'Backfill documentUploadedAt on documentTags from parent document',
  up: {
    table: 'documentTags',
    migrateOne: async (ctx, row) => {
      if (row.documentUploadedAt != null) return;

      const document = await ctx.db.get(row.documentId as Id<'documents'>);
      return {
        documentUploadedAt: document?.uploadedAt ?? 0,
      };
    },
  },
});
