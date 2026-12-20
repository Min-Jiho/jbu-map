import test from 'node:test';
import assert from 'node:assert/strict';
import {
  all,
  places,
  find,
  route,
  indoor,
  outdoor,
  onPlan,
  Network,
  floorHints,
  floorList,
} from './engine.js';
import { sheets, sheetsFor, directoryEvidence, keyName } from './drawings.js';
import { semesterAdditions, semesterSource } from './rooms.js';

const getRoute = (from, to, custom) => route(places[from], places[to], places[custom]);

test('시간표 표기와 약식 표기로 세부 호수와 10층까지 검색할 수 있다', () => {
  for (const [term, id] of [
    ['C6-0605', 'C6-605'],
    ['C60433', 'C6-433'],
    ['c6 433', 'C6-433'],
    ['인농관 4층 436호', 'C7-436'],
    ['C7-0436', 'C7-436'],
    ['편집실', 'C7-436'],
    ['인농관 1002호', 'C7-1002'],
    ['C7-0328-4', 'C7-328-4'],
    ['C6-0738-1', 'C6-738-1'],
    ['보건실', 'C6-303-1'],
    ['033', 'gate'],
  ])
    assert.equal(find(term)[0]?.id, id, term);
  assert.equal(places['C7-1002'].f, 10);
  assert.equal(places['C7-328-4'].f, 3);
  assert.ok(['C6-433', 'C7-433'].every(id => find('433').some(p => p.id === id)));
  for (const term of ['', '  ', 'C7-999999', '존재하지않는장소']) assert.deepEqual(find(term), [], term);
});

test('등록한 장소는 코드로 검색할 수 있고 출처가 있다', () => {
  assert.equal(new Set(all.map(p => p.id)).size, all.length);
  for (const p of all) {
    assert.equal(find(p.id)[0]?.id, p.id, p.id);
    assert.ok(/^https?:/.test(p.source), p.id);
  }
});

test('끊긴 지점을 건너뛰고 거리 합이 가장 짧은 경로를 고른다', () => {
  const g = new Network();
  for (const [id, x, y] of [
    ['a', 0, 0],
    ['b', 0, 10],
    ['c', 4, 0],
    ['d', 10, 0],
    ['e', 3, 9],
  ])
    g.point(id, x, y);
  g.chain('a', 'b', 'd');
  g.chain('a', 'c', 'd');
  assert.deepEqual(g.path('a', 'd'), ['a', 'c', 'd']);
  assert.deepEqual(g.path('a', 'e'), []);
  assert.deepEqual(g.path('x', 'a'), []);
});

test('지도 경로는 양방향으로 이어지고 복도가 방을 가로지르지 않는다', () => {
  for (const { net, areas } of [{ net: outdoor, areas: [] }, ...Object.values(indoor)]) {
    const keys = Object.keys(net.nodes);
    for (const k of keys) {
      assert.ok(net.path(keys[0], k).length, k);
      for (const [n, w] of net.adj[k]) {
        assert.ok(Number.isFinite(w) && w >= 0);
        assert.ok(
          net.adj[n].some(([j, z]) => j === k && w === z),
          k + ' ' + n
        );
        const [x, y] = net.nodes[k],
          [u, v] = net.nodes[n];
        if (areas.length) assert.ok(x === u || y === v, 'non-orthogonal corridor ' + k + ' ' + n);
        for (const a of areas) {
          const crosses =
            Math.min(x, u) < a.x + a.width &&
            Math.max(x, u) > a.x &&
            Math.min(y, v) < a.y + a.height &&
            Math.max(y, v) > a.y;
          assert.ok(!crosses, k + ' ' + n + ' crosses ' + a.id);
        }
      }
    }
  }
});

test('복도를 확인할 수 없는 구역은 층별 목록으로 안내한다', () => {
  assert.ok(onPlan(places['C6-433']));
  assert.equal(getRoute('C6-433', 'C6-433'), null);
  assert.deepEqual(
    getRoute('C6-433', 'C6-421').seg.map(s => s.mode),
    ['plan']
  );
  assert.deepEqual(
    getRoute('C7-510', 'C7-512').seg.map(s => s.mode),
    ['plan']
  );
  assert.deepEqual(
    getRoute('gate', 'C6-433').seg.map(s => s.mode),
    ['map', 'plan']
  );
  assert.equal(getRoute('gate', 'C6-433', 'C6-ST2').seg.at(-1).path[0], 'C6-ST2');
  assert.deepEqual(
    getRoute('C6-433', 'C7-436').seg.map(s => s.mode),
    ['plan', 'map', 'list']
  );
  for (const [a, b] of [
    ['C6-430', 'C6-433'],
    ['C7-403', 'C7-436'],
    ['C7-510', 'C7-502'],
  ]) {
    const r = getRoute(a, b);
    assert.ok(r.notes.length);
    assert.ok(r.seg.every(s => !s.path?.length));
  }
});

test('각 안내 단계는 실제 지도 구간과 연결된다', () => {
  const collection =
    process.env.ALL_PAIRS === '1'
      ? all
      : [
          'gate',
          'R4',
          'field',
          'C6',
          'C7',
          'C6-110',
          'C6-EL1',
          'C6-LA',
          'C6-403',
          'C6-421',
          'C6-433',
          'C6-432',
          'C7-416',
          'C7-436',
          'C7-510',
          'C7-512',
          'C7-1002',
        ].map(id => places[id]);
  for (const a of collection)
    for (const b of collection) {
      if (a === b) continue;
      const r = route(a, b),
        label = a.id + ' / ' + b.id;
      assert.ok(r.steps.length && r.seg.length, label);
      for (const s of r.steps) {
        assert.ok(r.seg[s.idx], label);
        assert.doesNotMatch(s.title + ' ' + s.text, /undefined|NaN/, label);
      }
      for (const s of r.seg) {
        if (!s.path?.length) continue;
        const g = s.mode === 'map' ? outdoor : s.floor.net;
        assert.equal(s.path[0], s.a.id, label);
        assert.equal(s.path.at(-1), s.b.id, label);
        for (let i = 1; i < s.path.length; i++)
          assert.ok(
            g.adj[s.path[i]].some(([n]) => n === s.path[i - 1]),
            label
          );
      }
    }
});

test('미등록 호실은 층만 추정하고 장소 목록과 복도 경로에 넣지 않는다', () => {
  const count = all.length;
  for (const input of ['C6-501', '세종관501호', 'C6-0501', 'C7-499', '인농관 499호', 'C7-1009']) {
    const [guess] = floorHints(input);
    assert.ok(guess.unknown && !places[guess.id]);
    assert.equal(route(places.gate, guess).kind, '건물·층 안내');
    assert.equal(route(places.gate, guess).seg.at(-1).mode, 'list');
    assert.equal(route(guess, floorHints(input)[0]), null);
  }
  for (const bad of ['C6-433', 'C7-0436', 'C6-999', 'C7-1111', 'C6-70', 'C6-300', 'C7-12-121'])
    assert.deepEqual(floorHints(bad), []);
  assert.equal(all.length, count);
  assert.equal(find('인농관4층436호')[0].id, 'C7-436');
});

test('같은 높이에 있어도 서로 끊긴 복도는 구분한다', () => {
  const after = getRoute('C6-EL3', 'C6-433');
  assert.ok(after.steps.some(s => s.title.includes('418호 쪽 복도')));
  assert.equal(getRoute('gate', 'C7-510').kind, '건물·층 안내');
});

test('층마다 도면이나 목록의 근거가 있다', () => {
  assert.equal(new Set(sheets.map(s => s.key)).size, sheets.length);
  let count = 0;
  for (const b of ['C6', 'C7'])
    for (const f of floorList(b)) {
      const sheetsHere = sheetsFor(b, f);
      if (sheetsHere.length) count++;
      else assert.ok(directoryEvidence[b + '-' + f]);
      assert.equal(
        Boolean(indoor[b + '-' + f]),
        sheetsHere.some(o => o.kind === '복도')
      );
    }
  assert.equal(count, 10);
  assert.deepEqual(
    sheets.filter(s => s.kind === '관계').map(s => s.key),
    ['C6-1', 'C6-2']
  );
  assert.deepEqual(Object.keys(indoor).sort(), ['C6-4', 'C7-5']);
  assert.equal(floorList('C7').includes(9), false);
  assert.equal(keyName('C7-10'), '인농관 10층');
  for (const s of sheets) {
    const g = s.draw();
    assert.match(g, /^<svg/);
    assert.doesNotMatch(g, /undefined|NaN|data-pick|<script|url\(#/);
    assert.ok(s.refs.length > 0);
    for (const [title, url] of s.refs) assert.ok(title && url.startsWith('https://'), url);
    for (const id of s.rooms) {
      const p = places[id];
      assert.equal(p.b + '-' + p.f, s.key);
      if (s.kind !== '복도') {
        assert.equal(onPlan(p), false);
        assert.equal(route(places.gate, p).kind, '건물·층 안내');
      }
    }
  }
});

test('호수가 없는 시설과 10층을 검색하고 미확인 층은 제외한다', () => {
  for (const [term, id, f] of [
    ['인농홀', 'C7-HALL', 3],
    ['팟캐스트', 'C7-POD', 4],
    ['창업코워킹', 'C6-COWORK', 6],
    ['C7-0618', 'C7-618', 6],
    ['인농관 619호', 'C7-619', 6],
    ['524-1', 'C6-524-1', 5],
    ['사진영상 실습실', 'C7-211', 2],
  ]) {
    assert.equal(find(term)[0]?.id, id, term);
    assert.equal(places[id].f, f);
  }
  assert.ok(!find('인농관 901호').length);
  assert.ok(!floorHints('C7-901').length);
  assert.equal(getRoute('C7-618', 'C7-619').kind, '건물·층 안내');
});

test('개설교과목 표에서 추가한 64개 강의실은 복도를 추정하지 않는다', () => {
  assert.equal(new Set(semesterAdditions).size, 64);
  assert.equal(semesterAdditions.filter(k => k.startsWith('C6-')).length, 23);
  assert.equal(semesterAdditions.filter(k => k.startsWith('C7-')).length, 41);
  for (const id of semesterAdditions) {
    const p = places[id],
      number = p.no.split('-')[0];
    const padded = id.replace(/^(C[67]-)([0-9]{3})(?=-|$)/, (_, b, no) => b + '0' + no);
    assert.equal(find(padded)[0]?.id, id, padded);
    assert.equal(find((p.b === 'C6' ? '세종관' : '인농관') + ' ' + p.no + '호')[0]?.id, id, id);
    assert.equal(p.f, Number(number.slice(0, -2)));
    assert.equal(p.source, semesterSource);
    assert.equal(onPlan(p), false, id);
    assert.equal(getRoute('gate', id).seg.at(-1).mode, 'list');
    assert.deepEqual(floorHints(id), []);
  }
  assert.equal(all.length, 288);
  assert.equal(all.filter(p => p.no).length, 262);
});

test('도서관과 편의시설은 주변 표지를 기준으로 안내한다', () => {
  for (const [f, t, word] of [
    ['C6-110', 'C6-120', '옆'],
    ['gate', 'C6-110', '120호'],
    ['gate', 'C6-207', '마레'],
    ['C6-222', 'C6-209', '스터디룸'],
    ['gate', 'C7-MYCUP', '자판기'],
    ['C7-110', 'C7-MAPARAM', '라운지'],
  ]) {
    const r = getRoute(f, t);
    assert.equal(r.kind, '건물·층 안내');
    assert.ok(r.steps.some(s => s.text.includes(word)));
    assert.ok(r.seg.filter(s => s.mode !== 'map').every(s => !s.path?.length));
  }
  for (const [term, id] of [
    ['오디세이아', 'C6-120'],
    ['마파람', 'C7-MAPARAM'],
    ['텀블러', 'C7-MYCUP'],
    ['C7-1030-1', 'C7-1030-1'],
    ['C6-0125-1', 'C6-125-1'],
  ])
    assert.equal(find(term)[0]?.id, id);
});
