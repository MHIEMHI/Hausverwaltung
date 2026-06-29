export type FileCategory =
  | 'Image'
  | 'Video'
  | 'PDF'
  | 'Audio'
  | 'Document'
  | 'Other';

export type DbFileCategory =
  | 'image'
  | 'video'
  | 'pdf'
  | 'audio'
  | 'document'
  | 'other';

const DOCUMENT_MIME_PREFIXES = [
  'application/msword',
  'application/vnd.openxmlformats-officedocument.',
  'application/vnd.ms-',
  'application/vnd.oasis.opendocument.',
  'application/rtf',
  'application/epub+zip',
] as const;

export function classifyFileType(mimeType: string): FileCategory {
  const mime = mimeType.toLowerCase().split(';')[0]?.trim() ?? '';

  if (mime === 'application/pdf') {
    return 'PDF';
  }
  if (mime.startsWith('image/')) {
    return 'Image';
  }
  if (mime.startsWith('video/')) {
    return 'Video';
  }
  if (mime.startsWith('audio/')) {
    return 'Audio';
  }
  if (
    mime.startsWith('text/') ||
    DOCUMENT_MIME_PREFIXES.some(
      (prefix) => mime.startsWith(prefix) || mime === prefix
    )
  ) {
    return 'Document';
  }

  return 'Other';
}

export function isInlinePreviewableCategory(category: FileCategory): boolean {
  return (
    category === 'Image' ||
    category === 'Video' ||
    category === 'PDF' ||
    category === 'Audio'
  );
}

export function canInlinePreviewDocument(input: {
  category: FileCategory;
  previewUrl?: string | null;
  isSeedData?: boolean;
}): boolean {
  if (!isInlinePreviewableCategory(input.category)) {
    return false;
  }

  if (input.isSeedData) {
    return Boolean(input.previewUrl);
  }

  return true;
}

export function toDbFileCategory(category: FileCategory): DbFileCategory {
  const map: Record<FileCategory, DbFileCategory> = {
    Image: 'image',
    Video: 'video',
    PDF: 'pdf',
    Audio: 'audio',
    Document: 'document',
    Other: 'other',
  };
  return map[category];
}

export function fromDbFileCategory(category: DbFileCategory): FileCategory {
  const map: Record<DbFileCategory, FileCategory> = {
    image: 'Image',
    video: 'Video',
    pdf: 'PDF',
    audio: 'Audio',
    document: 'Document',
    other: 'Other',
  };
  return map[category];
}
