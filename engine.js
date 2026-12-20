import { rooms } from './rooms.js';
export const campusSource = 'https://www.joongbu.ac.kr/menu.es?mid=a10107040000';
export const names = {
  C6: '세종관',
  C7: '인농관',
  gate: '정문',
  field: '운동장',
  PB: '실습동',
  R4: '수경재',
  stage: '야외무대',
  basket: '농구장',
  soccer: '풋살장',
  volley: '족구장',
};

const aliases = {
  'C7-MAPARAM': '마파람라운지 휴게공간 커뮤니티',
  'C7-MYCUP': '마이컵 텀블러 세척기 카페테리아 자판기 LG',
  'C6-120': '오디세이아 오디세이아다목적실',
  'C6-222': '마레 마레다목적실 그룹스터디룸',
  'C6-207': '마레스터디룸 노스토이',
  'C6-208': '마레스터디룸 무사이',
  'C6-209': '마레스터디룸 세이렌',
  'C7-HALL': '인농홀 대강당 대강당로비',
  'C7-211': '엔터 사진영상 실습실 엔터사진영상실습실',
  'C6-312': '계단강의실',
  'C7-436': '사진영상학전공 콘텐츠편집제작교육실',
  'C7-618': '산업디자인학과 실습실',
  'C7-619': '산업디자인학과 실습실',
  gate: '학교정문 입구 버스 033',
  C6: '세종관1층입구 세종관로비',
  C7: '인농관1층입구 인농관로비',
  stage: '가즈랑집',
  R4: '기숙사 학생생활관',
  field: '축구장',
  'C6-110': '프린터 복사 인쇄 출력 열람실',
  'C6-103': '통학 버스카드',
  'C6-318': '학식 식당 식사 밥 학식당 엑스포푸드',
  'C6-303-1': '보건실 의무실',
  'C6-311': '마트 편의점 이마트24',
  'C7-416': '커피킹 커피 카페',
  'C6-LA': '잉글리시랩 영어랩 영어 상담',
  'C6-LB': '잉글리시랩 영어랩 영어 상담',
};

const campusLabels = {
  gate: '캠퍼스 입구',
  field: '정문 앞',
  PB: 'PB',
  R4: 'R4 · 학생생활관',
  stage: '가즈랑집',
};

export const places = {};
for (const [id, name] of Object.entries(names)) {
  const building = id === 'C6' || id === 'C7';
  places[id] = {
    id,
    name,
    b: id,
    title: name,
    sub: building ? `${id} · 1층 출입구` : campusLabels[id] || '인농관 뒤편',
    category: building ? '건물' : '야외',
    source: campusSource,
  };
}

// 328-4호는 3층, 1030-1호는 10층이다. 하이픈 뒤의 세부 번호는 층 계산에서 뺀다.
function roomFloor(number) {
  return Number(number.split('-')[0].slice(0, -2));
}

for (const [id, [name, category, source, sourceFloor]] of Object.entries(rooms)) {
  const building = id.slice(0, 2);
  const suffix = id.slice(3);
  const number = /^\d/.test(suffix) ? suffix : '';
  const floor = number ? roomFloor(number) : (sourceFloor ?? (building === 'C6' ? 4 : 1));
  const plain = name === '호실' || name === '강의실';
  const detail = number && !plain ? ` · ${name}` : '';
  const roomLabel = number ? ` ${number}호` : '';
  const typeLabel = name === '강의실' ? ' · 강의실' : '';

  places[id] = {
    id,
    b: building,
    f: floor,
    no: number,
    name,
    category,
    source,
    title: number ? id + detail : name,
    sub: `${names[building]} ${floor}층${roomLabel}${typeLabel}`,
  };
}

export const all = Object.values(places);

export function floorList(building) {
  const floors = all.filter(p => p.b === building && p.f).map(p => p.f);
  return [...new Set(floors)].sort((a, b) => a - b);
}

function normalize(value = '') {
  return value
    .toLowerCase()
    .replace(/세종관?/g, 'c6')
    .replace(/인농관?/g, 'c7')
    .replace(/엘레베이터/g, '엘리베이터')
    .replace(/^(c[67])\s*\d+층\s*(?=\d{3})/, '$1')
    .replace(/^\d+층\s*(?=\d{3})/, '')
    .replace(/[\s·.()호_–—-]/g, '')
    .replace(/^(c[67])?0(?=\d{3})/, '$1');
}

// 미등록 호실은 검색할 때만 층을 추정한다. 즐겨찾기와 실내 경로에는 넣지 않는다.
export function floorHints(input) {
  const key = input
    .trim()
    .toLowerCase()
    .replace(/세종관?/, 'c6')
    .replace(/인농관?/, 'c7')
    .replace(/[\s호]/g, '');
  const match = /^(c[67])?-?0?([1-8]\d{2}|10\d{2})(-\d{1,2})?$/.exec(key);
  if (!match || match[2].endsWith('00')) return [];

  const [, prefix, number, suffix = ''] = match;
  const no = number + suffix;
  const f = roomFloor(number);
  const buildings = prefix ? [prefix.toUpperCase()] : ['C6', 'C7'];
  if (!prefix && buildings.some(b => places[`${b}-${no}`])) return [];

  return buildings
    .filter(b => floorList(b).includes(f) && !places[`${b}-${no}`])
    .map(b => ({
      id: `${b}-${no}`,
      b,
      f,
      no,
      unknown: true,
      name: '미등록 호실',
      category: '층 안내',
      title: `${b}-${no} · 층만 안내`,
      sub: `${names[b]} ${f}층 · 호실 미확인`,
      source: 'https://www.joongbu.ac.kr/menu.es?mid=a10305030100',
    }));
}

const searchIndex = all.map(place => {
  const { id, no, name, sub, title, category, b, f } = place;
  const fields = [
    id,
    no,
    name,
    sub,
    title,
    category,
    aliases[id] || '',
    f ? `${b} ${f}층` : '',
    b + name,
    f ? b + no : '',
    name.replace(/엘리베이터/g, '승강기'),
  ];
  return { place, terms: fields.map(normalize) };
});

function matchScore(terms, query, words) {
  // 같은 방식으로 일치하면 별칭보다 강의실 코드와 호수를 우선한다.
  let best = 0;
  for (const [rank, term] of terms.entries()) {
    if (!term || !term.includes(query)) continue;
    const score = term === query ? 300 : term.startsWith(query) ? 180 : 100;
    best = Math.max(best, score - rank);
  }
  if (best === 0 && words.length && words.every(word => terms.some(term => term.includes(word)))) {
    return 60;
  }
  return best;
}

export function find(input) {
  const query = normalize(input);
  if (!query) return [];
  const trimmed = input.trim();
  const words = trimmed.includes(' ') ? trimmed.split(/\s+/).map(normalize) : [];
  return searchIndex
    .map(({ place, terms }) => ({ place, score: matchScore(terms, query, words) }))
    .filter(result => result.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(result => result.place);
}

export class Network {
  constructor() {
    this.nodes = {};
    this.adj = {};
  }

  point(id, x, y) {
    this.nodes[id] = [x, y];
    this.adj[id] ??= [];
    return id;
  }

  join(a, b) {
    const [x1, y1] = this.nodes[a];
    const [x2, y2] = this.nodes[b];
    const distance = Math.hypot(x2 - x1, y2 - y1);
    this.adj[a].push([b, distance]);
    this.adj[b].push([a, distance]);
  }

  chain(...ids) {
    for (let i = 1; i < ids.length; i++) this.join(ids[i - 1], ids[i]);
  }

  // 경로 비용은 약도상의 거리다. 실제 거리나 소요 시간과는 다르다.
  path(start, end) {
    if (!this.nodes[start] || !this.nodes[end]) return [];
    const distance = { [start]: 0 };
    const previous = {};
    const pending = new Set(Object.keys(this.nodes));

    while (pending.size) {
      let current;
      let shortest = Infinity;
      for (const id of pending) {
        if (distance[id] < shortest) {
          shortest = distance[id];
          current = id;
        }
      }
      if (current == null) return [];
      if (current === end) {
        const nodes = [];
        for (let id = end; id != null; id = previous[id]) nodes.push(id);
        return nodes.reverse();
      }

      pending.delete(current);
      for (const [next, weight] of this.adj[current]) {
        const candidate = shortest + weight;
        if (candidate >= (distance[next] ?? Infinity)) continue;
        distance[next] = candidate;
        previous[next] = current;
      }
    }
    return [];
  }
}

export const outdoor = new Network();
const points = {
  gate: [500, 732],
  entry: [500, 664],
  w: [340, 653],
  w2: [245, 613],
  sw: [188, 558],
  C6: [308, 485],
  a: [382, 440],
  m: [493, 391],
  j: [603, 427],
  C7: [676, 466],
  se: [801, 548],
  e: [733, 609],
  e2: [630, 650],
  field: [500, 619],
  nw: [92, 418],
  R4: [119, 282],
  PB: [206, 168],
  fork: [329, 210],
  stage: [403, 149],
  central: [443, 286],
  hub: [519, 269],
  n: [482, 167],
  ne: [638, 171],
  basket: [720, 207],
  soccer: [805, 265],
  volley: [864, 335],
  corner: [891, 446],
};
for (const [id, point] of Object.entries(points)) outdoor.point(id, ...point);
export const ways = [
  [
    'entry',
    'w',
    'w2',
    'sw',
    'nw',
    'fork',
    'n',
    'ne',
    'basket',
    'soccer',
    'volley',
    'corner',
    'se',
    'e',
    'e2',
    'entry',
  ],
  ['gate', 'entry'],
  ['sw', 'C6', 'a', 'm', 'j', 'C7', 'se'],
  ['nw', 'R4', 'PB'],
  ['entry', 'field'],
  ['n', 'stage'],
  ['fork', 'central', 'm'],
  ['central', 'hub', 'ne'],
  ['hub', 'j'],
];
for (const way of ways) outdoor.chain(...way);

export const indoor = {};
function plan(b, f, w, h) {
  const net = new Network();
  const areas = [],
    lines = [];
  const line = (tag, x1, y1, x2, y2) => {
    const obj = { tag, x1, y1, x2, y2, stops: [] };
    lines.push(obj);
    return obj;
  };
  const stop = (l, x, y) => {
    const key = '@' + x + ',' + y;
    net.point(key, x, y);
    if (!l.stops.includes(key)) l.stops.push(key);
    return key;
  };
  const room = (code, x, y, width, height, l, side, label = '', type = '') => {
    const id = b + '-' + code;
    const cx = x + width / 2,
      cy = y + height / 2;
    let px = side === 'r' ? x + width : side === 'l' ? x : cx,
      py = side === 'b' ? y + height : side === 't' ? y : cy;
    if (l) {
      // 스튜디오 출입문 위치가 불분명해 복도 중앙선까지만 연결한다.
      if (side === 'front') py = l.y1;
      const k = stop(l, l.x1 === l.x2 ? l.x1 : px, l.y1 === l.y2 ? l.y1 : py);
      net.point(id, px, py);
      net.join(k, id);
    }
    areas.push({
      id,
      x,
      y,
      width,
      height,
      label: label || String(code),
      type: type || (places[id]?.name.includes('화장실') ? 'wc' : 'room'),
    });
  };
  const finish = () => {
    for (const l of lines) {
      stop(l, l.x1, l.y1);
      stop(l, l.x2, l.y2);
      l.stops.sort((a, b) => net.nodes[a][0] - net.nodes[b][0] || net.nodes[a][1] - net.nodes[b][1]);
      net.chain(...l.stops);
    }
    indoor[b + '-' + f] = { net, areas, lines, w, h, b, f };
  };
  return { room, line, stop, finish };
}
{
  const { room: r, line, stop, finish } = plan('C6', 4, 1060, 790);
  const l = line('왼쪽 세로 복도', 141, 64, 141, 730),
    top = line('412호 쪽 복도', 141, 128, 478, 128),
    lower = line('433호 쪽 복도', 141, 659, 889, 659);
  stop(l, 141, 128);
  stop(l, 141, 659);
  r(402, 168, 695, 32, 57, lower, 't');
  r(401, 201, 695, 33, 57, lower, 't');
  r(403, 30, 646, 82, 106, l, 'r');
  for (let i = 0; i < 8; i++) r(404 + i, 30, 524 - i * 44, 82, 43, l, 'r');
  r(412, 30, 30, 82, 136, l, 'r');
  r('EL1', 30, 573, 82, 65, l, 'r', '승강기', 'lift');
  r('EL2', 30, 172, 82, 42, l, 'r', '승강기', 'lift');
  for (let i = 0; i < 4; i++) r(424 + i, 168, 216 + i * 44, 66, 43, l, 'l');
  r('ST1', 168, 574, 66, 65, lower, 'b', '계단', 'stairs');
  r('ST2', 168, 153, 66, 61, top, 't', '계단', 'stairs');
  r(413, 168, 30, 48, 72, top, 'b');
  r(414, 217, 30, 48, 72, top, 'b');
  for (let i = 0; i < 3; i++) r(415 + i, 266 + i * 65, 30, 64, 72, top, 'b');
  for (let i = 0; i < 3; i++) r(423 - i, 235 + i * 69, 153, 68, 63, top, 't');
  const link = line('English Lab 앞', 478, 128, 478, 204);
  const passage = line('중앙 휴게공간', 455, 204, 758, 204);
  stop(passage, 478, 204);
  r('LA', 446, 217, 52, 40, passage, 't', 'Lab A', 'lab');
  r('LB', 499, 217, 52, 40, passage, 't', 'Lab B', 'lab');
  for (let i = 0; i < 4; i++) r(433 + i, 390 + i * 91, 571, i === 3 ? 135 : 90, 68, lower, 'b');
  for (let i = 0; i < 7; i++)
    r(444 - i, 235 + (i === 0 ? 0 : 155 + (i - 1) * 84), 681, i === 0 ? 154 : 83, 71, lower, 't');
  r('ST3', 801, 571, 52, 68, lower, 'b', '계단', 'stairs');
  r(437, 854, 571, 52, 68, lower, 'b');
  const rear = line('후문 쪽 통로', 758, 73, 758, 204),
    upper = line('418호 쪽 복도', 758, 128, 948, 128);
  stop(rear, 758, 128);
  r('BACK', 712, 27, 92, 46, rear, 'b', '후문', 'lift');
  r(418, 808, 30, 160, 73, upper, 'b');
  r('ST4', 796, 147, 57, 68, upper, 't', '계단', 'stairs');
  r('EL3', 854, 147, 55, 68, upper, 't', '승강기', 'lift');
  const right = line('428호 쪽 복도', 929, 128, 929, 285);
  stop(upper, 929, 128);
  r(419, 949, 147, 68, 40, right, 'l');
  r(420, 949, 188, 68, 40, right, 'l');
  r(428, 949, 229, 68, 84, right, 'l');
  r(429, 710, 231, 74, 73, passage, 't');
  // 2024년 도면에서 430~432호로 이어지는 통로를 확인할 수 없다.
  r(430, 962, 390, 62, 40, null, '', '430');
  r(431, 962, 431, 62, 44, null, '', '431');
  r(432, 893, 431, 67, 44, null, '', '432');
  finish();
}
{
  const { room: r, line, finish } = plan('C7', 5, 920, 430);
  const c = line('스튜디오 앞 복도', 72, 292, 850, 292);
  r(510, 60, 86, 195, 168, c, 'front', '510', 'lab');
  r(511, 498, 86, 92, 168, c, 'front', '511', 'lab');
  r(512, 731, 86, 90, 168, c, 'front', '512', 'lab');
  finish();
}

export const detailFor = place => place?.f && indoor[`${place.b}-${place.f}`];
export const onPlan = place => Boolean(detailFor(place)?.net.nodes[place.id]);
export const short = place => (place.no ? place.id : place.name);

export function full(place) {
  if (place.unknown || !place.no) return place.unknown ? place.sub : place.name;
  if (place.name === '호실' || place.name === '강의실') return place.sub;
  return `${place.sub} · ${place.name}`;
}

// 곧은 복도에서는 중간 호실을 지나도 안내를 나누지 않는다.
function corridorCorners(net, path) {
  const corners = [];
  for (const id of path.slice(1, -1)) {
    const [x, y] = net.nodes[id];
    const a = corners.at(-2);
    const b = corners.at(-1);
    if (b && b[0] === x && b[1] === y) continue;
    if (a && ((a[0] === x && b[0] === x) || (a[1] === y && b[1] === y))) corners.pop();
    corners.push([x, y]);
  }
  return corners;
}

const turnNames = {
  '141,128': '412호 쪽 모퉁이',
  '141,659': '403호 쪽 모퉁이',
  '478,128': '421호 옆 모퉁이',
};

function corridor(floor, path) {
  const { net, lines, areas } = floor;
  const corners = corridorCorners(net, path);
  const instructions = [];

  for (let i = 1; i < corners.length; i++) {
    const [x1, y1] = corners[i - 1];
    const [x2, y2] = corners[i];
    if (Math.abs(x2 - x1) + Math.abs(y2 - y1) < 14) continue;

    const vertical = x1 === x2;
    const direction = vertical ? (y1 < y2 ? '아래쪽' : '위쪽') : x1 < x2 ? '오른쪽' : '왼쪽';
    const low = vertical ? Math.min(y1, y2) : Math.min(x1, x2);
    const high = vertical ? Math.max(y1, y2) : Math.max(x1, x2);
    const line = lines.find(l =>
      vertical
        ? l.x1 === x1 && l.x2 === x1 && l.y1 <= low && high <= l.y2
        : l.y1 === y1 && l.y2 === y1 && l.x1 <= low && high <= l.x2
    );

    const nearby = areas.filter(room => {
      if (room.type !== 'room' && room.type !== 'lab') return false;
      if (room.id === path[0] || room.id === path.at(-1) || !net.nodes[room.id]) return false;
      const [stop] = net.adj[room.id][0];
      const [x, y] = net.nodes[stop];
      const offset = vertical ? y : x;
      return (vertical ? x === x1 : y === y1) && low + 8 < offset && offset < high - 8;
    });
    nearby.sort((a, b) => (vertical ? (a.y - b.y) * Math.sign(y2 - y1) : (a.x - b.x) * Math.sign(x2 - x1)));

    const ends = nearby.length > 2 ? [nearby[0], nearby.at(-1)] : nearby;
    const landmarks = ends.map(({ label }) => (/^\d/.test(label) ? label + '호' : label)).join(' · ');
    const turn = turnNames[`${x2},${y2}`];
    let instruction = '표시된 복도를 따라가세요.';
    if (landmarks) instruction = `${landmarks} 앞을 지납니다.`;
    else if (turn) instruction = `${turn}까지 가세요.`;
    instructions.push([`${line?.tag || '복도'} · 지도 ${direction}`, instruction]);
  }
  return instructions.length ? instructions : [['같은 복도', '도착지의 호수를 확인하세요.']];
}

export const sejongEntrances = [
  'C6-EL1',
  'C6-EL2',
  'C6-EL3',
  'C6-ST1',
  'C6-ST2',
  'C6-ST3',
  'C6-ST4',
  'C6-BACK',
];

function entrance(place, selected) {
  if (place.b !== 'C6' || !onPlan(place)) return null;
  if (selected && sejongEntrances.includes(selected.id)) return selected;

  const { net } = detailFor(place);
  const lifts = ['C6-EL1', 'C6-EL2', 'C6-EL3'];
  let nearest;
  let best = Infinity;
  for (const lift of lifts) {
    const points = net.path(lift, place.id).map(id => net.nodes[id]);
    let length = 0;
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1];
      length += Math.hypot(points[i][0] - x, points[i][1] - y);
    }
    if (length < best) {
      best = length;
      nearest = places[lift];
    }
  }
  return nearest;
}

const destinationTips = {
  'C6-110': '도서관 1층 오디세이아 다목적실(120호) 옆입니다.',
  'C6-120': '도서관 1층 정보검색실(110호) 옆입니다.',
  'C6-221': '도서관 출입 게이트를 지나 2층 대출·반납실로 가세요.',
  'C6-222': '도서관 2층 마레 다목적실 입구에 사물함이 있습니다.',
  'C6-328-1': '예비군대대는 학사종합지원센터 옆입니다.',
  'C7-MAPARAM': '1층에서 마파람 라운지 표지를 찾으세요.',
  'C7-MYCUP': '4층 카페테리아 자판기 옆입니다.',
  'C7-PRINT': '1층 출입구로 들어가면 오른쪽에 있습니다.',
};
for (const no of [207, 208, 209]) {
  destinationTips[`C6-${no}`] = `도서관 2층 마레 다목적실 안에 ${no}호 스터디룸이 있습니다.`;
}

const floorLabel = place => `${names[place.b]} ${place.f}층`;
const floorChange = '계단이나 엘리베이터를 이용하세요.';

function destinationHint(place, sameFloor) {
  if (destinationTips[place.id]) return destinationTips[place.id];
  if (place.unknown) return `${place.no}호가 있는지 층별 안내판에서 확인하세요.`;
  if (place.name === '학생식당') return '318~320호 식당 표지와 외부 출입구를 확인하세요.';
  if (sameFloor) return `복도 안내판에서 ${place.no ? place.no + '호' : place.name} 방향을 확인하세요.`;
  return `${floorLabel(place)} 안내판에서 위치를 확인하세요.`;
}

function campusHint(from, to) {
  if (from === 'gate' && to === 'C6') return '정문에서 운동장 왼쪽 길을 따라 세종관으로 가세요.';
  if (from === 'gate' && to === 'C7') return '정문에서 운동장 오른쪽으로 돌아 인농관으로 가세요.';
  if (to === 'gate') return '운동장 앞 정문 쪽으로 가세요.';
  if (['C6', 'C7'].includes(from) && ['C6', 'C7'].includes(to)) {
    return `건물 앞 서애로를 따라 ${names[to]} 쪽으로 가세요.`;
  }
  return '지도에 표시된 보행로를 따라가세요.';
}

function routeKind(segments, sameFloor) {
  if (segments.some(s => s.mode === 'list' || s.partial)) return '건물·층 안내';
  if (sameFloor) return '실내 경로';
  if (segments.some(s => s.mode === 'map')) return segments.length === 1 ? '캠퍼스 경로' : '캠퍼스·실내 경로';
  return '경로 안내';
}

export function route(a, b, custom = null) {
  if (a.id === b.id) return null;
  const seg = [];
  const steps = [];
  const notes = new Set();
  const differentBuilding = a.b !== b.b;
  const sameFloor = a.f && !differentBuilding && a.f === b.f;

  // idx는 안내를 눌렀을 때 열 지도의 번호다. 도착 층 안내는 다음 지도를 가리킨다.
  function add(title, text = '', idx = seg.length - 1) {
    steps.push({ title, text, idx });
  }

  function indoorSegment(from, to) {
    const floor = detailFor(from);
    const path = floor.net.path(from.id, to.id);
    seg.push({ label: floorLabel(from), mode: 'plan', floor, path, a: from, b: to });
    if (from.id !== to.id) {
      add(`${short(from)}에서 출발`, from.sub);
      for (const [title, text] of corridor(floor, path)) add(title, text);
    }
    notes.add(
      from.b === 'C7'
        ? '2024년 구축안 기준으로 스튜디오 앞 복도까지만 표시합니다. 출입문 위치는 현장에서 확인하세요.'
        : '2024년 평면도 기준입니다. 2026년 공용공간 변경안이 있어 실제 통로와 출입문 위치가 다를 수 있습니다.'
    );
  }

  function noteCoverage(place) {
    if (place.unknown) {
      notes.add(`미등록 호실 ${place.id} · 번호로 추정한 층까지만 안내합니다. 시간표에서 호실을 확인하세요.`);
    } else if (place.b === 'C7' && onPlan(place)) {
      notes.add('인농관 5층은 스튜디오 구역만 표시합니다. 층 입구에서 이어지는 길은 현장 표지를 따르세요.');
    } else {
      notes.add(
        `${floorLabel(place)}의 이 구간은 복도 경로가 확인되지 않았습니다. 현장 안내판을 참고하세요.`
      );
    }
  }

  function floorSegment(place, other) {
    const { b: building, f: floor } = place;
    const segment = {
      label: floorLabel(place),
      mode: 'list',
      floor: { f: floor, b: building },
      a: place,
      b: other,
    };
    // 인농관 5층 입구에서 스튜디오로 이어지는 구간은 선을 그리지 않는다.
    if (!other && building === 'C7' && onPlan(place)) {
      segment.mode = 'plan';
      segment.floor = detailFor(place);
      segment.path = [];
      segment.a = place === a ? place : null;
      segment.b = place === b ? place : null;
      segment.partial = true;
    }
    seg.push(segment);
    noteCoverage(place);
    if (other?.unknown) noteCoverage(other);
  }

  function leaveFloor() {
    const lift = entrance(a);
    if (lift) {
      indoorSegment(a, lift);
      add(`${lift.name}에서 이동`, '이용할 층에 정차하는지 확인하세요.');
    } else {
      floorSegment(a);
      add(`${a.title}에서 출발`, a.sub);
    }

    const nextFloor = differentBuilding || !b.f ? 1 : b.f;
    if (a.f !== nextFloor) add(`${names[a.b]} ${nextFloor}층으로 이동`, floorChange);
    if (differentBuilding || !b.f) {
      add(
        `${names[a.b]} 1층 출입구로 이동`,
        differentBuilding ? '건물을 나와 서애로 쪽으로 가세요.' : '1층 로비에서 출입구 표지를 찾으세요.'
      );
    }
  }

  function crossCampus() {
    const path = outdoor.path(a.b, b.b);
    seg.push({ label: '캠퍼스', mode: 'map', path, a: places[a.b], b: places[b.b] });
    add(`${names[a.b]}에서 ${names[b.b]}까지`, campusHint(a.b, b.b));
    if (a.b === 'gate' && b.b === 'C7') add('인농관 방면 돌계단', '계단을 피하려면 오른쪽 길로 돌아가세요.');
    if (b.f) add(`${names[b.b]} 1층 출입구로 진입`);
  }

  function enterFloor() {
    if ((differentBuilding || !a.f) && b.f !== 1) add(`${floorLabel(b)}으로 이동`, floorChange, seg.length);
    const start = entrance(b, custom);
    if (start) {
      add(
        '4층 출발 지점',
        `${start.name}에서 시작합니다. 다른 곳에 내렸다면 지도에서 시작점을 바꾸세요.`,
        seg.length
      );
      indoorSegment(start, b);
      seg.at(-1).adjust = true;
      notes.add('다른 층에서 이 지점까지 오는 길은 현장 표지를 확인하세요.');
      return;
    }
    floorSegment(b);
    const label = b.unknown ? '호실 확인' : b.no ? `${b.no}호 표지판 확인` : b.name;
    add(label, destinationHint(b, false));
  }

  if (sameFloor) {
    if (onPlan(a) && onPlan(b)) {
      indoorSegment(a, b);
    } else {
      floorSegment(a, b);
      add(`${a.title}에서 출발`, a.sub);
      add(`${floorLabel(b)}에서 이동`, destinationHint(b, true));
    }
  } else {
    if (a.f) leaveFloor();
    if (differentBuilding) crossCampus();
    if (b.f) enterFloor();
  }
  add(b.unknown ? `${floorLabel(b)}까지 안내` : `${short(b)} 도착`, b.no ? full(b) : b.sub);
  return { seg, steps, notes: [...notes], kind: routeKind(seg, sameFloor), a, b };
}
