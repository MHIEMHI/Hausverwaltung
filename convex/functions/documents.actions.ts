'use node';

import { CRPCError } from 'kitcn/server';
import { z } from 'zod';

import { orgAction } from '../lib/crpc';
import {
  assertStorageKeyForOrg,
  buildStorageKey,
  createPresignedGetUrl,
  createPresignedPutUrl,
} from '../lib/s3';
import {
  classifyFileType,
  toDbFileCategory,
} from '../shared/classify-file-type';
import { internal } from './_generated/api';
import { relationIdsInput } from '../shared/document-relations';

const uploadRequestInput = z.object({
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(255),
  fileSizeBytes: z.number().int().positive().max(1024 * 1024 * 1024),
});

export const requestUpload = orgAction
  .input(uploadRequestInput)
  .output(
    z.object({
      uploadUrl: z.string(),
      storageKey: z.string(),
    })
  )
  .action(async ({ ctx, input }) => {
    const storageKey = buildStorageKey(ctx.orgId, input.fileName);

    try {
      const uploadUrl = await createPresignedPutUrl(
        storageKey,
        input.mimeType,
        input.fileSizeBytes
      );

      return { uploadUrl, storageKey };
    } catch (error) {
      throw new CRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to create upload URL',
      });
    }
  });

export const completeUpload = orgAction
  .input(
    uploadRequestInput.extend({
      storageKey: z.string().trim().min(1),
      title: z.string().trim().min(1).max(200).optional(),
      description: z.string().trim().max(2000).optional(),
    }).merge(relationIdsInput)
  )
  .output(z.object({ id: z.string() }))
  .action(async ({ ctx, input }) => {
    try {
      assertStorageKeyForOrg(input.storageKey, ctx.orgId);
    } catch {
      throw new CRPCError({
        code: 'BAD_REQUEST',
        message: 'Invalid storage key',
      });
    }

    const category = classifyFileType(input.mimeType);
    const title =
      input.title?.trim() ||
      input.fileName.replace(/\.[^.]+$/, '') ||
      input.fileName;

    try {
      const previewUrl = await createPresignedGetUrl(input.storageKey, {
        mimeType: input.mimeType,
        fileName: input.fileName,
      });

      const id = await ctx.runMutation(internal.documents.insertRecord, {
        orgId: ctx.orgId,
        title,
        description: input.description,
        fileCategory: toDbFileCategory(category),
        storageKey: input.storageKey,
        previewUrl,
        originalFileName: input.fileName,
        mimeType: input.mimeType,
        fileSizeBytes: input.fileSizeBytes,
        contactIds: input.contactIds,
        propertyIds: input.propertyIds,
        unitIds: input.unitIds,
        tagIds: input.tagIds,
      });

      return { id };
    } catch (error) {
      if (error instanceof CRPCError) {
        throw error;
      }

      throw new CRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to complete upload',
      });
    }
  });

export const refreshPreviewUrl = orgAction
  .input(z.object({ id: z.string() }))
  .output(z.object({ previewUrl: z.string() }))
  .action(async ({ ctx, input }) => {
    const doc = await ctx.runQuery(internal.documents.getRecord, {
      id: input.id,
      orgId: ctx.orgId,
    });

    if (!doc) {
      throw new CRPCError({
        code: 'NOT_FOUND',
        message: 'Document not found',
      });
    }

    try {
      const previewUrl = await createPresignedGetUrl(doc.storageKey, {
        mimeType: doc.mimeType,
        fileName: doc.originalFileName,
      });

      await ctx.runMutation(internal.documents.updatePreviewUrl, {
        id: input.id,
        orgId: ctx.orgId,
        previewUrl,
      });

      return { previewUrl };
    } catch (error) {
      throw new CRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message:
          error instanceof Error
            ? error.message
            : 'Failed to refresh preview URL',
      });
    }
  });
