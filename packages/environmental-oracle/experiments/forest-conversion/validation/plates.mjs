import { join } from 'node:path';
import { readJson } from '../archive.mjs';
import { dir, original, writeResult } from './data.mjs';
import { views } from './evidence.mjs';
const ids = ['H03', 'H08', 'H04'];
const geo = readJson(join(dir, 'geometries.json')),
  grid = readJson(join(dir, 'grids.json')),
  utm = readJson(join(dir, 'sites-utm.json')),
  changes = readJson(join(dir, 'change.json'));
const dates = ['2022-07-30', '2022-04-26', '2020-09-13'];
const output = [];
function rect(x, y, w, h, fill) {
  output.push(
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`,
  );
}
function text(x, y, content, size = 16, bold = false) {
  output.push(
    `<text x="${x}" y="${y}" font-size="${size}" font-weight="${bold ? 700 : 400}">${content}</text>`,
  );
}
function start(title, width, height) {
  output.length = 0;
  output.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${title}</title><g fill="#163b3b" font-family="Arial,sans-serif">`,
  );
  rect(0, 0, width, height, '#fffefa');
  text(
    35,
    35,
    'JADE-MT    /    AVALIAÇÃO EXPLORATÓRIA    •    DEZ 2026',
    14,
    true,
  );
  text(35, 77, title, 31, true);
}
function end(name) {
  writeResult(join(dir, name + '.svg'), output.join('\n') + '</g></svg>\n');
}
function rings(g) {
  if (g.type === 'Polygon') return g.coordinates;
  if (g.type === 'MultiPolygon') return g.coordinates.flat();
  return g.geometries.flatMap(rings);
}
function shape(coords, xy, stroke, width, fill = 'none') {
  const path = coords
    .map(
      (r) =>
        'M' +
        r
          .map((p) =>
            xy(p)
              .map((x) => x.toFixed(2))
              .join(','),
          )
          .join('L') +
        'Z',
    )
    .join('');
  output.push(
    `<path d="${path}" fill-rule="evenodd" stroke="${stroke}" stroke-width="${width}" fill="${fill}"/>`,
  );
}
function point(x, y, positive) {
  output.push(
    `<circle cx="${x}" cy="${y}" r="5" stroke="#182839" stroke-width="1.4" fill="${positive ? '#ffc43b' : 'white'}"/>`,
  );
}
start('Do incremento completo aos pixels do recorte', 1170, 1100);
text(
  35,
  112,
  'Norte para cima. Cada coluna amplia uma parte da análise. As três linhas usam o mesmo critério de sobreposição.',
  17,
);
text(40, 158, 'Incremento e Marco UE', 18, true);
text(350, 158, 'JRC 2020 e pontos', 18, true);
text(622, 158, 'Mudança SCL', 18, true);
text(885, 158, 'Leitura local', 18, true);
ids.forEach((id, k) => {
  const d = original(id),
    g = grid[id],
    r = geo[d.item.parent].find((e) => e.id === d.item.seed);
  const y = 179 + k * 252,
    w = 222;
  const coords = rings(r.shape).flat(),
    xx = coords.map((p) => p[0]),
    yy = coords.map((p) => p[1]);
  const [cx, cy] = [
    (Math.min(...xx) + Math.max(...xx)) / 2,
    (Math.min(...yy) + Math.max(...yy)) / 2,
  ];
  const factor = Math.cos((cy * Math.PI) / 180);
  const span =
    Math.max(
      (Math.max(...xx) - Math.min(...xx)) * factor,
      Math.max(...yy) - Math.min(...yy),
    ) * 1.09;
  const plot = ([x, v]) => [
    165 + (((x - cx) * factor) / span) * w,
    y + w / 2 - ((v - cy) / span) * w,
  ];
  rect(35, y, 260, w, '#f2f2eb');
  shape(rings(r.shape), plot, '#157578', 1.5, '#a4d6d5');
  output.push(
    `<clipPath id="c${k}"><path fill-rule="evenodd" clip-rule="evenodd" d="${rings(
      r.shape,
    )
      .map((z) => 'M' + z.map((p) => plot(p).join(',')).join('L') + 'Z')
      .join('')}"/></clipPath><g clip-path="url(#c${k})">`,
  );
  for (const hit of r.hits.filter((h) => h.attr.class_name === 'm2020'))
    shape(rings(hit.geometry), plot, 'none', 0, '#b46740');
  output.push('</g>');
  shape(rings(d.vectors.geometry), plot, '#162433', 2.4);
  rect(35, y, 52, 27, '#163b3b');
  output.push(
    `<text x="43" y="${y + 19}" fill="white" font-weight="bold">${id}</text>`,
  );
  const near = ([x, v]) => [
    350 + (x - g.west) * 1000 * w,
    y + (g.north - v) * 1000 * w,
  ];
  rect(350, y, w, w, '#e5e3d9');
  g.cover.forEach((v, i) => {
    if (v === 1)
      rect(
        350 + ((i % 12) * w) / 12,
        y + (Math.floor(i / 12) * w) / 12,
        w / 12 + 0.2,
        w / 12 + 0.2,
        '#347858',
      );
  });
  d.summary
    .at(-1)
    .sites.forEach((s) => point(...near(s.point), s.reviewWithoutMask));
  const update = changes[id + '-' + dates[k]];
  const xs = update.map((t) => t.x),
    ys = update.map((t) => t.y);
  const tile = ([x, v]) => [
    622 + ((x - Math.min(...xs) + 10) * w) / 120,
    y + ((Math.max(...ys) - v + 10) * w) / 120,
  ];
  rect(622, y, w, w, '#eef1ef');
  update.forEach((c) => {
    const [x, v] = tile([c.x, c.y]);
    rect(
      x - w / 12,
      v - w / 12,
      w / 6 - 1,
      w / 6 - 1,
      c.changed ? '#c66337' : '#c2d7cb',
    );
  });
  shape([g.roi.shape.coordinates[0]], tile, '#162433', 1.6);
  utm[id].forEach((p) => point(...tile(p), false));
  const m = r.masks.find((q) => q.scope === 'complement');
  const left = 885;
  text(
    left,
    y + 24,
    id + '   ·   ' + r.attr.sourceAttributes.className,
    20,
    true,
  );
  text(
    left,
    y + 54,
    ((100 * m.m2) / r.area).toFixed(2).replace('.', ',') +
      '% do incremento em m2020',
  );
  text(
    left,
    y + 82,
    g.cover.filter(Boolean).length + ' de 144 células JRC florestais',
  );
  text(
    left,
    y + 121,
    'SCL em ' + dates[k].split('-').reverse().join('/'),
    17,
    true,
  );
  text(
    left,
    y + 148,
    update.filter((t) => t.changed).length +
      ' de ' +
      update.length +
      ' centros mudaram de 4 a 5',
  );
  text(
    left,
    y + 174,
    update.filter((t) => t.changed && !t.sampled).length +
      ' fora das células com ponto',
  );
  text(left, y + 202, 'Escala do recorte ≈ 110 m', 14);
});
text(
  35,
  960,
  'Esquerda   O polígono PRODES aparece em azul, a coincidência com m2020 em marrom e a janela de estudo em contorno escuro.',
  15,
);
text(
  35,
  988,
  'Centro   Verde mostra a classe florestal JRC. Pontos amarelos atendem ao padrão de busca da PoC. Os demais estão em branco.',
  15,
);
text(
  35,
  1016,
  'Direita   Laranja indica vegetada em julho de 2020 e não vegetada na data indicada. A grade SCL tem 20 m. Pontos em branco são as amostras.',
  15,
);
text(
  35,
  1044,
  'A classificação da cena não identifica a finalidade agrícola. Painéis de incrementos têm escalas independentes.',
  15,
);
text(
  35,
  1078,
  'INPE / TerraBrasilis  •  JRC GFC2020 v4  •  MapBiomas Brasil 11  •  Contém dados modificados Copernicus Sentinel 2020–2024.',
  13,
);
end('footprints');

start('Trajetórias em imagens Landsat 8 e 9', 1280, 820);
text(
  35,
  112,
  'Falsa cor com bandas SWIR2, infravermelho próximo e vermelho. A janela de estudo está contornada em branco.',
  17,
);
const years = [2016, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026];
ids.forEach((id, j) => {
  const imgs = views(id).filter((f) => f.source === 'L8/9');
  const y = 160 + j * 176;
  text(19, y + 65, id, 16, true);
  years.forEach((year, col) => {
    const f = imgs.find(
      (s) =>
        s.date.startsWith(String(year)) &&
        [6, 7, 8].includes(Number(s.date.slice(5, 7))),
    );
    const x = 66 + col * 134;
    output.push('<g shape-rendering="crispEdges">');
    f.pixels.forEach((v, i) => {
      const c = v
        ? 'rgb(' +
          v.map((n) => Math.min(255, Math.round((n * 255) / 0.45))).join(',') +
          ')'
        : '#59657c';
      rect(x + (i % 31) * 4, y + Math.floor(i / 31) * 4, 4, 4, c);
    });
    output.push('</g>');
    shape([f.ring], ([u, v]) => [x + u * 4, y + v * 4], '#fff', 1.2);
    text(x + 16, y + 146, f.date.split('-').reverse().join('/'), 15, true);
  });
});
text(
  35,
  713,
  'Norte para cima. Cada quadro tem 930 m de lado. Pixel de 30 m. Contraste fixo de 0 a 0,45 em reflectância. Cinza azulado indica máscara de qualidade.',
  15,
);
text(
  35,
  745,
  'O verde responde à vegetação, inclusive pasto e cultivo. Mudanças de cor precisam de interpretação da textura, da estação e do uso do solo.',
  15,
);
text(
  35,
  789,
  'USGS   /   Landsat Collection 2 Level-2, consultada no Planetary Computer. Recortes de pesquisa sem identificação de produtor.',
  14,
);
end('landsat');

start('Contrastes sazonais em Sentinel-2', 1280, 843);
text(
  35,
  112,
  'Falsa cor com SWIR2, infravermelho próximo e vermelho. O contorno branco é a janela de estudo. Norte para cima.',
  17,
);
const monthList = [
  '2019-07',
  '2020-09',
  '2020-12',
  '2022-04',
  '2022-09',
  '2023-09',
  '2024-09',
  '2025-04',
  '2025-09',
];
ids.forEach((id, j) => {
  const imgs = views(id, true).filter((f) => f.source === 'S2' && f.extra);
  const y = 152 + j * 181;
  text(17, y + 65, id, 16, true);
  monthList.forEach((month, col) => {
    const f = imgs.find((s) => s.date.startsWith(month));
    const x = 66 + col * 134;
    output.push('<g shape-rendering="crispEdges">');
    f.pixels.forEach((v, i) => {
      const c = v
        ? 'rgb(' +
          v.map((n) => Math.min(255, Math.round((n * 255) / 4000))).join(',') +
          ')'
        : '#59657c';
      rect(x + (i % 41) * 3, y + Math.floor(i / 41) * 3, 3, 3, c);
    });
    output.push('</g>');
    shape([f.ring], ([u, v]) => [x + u * 3, y + v * 3], '#fff', 1.25);
    text(x + 16, y + 146, f.date.split('-').reverse().join('/'), 15, true);
  });
});
text(
  35,
  718,
  'Quadros de 410 m de lado. Células de 10 m, com SWIR2 de 20 m por vizinho mais próximo. Cinza azulado marca qualidade insuficiente.',
  15,
);
text(
  35,
  748,
  'Visualização de números digitais de 0 a 4.000. O contraste não calibra reflectância entre versões e o verde não distingue floresta de pastagem.',
  15,
);
text(
  35,
  792,
  'Contém dados modificados Copernicus Sentinel 2019–2025, obtidos por Earth Search. Os meses foram escolhidos para examinar variação de estação.',
  14,
);
end('sentinel');
