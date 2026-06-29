export const DEMO_LIBRARY_PRESET = {
  contactCount: 15,
  propertyCount: 8,
  unitCount: 20,
  tagCount: 12,
  documentCount: 48,
  batchSize: 48,
} as const;

export const STRESS_TEST_LIBRARY_PRESET = {
  contactCount: 200,
  propertyCount: 60,
  unitCount: 300,
  tagCount: 80,
  documentCount: 10_000,
  batchSize: 100,
} as const;

export const DEMO_ORG_NAME = 'Hausverwaltung Demo';
