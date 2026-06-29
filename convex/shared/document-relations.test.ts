import { describe, expect, it } from 'bun:test';

import { expandPropertyIdsForUnits } from './document-relations';

describe('expandPropertyIdsForUnits', () => {
  it('adds parent properties for linked units', () => {
    expect(
      expandPropertyIdsForUnits(['p1'], [
        { id: 'u1', propertyId: 'p1' },
        { id: 'u2', propertyId: 'p2' },
      ])
    ).toEqual(['p1', 'p2']);
  });

  it('keeps property-only links unchanged', () => {
    expect(expandPropertyIdsForUnits(['p1', 'p2'], [])).toEqual(['p1', 'p2']);
  });
});
