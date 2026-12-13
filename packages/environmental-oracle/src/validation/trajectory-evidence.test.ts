import { describe, expect, it } from 'vitest';
import {
  tracePoint,
  qualifySignal,
  forestContext,
} from './trajectory-evidence.js';
const forest = 'Formação Florestal';
describe('Exploratory fixed-site trajectories', () => {
  it('keeps annual observations separate from occurrence and production', () => {
    const result = tracePoint(
      {
        2020: forest,
        2021: forest,
        2022: 'Mosaico de Usos',
        2023: 'Pastagem',
        2024: 'Soja',
      },
      1,
      false,
    );
    expect(result.shifts).toEqual([
      { lastForestMap: 2021, firstFarmMap: 2023, label: 'Pastagem' },
    ]);
    expect(qualifySignal(false, true)).toMatchObject({
      evidence: { earliest: null, latest: null },
      candidate: 'unresolved',
    });
  });
  it('cannot combine forest at one point and farming at another', () => {
    const p = tracePoint({ 2020: forest, 2021: 'Mineração' }, 1, false);
    const q = tracePoint({ 2020: 'Pastagem', 2021: 'Soja' }, 0, true);
    expect([...p.shifts, ...q.shifts]).toHaveLength(0);
  });
  it('separates return to forest label, missing data and conflicts', () => {
    const t = tracePoint(
      {
        2019: 'Soja',
        2020: forest,
        2021: null,
        2022: 'Pastagem',
        2024: forest,
      },
      0,
      true,
    );
    expect(t.returns).toEqual([2020, 2024]);
    expect(t.missing).toContain(2021);
    expect(t.conflicts).toEqual(['JRC_MAPBIOMAS_2020', 'MARCO_FOREST_SIGNAL']);
    expect(qualifySignal(true, true).candidate).toBe('unresolved');
  });
  it('does not equate a missing baseline with nonforest', () => {
    expect(
      tracePoint({ 2020: 'Não observado' }, 1, false).forest2020,
    ).toBeNull();
  });
  it('does not wrap rows or join a diagonal, flags clipped components', () => {
    expect(forestContext(Uint8Array.of(0, 0, 1, 1, 0, 0), 3, 2, 2)).toEqual({
      cells: 1,
      truncated: true,
    });
    expect(
      forestContext(Uint8Array.of(1, 0, 0, 0, 1, 0, 0, 0, 0), 3, 3, 4),
    ).toEqual({ cells: 1, truncated: false });
    expect(
      forestContext(Uint8Array.of(0, 1, 0, 0, 1, 1, 0, 0, 0), 3, 3, 4),
    ).toEqual({ cells: 3, truncated: true });
  });
});
