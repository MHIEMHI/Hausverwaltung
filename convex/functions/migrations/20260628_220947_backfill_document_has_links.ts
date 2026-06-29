import { defineMigration } from '../generated/migrations.gen';

export const migration = defineMigration({
  id: '20260628_220947_backfill_document_has_links',
  description: 'Backfill has*Links booleans from denormalized link counts',
  up: {
    table: 'documents',
    migrateOne: async (_ctx, doc) => {
      const contactLinkCount = doc.contactLinkCount ?? 0;
      const propertyLinkCount = doc.propertyLinkCount ?? 0;
      const unitLinkCount = doc.unitLinkCount ?? 0;
      const tagLinkCount = doc.tagLinkCount ?? 0;
      const hasContactLinks = doc.hasContactLinks ?? contactLinkCount > 0;
      const hasPropertyLinks = doc.hasPropertyLinks ?? propertyLinkCount > 0;
      const hasUnitLinks = doc.hasUnitLinks ?? unitLinkCount > 0;
      const hasTagLinks = doc.hasTagLinks ?? tagLinkCount > 0;

      if (
        doc.contactLinkCount === contactLinkCount &&
        doc.propertyLinkCount === propertyLinkCount &&
        doc.unitLinkCount === unitLinkCount &&
        doc.tagLinkCount === tagLinkCount &&
        doc.hasContactLinks === hasContactLinks &&
        doc.hasPropertyLinks === hasPropertyLinks &&
        doc.hasUnitLinks === hasUnitLinks &&
        doc.hasTagLinks === hasTagLinks
      ) {
        return;
      }

      return {
        contactLinkCount,
        propertyLinkCount,
        unitLinkCount,
        tagLinkCount,
        hasContactLinks,
        hasPropertyLinks,
        hasUnitLinks,
        hasTagLinks,
      };
    },
  },
});
