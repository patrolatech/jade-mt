const palette = {
  'Formação Florestal': ['#145642', 'Florestal'],
  Pastagem: ['#d5b13c', 'Pastagem'],
  Soja: ['#99558b', 'Soja'],
  'Outras Lavouras Temporárias': ['#c780ae', 'Outra lavoura'],
  'Mosaico de Usos': ['#88b798', 'Mosaico'],
  'Outras Áreas não Vegetadas': ['#df8957', 'Sem vegetação'],
  'Área Urbanizada': ['#a73f34', 'Urbana'],
  Mineração: ['#664a39', 'Mineração'],
};
export function figure(rows) {
  const out = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1140" height="1036" viewBox="0 0 1140 1036" role="img" aria-labelledby="title desc"><title id="title">Trajetórias em onze recortes de Mato Grosso</title><desc id="desc">Para cada área, mapa do JRC em 2020 e classificação anual dos mesmos nove pontos no MapBiomas. Dois recortes apresentam sinais prioritários para revisão.</desc><g font-family="Arial, sans-serif" fill="#18372e">',
  ];
  const rect = (x, y, w, h, color) =>
    out.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`,
    );
  const text = (x, y, s, size = 15, weight = 400) =>
    out.push(
      `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}">${s}</text>`,
    );
  rect(0, 0, 1140, 1036, '#fffefa');
  text(
    34,
    36,
    'JADE-MT     /     EXPERIMENTO AMBIENTAL     •     DEZ 2026',
    13,
    700,
  );
  text(34, 78, 'A mesma área ao longo do tempo', 32, 700);
  text(
    34,
    108,
    'Cada grade anual mostra nove pontos fixos. A posição de cada ponto se repete de um ano para o outro. Norte para cima.',
    16,
  );
  text(34, 154, 'Caso', 14, 700);
  text(109, 154, 'JRC 2020', 14, 700);
  text(209, 154, 'Marco', 14, 700);
  for (let year = 2018; year <= 2025; year++)
    text(310 + (year - 2018) * 80, 154, String(year), 15, 700);
  text(965, 154, 'Padrão conjunto¹', 14, 700);
  rows.forEach((r, i) => {
    const y = 172 + 62 * i;
    if (i % 2 === 0) rect(24, y - 8, 1092, 60, '#f2f4ee');
    text(34, y + 29, r.item.id, 18, 700);
    const { grid } = r.forest;
    rect(121, y, 48, 48, '#d5dcd8');
    for (let j = 0; j < 12; j++)
      for (let k = 0; k < 12; k++)
        if (grid[(j + 54) * 120 + k + 54])
          rect(121 + k * 4, y + j * 4, 4, 4, '#145642');
    const hit = new Set(r.marco.features.flatMap((f) => f.samples ?? []));
    text(217, y + 29, hit.size + '/9', 16);
    for (let year = 2018; year <= 2025; year++)
      r.annual.forEach(({ years }, k) => {
        const color = palette[years[year]]?.[0] ?? '#d2d4db';
        rect(
          305 + 80 * (year - 2018) + (k % 3) * 16,
          y + 16 * Math.floor(k / 3),
          15,
          15,
          color,
        );
      });
    const count = r.summary
      .at(-1)
      .sites.filter((s) => s.reviewWithoutMask).length;
    text(1004, y + 29, count + '/9', 18, count ? 700 : 400);
  });
  out.push(
    '<path d="M529 132V852" stroke="#a24b34" stroke-width="1.5" stroke-dasharray="5,4"/>',
  );
  text(510, 128, 'corte', 12);
  const legend = [...Object.values(palette), ['#d2d4db', 'Sem registro']];
  legend.forEach(([color, label], i) => {
    const x = 34 + (i % 5) * 215,
      y = 880 + 26 * Math.floor(i / 5);
    rect(x, y - 13, 15, 15, color);
    text(x + 22, y, label, 14);
  });
  text(
    34,
    945,
    'JRC em verde e cinza indica floresta mapeada e não floresta. Marco indica pontos dentro da máscara histórica do INPE.',
    15,
  );
  text(
    34,
    970,
    '¹ PRODES posterior, JRC florestal, floresta mapeada após 2020 seguida de uso agropecuário, fora da máscara histórica.',
    15,
  );
  text(
    34,
    1004,
    'Fontes   INPE / TerraBrasilis e BDC  ·  JRC GFC2020 v4  ·  MapBiomas Brasil, Coleção 11     |     Recortes exploratórios, sem vínculo comercial.',
    13,
  );
  return out.join('\n') + '</g></svg>\n';
}
