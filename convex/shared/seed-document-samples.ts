import type { DbFileCategory } from './classify-file-type';

export type SeedFileSample = {
  mimeType: string;
  extension: string;
  category: DbFileCategory;
  titlePrefix: string;
};

export const SEED_FILE_SAMPLES: SeedFileSample[] = [
  { mimeType: 'image/jpeg', extension: 'jpg', category: 'image', titlePrefix: 'Photo' },
  { mimeType: 'image/png', extension: 'png', category: 'image', titlePrefix: 'Screenshot' },
  { mimeType: 'image/webp', extension: 'webp', category: 'image', titlePrefix: 'Plan scan' },
  { mimeType: 'video/mp4', extension: 'mp4', category: 'video', titlePrefix: 'Inspection video' },
  { mimeType: 'video/webm', extension: 'webm', category: 'video', titlePrefix: 'Site walkthrough' },
  { mimeType: 'application/pdf', extension: 'pdf', category: 'pdf', titlePrefix: 'Contract PDF' },
  { mimeType: 'audio/mpeg', extension: 'mp3', category: 'audio', titlePrefix: 'Voice memo' },
  { mimeType: 'audio/wav', extension: 'wav', category: 'audio', titlePrefix: 'Meeting recording' },
  {
    mimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    extension: 'docx',
    category: 'document',
    titlePrefix: 'Letter',
  },
  {
    mimeType:
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    extension: 'xlsx',
    category: 'document',
    titlePrefix: 'Cost sheet',
  },
  { mimeType: 'text/plain', extension: 'txt', category: 'document', titlePrefix: 'Notes' },
  { mimeType: 'application/zip', extension: 'zip', category: 'other', titlePrefix: 'Archive' },
  { mimeType: 'application/octet-stream', extension: 'bin', category: 'other', titlePrefix: 'Attachment' },
];

const PREVIEW_URLS = {
  pdf: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/web/compressed.tracemonkey-pldi-09.pdf',
  video: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
  audio: 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3',
} as const;

export function seedPreviewUrl(
  category: DbFileCategory,
  seed: number
): string {
  switch (category) {
    case 'image':
      return `https://picsum.photos/seed/hausverwaltung-${seed}/640/480`;
    case 'pdf':
      return PREVIEW_URLS.pdf;
    case 'video':
      return PREVIEW_URLS.video;
    case 'audio':
      return PREVIEW_URLS.audio;
    default:
      return '';
  }
}

export function pickSeedSample(index: number): SeedFileSample {
  return SEED_FILE_SAMPLES[index % SEED_FILE_SAMPLES.length]!;
}

export const SEED_FIRST_NAMES = [
  'Max',
  'Anna',
  'Thomas',
  'Laura',
  'Peter',
  'Julia',
  'Michael',
  'Sarah',
  'Daniel',
  'Sophie',
  'Felix',
  'Emma',
  'Jonas',
  'Lisa',
  'Paul',
] as const;

export const SEED_LAST_NAMES = [
  'Müller',
  'Schmidt',
  'Weber',
  'Fischer',
  'Becker',
  'Wagner',
  'Hoffmann',
  'Koch',
  'Richter',
  'Klein',
  'Schröder',
  'Neumann',
  'Schwarz',
  'Zimmermann',
  'Braun',
] as const;

export const SEED_PROPERTY_NAMES = [
  'Parkblick Residenz',
  'Musterstraße 12',
  'Rheinufer Loft',
  'Sonnenhof',
  'Altstadt Passage',
  'Gartenweg 4',
  'Berliner Allee 88',
  'Seepark Quartier',
  'Hafencity West',
  'Lindenpark',
  'Walnussweg 2',
  'Kaiserplatz',
  'Am Markt 7',
  'Gründerzeit Haus',
  'Neubau Campus',
] as const;

export const SEED_TAG_NAMES = [
  'Wartung',
  'Mietvertrag',
  'Abrechnung',
  'Schaden',
  'Protokoll',
  'Rechnung',
  'Versicherung',
  'Handwerker',
  'Eigentümer',
  'Mieter',
  'Heizung',
  'Sanierung',
  'Brandschutz',
  'Energie',
  'Archiv',
  'Dringend',
  'Geprüft',
  'Neu',
  'Foto',
  'Korrespondenz',
  'Grundriss',
  'Nebenkosten',
  'Mängel',
  'Übergabe',
  'Inventar',
] as const;

export const SEED_UNIT_LABELS = [
  'Whg 1 · EG links',
  'Whg 2 · 1. OG',
  'Whg 3 · DG',
  'Whg 4 · EG rechts',
  'Whg 5 · 2. OG',
  'Gewerbe · Laden',
  'Stellplatz · P1',
  'Keller · K3',
  'Büro · 1. OG',
  'Penthouse',
] as const;
