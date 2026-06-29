'use node';

import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import { getEnv } from './get-env';

const PRESIGNED_PUT_EXPIRY_SECONDS = 60 * 60;
const PRESIGNED_GET_EXPIRY_SECONDS = 60 * 60 * 24 * 7;

function createS3Client() {
  const env = getEnv();

  return new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
  });
}

export function buildStorageKey(orgId: string, fileName: string): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${orgId}/${crypto.randomUUID()}/${safeName}`;
}

export function assertStorageKeyForOrg(storageKey: string, orgId: string) {
  const prefix = `${orgId}/`;
  if (!storageKey.startsWith(prefix)) {
    throw new Error('Invalid storage key for organization');
  }
}

export async function createPresignedPutUrl(
  storageKey: string,
  mimeType: string,
  fileSizeBytes: number
): Promise<string> {
  const env = getEnv();
  const client = createS3Client();

  return getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: storageKey,
      ContentType: mimeType,
      ContentLength: fileSizeBytes,
    }),
    { expiresIn: PRESIGNED_PUT_EXPIRY_SECONDS }
  );
}

export async function createPresignedGetUrl(
  storageKey: string,
  options: {
    mimeType?: string;
    fileName?: string;
  } = {}
): Promise<string> {
  const env = getEnv();
  const client = createS3Client();

  const safeFileName = options.fileName
    ?.replace(/[\r\n"]/g, '')
    .slice(0, 200);

  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: storageKey,
      ResponseContentDisposition: safeFileName
        ? `inline; filename="${safeFileName}"`
        : 'inline',
      ...(options.mimeType ? { ResponseContentType: options.mimeType } : {}),
    }),
    { expiresIn: PRESIGNED_GET_EXPIRY_SECONDS }
  );
}
