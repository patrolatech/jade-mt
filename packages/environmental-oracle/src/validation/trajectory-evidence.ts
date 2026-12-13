import { assessConversionCandidate } from './conversion-evidence.js';

const forests = new Set(['Formação Florestal', 'Floresta Alagável']);
const farm = new Set([
  'Pastagem',
  'Soja',
  'Arroz',
  'Algodão (beta)',
  'Cana',
  'Café',
  'Citrus',
  'Dendê',
  'Outras Lavouras Temporárias',
  'Outras Lavouras Perenes',
]);
type History = Record<number, string | null>;

// Map legends support a search for candidates, not legal land-use findings.
export function tracePoint(years: History, jrc: number | null, marco: boolean) {
  const missing: number[] = [];
  const shifts: {
    lastForestMap: number;
    firstFarmMap: number;
    label: string;
  }[] = [];
  const returns: number[] = [];
  let lastForest: number | null = null;
  let lastFarm: number | null = null;
  for (let year = 1985; year <= 2025; year++) {
    const label = years[year];
    if (
      !label ||
      label === 'Não observado' ||
      label === 'Não Observado' ||
      label === 'NoData'
    ) {
      missing.push(year);
      continue;
    }
    if (forests.has(label)) {
      if (lastFarm !== null) returns.push(year);
      lastFarm = null;
      lastForest = year;
    } else if (farm.has(label)) {
      if (lastForest !== null && year > 2020)
        shifts.push({ lastForestMap: lastForest, firstFarmMap: year, label });
      lastForest = null;
      lastFarm = year;
    }
  }
  const baseline = years[2020];
  const forest2020 = missing.includes(2020) ? null : forests.has(baseline!);
  const conflicts: string[] = [];
  if (jrc !== null && forest2020 !== null && (jrc === 1) !== forest2020)
    conflicts.push('JRC_MAPBIOMAS_2020');
  if (marco && (jrc === 1 || forest2020)) conflicts.push('MARCO_FOREST_SIGNAL');
  return { missing, forest2020, shifts, returns, conflicts };
}

// A spatial hit is for the mapped signal only. Annual labels do not bound
// the occurrence of agricultural conversion. No production period was provided.
export function qualifySignal(disputed: boolean, measuredSignal: boolean) {
  const evidence = {
    previousForest: 'unknown',
    agriculturalConversion: 'unknown',
    positiveOverlap: measuredSignal ? 'confirmed' : 'unknown',
    disputed,
    earliest: null,
    latest: null,
  } as const;
  const studyEnd = '2025-12-31';
  return {
    evidence,
    studyEnd,
    scope: 'mapped-signal',
    candidate: assessConversionCandidate(evidence, studyEnd),
  };
}

export function forestContext(
  grid: Uint8Array,
  width: number,
  height: number,
  start: number,
) {
  if (
    width <= 0 ||
    height <= 0 ||
    width * height !== grid.length ||
    start < 0 ||
    start >= grid.length
  )
    throw new Error('Invalid grid');
  if (grid[start] !== 1) return { cells: 0, truncated: false };
  const seen = new Set([start]);
  let truncated = false;
  for (const pos of seen) {
    const col = pos % width,
      row = Math.floor(pos / width);
    if (!col || col === width - 1 || !row || row === height - 1)
      truncated = true;
    for (const i of [
      col > 0 ? pos - 1 : -1,
      col < width - 1 ? pos + 1 : -1,
      pos - width,
      pos + width,
    ]) {
      if (grid[i] === 1) seen.add(i);
    }
  }
  return { cells: seen.size, truncated };
}
