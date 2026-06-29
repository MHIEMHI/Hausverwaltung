import {
  boolean,
  convexTable,
  defineSchema,
  id,
  index,
  integer,
  json,
  text,
  textEnum,
  timestamp,
  uniqueIndex,
} from 'kitcn/orm';

import {
  cascadeDeleteContactRelations,
  cascadeDeletePropertyRelations,
  cascadeDeleteTagRelations,
  cascadeDeleteUnitRelations,
} from '../lib/document-relations';
import type { Id } from './_generated/dataModel';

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
    propertyId: id('properties')
      .notNull()
      .references(() => propertiesTable.id),
  },
  (t) => [
    index('by_org').on(t.orgId),
    index('by_property_and_org').on(t.orgId, t.propertyId),
    index('by_property').on(t.propertyId),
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
    previewUrl: text().notNull(),
    originalFileName: text().notNull(),
    mimeType: text().notNull(),
    fileSizeBytes: integer().notNull(),
    contactLinkCount: integer().default(0),
    propertyLinkCount: integer().default(0),
    unitLinkCount: integer().default(0),
    tagLinkCount: integer().default(0),
    hasContactLinks: boolean().default(false),
    hasPropertyLinks: boolean().default(false),
    hasUnitLinks: boolean().default(false),
    hasTagLinks: boolean().default(false),
  },
  (t) => [
    index('by_org').on(t.orgId),
    index('by_org_and_uploaded_at').on(t.orgId, t.uploadedAt),
    index('by_org_has_contacts_uploaded').on(
      t.orgId,
      t.hasContactLinks,
      t.uploadedAt
    ),
    index('by_org_has_properties_uploaded').on(
      t.orgId,
      t.hasPropertyLinks,
      t.uploadedAt
    ),
    index('by_org_has_units_uploaded').on(
      t.orgId,
      t.hasUnitLinks,
      t.uploadedAt
    ),
    index('by_org_has_tags_uploaded').on(
      t.orgId,
      t.hasTagLinks,
      t.uploadedAt
    ),
    uniqueIndex('unique_org_storage_key').on(t.orgId, t.storageKey),
  ]
);

export const documentContactsTable = convexTable(
  'documentContacts',
  {
    orgId: orgId(),
    documentId: id('documents')
      .notNull()
      .references(() => documentsTable.id, { onDelete: 'cascade' }),
    contactId: id('contacts')
      .notNull()
      .references(() => contactsTable.id, { onDelete: 'cascade' }),
    documentUploadedAt: timestamp(),
  },
  (t) => [
    index('by_org').on(t.orgId),
    index('by_document').on(t.documentId),
    index('by_contact').on(t.contactId),
    index('by_document_and_org').on(t.orgId, t.documentId),
    index('by_contact_and_org').on(t.orgId, t.contactId),
    index('by_org_contact_uploaded').on(
      t.orgId,
      t.contactId,
      t.documentUploadedAt
    ),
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
    documentId: id('documents')
      .notNull()
      .references(() => documentsTable.id, { onDelete: 'cascade' }),
    propertyId: id('properties')
      .notNull()
      .references(() => propertiesTable.id, { onDelete: 'cascade' }),
    documentUploadedAt: timestamp(),
  },
  (t) => [
    index('by_org').on(t.orgId),
    index('by_document').on(t.documentId),
    index('by_property').on(t.propertyId),
    index('by_document_and_org').on(t.orgId, t.documentId),
    index('by_property_and_org').on(t.orgId, t.propertyId),
    index('by_org_property_uploaded').on(
      t.orgId,
      t.propertyId,
      t.documentUploadedAt
    ),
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
    documentId: id('documents')
      .notNull()
      .references(() => documentsTable.id, { onDelete: 'cascade' }),
    unitId: id('units')
      .notNull()
      .references(() => unitsTable.id, { onDelete: 'cascade' }),
    documentUploadedAt: timestamp(),
  },
  (t) => [
    index('by_org').on(t.orgId),
    index('by_document').on(t.documentId),
    index('by_unit').on(t.unitId),
    index('by_document_and_org').on(t.orgId, t.documentId),
    index('by_unit_and_org').on(t.orgId, t.unitId),
    index('by_org_unit_uploaded').on(t.orgId, t.unitId, t.documentUploadedAt),
    uniqueIndex('unique_document_unit').on(t.orgId, t.documentId, t.unitId),
  ]
);

export const documentTagsTable = convexTable(
  'documentTags',
  {
    orgId: orgId(),
    documentId: id('documents')
      .notNull()
      .references(() => documentsTable.id, { onDelete: 'cascade' }),
    tagId: id('tags')
      .notNull()
      .references(() => tagsTable.id, { onDelete: 'cascade' }),
    documentUploadedAt: timestamp(),
  },
  (t) => [
    index('by_org').on(t.orgId),
    index('by_document').on(t.documentId),
    index('by_tag').on(t.tagId),
    index('by_document_and_org').on(t.orgId, t.documentId),
    index('by_tag_and_org').on(t.orgId, t.tagId),
    index('by_org_tag_uploaded').on(t.orgId, t.tagId, t.documentUploadedAt),
    uniqueIndex('unique_document_tag').on(t.orgId, t.documentId, t.tagId),
  ]
);

export const userTable = convexTable(
  "user",
  {
    name: text().notNull(),
    email: text().notNull().unique(),
    emailVerified: boolean().notNull(),
    image: text(),
    createdAt: timestamp().notNull(),
    updatedAt: timestamp().notNull(),
    userId: text(),
  },
  (userTable) => [
    index("email_name").on(userTable.email, userTable.name),
    index("name").on(userTable.name),
  ]
);

export const sessionTable = convexTable(
  "session",
  {
    expiresAt: timestamp().notNull(),
    token: text().notNull().unique(),
    createdAt: timestamp().notNull(),
    updatedAt: timestamp().notNull(),
    ipAddress: text(),
    userAgent: text(),
    userId: text().notNull().references(() => userTable.id),
    activeOrganizationId: id('organization'),
  },
  (sessionTable) => [
    index("expiresAt").on(sessionTable.expiresAt),
    index("expiresAt_userId").on(sessionTable.expiresAt, sessionTable.userId),
    index("userId").on(sessionTable.userId),
  ]
);

export const accountTable = convexTable(
  "account",
  {
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: text().notNull().references(() => userTable.id),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: timestamp(),
    refreshTokenExpiresAt: timestamp(),
    scope: text(),
    password: text(),
    createdAt: timestamp().notNull(),
    updatedAt: timestamp().notNull(),
  },
  (accountTable) => [
    index("accountId").on(accountTable.accountId),
    index("accountId_providerId").on(accountTable.accountId, accountTable.providerId),
    index("providerId_userId").on(accountTable.providerId, accountTable.userId),
    index("userId").on(accountTable.userId),
  ]
);

export const verificationTable = convexTable(
  "verification",
  {
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: timestamp().notNull(),
    createdAt: timestamp().notNull(),
    updatedAt: timestamp().notNull(),
  },
  (verificationTable) => [
    index("expiresAt").on(verificationTable.expiresAt),
    index("identifier").on(verificationTable.identifier),
  ]
);

export const jwksTable = convexTable(
  "jwks",
  {
    publicKey: text().notNull(),
    privateKey: text().notNull(),
    createdAt: timestamp().notNull(),
    expiresAt: timestamp(),
  }
);

export const organizationTable = convexTable(
  'organization',
  {
    name: text().notNull(),
    slug: text().notNull(),
    logo: text(),
    createdAt: timestamp().notNull().defaultNow(),
    metadata: json<Record<string, unknown>>(),
  },
  (t) => [uniqueIndex('slug').on(t.slug), index('name').on(t.name)]
);

export const memberTable = convexTable(
  'member',
  {
    organizationId: id('organization').notNull(),
    userId: id('user').notNull(),
    role: text().notNull(),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [
    index('userId').on(t.userId),
    index('organizationId').on(t.organizationId),
    uniqueIndex('organizationId_userId').on(t.organizationId, t.userId),
    index('organizationId_role').on(t.organizationId, t.role),
  ]
);

export const invitationTable = convexTable(
  'invitation',
  {
    organizationId: id('organization').notNull(),
    inviterId: id('user').notNull(),
    email: text().notNull(),
    role: text(),
    status: text().notNull(),
    expiresAt: integer().notNull(),
    createdAt: timestamp().notNull().defaultNow(),
  },
  (t) => [
    index('email').on(t.email),
    index('organizationId').on(t.organizationId),
    index('organizationId_status').on(t.organizationId, t.status),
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
  user: userTable,
  session: sessionTable,
  account: accountTable,
  verification: verificationTable,
  jwks: jwksTable,
  organization: organizationTable,
  member: memberTable,
  invitation: invitationTable,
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
  user: {
      sessions: r.many.session({
        from: r.user.id,
        to: r.session.userId,
      }),
      accounts: r.many.account({
        from: r.user.id,
        to: r.account.userId,
      }),
      memberships: r.many.member({
        from: r.user.id,
        to: r.member.userId,
      }),
    },
  session: {
      user: r.one.user({
        from: r.session.userId,
        to: r.user.id,
      }),
    },
  account: {
      user: r.one.user({
        from: r.account.userId,
        to: r.user.id,
      }),
    },
  organization: {
      members: r.many.member({
        from: r.organization.id,
        to: r.member.organizationId,
      }),
    },
  member: {
      organization: r.one.organization({
        from: r.member.organizationId,
        to: r.organization.id,
      }),
      user: r.one.user({
        from: r.member.userId,
        to: r.user.id,
      }),
    },
  invitation: {
      organization: r.one.organization({
        from: r.invitation.organizationId,
        to: r.organization.id,
      }),
      inviter: r.one.user({
        from: r.invitation.inviterId,
        to: r.user.id,
      }),
    },
})).triggers({
  session: {
    create: {
      before: async (data, ctx) => {
        if (data.activeOrganizationId) return;

        const member = await ctx.db
          .query('member')
          .withIndex('userId', (q) => q.eq('userId', data.userId))
          .first();
        if (!member) return;

        return { data: { ...data, activeOrganizationId: member.organizationId } };
      },
    },
  },
  contacts: {
    delete: {
      before: async (doc, ctx) => {
        await cascadeDeleteContactRelations(
          ctx,
          doc.orgId,
          doc.id as Id<'contacts'>
        );
      },
    },
  },
  properties: {
    delete: {
      before: async (doc, ctx) => {
        await cascadeDeletePropertyRelations(
          ctx,
          doc.orgId,
          doc.id as Id<'properties'>
        );
      },
    },
  },
  units: {
    create: {
      before: async (data, ctx) => {
        const property = await ctx.db.get(data.propertyId as Id<'properties'>);
        if (!property || property.orgId !== data.orgId) {
          throw new Error(
            'Unit property must belong to the same organization'
          );
        }
      },
    },
    delete: {
      before: async (doc, ctx) => {
        await cascadeDeleteUnitRelations(
          ctx,
          doc.orgId,
          doc.id as Id<'units'>
        );
      },
    },
  },
  tags: {
    delete: {
      before: async (doc, ctx) => {
        await cascadeDeleteTagRelations(
          ctx,
          doc.orgId,
          doc.id as Id<'tags'>
        );
      },
    },
  },
});
