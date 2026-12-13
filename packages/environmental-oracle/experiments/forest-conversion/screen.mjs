import console from 'node:console';
import { join } from 'node:path';
import { data, readJson } from './archive.mjs';
import { history } from './series.mjs';
const rows = readJson(join(data, 'pilot-comparison.json')).windows;
for (const [parent, indices] of Object.entries({
  R01: [452, 466, 473, 476, 478, 482, 484, 491, 492, 2, 3, 4, 35, 51],
  R03: [433, 438, 449, 465, 470, 480, 24, 16],
})) {
  const candidates = indices.map((index) => ({
    id: parent + '-' + index,
    point: rows[parent][index].point,
  }));
  if (parent === 'R01')
    candidates.push(
      { id: 'west', point: [-55.575, -11.975] },
      { id: 'east', point: [-55.42, -11.86] },
    );
  for (const { id, point } of candidates) {
    const { years } = await history(point);
    console.log(
      id,
      point.join(','),
      Object.keys(years).length,
      [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]
        .map((y) => years[y]?.slice(0, 5))
        .join(' '),
    );
  }
}
