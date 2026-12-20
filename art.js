import { outdoor, ways, names, places } from './engine.js';
let seed = 74;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const repeat = (n, fn) =>
  Array.from(
    {
      length: n,
    },
    (_, i) => fn(i)
  ).join('');
const rect = (x, y, w, h, c, r = 0, extras = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${extras}/>`;
const path = (d, c = 'none', s = 'none', w = 1, attr = '') =>
  `<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${attr}/>`;
const group = (tf, content) => `<g transform="${tf}">${content}</g>`;
const text = (x, y, s, size = 18, c = '#30453e', weight = 700, attr = '') =>
  `<text text-anchor="middle" x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${c}" ${attr}>${s}</text>`;
const mapTarget = (id, inner) =>
  `<g role="button" tabindex="0" aria-label="${places[id].title} 선택" class="point" data-pick="${id}">${inner}</g>`;

const svgDefs = `<defs>
 <filter id="ds" x="-40%" y="-40%" width="180%" height="190%"><feDropShadow dx="0" dy="4" stdDeviation="4.5" flood-opacity=".19" flood-color="#27425b"/></filter>
 <linearGradient id="glass" x2="0.2" y2="1"><stop stop-color="#718bb5"/><stop offset="1" stop-color="#a2badd"/></linearGradient>
 <linearGradient id="side" x2="0" y2="1"><stop stop-color="#cad4e7"/><stop offset="1" stop-color="#a9b8d2"/></linearGradient>
 <linearGradient id="field" x2="0" y2="1"><stop stop-color="#b0db9d"/><stop offset="1" stop-color="#93ce99"/></linearGradient>
 <pattern id="floorGrid" x="0" y="0" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1.2" fill="#d8ddee"/></pattern>
 <g id="pear"><ellipse cx="5" cy="1" rx="12" ry="5" fill="#528263" opacity=".18"/><path d="M0 0v-12" stroke="#938d77" stroke-width="3"/><path fill="#72b98a" d="M0 -4C-16 -4 -13 -18 -5 -30Q0 -37 5 -30C13 -18 16 -5 0 -4"/><path d="M-4 -8Q-14 -9 -6 -24T3 -26Q7 -10 -4 -8" fill="#94ce90"/></g>
 <g id="tree"><ellipse cx="5" cy="1" rx="13" ry="5" fill="#528263" opacity=".18"/><path d="M0 0v-9" stroke="#998765" stroke-width="3"/><circle cy="-15" r="12.8" fill="#70b48a"/><circle cx="-2.4" cy="-18" r="10.6" fill="#92ce9c"/><ellipse cx="-5" cy="-21" rx="5.2" ry="4.8" fill="#abdb9e"/></g>
 <g id="fir"><ellipse cx="4" rx="11" ry="5" fill="#528263" opacity=".22"/><path d="M0 0V-10" stroke="#948774" stroke-width="3"/><path d="M0 -42L-12 -9Q-3 -2 12 -9Z" fill="#559f80"/><path d="M0 -42L-12 -9L1 -11Z" fill="#7fc198"/><path d="M0 -43L-9 -19Q0 -13 9 -19Z" fill="#74b68c"/><path d="M0 -43L-9 -19L0 -20Z" fill="#94d0a0"/></g>
 <g id="bush"><ellipse rx="13" ry="6" fill="#72b281"/><circle cx="-6" cy="-3" r="6.7" fill="#a2cf7c"/><circle cx="3" cy="-5" r="7.8" fill="#94c87e"/><circle cx="9" cy="-2" r="5" fill="#9acf86"/></g>
</defs>`;
const tree = (x, y, s = 1, kind) =>
  `<use href="#${kind || ['pear', 'tree', 'fir', 'bush', 'tree'][Math.floor(random() * 5)]}" transform="translate(${x} ${y}) scale(${s})"/>`;
const cluster = (x, y, w, h, n, size = 1) =>
  Array.from(
    {
      length: n,
    },
    () => [x + random() * w, y + random() * h, (0.55 + random() * 0.7) * size]
  )
    .sort((a, b) => a[1] - b[1])
    .map(v => tree(...v))
    .join('');
const lawn = (x, y, rx, ry, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
const wall = (w, h, floors, pillars) => {
  let p = rect(0, 0, w, h, '#f5f7fb', 1) + rect(0, 0, w, 5, '#c6d0e4');
  let dy = (h - 5) / floors,
    dx = (w - 10) / pillars;
  p += repeat(
    floors,
    j =>
      rect(4, 5 + j * dy, w - 8, dy - 3, 'url(#glass)') +
      rect(4, 5 + j * dy, w - 8, 1.8, '#627ca2') +
      rect(4, (j + 1) * dy + 1, w - 8, 2, '#e4eaf7')
  );
  p += repeat(pillars - 1, i =>
    rect(4 + dx * (i + 1), 3, i % 3 === 1 ? 5 : 2, h - 3, i % 3 === 1 ? '#fcfdff' : '#e5ecf7')
  );
  return p + rect(0, 0, 4, h, '#fff') + rect(w - 4, 0, 4, h, '#fdfdff');
};

function block(x, y, w, d, h, layers, cols, side = 1, door = false) {
  const dx = d * side,
    dy = -d * 0.63;
  let t = path('M0 0h' + w + 'l' + dx + ' ' + dy + 'h' + -w + 'Z', '#fff');
  t += path(
    'M4 -3h' + (w - 8) + 'l' + dx * 0.79 + ' ' + dy * 0.79 + 'h' + (8 - w) + 'Z',
    '#dae1ef',
    '#f3f6fd',
    1
  );
  t += path(
    'M' + (side > 0 ? w : 0) + ' 0l' + dx + ' ' + dy + 'v' + h + 'l' + -dx + ' ' + -dy + 'Z',
    'url(#side)'
  );
  t += repeat(layers, i =>
    rect(
      (side > 0 ? w : 0) + Math.min(5 * side, dx * 0.67),
      6 + (i * (h - 4)) / layers + dy * 0.5,
      Math.abs(dx) * 0.48,
      ((h - 4) / layers) * 0.47,
      '#91a4c1',
      0.8
    )
  );
  t += wall(w, h, layers, cols);
  if (door) {
    t +=
      rect(w * 0.42, h - 21, w * 0.18, 21, '#536b8e') +
      rect(w * 0.43, h - 16, w * 0.065, 16, '#a3c4db') +
      rect(w * 0.52, h - 16, w * 0.065, 16, '#a3c4db');
    t += path(
      'M' + w * 0.4 + ' ' + (h - 22) + 'h' + w * 0.23 + 'l-6 7h-' + w * 0.23 + 'Z',
      '#c2cde0',
      '#fff',
      2
    );
  }
  t +=
    rect(w * 0.6 + dx * 0.38, -d * 0.45, 18, 7, '#b4bfd5', 1) +
    rect(w * 0.6 + dx * 0.38, -d * 0.45 - 3, 18, 6, '#fafcff', 1);
  return group('translate(' + x + ' ' + y + ')', t);
}

function mainBlock(x, y, s) {
  let b = path('M-122 3L-87 24H96L137 -6L121 -59H-61Z', '#739389', 'none', 1, 'opacity=".25"');
  b += block(-85, -139, 177, 24, 110, 7, 14, s);
  b += block(s === 1 ? -86 : 54, -125, 32, 21, 110, 7, 3, s);
  b += block(-90, -101, 179, 24, 106, 7, 14, s, true);
  b += block(s === 1 ? -97 : 71, -114, 30, 18, 121, 8, 2, s);
  b += rect(s === 1 ? -96 : 72, -112, 27, 114, '#e3e8f2');
  b += repeat(8, i => rect(s === 1 ? -92 : 76, -108 + i * 14, 18, 6, '#9aafcc', 0.8));
  b += rect(-91, -104, 183, 5, '#fff');
  b += repeat(4, i => rect(-20 - i, 5 + i * 2.7, 36 + i * 2, 2.6, i % 2 ? '#c2cdd3' : '#e5e8e6'));
  return group('translate(' + x + ' ' + y + ') skewY(' + (s === 1 ? -15 : 14) + ')', b);
}

function pitch() {
  let t = rect(-149, -72, 298, 144, '#f1faf0', 55) + rect(-144, -68, 288, 136, '#e9ad92', 53);
  t += repeat(3, i =>
    rect(
      -140 + i * 4,
      -64 + i * 4,
      280 - i * 8,
      128 - i * 8,
      'none',
      49 - i * 4,
      'stroke="#fff0df" stroke-width="1.4"'
    )
  );
  t += rect(-118, -52, 236, 104, 'url(#field)', 27);
  t += repeat(5, i => rect(-90 + i * 40, -50, 20, 100, '#83c98c', 0, 'opacity=".42"'));
  t +=
    rect(-98, -45, 196, 90, 'none', 2, 'stroke="#f1ffdc" stroke-width="2"') +
    path(
      'M0 -45V45M-98 -24h33v48h-33M98 -24h-33v48h33M-98 -12h12v24h-12M98 -12h-12v24h12',
      'none',
      '#f1ffdc',
      1.7
    ) +
    '<ellipse rx="18" ry="15" fill="none" stroke="#f1ffdc" stroke-width="1.7"/>';
  return group('translate(500 539)', t);
}

function court(x, y, c) {
  return group(
    'translate(' + x + ' ' + y + ') rotate(26)',
    rect(-43, -26, 86, 52, c, 3, 'stroke="white" stroke-width="3"') +
      rect(-36, -21, 72, 42, 'none', 0, 'stroke="#fff" stroke-width="1.4"') +
      path('M0 -20v40M-36 -11h13v22h-13M36 -11h-13v22h13', 'none', '#fff', 1.2) +
      '<circle r="8" fill="none" stroke="white"/>'
  );
}

function parkingLot(x, y) {
  return group(
    'translate(' + x + ' ' + y + ') rotate(-17)',
    rect(-60, -25, 120, 50, '#c8d7db', 6) +
      repeat(9, i => rect(-52 + i * 13, -24, 1, 21, 'white') + rect(-52 + i * 13, 5, 1, 19, 'white')) +
      repeat(7, i =>
        rect(
          -50 + i * 13,
          i % 3 === 0 ? 5 : -22,
          10,
          17,
          ['#fdfdff', '#95a9cb', '#f9f5e9', '#7f93ac'][i % 4],
          3
        )
      ) +
      rect(-12, -12, 24, 24, '#7192bc', 6) +
      text(0, 7, 'P', 17, 'white')
  );
}

function campus() {
  let g = svgDefs + rect(-1700, -1700, 4400, 4200, '#d4ead4');
  g += path('M-400 360Q-60 380 107 207T392 105Q550 53 834 122T1230 4V-300H-400Z', '#c1e2cc');
  g += path('M-340 535Q84 481 179 620T468 753Q847 787 919 444T1450 269V1150H-340Z', '#c4e5cd');
  for (let i = 1; i < 8; i++)
    g += path(
      'M-300 ' +
        (370 - i * 23) +
        'Q-90 ' +
        (403 - i * 20) +
        ' 107 ' +
        (207 - i * 19) +
        'T392 ' +
        (105 - i * 17) +
        'Q550 ' +
        (53 - i * 17) +
        ' 834 ' +
        (122 - i * 18) +
        'T1230 ' +
        (4 - i * 18),
      'none',
      '#b6d9c1',
      1.4
    );
  for (let i = 1; i < 9; i++)
    g += path(
      'M-240 ' +
        (546 + i * 22) +
        'Q84 ' +
        (502 + i * 22) +
        ' 179 ' +
        (647 + i * 20) +
        'T468 ' +
        (753 + i * 22) +
        'Q847 ' +
        (787 + i * 22) +
        ' ' +
        (919 + i * 19) +
        ' 444T1450 269',
      'none',
      '#b0d8c0',
      1.5
    );
  g += repeat(330, i =>
    lawn(
      Math.round(random() * 1600 - 300),
      Math.round(random() * 1200 - 200),
      random() * 3 + 1,
      1.7,
      '#b3dab9'
    )
  );
  g +=
    cluster(-135, 65, 194, 275, 60) +
    cluster(98, 53, 260, 57, 37) +
    cluster(445, 62, 241, 62, 32) +
    cluster(862, 70, 310, 141, 75) +
    cluster(949, 230, 230, 424, 90) +
    cluster(-178, 446, 225, 202, 68) +
    cluster(65, 660, 234, 190, 52) +
    cluster(742, 664, 245, 180, 59);
  g += lawn(486, 410, 425, 288, '#daefd2') + lawn(512, 326, 316, 187, '#d1eacb');
  let road =
    ways.map(w => w.map((n, i) => (i ? 'L' : 'M') + outdoor.nodes[n].join(' ')).join('')).join('') +
    'M500 732V1290M92 418L-240 310M891 446L1300 650M206 168L250 113M382 440L413 465M603 427L580 465';
  for (const [c, width] of [
    ['#bfd5c9', 33],
    ['#fbfcf6', 30],
  ])
    g += path(road, 'none', c, width);
  g += path(
    'M500 740V1200M92 418L-240 310M891 446L1300 650',
    'none',
    '#ced7d7',
    2,
    'stroke-dasharray="12 11"'
  );
  g += path(
    'M211 409L267 503M703 400L672 466M381 217L403 149M806 264L843 206M721 206L745 148M864 335L911 276',
    'none',
    '#f6f8f0',
    19
  );
  g += lawn(519, 269, 34, 25, '#fafbf4') + lawn(519, 269, 18, 12, '#a6d1a0');
  g +=
    cluster(283, 108, 75, 54, 11, 0.85) +
    cluster(500, 208, 60, 25, 8, 0.9) +
    cluster(700, 678, 61, 38, 11) +
    cluster(63, 521, 40, 100, 15) +
    parkingLot(825, 612) +
    parkingLot(346, 721);
  g += pitch() + court(749, 148, '#8ec6cc') + court(841, 209, '#72b3a8') + court(917, 284, '#8abfbc');
  g += group(
    'translate(402 127)',
    lawn(0, 1, 53, 29, '#f0e1cb') +
      repeat(4, i =>
        path(
          'M' + (-48 + i * 6) + ' 0a' + (48 - i * 6) + ' ' + (27 - i * 4) + ' 0 0 1 ' + (96 - i * 12) + ' 0',
          'none',
          '#b9c2c6',
          4
        )
      ) +
      lawn(0, 3, 24, 13, '#fbfcfc') +
      rect(-16, -5, 32, 9, '#b1bfd7', 2)
  );
  g += group('translate(190 162) skewY(-9)', block(-37, -33, 78, 14, 32, 2, 6, 1, true));
  g += group(
    'translate(115 277) skewY(9)',
    block(-24, -74, 89, 16, 74, 5, 7, -1, true) + block(-42, -60, 36, 16, 64, 4, 3, -1)
  );
  g +=
    repeat(6, i => tree(224 + i * 20, 280 - 17 * i, 0.96, 'pear')) +
    repeat(5, i => tree(610 + i * 21, 224 - 4 * i, 0.84, 'tree')) +
    cluster(121, 342, 34, 65, 6);
  g += mainBlock(275, 436, 1) + mainBlock(698, 390, -1);
  g +=
    cluster(406, 328, 29, 38, 5, 0.8) +
    cluster(160, 460, 43, 30, 6, 0.85) +
    cluster(805, 407, 41, 31, 7) +
    cluster(552, 293, 21, 62, 5, 0.8);
  g +=
    repeat(5, i => tree(251 + i * 21, 584 - 12 * i, 0.85, 'tree')) +
    repeat(5, i => tree(656 + i * 19, 512 + 11 * i, 0.87, 'pear'));
  g += cluster(379, 692, 70, 25, 7, 0.86) + cluster(576, 693, 45, 14, 6) + tree(299, 573, 1, 'bush');
  g +=
    repeat(7, i => rect(488 + i * 3.6, 682, 2.1, 13, '#c9d3cc')) +
    group(
      'translate(500 728)',
      rect(-52, -10, 34, 16, '#a5b5c7') +
        rect(18, -10, 34, 16, '#a5b5c7') +
        rect(-52, -16, 34, 8, '#fff') +
        rect(18, -16, 34, 8, '#fff')
    );
  return g;
}

const campusBackground = campus();
const positions = {
  C6: [272, 251],
  C7: [704, 208],
  PB: [190, 111],
  R4: [110, 184],
  stage: [406, 82],
  basket: [744, 105],
  soccer: [845, 166],
  volley: [919, 242],
  field: [500, 540],
  gate: [500, 772],
};

function label(k, highlight) {
  const [x, y] = positions[k],
    primary = k === 'C6' || k === 'C7',
    size = primary ? 22 : 18;
  let h = primary ? 48 : 34,
    w = primary ? 146 : names[k].length * size + 15;
  let c = k === 'C7' ? '#2879c5' : '#5847df';
  const outer = primary
    ? `<g filter="url(#ds)">${rect(-w / 2, -h / 2, w, h, 'white', 15)}${path('M-10 22L0 33L10 22Z', 'white')}${rect(-62, -15, 40, 30, c, 8)}${text(-42, 6, k, 17, 'white', 800)}${text(20, 8, names[k], 22, '#25283d', 800)}</g>`
    : rect(-w / 2, -h / 2, w, h, 'transparent') +
      text(
        0,
        6,
        names[k],
        size,
        k === 'gate' ? '#303347' : '#365648',
        800,
        'stroke="#f7fff7" stroke-width="5" paint-order="stroke"'
      );
  return mapTarget(
    k,
    group('translate(' + x + ' ' + y + ') scale(' + (primary ? 'var' : 'min') + ')', outer)
      .replace('scale(var)', 'scale(' + Math.max(1, highlight * 0.87) + ')')
      .replace('scale(min)', 'scale(' + highlight + ')')
  );
}

function trace(pts) {
  if (pts.length < 2) return '';
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join('');
  return `<g pointer-events="none">${path(d, 'none', '#ffffff', 13)}${path(d, 'none', '#594bea', 8)}${path(d, 'none', '#d8d4ff', 2.2, 'stroke-dasharray="2 16"')}</g>`;
}

function pin(p, end = false, s = 1) {
  if (!p) return '';
  const c = end ? '#f35d68' : '#5847df';
  return group(
    'translate(' + p.join(' ') + ') scale(' + s + ')',
    `<g filter="url(#ds)" pointer-events="none">${end ? path('M0 0C-4 -6 -17 -18 -17 -29A17 17 0 1 1 17 -29C17 -18 4 -6 0 0Z', c, 'white', 3) + '<circle cy="-29" r="6" fill="white"/>' : `<circle r="12" stroke="white" stroke-width="4" fill="${c}"/><circle r="4.4" fill="white"/>`}</g>`
  );
}

export function campusSVG(seg, ratio = 1, selected) {
  let s = Math.min(1.87, Math.max(1, 0.81 / ratio));
  const campusHits = [
    ['C6', 168, 276, 219, 171],
    ['C7', 585, 224, 221, 173],
    ['R4', 59, 206, 110, 73],
    ['PB', 144, 138, 94, 35],
    ['basket', 711, 119, 74, 52],
    ['soccer', 806, 184, 74, 51],
    ['volley', 878, 258, 76, 52],
    ['stage', 345, 104, 109, 48],
    ['field', 364, 470, 271, 128],
    ['gate', 448, 705, 110, 43],
  ]
    .map(
      ([id, x, y, w, h]) =>
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="point" data-pick="${id}" fill="transparent"/>`
    )
    .join('');
  return (
    campusBackground +
    campusHits +
    (seg ? trace(seg.path.map(k => outdoor.nodes[k])) : '') +
    Object.keys(positions)
      .map(k => label(k, s))
      .join('') +
    pin(outdoor.nodes[seg?.a.id || selected?.b], false, s) +
    (seg ? pin(outdoor.nodes[seg.b.id], true, s) : '')
  );
}

export function planSVG(floor, seg, selected) {
  let { net, areas, lines } = floor;
  let g =
    svgDefs + rect(-2100, -1800, 5300, 4300, '#f4f6fd') + rect(-2100, -1800, 5300, 4300, 'url(#floorGrid)');
  if (floor.b === 'C6') {
    g += path(
      'M15 16H481V180H689V15H1033V490H876V330H690V234H564V269H429V230H250V417H154V554H926V766H15Z',
      '#fff',
      '#dadeed',
      3
    );
    g +=
      rect(274, 295, 394, 228, '#e3f1e6', 19) +
      rect(418, 363, 111, 71, '#d2e5d8', 8) +
      text(474, 405, '옥외 데크', 16, '#50826e') +
      text(471, 487, '세종관 4층', 26, '#56836a', 800);
    g += text(595, 192, '중앙 휴게공간', 14, '#797f95') + text(816, 378, '세부 배치 미확인', 15, '#697189');
    g +=
      rect(236, 571, 151, 68, '#e9edf5', 5) + path('M237 572L386 638M386 572L237 638', 'none', '#cfdae8', 2);
  } else {
    g +=
      rect(36, 56, 848, 270, '#fff', 14, 'stroke="#dfe4f2" stroke-width="2"') +
      rect(257, 86, 239, 168, '#e5e9f6', 5) +
      text(376, 179, '강의실 · 부조정실', 18, '#666e89') +
      rect(592, 86, 137, 168, '#e5e9f6', 5) +
      text(660, 179, '강의실', 18, '#666e89') +
      rect(824, 86, 38, 168, '#e5e9f6', 5) +
      text(464, 377, '인농관 5층  ·  스튜디오 앞 복도', 22, '#606885');
  }
  for (let l of lines) g += path('M' + l.x1 + ' ' + l.y1 + 'L' + l.x2 + ' ' + l.y2, 'none', '#f6f6fb', 19);
  for (let a of areas) {
    let aimed = seg?.b?.id === a.id || (!seg && selected?.id === a.id),
      orig = seg?.a?.id === a.id;
    let [bg, fg] = aimed
      ? ['#f15d70', '#fff']
      : orig
        ? ['#5b50de', '#fff']
        : {
            wc: ['#dbeefd', '#315f81'],
            lab: ['#dcd7ff', '#5942b2'],
            stairs: ['#d9f2ed', '#276b65'],
            lift: ['#d9f2ed', '#276b65'],
          }[a.type] || ['#e3e6f7', '#343f64'];
    const { x, y, width: w, height: h, label } = a;
    let wc = a.type === 'wc';
    let body =
      rect(
        x + 1,
        y + 1,
        w - 2,
        h - 2,
        bg,
        5,
        `stroke="${aimed || orig ? 'white' : '#c7d0e6'}" stroke-width="1.3"`
      ) +
      text(
        x + w / 2,
        y + h / 2 + (wc ? -1 : 6),
        label,
        w < 40 ? 13 : label.length > 3 || a.type === 'lift' ? 14 : floor.b === 'C7' ? 22 : 17,
        fg,
        800
      );
    if (wc) body += text(x + w / 2, y + h / 2 + 13, places[a.id].name.slice(0, 1), 12, fg);
    g += mapTarget(a.id, body);
  }
  if (seg?.path?.length) {
    const pts = seg.path.map(k => net.nodes[k]);
    g +=
      trace(pts) +
      (pts.length > 1 ? pin(pts[0], false, 0.8) : '') +
      group(
        'translate(' + pts.at(-1).join(' ') + ')',
        '<circle r="9" fill="#ef566a" stroke="white" stroke-width="3"/><circle r="3" fill="white"/>'
      );
  }
  return g;
}
