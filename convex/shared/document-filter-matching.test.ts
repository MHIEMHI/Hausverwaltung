import { describe, expect, it } from 'bun:test';

import type { DocumentLinkSnapshot } from './document-filter-matching';
import {
  documentHasLinks,
  documentMatchesCountFilter,
} from './document-filter-matching';

const linkedDoc: DocumentLinkSnapshot = {
  hasPropertyLinks: true,
  propertyLinkCount: 2,
  hasTagLinks: false,
  tagLinkCount: 0,
};

const unlinkedDoc: DocumentLinkSnapshot = {
  hasPropertyLinks: false,
  propertyLinkCount: 0,
};

describe('documentHasLinks', () => {
  it('uses has-link flags when present', () => {
    expect(documentHasLinks(linkedDoc, 'properties')).toBe(true);
    expect(documentHasLinks(unlinkedDoc, 'properties')).toBe(false);
  });

  it('falls back to link counts when flags are missing', () => {
    expect(
      documentHasLinks({ unitLinkCount: 1 }, 'units')
    ).toBe(true);
    expect(
      documentHasLinks({ contactLinkCount: 0 }, 'contacts')
    ).toBe(false);
  });

  it('checks each dimension independently', () => {
    expect(documentHasLinks(linkedDoc, 'tags')).toBe(false);
    expect(documentHasLinks(linkedDoc, 'properties')).toBe(true);
  });
});

describe('documentMatchesCountFilter', () => {
  it('passes all mode regardless of links', () => {
    expect(
      documentMatchesCountFilter(unlinkedDoc, 'properties', { mode: 'all' })
    ).toBe(true);
  });

  it('matches any mode when the dimension has links', () => {
    expect(
      documentMatchesCountFilter(linkedDoc, 'properties', {
        mode: 'any',
        ids: [],
      })
    ).toBe(true);
    expect(
      documentMatchesCountFilter(unlinkedDoc, 'properties', {
        mode: 'any',
        ids: [],
      })
    ).toBe(false);
  });

  it('matches none mode when the dimension has no links', () => {
    expect(
      documentMatchesCountFilter(unlinkedDoc, 'tags', { mode: 'none' })
    ).toBe(true);
    expect(
      documentMatchesCountFilter(linkedDoc, 'properties', { mode: 'none' })
    ).toBe(false);
  });

  it('does not match ids mode via count filters alone', () => {
    expect(
      documentMatchesCountFilter(linkedDoc, 'properties', {
        mode: 'ids',
        ids: ['p1'],
      })
    ).toBe(false);
  });
});
