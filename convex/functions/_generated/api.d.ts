/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type { FunctionReference } from "convex/server";
import type { GenericId as Id } from "convex/values";

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: {
  contacts: {
    count: FunctionReference<"query", "public", {}, { totalCount: number }>;
    create: FunctionReference<
      "mutation",
      "public",
      { firstName: string; lastName: string },
      string
    >;
    list: FunctionReference<
      "query",
      "public",
      {},
      Array<{ firstName: string; id: string; lastName: string }>
    >;
    listOptions: FunctionReference<
      "query",
      "public",
      { cursor?: string | null; limit?: number },
      {
        hasMore: boolean;
        items: Array<{
          id: string;
          label: string;
          propertyId?: string;
          propertyName?: string;
        }>;
        nextCursor: string | null;
      }
    >;
    remove: FunctionReference<"mutation", "public", { id: string }, null>;
    resolveOptions: FunctionReference<
      "query",
      "public",
      { ids: Array<string> },
      Array<{
        id: string;
        label: string;
        propertyId?: string;
        propertyName?: string;
      }>
    >;
    search: FunctionReference<
      "query",
      "public",
      { cursor?: string; limit?: number; query?: string },
      {
        hasMore: boolean;
        items: Array<{ firstName: string; id: string; lastName: string }>;
        matchCount: number;
        matchCountCapped: boolean;
        nextCursor: string | null;
      }
    >;
    searchOptions: FunctionReference<
      "query",
      "public",
      { cursor?: string; limit?: number; query?: string },
      {
        hasMore: boolean;
        items: Array<{
          id: string;
          label: string;
          propertyId?: string;
          propertyName?: string;
        }>;
        nextCursor: string | null;
      }
    >;
    update: FunctionReference<
      "mutation",
      "public",
      { firstName: string; id: string; lastName: string },
      null
    >;
  };
  documents: {
    count: FunctionReference<
      "query",
      "public",
      {
        filters?: {
          contacts?:
            | { mode: "all" }
            | { ids?: Array<string>; mode: "any" }
            | { mode: "none" }
            | { ids: Array<string>; mode: "ids" };
          properties?:
            | { mode: "all" }
            | { ids?: Array<string>; mode: "any" }
            | { mode: "none" }
            | { ids: Array<string>; mode: "ids" };
          tags?:
            | { mode: "all" }
            | { ids?: Array<string>; mode: "any" }
            | { mode: "none" }
            | { ids: Array<string>; mode: "ids" };
          units?:
            | { mode: "all" }
            | { ids?: Array<string>; mode: "any" }
            | { mode: "none" }
            | { ids: Array<string>; mode: "ids" };
        };
      },
      { countCapped: boolean; totalCount: number }
    >;
    get: FunctionReference<
      "query",
      "public",
      { id: string },
      {
        category: "Image" | "Video" | "PDF" | "Audio" | "Document" | "Other";
        contactIds: Array<string>;
        contactLinkCount: number;
        contacts: Array<{ id: string; label: string }>;
        description: string | null;
        fileSizeBytes: number;
        hasContactLinks: boolean;
        hasPropertyLinks: boolean;
        hasTagLinks: boolean;
        hasUnitLinks: boolean;
        id: string;
        isSeedData: boolean;
        mimeType: string;
        originalFileName: string;
        previewUrl: string;
        properties: Array<{ id: string; label: string }>;
        propertyIds: Array<string>;
        propertyLinkCount: number;
        storageKey: string;
        tagIds: Array<string>;
        tagLinkCount: number;
        tags: Array<{ id: string; label: string }>;
        title: string;
        unitIds: Array<string>;
        unitLinkCount: number;
        units: Array<{
          id: string;
          label: string;
          propertyId: string;
          propertyName?: string;
        }>;
        uploadedAt: number;
      } | null
    >;
    list: FunctionReference<
      "query",
      "public",
      { cursor?: string; limit?: number },
      {
        filtersActive: boolean;
        hasMore: boolean;
        items: Array<{
          category: "Image" | "Video" | "PDF" | "Audio" | "Document" | "Other";
          contactIds: Array<string>;
          contactLinkCount: number;
          contacts: Array<{ id: string; label: string }>;
          description: string | null;
          fileSizeBytes: number;
          hasContactLinks: boolean;
          hasPropertyLinks: boolean;
          hasTagLinks: boolean;
          hasUnitLinks: boolean;
          id: string;
          isSeedData: boolean;
          mimeType: string;
          originalFileName: string;
          previewUrl: string;
          properties: Array<{ id: string; label: string }>;
          propertyIds: Array<string>;
          propertyLinkCount: number;
          storageKey: string;
          tagIds: Array<string>;
          tagLinkCount: number;
          tags: Array<{ id: string; label: string }>;
          title: string;
          unitIds: Array<string>;
          unitLinkCount: number;
          units: Array<{
            id: string;
            label: string;
            propertyId: string;
            propertyName?: string;
          }>;
          uploadedAt: number;
        }>;
        nextCursor: string | null;
      }
    >;
    listFiltered: FunctionReference<
      "query",
      "public",
      {
        cursor?: string | null;
        filters: {
          contacts?:
            | { mode: "all" }
            | { ids?: Array<string>; mode: "any" }
            | { mode: "none" }
            | { ids: Array<string>; mode: "ids" };
          properties?:
            | { mode: "all" }
            | { ids?: Array<string>; mode: "any" }
            | { mode: "none" }
            | { ids: Array<string>; mode: "ids" };
          tags?:
            | { mode: "all" }
            | { ids?: Array<string>; mode: "any" }
            | { mode: "none" }
            | { ids: Array<string>; mode: "ids" };
          units?:
            | { mode: "all" }
            | { ids?: Array<string>; mode: "any" }
            | { mode: "none" }
            | { ids: Array<string>; mode: "ids" };
        };
        limit?: number;
        pageIndex?: number;
        position?: "start" | "end";
      },
      {
        filtersActive: boolean;
        hasMore: boolean;
        items: Array<{
          category: "Image" | "Video" | "PDF" | "Audio" | "Document" | "Other";
          contactIds: Array<string>;
          contactLinkCount: number;
          contacts: Array<{ id: string; label: string }>;
          description: string | null;
          fileSizeBytes: number;
          hasContactLinks: boolean;
          hasPropertyLinks: boolean;
          hasTagLinks: boolean;
          hasUnitLinks: boolean;
          id: string;
          isSeedData: boolean;
          mimeType: string;
          originalFileName: string;
          previewUrl: string;
          properties: Array<{ id: string; label: string }>;
          propertyIds: Array<string>;
          propertyLinkCount: number;
          storageKey: string;
          tagIds: Array<string>;
          tagLinkCount: number;
          tags: Array<{ id: string; label: string }>;
          title: string;
          unitIds: Array<string>;
          unitLinkCount: number;
          units: Array<{
            id: string;
            label: string;
            propertyId: string;
            propertyName?: string;
          }>;
          uploadedAt: number;
        }>;
        nextCursor: string | null;
      }
    >;
    remove: FunctionReference<"mutation", "public", { id: string }, null>;
    repairRelationLinks: FunctionReference<
      "mutation",
      "public",
      {},
      { repaired: number }
    >;
    save: FunctionReference<
      "mutation",
      "public",
      {
        contactIds?: Array<string>;
        description?: string | null;
        id: string;
        propertyIds?: Array<string>;
        tagIds?: Array<string>;
        title?: string;
        unitIds?: Array<string>;
      },
      null
    >;
    scheduleDocumentCountRefresh: FunctionReference<
      "mutation",
      "public",
      {},
      { scheduled: boolean }
    >;
    seedDemoLibrary: FunctionReference<
      "action",
      "public",
      { organizationId?: string },
      {
        contacts: number;
        documents: number;
        properties: number;
        skipped: boolean;
        tags: number;
        units: number;
      }
    >;
    seedTestData: FunctionReference<
      "action",
      "public",
      {
        batchSize?: number;
        contactCount?: number;
        documentCount?: number;
        propertyCount?: number;
        tagCount?: number;
        unitCount?: number;
      },
      {
        contacts: number;
        documents: number;
        properties: number;
        tags: number;
        units: number;
      }
    >;
  };
  organizations: {
    activate: FunctionReference<
      "mutation",
      "public",
      { organizationId: string },
      { organizationId: string; organizationName: string }
    >;
    joinByName: FunctionReference<
      "mutation",
      "public",
      { name: string },
      { organizationId: string; organizationName: string }
    >;
    seedDemo: FunctionReference<
      "mutation",
      "public",
      {},
      { created: boolean; organizationId: string; organizationName: string }
    >;
  };
  properties: {
    count: FunctionReference<"query", "public", {}, { totalCount: number }>;
    create: FunctionReference<"mutation", "public", { name: string }, string>;
    list: FunctionReference<
      "query",
      "public",
      {},
      Array<{ id: string; name: string }>
    >;
    listOptions: FunctionReference<
      "query",
      "public",
      { cursor?: string | null; limit?: number },
      {
        hasMore: boolean;
        items: Array<{
          id: string;
          label: string;
          propertyId?: string;
          propertyName?: string;
        }>;
        nextCursor: string | null;
      }
    >;
    remove: FunctionReference<"mutation", "public", { id: string }, null>;
    resolveOptions: FunctionReference<
      "query",
      "public",
      { ids: Array<string> },
      Array<{
        id: string;
        label: string;
        propertyId?: string;
        propertyName?: string;
      }>
    >;
    search: FunctionReference<
      "query",
      "public",
      { cursor?: string; limit?: number; query?: string },
      {
        hasMore: boolean;
        items: Array<{ id: string; name: string }>;
        matchCount: number;
        matchCountCapped: boolean;
        nextCursor: string | null;
      }
    >;
    searchOptions: FunctionReference<
      "query",
      "public",
      { cursor?: string; limit?: number; query?: string },
      {
        hasMore: boolean;
        items: Array<{
          id: string;
          label: string;
          propertyId?: string;
          propertyName?: string;
        }>;
        nextCursor: string | null;
      }
    >;
    update: FunctionReference<
      "mutation",
      "public",
      { id: string; name: string },
      null
    >;
  };
  tags: {
    count: FunctionReference<"query", "public", {}, { totalCount: number }>;
    create: FunctionReference<"mutation", "public", { name: string }, string>;
    list: FunctionReference<
      "query",
      "public",
      {},
      Array<{ id: string; name: string }>
    >;
    listOptions: FunctionReference<
      "query",
      "public",
      { cursor?: string | null; limit?: number },
      {
        hasMore: boolean;
        items: Array<{
          id: string;
          label: string;
          propertyId?: string;
          propertyName?: string;
        }>;
        nextCursor: string | null;
      }
    >;
    remove: FunctionReference<"mutation", "public", { id: string }, null>;
    resolveOptions: FunctionReference<
      "query",
      "public",
      { ids: Array<string> },
      Array<{
        id: string;
        label: string;
        propertyId?: string;
        propertyName?: string;
      }>
    >;
    search: FunctionReference<
      "query",
      "public",
      { cursor?: string; limit?: number; query?: string },
      {
        hasMore: boolean;
        items: Array<{ id: string; name: string }>;
        matchCount: number;
        matchCountCapped: boolean;
        nextCursor: string | null;
      }
    >;
    searchOptions: FunctionReference<
      "query",
      "public",
      { cursor?: string; limit?: number; query?: string },
      {
        hasMore: boolean;
        items: Array<{
          id: string;
          label: string;
          propertyId?: string;
          propertyName?: string;
        }>;
        nextCursor: string | null;
      }
    >;
    update: FunctionReference<
      "mutation",
      "public",
      { id: string; name: string },
      null
    >;
  };
  units: {
    count: FunctionReference<"query", "public", {}, { totalCount: number }>;
    create: FunctionReference<
      "mutation",
      "public",
      { name: string; propertyId: string },
      string
    >;
    list: FunctionReference<
      "query",
      "public",
      {},
      Array<{
        id: string;
        name: string;
        propertyId: string;
        propertyName: string;
      }>
    >;
    listOptions: FunctionReference<
      "query",
      "public",
      { cursor?: string | null; limit?: number },
      {
        hasMore: boolean;
        items: Array<{
          id: string;
          label: string;
          propertyId?: string;
          propertyName?: string;
        }>;
        nextCursor: string | null;
      }
    >;
    remove: FunctionReference<"mutation", "public", { id: string }, null>;
    resolveOptions: FunctionReference<
      "query",
      "public",
      { ids: Array<string> },
      Array<{
        id: string;
        label: string;
        propertyId?: string;
        propertyName?: string;
      }>
    >;
    search: FunctionReference<
      "query",
      "public",
      { cursor?: string; limit?: number; query?: string },
      {
        hasMore: boolean;
        items: Array<{
          id: string;
          name: string;
          propertyId: string;
          propertyName: string;
        }>;
        matchCount: number;
        matchCountCapped: boolean;
        nextCursor: string | null;
      }
    >;
    searchOptions: FunctionReference<
      "query",
      "public",
      {
        cursor?: string;
        limit?: number;
        propertyIds?: Array<string>;
        query?: string;
        requirePropertyIds?: boolean;
      },
      {
        hasMore: boolean;
        items: Array<{
          id: string;
          label: string;
          propertyId?: string;
          propertyName?: string;
        }>;
        nextCursor: string | null;
      }
    >;
    update: FunctionReference<
      "mutation",
      "public",
      { id: string; name: string; propertyId: string },
      null
    >;
  };
};

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: {
  documents: {
    demoOrganizationId: FunctionReference<
      "query",
      "internal",
      {},
      string | null
    >;
    firstOrganizationId: FunctionReference<
      "query",
      "internal",
      {},
      string | null
    >;
    getRecord: FunctionReference<
      "query",
      "internal",
      { id: string; orgId: string },
      { mimeType: string; originalFileName: string; storageKey: string } | null
    >;
    insertRecord: FunctionReference<
      "mutation",
      "internal",
      {
        contactIds?: Array<string>;
        description?: string;
        fileCategory:
          "image" | "video" | "pdf" | "audio" | "document" | "other";
        fileSizeBytes: number;
        mimeType: string;
        orgId: string;
        originalFileName: string;
        previewUrl: string;
        propertyIds?: Array<string>;
        storageKey: string;
        tagIds?: Array<string>;
        title: string;
        unitIds?: Array<string>;
        uploadedAt?: number;
      },
      string
    >;
    listOrganizationIds: FunctionReference<
      "query",
      "internal",
      {},
      Array<string>
    >;
    refreshOrgDocumentCount: FunctionReference<
      "mutation",
      "internal",
      { orgId: string },
      number
    >;
    seedDocumentBatch: FunctionReference<
      "mutation",
      "internal",
      { batchIndex: number; batchSize: number; orgId: string },
      { inserted: number }
    >;
    seedEnsureEntities: FunctionReference<
      "mutation",
      "internal",
      {
        contactCount: number;
        orgId: string;
        propertyCount: number;
        tagCount: number;
        unitCount: number;
      },
      {
        contactIds: Array<string>;
        propertyIds: Array<string>;
        tagIds: Array<string>;
        unitIds: Array<string>;
      }
    >;
    seedLibrary: FunctionReference<
      "action",
      "internal",
      {
        batchSize?: number;
        contactCount?: number;
        documentCount?: number;
        orgId?: string;
        propertyCount?: number;
        tagCount?: number;
        unitCount?: number;
      },
      {
        contacts: number;
        documents: number;
        orgId: string;
        properties: number;
        tags: number;
        units: number;
      }
    >;
    seedProgress: FunctionReference<
      "query",
      "internal",
      { orgId: string },
      { orgId: string; seededCount: number; totalCount: number }
    >;
    updatePreviewUrl: FunctionReference<
      "mutation",
      "internal",
      { id: string; orgId: string; previewUrl: string },
      null
    >;
  };
  generated: {
    auth: {
      create: FunctionReference<
        "mutation",
        "internal",
        { input: { data: any; model: string }; select?: Array<string> },
        any
      >;
      deleteMany: FunctionReference<
        "mutation",
        "internal",
        {
          input: { model: string; where?: Array<any> };
          paginationOpts: {
            cursor: string | null;
            endCursor?: string | null;
            id?: number;
            maximumBytesRead?: number;
            maximumRowsRead?: number;
            numItems: number;
          };
        },
        any
      >;
      deleteOne: FunctionReference<
        "mutation",
        "internal",
        { input: { model: string; where?: Array<any> } },
        any
      >;
      findMany: FunctionReference<
        "query",
        "internal",
        {
          join?: any;
          limit?: number;
          model: string;
          offset?: number;
          paginationOpts: {
            cursor: string | null;
            endCursor?: string | null;
            id?: number;
            maximumBytesRead?: number;
            maximumRowsRead?: number;
            numItems: number;
          };
          sortBy?: { direction: "asc" | "desc"; field: string };
          where?: Array<{
            connector?: "AND" | "OR";
            field: string;
            mode?: "sensitive" | "insensitive";
            operator?:
              | "lt"
              | "lte"
              | "gt"
              | "gte"
              | "eq"
              | "in"
              | "not_in"
              | "ne"
              | "contains"
              | "starts_with"
              | "ends_with";
            value:
              string | number | boolean | Array<string> | Array<number> | null;
          }>;
        },
        any
      >;
      findOne: FunctionReference<
        "query",
        "internal",
        {
          join?: any;
          model: string;
          select?: Array<string>;
          where?: Array<{
            connector?: "AND" | "OR";
            field: string;
            mode?: "sensitive" | "insensitive";
            operator?:
              | "lt"
              | "lte"
              | "gt"
              | "gte"
              | "eq"
              | "in"
              | "not_in"
              | "ne"
              | "contains"
              | "starts_with"
              | "ends_with";
            value:
              string | number | boolean | Array<string> | Array<number> | null;
          }>;
        },
        any
      >;
      getLatestJwks: FunctionReference<"action", "internal", {}, any>;
      rotateKeys: FunctionReference<"action", "internal", {}, any>;
      updateMany: FunctionReference<
        "mutation",
        "internal",
        {
          input: { model: string; update: any; where?: Array<any> };
          paginationOpts: {
            cursor: string | null;
            endCursor?: string | null;
            id?: number;
            maximumBytesRead?: number;
            maximumRowsRead?: number;
            numItems: number;
          };
        },
        any
      >;
      updateOne: FunctionReference<
        "mutation",
        "internal",
        { input: { model: string; update: any; where?: Array<any> } },
        any
      >;
    };
    server: {
      aggregateBackfill: FunctionReference<"mutation", "internal", any, any>;
      aggregateBackfillChunk: FunctionReference<
        "mutation",
        "internal",
        any,
        any
      >;
      aggregateBackfillStatus: FunctionReference<
        "mutation",
        "internal",
        any,
        any
      >;
      migrationCancel: FunctionReference<"mutation", "internal", any, any>;
      migrationRun: FunctionReference<"mutation", "internal", any, any>;
      migrationRunChunk: FunctionReference<"mutation", "internal", any, any>;
      migrationStatus: FunctionReference<"mutation", "internal", any, any>;
      reset: FunctionReference<"action", "internal", any, any>;
      resetChunk: FunctionReference<
        "mutation",
        "internal",
        { cursor: string | null; tableName: string },
        any
      >;
      scheduledDelete: FunctionReference<"mutation", "internal", any, any>;
      scheduledMutationBatch: FunctionReference<
        "mutation",
        "internal",
        any,
        any
      >;
    };
  };
  org_scope: {
    requireOrgMemberQuery: FunctionReference<
      "query",
      "internal",
      { organizationId: string; userId: string },
      string
    >;
    resolveOrgIdQuery: FunctionReference<
      "query",
      "internal",
      { userId: string },
      string
    >;
  };
  organizations: {
    renameOrg: FunctionReference<
      "mutation",
      "internal",
      { name: string; organizationId: string; slug: string },
      any
    >;
  };
};

export declare const components: {};
