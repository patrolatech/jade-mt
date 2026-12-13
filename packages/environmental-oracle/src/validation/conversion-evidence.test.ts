import { describe, expect, it } from 'vitest';
import { assessConversionCandidate } from './conversion-evidence.js';

// Synthetic findings by construction. No live event is reclassified.
const candidate = {
  previousForest: 'confirmed',
  agriculturalConversion: 'confirmed',
  positiveOverlap: 'confirmed',
  earliest: '2022-01-01',
  latest: '2022-12-31',
  disputed: false,
} as const;
const end = '2024-06-30';

describe('JADE-ENV 0.2 candidate, not a validation status', () => {
  it.each([
    ['bounded conversion', {}, 'in-window'],
    ['only an upper bound', { earliest: null }, 'unresolved'],
    ['only a lower bound', { latest: null }, 'unresolved'],
    ['no forest evidence', { previousForest: 'unknown' }, 'unresolved'],
    ['no evidence of use', { agriculturalConversion: 'unknown' }, 'unresolved'],
    ['non-forest', { previousForest: 'excluded' }, 'excluded'],
    [
      'non-agricultural use',
      { agriculturalConversion: 'excluded' },
      'excluded',
    ],
    ['uncertain sliver', { positiveOverlap: 'unknown' }, 'unresolved'],
    ['verified boundary', { positiveOverlap: 'excluded' }, 'excluded'],
    [
      'conflicting exclusion',
      { disputed: true, previousForest: 'excluded' },
      'unresolved',
    ],
    [
      'up to cutoff',
      { earliest: null, latest: '2020-12-31' },
      'outside-window',
    ],
    ['crosses cutoff', { earliest: '2020-12-31' }, 'unresolved'],
    ['first day after cutoff', { earliest: '2021-01-01' }, 'in-window'],
    ['ends on assessment day', { latest: end }, 'in-window'],
    ['crosses assessment end', { latest: '2024-07-01' }, 'unresolved'],
    ['after end', { earliest: '2024-07-01', latest: null }, 'outside-window'],
    ['reversed bounds', { latest: '2020-12-31' }, 'unresolved'],
    ['invalid calendar day', { earliest: '2022-02-29' }, 'unresolved'],
    ['reporting year alone', { earliest: '2022', latest: null }, 'unresolved'],
  ] as const)('%s', (_, evidence, expected) => {
    expect(assessConversionCandidate({ ...candidate, ...evidence }, end)).toBe(
      expected,
    );
  });

  it.each(['2020-12-31', '2023-02-29', '2024'])(
    'rejects assessment end %s',
    (date) => {
      expect(assessConversionCandidate(candidate, date)).toBe('unresolved');
    },
  );
});
