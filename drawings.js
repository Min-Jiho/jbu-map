// 길찾기는 engine.js에 복도 정보가 있는 구간에서만 지원한다.
import { indoor, places } from './engine.js';
import { planSVG } from './art.js';
const ink = '#34406a',
  muted = '#616f8d',
  line = '#8694b3',
  green = '#247765',
  main = '#5849d4';
const colors = {
  room: ['#e6eaff', ink],
  focus: ['#dbd6ff', '#4733ad'],
  service: ['#dff3ef', green],
  neutral: ['#edf0f8', muted],
  pass: ['#fff', muted],
};
const box = (x, y, w, h, fill, stroke = 'none', sw = 1.5, r = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" rx="${r}"/>`;
const path = (d, c = line, w = 2, dash = '') =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" fill="none" ${dash ? `stroke-dasharray="${dash}"` : ''}/>`;
const text = (x, y, s, n = 20, color = ink, weight = 700) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-size="${n}" font-weight="${weight}" fill="${color}">${s}</text>`;
const zone = (x, y, w, h, name, style = 'room', size = 21) => {
  const [bg, fg] = colors[style],
    words = name.split('|');
  return (
    box(x, y, w, h, bg, '#a3b0cb', 1.6) +
    words
      .map((v, i) =>
        text(x + w / 2, y + h / 2 + size * (0.34 + 1.27 * (i - (words.length - 1) / 2)), v, size, fg)
      )
      .join('')
  );
};
const repeat = (n, fn) =>
  Array.from(
    {
      length: n,
    },
    (_, i) => fn(i)
  ).join('');
const wrap = (body, w = 600, h = 310) =>
  `<svg xmlns="http://www.w3.org/2000/svg" class="blueprint" viewBox="0 0 ${w} ${h}" role="img" font-family="Noto Sans CJK KR, Malgun Gothic, sans-serif">${body}</svg>`;
const door = (x, y, w = 27) =>
  path('M' + x + ' ' + y + 'h' + w, 'white', 6) +
  path('M' + x + ' ' + y + 'v-' + w + 'a' + w + ' ' + w + ' 0 0 1 ' + w + ' ' + w, green, 2.4);
const outer = (x, y, w, h) => box(x, y, w, h, '#fff', ink, 3, 3);
const chairs = (x, y, cols, rows, dx, dy) =>
  repeat(cols, c =>
    repeat(rows, r => box(x + c * dx, y + r * dy, dx * 0.59, dy * 0.68, '#a6a5e6', main, 1, 2))
  );

function tiers(sejong) {
  const bands = sejong
    ? [
        [40, 54],
        [121, 54],
        [202, 54],
      ]
    : [
        [39, 88],
        [167, 88],
      ];
  return wrap(
    outer(30, 19, 540, 264) +
      zone(36, 25, 95, 252, '강단', 'service') +
      bands
        .map(
          ([y, h]) =>
            box(165, y, 366, h, '#e8e9fb') +
            repeat(10, n => box(174 + n * 35, y + 5, 19, h - 10, '#b1b0ed', '#8d89da', 1, 3))
        )
        .join('') +
      (sejong
        ? text(340, 115, '통로', 18, muted) + text(340, 196, '통로', 18, muted)
        : text(340, 155, '가운데 통로', 20, muted)) +
      text(300, 314, '좌석 구역 표시  ·  좌석 수 생략', 17, muted, 500),
    600,
    337
  );
}

function commonArea() {
  return wrap(
    outer(23, 49, 735, 182) +
      zone(28, 54, 112, 168, '사무실', 'service', 21) +
      zone(145, 54, 93, 89, '상담실|1', 'room', 19) +
      text(283, 105, '출입구', 17, muted) +
      repeat(5, i => zone(332 + i * 84, 54, 81, 89, '상담실|' + (i + 2), 'room', 19)) +
      text(446, 197, '공용 통로', 21, muted) +
      path('M258 49h53', 'white', 7) +
      path('M258 45h53', green, 4) +
      path('M28 231h115', 'white', 7) +
      text(393, 271, '세종관 4층 공용공간  ·  7개 실 구획안', 20, ink),
    785,
    300
  );
}

function photoLab() {
  return wrap(
    outer(32, 31, 536, 246) +
      box(37, 36, 286, 236, '#e8ebfb') +
      box(330, 36, 233, 236, '#ddd9fd') +
      path('M325 38V270', main, 3, '8 6') +
      text(176, 153, '사진영상 실습실', 23) +
      text(445, 153, '단 높임 구역', 22, main) +
      text(445, 181, '+200 mm', 17, muted, 500) +
      box(242, 61, 166, 42, 'white', '#c1c5e8', 1, 12) +
      text(325, 89, '접이문 · 커튼', 19, main) +
      door(526, 277, 32) +
      text(509, 309, '출입문', 18, green),
    600,
    326
  );
}

function designLab() {
  return wrap(
    outer(94, 23, 412, 290) +
      box(98, 27, 404, 282, '#e8ebfb') +
      repeat(4, i => box(139 + i * 94, 19, 43, 9, 'white', '#8c99b9', 2, 1)) +
      text(300, 70, '창가', 18, muted, 500) +
      text(300, 149, '산업디자인 실습실', 25) +
      text(300, 188, '618호 / 619호', 23, main) +
      door(131, 313, 33) +
      path('M164 313h33', 'white', 6) +
      path('M197 313v-33a33 33 0 0 0 -33 33', green, 2.4) +
      door(438, 313, 36) +
      text(164, 344, '양개문', 18, green) +
      text(457, 344, '외여닫이문', 18, green),
    600,
    365
  );
}

function auditorium() {
  return wrap(
    outer(22, 30, 556, 280) +
      zone(27, 35, 125, 270, '무대', 'service', 24) +
      path('M155 42l22 41v174l-22 41', line, 2) +
      chairs(193, 51, 13, 3, 22, 14) +
      chairs(193, 123, 13, 7, 22, 14) +
      chairs(193, 251, 13, 3, 22, 14) +
      zone(512, 122, 61, 92, '영사실', 'neutral', 17) +
      path('M578 87v28m0 108v28', 'white', 7) +
      text(330, 116, '객석 통로', 17, muted) +
      text(330, 244, '객석 통로', 17, muted) +
      text(300, 343, '객석 구역 표시  ·  좌석 수 생략', 17, muted, 500),
    600,
    365
  );
}

function podcast() {
  return wrap(
    zone(32, 28, 536, 77, '공용 복도', 'pass', 22) +
      path('M183 105H417', 'white', 6) +
      path('M181 102v161h238V102', line, 2) +
      zone(187, 140, 226, 118, '팟캐스트|스튜디오', 'focus', 22) +
      path('M34 263H183M417 263H566', line, 2) +
      text(300, 296, '4층 공용공간', 18, muted)
  );
}

function aviation() {
  return wrap(
    outer(21, 33, 658, 463) +
      zone(26, 38, 90, 194, '계단', 'service', 20) +
      zone(121, 38, 93, 194, '대기실', 'neutral', 19) +
      zone(218, 38, 270, 194, '주조 실습실', 'room', 22) +
      zone(493, 38, 181, 194, '이미지메이킹|피팅룸', 'neutral', 19) +
      text(350, 268, '실습실 앞 복도', 21, muted) +
      zone(26, 290, 373, 201, '객실 실습실', 'focus', 23) +
      zone(404, 290, 270, 201, '안전 실습실', 'room', 22) +
      repeat(2, i => chairs(109, 316 + i * 121, 10, 2, 20, 13)),
    700,
    526
  );
}

function floorArt(key) {
  const f = indoor[key];
  const content = planSVG(f, null, null)
    .replace(/<defs>[\s\S]*?<\/defs>/, '')
    .replace(/<rect [^>]*x="-2100"[^>]*\/>/g, '')
    .replace(/<g role="button"[^>]*>/g, '<g>');
  return wrap(content, f.w, f.h);
}

const files = {
  lab: 'https://www.joongbu.ac.kr/board.es?act=view&bid=0606&list_no=313017&mid=j40401000000&nPage=3&tag=',
  studio: 'https://www.joongbu.ac.kr/board.es?mid=a10504030000&bid=0024&act=view&list_no=314370&tag=&nPage=1',
  rise: 'https://www.g2b.go.kr/pn/pnp/pnpe/UntyAtchFile/downloadFile.do?bidPbancNo=R26BK01704021&bidPbancOrd=000&fileSeq=1&fileType=&prcmBsneSeCd=07',
  project:
    'https://www.g2b.go.kr/pn/pnp/pnpe/UntyAtchFile/downloadFile.do?bidPbancNo=R26BK01704021&bidPbancOrd=000&fileSeq=4&fileType=&prcmBsneSeCd=07',
  hall: 'https://www.joongbu.ac.kr/board.es?act=view&bid=0024&list_no=181460&mid=a10504030000&tag=',
  stage: 'https://www.joongbu.ac.kr/board.es?act=view&bid=0024&list_no=181386&mid=a10504030000&tag=',
  air: 'https://www.g2b.go.kr/pn/pnp/pnpe/UntyAtchFile/downloadFile.do?bidPbancNo=R26BK01494543&bidPbancOrd=000&fileSeq=2&fileType=&prcmBsneSeCd=07',
  airSeat: 'https://www.joongbu.ac.kr/attachPreview.es?bid=0024&list_no=334419&seq=4',
  seat: places['C7-110'].source,
};
const project = ['공사 대상 표 1쪽', files.project],
  studio = [
    ['제안서 원문', places['C7-510'].source],
    ['학교 공고 · 붙임 2-2', files.studio],
  ];
const rise = p => ['설계안 ' + p + '쪽', files.rise + '#page=' + p];
const sheet = (key, kind, title, year, caption, draw, refs, rooms = []) => ({
  key,
  kind,
  title,
  year,
  caption,
  draw,
  refs,
  rooms,
});
// 도서관 영상으로 확인되는 건 두 공간의 인접 관계와 스터디룸이 속한 공간뿐이다.

function libraryFirstFloor() {
  return wrap(
    text(300, 44, '도서관 1층', 23, ink) +
      box(20, 80, 219, 119, '#E0F4EF', '#95C6BB', 1.5, 15) +
      text(129, 127, '110호', 28, green) +
      text(129, 164, '정보검색실', 22, ink) +
      path('M239 139H361', line, 2, '5 5') +
      box(254, 115, 92, 48, '#fff', '#b1bade', 1.4, 22) +
      text(300, 146, '서로 옆', 19, muted) +
      box(361, 80, 219, 119, '#E8E5FF', '#bbb6ef', 1.5, 15) +
      text(470, 127, '120호', 28, main) +
      text(470, 164, '오디세이아', 22, ink) +
      text(300, 247, '실제 좌우 방향은 다를 수 있습니다.', 18, muted, 500),
    600,
    276
  );
}

function librarySecondFloor() {
  return wrap(
    box(14, 16, 572, 230, '#EFEDFF', '#BBB5EB', 1.5, 17) +
      text(300, 65, '222호  ·  마레 다목적실', 27, main) +
      text(300, 101, '그룹 스터디룸 3실', 20, ink, 500) +
      repeat(
        3,
        i =>
          box(36 + i * 180, 125, 168, 94, '#FFFFFF', '#CBC9E5', 1.4, 11) +
          text(120 + i * 180, 164, 207 + i + '호', 24, ink) +
          text(120 + i * 180, 196, ['Nostoi', 'Mousai', 'Siren'][i], 19, muted, 500)
      ) +
      text(300, 287, '호실 번호순  ·  실제 방의 순서는 미확인', 18, muted, 500),
    600,
    313
  );
}

const librarySources = (t, title) => [
  [title, `https://www.youtube.com/watch?v=dZzuZzflzdc&t=${t}s`],
  ['도서관 호실 안내', places['C6-207'].source],
];

export const sheets = [
  sheet(
    'C6-1',
    '관계',
    '정보검색실과 오디세이아',
    2026,
    '정보검색실(110호)과 오디세이아 다목적실(120호)은 서로 옆에 있습니다. 도서관 출입 시 학생증을 준비하세요.',
    libraryFirstFloor,
    librarySources(274, '도서관 영상 4분 34초'),
    ['C6-110', 'C6-120']
  ),
  sheet(
    'C6-2',
    '관계',
    '마레 다목적실과 스터디룸',
    2026,
    '마레 다목적실(222호) 안에 스터디룸 3개가 있고 입구에 사물함이 있습니다. 대출·반납실은 221호입니다.',
    librarySecondFloor,
    [
      ...librarySources(373, '도서관 영상 6분 13초'),
      ['사물함 안내 7분 19초', 'https://www.youtube.com/watch?v=dZzuZzflzdc&t=439s'],
    ],
    ['C6-207', 'C6-208', 'C6-209', 'C6-222']
  ),
  sheet(
    'C6-3',
    '좌석',
    '312호 계단강의실',
    2026,
    '312호 내부의 좌석과 통로 배치입니다. 강의실 밖 복도는 도면에 없습니다.',
    () => tiers(true),
    [['계단강의실 디자인 1쪽 상단', files.seat]],
    ['C6-312']
  ),
  sheet(
    'C6-4',
    '복도',
    '강의실과 공용공간',
    2024,
    '학교 English Lab 평면도 기준입니다. 430~432호로 이어지는 통로는 미확인입니다. 중앙부는 2026년 공용공간 변경안도 참고하세요.',
    () => floorArt('C6-4'),
    [
      ['학교 평면도', places['C6-LA'].source],
      ['English Lab 공지', files.lab],
    ]
  ),
  sheet(
    'C6-4B',
    '부분',
    '공용공간 변경안',
    2026,
    '사무실과 상담실 6개를 배치한 설계안입니다. 기존 평면도와 겹치는 범위와 공사 후 배치는 확인되지 않았습니다.',
    commonArea,
    [rise(2), project]
  ),
  sheet(
    'C7-1',
    '좌석',
    '110호 계단강의실',
    2026,
    '강단 앞 좌석 사이로 중앙 통로가 있습니다. 건물 입구부터 110호까지의 경로는 미확인입니다.',
    () => tiers(false),
    [['계단강의실 디자인 1쪽 하단', files.seat]],
    ['C7-110']
  ),
  sheet(
    'C7-2',
    '부분',
    '211호 사진영상 실습실',
    2026,
    '공사 대상 목록의 211호에 해당하는 설계안입니다. 접이문과 커튼, 단을 높인 구역이 보입니다. 원도면에는 호수와 외부 복도 표시가 없습니다.',
    photoLab,
    [rise(9), project],
    ['C7-211']
  ),
  sheet(
    'C7-3',
    '부분',
    '인농홀 대강당',
    2017,
    '인농홀의 무대와 객석, 영사실 배치입니다. 행사 공지에 따르면 인농홀은 3층에 있습니다. 객석 밖 복도와 강의실 연결은 미확인입니다.',
    auditorium,
    [
      ['AV 입찰자료 · 도면 3쪽', files.hall],
      ['무대 공사 도면', files.stage],
      ['3층 행사 공지', places['C7-HALL'].source],
    ],
    ['C7-HALL']
  ),
  sheet(
    'C7-4',
    '부분',
    '팟캐스트 스튜디오',
    2024,
    '스튜디오와 공용 복도의 배치입니다. 구축안에는 호수와 주변 강의실 위치가 없습니다.',
    podcast,
    studio,
    ['C7-POD']
  ),
  sheet(
    'C7-5',
    '복도',
    '510~512호 스튜디오',
    2024,
    '왼쪽부터 메인, 서브, 라이브커머스 스튜디오입니다. 경로는 스튜디오 앞 복도까지 표시합니다. 승강기에서 이어지는 길은 미확인입니다.',
    () => floorArt('C7-5'),
    studio,
    ['C7-510', 'C7-511', 'C7-512']
  ),
  sheet(
    'C7-6',
    '부분',
    '618·619호 산업디자인 실습실',
    2026,
    '도면에 618호와 619호가 함께 표기돼 있습니다. 출입문은 두 곳이며 각 호실의 좌우 위치와 경계는 불분명합니다.',
    designLab,
    [rise(11), project],
    ['C7-618', 'C7-619']
  ),
  sheet(
    'C7-air',
    '층 미확인',
    '항공서비스 실습 구역',
    2026,
    '시간표에는 328-3·328-4호가 나오지만 설계안에는 층과 호수가 없습니다. 이 구역은 3층 경로에 포함하지 않았습니다.',
    aviation,
    [
      ['실습실 설계안 2쪽', files.air + '#page=2'],
      ['객실 배치도', files.airSeat],
      ['학과 시간표', places['C7-328-4'].source],
    ]
  ),
];
export const sheetsFor = (b, f) => sheets.filter(o => o.key === b + '-' + f || o.key === b + '-' + f + 'B');
export const floorName = b => (b === 'C6' ? '세종관' : '인농관');
export const keyName = key =>
  floorName(key.slice(0, 2)) + ' ' + (key === 'C7-air' ? '층 미확인' : parseInt(key.slice(3), 10) + '층');
export const directoryEvidence = {
  'C6-1': [
    '도서관 1층 로비와 열람실',
    '도서관 이용 안내',
    'https://www.joongbu.ac.kr/board.es?act=view&bid=0168&list_no=238820&mid=f20501000000&nPage=54&tag=',
  ],
  'C6-2': ['스터디룸 207~209호, 대출·반납실 221호', '도서관 안내', places['C6-207'].source],
  'C6-5': ['경기앵커사업단 524호, 리빙랩 524-1호', '시설 안내', places['C6-524-1'].source],
  'C6-6': ['창업코워킹오피스 6층 · 호수 미확인', '시설 안내', places['C6-COWORK'].source],
  'C6-7': ['전기전자공학전공 사무실 712호', '학과 안내', places['C6-712'].source],
  'C6-8': ['미디어랩 816호', '시설 안내', places['C6-816'].source],
  'C7-7': ['특수체육교육과 사무실 747-1호', '학과 안내', places['C7-747-1'].source],
  'C7-8': ['강의시간표에 나온 837호와 838호', '강의시간표', places['C7-328-4'].source],
  'C7-9': ['강의실 번호와 학생 이용 여부가 확인되지 않아 길찾기에서 제외했습니다.'],
  'C7-10': ['실용음악학전공 사무실 1002호', '학과 안내', places['C7-1002'].source],
};
