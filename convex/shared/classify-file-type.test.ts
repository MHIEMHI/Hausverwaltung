import { describe, expect, it } from 'bun:test';

import {
  classifyFileType,
  canInlinePreviewDocument,
  fromDbFileCategory,
  isInlinePreviewableCategory,
  toDbFileCategory,
  type DbFileCategory,
  type FileCategory,
} from './classify-file-type';

describe('classifyFileType', () => {
  it('classifies PDF MIME types', () => {
    expect(classifyFileType('application/pdf')).toBe('PDF');
    expect(classifyFileType('Application/PDF; charset=binary')).toBe('PDF');
  });

  it('classifies image, video, and audio prefixes', () => {
    expect(classifyFileType('image/png')).toBe('Image');
    expect(classifyFileType('video/mp4')).toBe('Video');
    expect(classifyFileType('audio/mpeg')).toBe('Audio');
  });

  it('classifies text and office document MIME types', () => {
    expect(classifyFileType('text/plain')).toBe('Document');
    expect(
      classifyFileType(
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      )
    ).toBe('Document');
    expect(classifyFileType('application/msword')).toBe('Document');
  });

  it('returns Other for unknown MIME types', () => {
    expect(classifyFileType('application/octet-stream')).toBe('Other');
    expect(classifyFileType('')).toBe('Other');
  });
});

describe('category round-trip', () => {
  const categories: FileCategory[] = [
    'Image',
    'Video',
    'PDF',
    'Audio',
    'Document',
    'Other',
  ];

  it('maps UI categories to DB categories and back', () => {
    for (const category of categories) {
      const db = toDbFileCategory(category);
      expect(fromDbFileCategory(db)).toBe(category);
    }
  });

  it('maps all DB categories to UI categories', () => {
    const dbCategories: DbFileCategory[] = [
      'image',
      'video',
      'pdf',
      'audio',
      'document',
      'other',
    ];

    for (const db of dbCategories) {
      expect(toDbFileCategory(fromDbFileCategory(db))).toBe(db);
    }
  });
});

describe('inline preview eligibility', () => {
  it('allows preview for media categories', () => {
    expect(isInlinePreviewableCategory('Image')).toBe(true);
    expect(isInlinePreviewableCategory('PDF')).toBe(true);
    expect(isInlinePreviewableCategory('Document')).toBe(false);
    expect(isInlinePreviewableCategory('Other')).toBe(false);
  });

  it('requires a preview URL for seed documents', () => {
    expect(
      canInlinePreviewDocument({
        category: 'PDF',
        previewUrl: 'https://example.com/file.pdf',
        isSeedData: true,
      })
    ).toBe(true);
    expect(
      canInlinePreviewDocument({
        category: 'PDF',
        previewUrl: '',
        isSeedData: true,
      })
    ).toBe(false);
    expect(
      canInlinePreviewDocument({
        category: 'Document',
        previewUrl: 'https://example.com/file.docx',
        isSeedData: true,
      })
    ).toBe(false);
  });

  it('allows uploaded previewable documents without a stored preview URL', () => {
    expect(
      canInlinePreviewDocument({
        category: 'PDF',
        previewUrl: '',
        isSeedData: false,
      })
    ).toBe(true);
  });
});
