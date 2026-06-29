import { describe, expect, it } from 'bun:test';

import { getOptionalString, getRequiredString } from './form-data';

describe('getRequiredString', () => {
  it('returns trimmed values', () => {
    const formData = new FormData();
    formData.set('name', '  Alice  ');

    expect(getRequiredString(formData, 'name')).toBe('Alice');
  });

  it('throws for missing or blank values', () => {
    const empty = new FormData();

    expect(() => getRequiredString(empty, 'name')).toThrow('name is required');

    const blank = new FormData();
    blank.set('name', '   ');

    expect(() => getRequiredString(blank, 'name')).toThrow('name is required');
  });
});

describe('getOptionalString', () => {
  it('returns undefined for missing or blank values', () => {
    const empty = new FormData();
    expect(getOptionalString(empty, 'note')).toBeUndefined();

    const blank = new FormData();
    blank.set('note', '  ');
    expect(getOptionalString(blank, 'note')).toBeUndefined();
  });

  it('returns trimmed values when present', () => {
    const formData = new FormData();
    formData.set('note', '  hello  ');

    expect(getOptionalString(formData, 'note')).toBe('hello');
  });
});
