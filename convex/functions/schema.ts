import {
  convexTable,
  defineSchema,
  id,
  index,
  integer,
  text,
  textEnum,
  timestamp,
  uniqueIndex,
} from 'kitcn/orm';

const orgId = () => text().notNull();

export const documentFileCategory = textEnum([
  'image',
  'video',
  'pdf',
  'audio',
  'document',
  'other',
] as const);

export const contactsTable = convexTable(
  'contacts',
  {
    orgId: orgId(),
    firstName: text().notNull(),
    lastName: text().notNull(),
  },
  (t) => [index('by_org').on(t.orgId)]
);

export const propertiesTable = convexTable(
  'properties',
  {
    orgId: orgId(),
    name: text().notNull(),
  },
  (t) => [index('by_org').on(t.orgId)]
);

export const unitsTable = convexTable(
  'units',
  {
    orgId: orgId(),
    name: text().notNull(),
    propertyId: id('properties').notNull(),
  },
  (t) => [
    index('by_org').on(t.orgId),
    index('by_property_and_org').on(t.orgId, t.propertyId),
  ]
);

export const tagsTable = convexTable(
  'tags',
  {
    orgId: orgId(),
    name: text().notNull(),
  },
  (t) => [index('by_org').on(t.orgId)]
);

export const documentsTable = convexTable(
  'documents',
  {
    orgId: orgId(),
    title: text().notNull(),
    description: text(),
    fileCategory: documentFileCategory.notNull(),
    uploadedAt: timestamp().notNull(),
    storageKey: text().notNull(),
    originalFileName: text().notNull(),
    mimeType: text().notNull(),
    fileSizeBytes: integer().notNull(),
  },
  (t) => [
    index('by_org').on(t.orgId),
    index('by_org_and_uploaded_at').on(t.orgId, t.uploadedAt),
  ]
);

export const documentContactsTable = convexTable(
  'documentContacts',
  {
    orgId: orgId(),
    documentId: id('documents').notNull(),
    contactId: id('contacts').notNull(),
  },
  (t) => [
    index('by_org').on(t.orgId),
    index('by_document_and_org').on(t.orgId, t.documentId),
    index('by_contact_and_org').on(t.orgId, t.contactId),
    uniqueIndex('unique_document_contact').on(
      t.orgId,
      t.documentId,
      t.contactId
    ),
  ]
);

export const documentPropertiesTable = convexTable(
  'documentProperties',
  {
    orgId: orgId(),
    documentId: id('documents').notNull(),
    propertyId: id('properties').notNull(),
  },
  (t) => [
    index('by_org').on(t.orgId),
    index('by_document_and_org').on(t.orgId, t.documentId),
    index('by_property_and_org').on(t.orgId, t.propertyId),
    uniqueIndex('unique_document_property').on(
      t.orgId,
      t.documentId,
      t.propertyId
    ),
  ]
);

export const documentUnitsTable = convexTable(
  'documentUnits',
  {
    orgId: orgId(),
    documentId: id('documents').notNull(),
    unitId: id('units').notNull(),
  },
  (t) => [
    index('by_org').on(t.orgId),
    index('by_document_and_org').on(t.orgId, t.documentId),
    index('by_unit_and_org').on(t.orgId, t.unitId),
    uniqueIndex('unique_document_unit').on(t.orgId, t.documentId, t.unitId),
  ]
);

export const documentTagsTable = convexTable(
  'documentTags',
  {
    orgId: orgId(),
    documentId: id('documents').notNull(),
    tagId: id('tags').notNull(),
  },
  (t) => [
    index('by_org').on(t.orgId),
    index('by_document_and_org').on(t.orgId, t.documentId),
    index('by_tag_and_org').on(t.orgId, t.tagId),
    uniqueIndex('unique_document_tag').on(t.orgId, t.documentId, t.tagId),
  ]
);

export const tables = {
  contacts: contactsTable,
  properties: propertiesTable,
  units: unitsTable,
  tags: tagsTable,
  documents: documentsTable,
  documentContacts: documentContactsTable,
  documentProperties: documentPropertiesTable,
  documentUnits: documentUnitsTable,
  documentTags: documentTagsTable,
};

export default defineSchema(tables).relations((r) => ({
  contacts: {
    documentContacts: r.many.documentContacts(),
    documents: r.many.documents({
      from: r.contacts.id.through(r.documentContacts.contactId),
      to: r.documents.id.through(r.documentContacts.documentId),
      alias: 'contact-documents',
    }),
  },
  properties: {
    units: r.many.units(),
    documentProperties: r.many.documentProperties(),
    documents: r.many.documents({
      from: r.properties.id.through(r.documentProperties.propertyId),
      to: r.documents.id.through(r.documentProperties.documentId),
      alias: 'property-documents',
    }),
  },
  units: {
    property: r.one.properties({
      from: r.units.propertyId,
      to: r.properties.id,
    }),
    documentUnits: r.many.documentUnits(),
    documents: r.many.documents({
      from: r.units.id.through(r.documentUnits.unitId),
      to: r.documents.id.through(r.documentUnits.documentId),
      alias: 'unit-documents',
    }),
  },
  tags: {
    documentTags: r.many.documentTags(),
    documents: r.many.documents({
      from: r.tags.id.through(r.documentTags.tagId),
      to: r.documents.id.through(r.documentTags.documentId),
      alias: 'tag-documents',
    }),
  },
  documents: {
    documentContacts: r.many.documentContacts(),
    documentProperties: r.many.documentProperties(),
    documentUnits: r.many.documentUnits(),
    documentTags: r.many.documentTags(),
    contacts: r.many.contacts({
      from: r.documents.id.through(r.documentContacts.documentId),
      to: r.contacts.id.through(r.documentContacts.contactId),
      alias: 'document-contacts',
    }),
    properties: r.many.properties({
      from: r.documents.id.through(r.documentProperties.documentId),
      to: r.properties.id.through(r.documentProperties.propertyId),
      alias: 'document-properties',
    }),
    units: r.many.units({
      from: r.documents.id.through(r.documentUnits.documentId),
      to: r.units.id.through(r.documentUnits.unitId),
      alias: 'document-units',
    }),
    tags: r.many.tags({
      from: r.documents.id.through(r.documentTags.documentId),
      to: r.tags.id.through(r.documentTags.tagId),
      alias: 'document-tags',
    }),
  },
  documentContacts: {
    document: r.one.documents({
      from: r.documentContacts.documentId,
      to: r.documents.id,
    }),
    contact: r.one.contacts({
      from: r.documentContacts.contactId,
      to: r.contacts.id,
    }),
  },
  documentProperties: {
    document: r.one.documents({
      from: r.documentProperties.documentId,
      to: r.documents.id,
    }),
    property: r.one.properties({
      from: r.documentProperties.propertyId,
      to: r.properties.id,
    }),
  },
  documentUnits: {
    document: r.one.documents({
      from: r.documentUnits.documentId,
      to: r.documents.id,
    }),
    unit: r.one.units({
      from: r.documentUnits.unitId,
      to: r.units.id,
    }),
  },
  documentTags: {
    document: r.one.documents({
      from: r.documentTags.documentId,
      to: r.documents.id,
    }),
    tag: r.one.tags({
      from: r.documentTags.tagId,
      to: r.tags.id,
    }),
  },
}));
