import { describe, expect, it } from 'bun:test';

import { assertStorageKeyForOrg, buildStorageKey } from './s3';

describe('buildStorageKey', () => {
  it('prefixes keys with org id and sanitizes file names', () => {
    const key = buildStorageKey('org_123', 'my file (1).pdf');

    expect(key.startsWith('org_123/')).toBe(true);
    expect(key.endsWith('/my_file__1_.pdf')).toBe(true);

    const segments = key.split('/');
    expect(segments).toHaveLength(3);
    expect(segments[1]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
  });
});

describe('assertStorageKeyForOrg', () => {
  it('accepts keys scoped to the organization', () => {
    expect(() =>
      assertStorageKeyForOrg('org_123/uuid/file.pdf', 'org_123')
    ).not.toThrow();
  });

  it('rejects keys from another organization', () => {
    expect(() =>
      assertStorageKeyForOrg('org_other/uuid/file.pdf', 'org_123')
    ).toThrow('Invalid storage key for organization');
  });
});
