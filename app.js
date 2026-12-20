import {
  places,
  all,
  names,
  short,
  route,
  indoor,
  find,
  onPlan,
  floorList,
  floorHints,
  campusSource,
  sejongEntrances,
} from './engine.js';
import { semesterSource } from './rooms.js';
import { campusSVG, planSVG } from './art.js';
import { icon, tile } from './icons.js';
import { sheets, sheetsFor, keyName, directoryEvidence } from './drawings.js';

const byId = id => document.getElementById(id);
const escapeHtml = value =>
  String(value).replace(
    /[&<>"']/g,
    c =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c]
  );
document.querySelectorAll('[data-icon]').forEach(e => (e.innerHTML = icon(e.dataset.icon)));
const isMobile = () => matchMedia('(max-width:760px)').matches;
const popular = ['C6-110', 'C6-318', 'C7-416', 'C6-311', 'C6-303-1', 'C6-433', 'C7-436'];
const favoritesKey = 'jbu.fav';

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(favoritesKey) || '[]');
    return new Set(saved.filter(id => Object.hasOwn(places, id)));
  } catch {
    return new Set();
  }
}
const favorites = loadFavorites();
let from = places.gate,
  to = null;
let trip = null,
  segmentIndex = 0;
let building = '',
  level = 0,
  listOnly = false;
let selectedPlace = null,
  activeField = '',
  showingFavorites = false;
let highlightedIndex = -1,
  searchResults = [];
const viewport = byId('plane'),
  panelBody = byId('body'),
  placeDetails = byId('selection'),
  switcher = byId('switcher');
let toastTimer;

function showToast(s) {
  byId('toast').textContent = s;
  byId('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => byId('toast').classList.remove('show'), 2300);
}

function expandPanel(value) {
  byId('panel').classList.toggle('expanded', value);
  byId('grip').setAttribute('aria-expanded', String(value));
}

function favoriteButton(place) {
  if (place.unknown) return '';
  const saved = favorites.has(place.id);
  return `<button class="favorite ${saved ? 'on' : ''}" aria-pressed="${saved}" data-fave="${place.id}"
     title="즐겨찾기" aria-label="${escapeHtml(short(place))} 즐겨찾기">${icon('star')}</button>`;
}

function placeRow(p, i, search = false) {
  const key = tile(p);
  let title = !search && p.f && !['호실', '강의실'].includes(p.name) ? p.name : p.title;
  if (!search && p.id === 'C6-110') title = '도서관';
  if (!search && p.id === 'C6-311') title = '편의점';
  const caption = !search && p.id === 'C6-318' ? '세종관 3층 318~320호' : p.sub;
  return `<div class="listRow" data-index="${i}">
    <button data-choose="${p.id}">
      <span class="tile ${key}">${icon(key)}</span>
      <span class="itemText"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(caption)}</span></span>
    </button>
    ${favoriteButton(p)}
  </div>`;
}

function searchTerm() {
  if (!activeField) return '';
  const field = byId(activeField);
  const selectedAll = field.selectionStart === 0 && field.selectionEnd === field.value.length;
  return document.activeElement === field && selectedAll ? '' : field.value.trim();
}

function suggestedPlaces(query) {
  if (query) return find(query);
  if (!activeField) return (showingFavorites ? [...favorites] : popular).map(id => places[id]);
  const ids = ['gate', 'C6', 'C7', ...new Set([...favorites, ...popular])];
  return ids.map(id => places[id]);
}

function emptyResults() {
  const title = activeField ? '검색 결과가 없습니다' : '즐겨찾기가 비어 있습니다';
  const hint = activeField
    ? '강의실 번호나 시설명으로 검색하세요.<br>C6-0433, 인농관 436호, 학생식당'
    : '장소 옆의 별을 누르면 여기에 저장됩니다.';
  return `<div class="empty">${icon(activeField ? 'search' : 'star')}<h3>${title}</h3><p class="hint">${hint}</p></div>`;
}

function renderResults(fresh = true) {
  const query = searchTerm();
  const items = suggestedPlaces(query);
  const hints = query ? floorHints(query) : [];
  searchResults = [...items, ...hints];
  highlightedIndex = -1;
  let title = showingFavorites ? '즐겨찾기' : '자주 찾는 장소';
  let action = showingFavorites ? '자주 찾는 장소' : icon('star') + '즐겨찾기';
  if (activeField) {
    title = query ? `검색 결과 ${items.length}개` : '장소 선택';
    if (hints.length && !items.length) title = '건물·층 검색';
    action = '닫기';
  }
  let html = `<div class="rowHead">
    <h2>${title}</h2>
    <button class="small" data-action="${activeField ? 'cancel' : 'bookmarks'}">${action}</button>
  </div>`;
  if (items.length) {
    const rows = items.map((place, i) => placeRow(place, i, !!activeField));
    html += `<div class="list">${rows.join('')}</div>`;
  } else if (!hints.length) {
    html += emptyResults();
  }
  if (hints.length) {
    const rows = hints.map((place, i) => placeRow(place, items.length + i, true));
    html += `<p class="notice warning">미등록 호실입니다. 번호로 추정한 층까지만 안내합니다.</p>
      <div class="list">${rows.join('')}</div>`;
  }
  if (!activeField && !showingFavorites) {
    html += `<button class="tip" data-action="example">${icon('route')}세종관 4층 실내 경로 보기</button>`;
  }
  panelBody.innerHTML = html;
  if (fresh) panelBody.scrollTop = 0;
}

function link(url, title) {
  return `<a target="_blank" rel="noopener noreferrer" href="${escapeHtml(url)}">${escapeHtml(title)}</a>`;
}

function renderPlace(place) {
  let floorButton = '';
  if (place.f) {
    const label = onPlan(place) ? '층별 지도' : '층별 목록';
    floorButton = `<button class="small" data-focusfloor="${place.id}">${icon('layers')}${label}</button>`;
  } else if (place.id === 'C6' || place.id === 'C7') {
    floorButton = `<button class="small" data-building="${place.id}">${icon('layers')}층별 보기</button>`;
  }
  placeDetails.innerHTML = `<section class="detail">
    <div class="pair">
      <div class="itemText"><strong>${escapeHtml(place.title)}</strong><span>${escapeHtml(place.sub)}</span></div>
      ${favoriteButton(place)}
      <button class="close" data-action="close" aria-label="장소 닫기">${icon('x')}</button>
    </div>
    <div class="pair meta">${link(place.source, '학교 자료')}${floorButton}</div>
    <div class="detailActions">
      <button class="secondary" data-set="from">출발지</button>
      <button class="primary" data-set="to">도착지</button>
    </div>
  </section>`;
}

function clearChoice() {
  selectedPlace = null;
  placeDetails.replaceChildren();
}

function showChoice(p) {
  if (!p) return;
  if (activeField) {
    setPoint(activeField, p);
    return;
  }
  selectedPlace = p;
  expandPanel(false);
  renderPlace(p);
}

function changeTrip(next) {
  const shareable = next && !next.a.unknown && !next.b.unknown;
  setHash(
    shareable
      ? '#' +
          new URLSearchParams({
            from: next.a.id,
            to: next.b.id,
          })
      : ''
  );
  trip = next;
  segmentIndex = 0;
  byId('panel').classList.toggle('routing', !!next);
}

function bindFields() {
  byId('from').value = from?.title || '';
  byId('to').value = to?.title || '';
  byId('reset').innerHTML = icon('reset') + '초기화';
  byId('submit').innerHTML = icon('route') + '경로 찾기';
}

function setPoint(key, p) {
  if (key === 'from') from = p;
  else to = p;
  const routing = !!trip;
  const keepFloor = key === 'from' && selectedPlace === p && building === p.b && level === p.f;
  activeField = '';
  clearChoice();
  changeTrip(null);
  if (!keepFloor) {
    building = '';
    level = 0;
  }
  expandPanel(false);
  bindFields();
  if (routing && from && to && from.id !== to.id) {
    findRoute();
    return;
  }
  renderResults();
  renderMap(keepFloor ? p : null);
  if (from && to && from.id === to.id) showToast('출발지와 도착지가 같습니다.');
}

function hasRoomCode(value) {
  return /^(c[67]|인농관|세종관)/i.test(value) && /\d{3}/.test(value);
}

function resolveField(value, old) {
  if (!value) return null;
  if (value === old?.title) return old;
  const matches = find(value);
  if (matches.length === 1 || hasRoomCode(value)) return matches[0];
  return matches.find(p => p.id === value || p.name === value) || old;
}

function startEditing(key, select = true) {
  if (activeField && activeField !== key) {
    const other = byId(activeField);
    const old = activeField === 'from' ? from : to;
    const pick = resolveField(other.value.trim(), old);
    if (pick !== old) changeTrip(null);
    if (activeField === 'from') from = pick;
    else to = pick;
    other.value = pick?.title || '';
  }
  activeField = key;
  clearChoice();
  expandPanel(true);
  const el = byId(key);
  if (select) el.select();
  renderResults();
}

function cancelEdit() {
  activeField = '';
  bindFields();
  expandPanel(false);
  if (trip) renderSteps();
  else renderResults();
}

function reset() {
  from = places.gate;
  to = null;
  showingFavorites = false;
  activeField = '';
  building = '';
  level = 0;
  clearChoice();
  changeTrip(null);
  bindFields();
  renderResults();
  renderMap();
  expandPanel(false);
}

function commitSearch() {
  if (!activeField) return true;
  const field = byId(activeField);
  const value = field.value.trim();
  const current = activeField === 'from' ? from : to;
  if (current?.title === value) {
    cancelEdit();
    return true;
  }
  const matches = find(value);
  const hasHints = floorHints(value).length > 0;
  let picked = searchResults[highlightedIndex];
  if (!picked && !hasHints && matches.length) {
    const exact = matches.filter(
      p => p.id.toLowerCase() === value.toLowerCase() || [p.name, p.no, p.title].includes(value)
    );
    if (exact.length === 1) picked = exact[0];
    else if (matches.length === 1 || hasRoomCode(value)) picked = matches[0];
  }
  if (!picked) {
    field.focus();
    if (matches.length || hasHints) showToast('목록에서 장소를 선택하세요.');
    else showToast(value ? '강의실 번호나 시설명을 확인하세요.' : '장소를 입력하거나 선택하세요.');
    return false;
  }
  setPoint(activeField, picked);
  return true;
}

function findRoute() {
  if (!commitSearch()) return;
  if (!from || !to) {
    const el = byId(!from ? 'from' : 'to');
    el.focus();
    startEditing(el.id);
    return;
  }
  if (from.id === to.id) {
    showToast('출발지와 도착지가 같습니다.');
    return;
  }
  clearChoice();
  changeTrip(route(from, to));
  activeField = '';
  bindFields();
  renderSteps();
  renderMap();
  expandPanel(false);
}

function stepButton({ title, text, idx }, position) {
  return `<button class="step ${idx === segmentIndex ? 'isHere' : ''}" data-step="${idx}">
    <span class="num">${position + 1}</span>
    <span class="itemText">
      <strong>${escapeHtml(title)}</strong>
      ${text ? '<span>' + escapeHtml(text) + '</span>' : ''}
    </span>
  </button>`;
}

function renderSteps(refresh = true) {
  const partial = trip.seg.some(segment => segment.mode === 'list' || segment.partial);
  const note = trip.notes.length
    ? `<p class="notice${partial ? ' warning' : ''}">${trip.notes.map(escapeHtml).join(' ')}</p>`
    : '';
  panelBody.innerHTML = `<div class="rowHead">
    <h2>${trip.kind}</h2>
    <button class="small" data-action="end">안내 종료 ${icon('x')}</button>
  </div>
  ${partial ? note : ''}
  <div class="timeline">${trip.steps.map(stepButton).join('')}</div>
  ${partial ? '' : note}
  <div class="detailLink">
    ${link(from.source, '출발지 자료')}
    ${link(to.source, '도착지 자료')}
    <button class="small" data-action="info">지도 정보</button>
  </div>`;
  if (refresh) panelBody.scrollTop = 0;
}

function showSegment(idx, scroll = true) {
  clearChoice();
  if (activeField) cancelEdit();
  segmentIndex = idx;
  renderSteps(false);
  expandPanel(false);
  renderMap();
  if (scroll) {
    let first = panelBody.querySelector('.isHere');
    if (first)
      panelBody.scrollTop = segmentIndex === 0 ? 0 : Math.max(0, first.offsetTop - panelBody.offsetTop - 5);
  }
}

function showBuilding(b, f, selected = null, asList = false) {
  listOnly = asList;
  if (activeField) cancelEdit();
  if (trip) {
    changeTrip(null);
    renderResults();
  }
  clearChoice();
  building = b;
  level = Number(f) || (b === 'C6' ? 4 : b === 'C7' ? 5 : 0);
  setHash(b ? '#floor=' + b + '-' + level + (asList ? '&list=1' : '') : '');
  expandPanel(false);
  renderMap(selected);
}

function pillButton(attr, title, active, extra = '') {
  return `<button ${attr} aria-pressed="${active}" class="${active ? 'active ' : ''}${extra}">${title}</button>`;
}

function floorPreview(key, reference, showDrawing) {
  if (!reference) return '<div class="notice">층별 도면이 없어 확인된 장소만 표시합니다.</div>';
  if (!showDrawing) {
    return `<div class="notice">일부 구역만 도면에 표시됩니다. <button data-atlas="${key}">도면 보기</button></div>`;
  }
  const kind =
    {
      좌석: '좌석 배치',
      관계: '위치 관계',
    }[reference.kind] || '일부 구역';
  return `<button class="roomPreview" data-atlas="${key}">
    <span class="previewPane">${reference.draw()}</span>
    <span class="previewText">
      <strong>${escapeHtml(reference.title)}</strong>
      <span>${reference.year}년 · ${kind} · 복도 경로 미확인</span>
      <b>크게 보기 ${icon('go')}</b>
    </span>
  </button>`;
}

function roomButton(place, segment, selected) {
  const origin = segment && place === trip.a;
  const destination = segment && place === trip.b;
  const label = origin ? '출발 · ' : destination ? '도착 · ' : '';
  const state = destination ? 'end' : origin || place === selected ? 'sel' : '';
  const name = place.name === '호실' ? '용도 미확인' : place.name;
  return `<button data-pick="${place.id}" class="${state}">
    <strong>${label}${escapeHtml(short(place))}</strong>
    <span>${escapeHtml(place.no ? name : place.sub)}</span>
  </button>`;
}

function roomDirectory(b, f, seg, selected) {
  const isHere = place => place.b === b && place.f === f;
  const priority = [seg?.a, seg?.b, selected];
  const rooms = all.filter(isHere).sort((a, b) => {
    const order = Number(priority.includes(b)) - Number(priority.includes(a));
    return (
      order ||
      (a.no || 'z').localeCompare(b.no || 'z', 'ko', {
        numeric: true,
      })
    );
  });
  const pending = seg ? [trip.a, trip.b].filter(p => p.unknown && isHere(p)) : [];
  const pendingNote = pending.length
    ? `<div class="notice warning">${pending.map(p => escapeHtml(p.id)).join(', ')} · 호실 미확인<br>입력한 번호로 추정한 층입니다.</div>`
    : '';
  const key = `${b}-${f}`;
  const [reference] = sheetsFor(b, f);
  const relevant = !seg || [seg.a, seg.b].some(p => p && reference?.rooms.includes(p.id));
  const showDrawing = !indoor[key] && relevant && !pending.length;
  return `<div class="directory"><div class="directoryInner">
    <h2>${names[b]} ${f}층</h2>
    ${pendingNote}
    ${floorPreview(key, reference, showDrawing)}
    <div class="roomgrid">${rooms.map(p => roomButton(p, seg, selected)).join('')}</div>
  </div></div>`;
}
let cameraView, mapBounds;

function updateViewBox() {
  if (!cameraView || !byId('mapSVG')) return;
  let { w, h, x, y } = cameraView;
  byId('mapSVG').setAttribute('viewBox', [x - w / 2, y - h / 2, w, h].join(' '));
}

function fit() {
  const el = byId('mapSVG');
  if (!el) return;
  const w = viewport.clientWidth || 800,
    h = viewport.clientHeight || 600;
  const { W, H, top, bottom } = mapBounds;
  const scale = Math.max(W / Math.max(80, w - 18), H / Math.max(120, h - top - bottom));
  cameraView = {
    w: w * scale,
    h: h * scale,
    x: W / 2,
    y: H / 2 - ((top - bottom) * scale) / 2,
    scale,
    orig: scale,
  };
  updateViewBox();
}

function entranceSelector(start) {
  const options = sejongEntrances.map(id => {
    const selected = id === start.id ? 'selected' : '';
    return `<option value="${id}" ${selected}>${escapeHtml(places[id].name)}</option>`;
  });
  return `<label class="chooseLift">4층 시작점<select id="arrival" aria-label="4층 시작점">${options.join('')}</select></label>`;
}

function mapTabs(b, f, segment) {
  let tabs = '',
    sub = '';
  if (segment) {
    tabs = trip.seg
      .map((leg, i) => {
        const label = icon(leg.mode === 'map' ? 'map' : 'layers') + leg.label;
        return pillButton(`data-leg="${i}"`, label, i === segmentIndex);
      })
      .join('');
    if (segment.adjust) sub = entranceSelector(segment.a);
  } else {
    tabs = ['', 'C6', 'C7']
      .map(id => {
        const label = id ? names[id] : icon('map') + '캠퍼스';
        return pillButton(`data-building="${id}"`, label, id === b);
      })
      .join('');
    if (b) {
      const levels = floorList(b).map(n => {
        const type = indoor[`${b}-${n}`] ? 'hasLayout' : sheetsFor(b, n).length ? 'hasInset' : '';
        return pillButton(`data-floor="${n}"`, n + '층', n === f, type);
      });
      sub = `<div class="pill level">${levels.join('')}</div>`;
    }
  }
  const toggle =
    !trip && indoor[`${b}-${f}`]
      ? `<button class="listToggle" data-action="listToggle">${icon(listOnly ? 'map' : 'layers')}${listOnly ? '도면' : '목록'}</button>`
      : '';
  switcher.innerHTML = `<div class="pill">${tabs}</div>${sub}${toggle}`;
  for (const group of switcher.querySelectorAll('.pill')) {
    const active = group.querySelector('.active');
    if (active)
      group.scrollLeft = active.offsetLeft - group.offsetLeft - (group.clientWidth - active.offsetWidth) / 2;
  }
  return Boolean(sub);
}

function renderMap(selected) {
  const seg = trip?.seg[segmentIndex];
  const h = viewport.clientHeight,
    w = viewport.clientWidth;
  const b = seg?.floor?.b || (trip ? '' : building);
  const f = seg?.floor?.f || level;
  const floor = seg ? (seg.mode === 'plan' ? seg.floor : null) : listOnly ? null : indoor[`${b}-${f}`];
  const hasSubmenu = mapTabs(b, f, seg);
  const listMode = !!b && !floor;
  byId('mapzone').classList.toggle('directoryMode', listMode);
  if (listMode) {
    viewport.innerHTML = roomDirectory(b, f, seg, selected);
    return;
  }
  const indoorView = !!floor;
  const art = indoorView ? planSVG(floor, seg, selected) : campusSVG(seg, w / 1000, from);
  const label = indoorView ? `${names[b]} ${f}층` : '캠퍼스';
  viewport.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" id="mapSVG" aria-label="${label} 약도" role="group" tabindex="0">${art}</svg>`;
  let caption = '캠퍼스 약도 · 정문 기준';
  if (indoorView)
    caption =
      b === 'C6' ? '세종관 4층 · 2024년 기준 · 공용공간 변경 가능' : '스튜디오 구역 · 2024년 구축안 기준';
  byId('caption').innerHTML = icon('info') + caption;
  const compact = isMobile();
  let top = compact ? 26 : 24;
  if (indoorView) top = hasSubmenu ? (compact ? 100 : 138) : compact ? 58 : 87;
  mapBounds = {
    W: floor?.w || 1000,
    H: floor?.h || 800,
    top,
    bottom: compact ? 32 : 30,
  };
  fit();
  if (floor && seg?.path?.length && isMobile()) {
    const pts = seg.path.map(k => floor.net.nodes[k]);
    const xs = pts.map(p => p[0]),
      ys = pts.map(p => p[1]);
    const x1 = Math.min(...xs),
      x2 = Math.max(...xs),
      y1 = Math.min(...ys),
      y2 = Math.max(...ys);
    const scale = Math.max(
      1.08,
      (x2 - x1 + 152) / Math.max(140, w - 44),
      (y2 - y1 + 137) / Math.max(130, h - mapBounds.top - 32)
    );
    if (scale < cameraView.orig) {
      cameraView.scale = scale;
      cameraView.w = w * scale;
      cameraView.h = h * scale;
      cameraView.x = (x1 + x2) / 2 + scale * 13;
      cameraView.y = (y1 + y2) / 2 - ((mapBounds.top - 32) * scale) / 2;
      updateViewBox();
    }
  }
}

function zoom(factor, x = viewport.clientWidth / 2, y = viewport.clientHeight / 2) {
  if (!cameraView || !byId('mapSVG')) return;
  const scale = Math.min(cameraView.orig * 1.3, Math.max(cameraView.orig / 5, cameraView.scale / factor));
  cameraView.x += (x - viewport.clientWidth / 2) * (cameraView.scale - scale);
  cameraView.y += (y - viewport.clientHeight / 2) * (cameraView.scale - scale);
  cameraView.scale = scale;
  cameraView.w = scale * viewport.clientWidth;
  cameraView.h = scale * viewport.clientHeight;
  updateViewBox();
}

function pan(dx, dy) {
  cameraView.x = Math.max(0, Math.min(mapBounds.W, cameraView.x - dx * cameraView.scale));
  cameraView.y = Math.max(0, Math.min(mapBounds.H, cameraView.y - dy * cameraView.scale));
  updateViewBox();
}

byId('plus').onclick = () => zoom(1.32);
byId('minus').onclick = () => zoom(1 / 1.32);
byId('fit').onclick = fit;
viewport.addEventListener(
  'wheel',
  e => {
    if (!byId('mapSVG')) return;
    e.preventDefault();
    let r = viewport.getBoundingClientRect();
    zoom(e.deltaY > 0 ? 0.85 : 1.17, e.clientX - r.x, e.clientY - r.y);
  },
  {
    passive: false,
  }
);

const pointers = new Map();
let moved = false,
  dragStart;
const pointerCenter = () => {
  const [a, b] = [...pointers.values()];
  return b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1])] : [...a, 0];
};
viewport.onpointerdown = e => {
  if (!byId('mapSVG')) {
    moved = false;
    return;
  }
  if (!pointers.size) {
    dragStart = [e.clientX, e.clientY];
    moved = false;
  }
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size > 1) moved = true;
};
viewport.onpointermove = e => {
  if (!pointers.has(e.pointerId) || !byId('mapSVG')) return;
  let old = pointerCenter();
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  let now = pointerCenter();
  if (!moved && Math.hypot(e.clientX - dragStart[0], e.clientY - dragStart[1]) > 5) {
    moved = true;
    viewport.setPointerCapture(e.pointerId);
  }
  if (!moved) return;
  let r = viewport.getBoundingClientRect();
  if (old[2] && now[2]) zoom(now[2] / old[2], now[0] - r.x, now[1] - r.y);
  pan(now[0] - old[0], now[1] - old[1]);
};
window.addEventListener('pointerup', e => pointers.delete(e.pointerId));
window.addEventListener('pointercancel', e => pointers.delete(e.pointerId));
viewport.onkeydown = e => {
  if (e.key === 'Enter' || e.key === ' ') {
    const k = e.target.closest('[data-pick]')?.dataset.pick;
    if (k) {
      e.preventDefault();
      showChoice(places[k]);
    }
  }
  if (e.key === '+') zoom(1.3);
  if (e.key === '-') zoom(0.77);
  const shift = {
    ArrowLeft: [50, 0],
    ArrowRight: [-50, 0],
    ArrowUp: [0, 50],
    ArrowDown: [0, -50],
  }[e.key];
  if (shift && byId('mapSVG')) {
    e.preventDefault();
    pan(...shift);
  }
};
viewport.onclick = e => {
  if (moved) {
    moved = false;
    return;
  }
  if (e.target.closest('[data-atlas]')) return;
  let target = e.target.closest('[data-pick]');
  if (target) showChoice(places[target.dataset.pick]);
  else {
    clearChoice();
    if (activeField) cancelEdit();
  }
};
for (const key of ['from', 'to']) {
  const el = byId(key);
  el.onfocus = () => startEditing(key);
  el.oninput = () => {
    if (activeField !== key) startEditing(key, false);
    else renderResults();
  };
  el.onkeydown = e => {
    if (e.isComposing) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      if (commitSearch() && from && to && !trip) findRoute();
      return;
    }
    if (e.key === 'Escape') {
      el.blur();
      cancelEdit();
      return;
    }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && searchResults.length) {
      e.preventDefault();
      highlightedIndex =
        (highlightedIndex + (e.key === 'ArrowDown' ? 1 : searchResults.length - 1) + searchResults.length) %
        searchResults.length;
      panelBody.querySelector('.focusResult')?.classList.remove('focusResult');
      let node = panelBody.querySelector('[data-index="' + highlightedIndex + '"]');
      if (node) {
        node.classList.add('focusResult');
        node.scrollIntoView({
          block: 'nearest',
        });
      }
    }
  };
  el.onclick = () => {
    if (activeField !== key) startEditing(key);
  };
}
byId('routeform').onsubmit = e => {
  e.preventDefault();
  findRoute();
};
byId('swap').onclick = () => {
  if (activeField && !byId(activeField).value) cancelEdit();
  if (activeField && !commitSearch()) return;
  [from, to] = [to, from];
  bindFields();
  clearChoice();
  if (trip) findRoute();
  else {
    renderResults();
    renderMap();
  }
};
byId('home').onclick = byId('reset').onclick = reset;
byId('information').onclick = () => byId('info').showModal();
byId('closeInfo').onclick = () => byId('info').close();
byId('info').onclick = e => {
  if (e.target === byId('info')) byId('info').close();
};
byId('shortcut').innerHTML = icon('star') + '자주 찾는 장소 · 즐겨찾기';
byId('shortcut').onclick = () => expandPanel(true);
let swiped = false;
byId('grip').onclick = () => {
  if (swiped) {
    swiped = false;
    return;
  }
  if (activeField) cancelEdit();
  else expandPanel(!byId('panel').classList.contains('expanded'));
};
let dragY;
byId('grip').onpointerdown = e => {
  swiped = false;
  dragY = e.clientY;
  byId('grip').setPointerCapture(e.pointerId);
};
byId('grip').onpointerup = e => {
  if (Math.abs(e.clientY - dragY) > 12) {
    if (activeField && e.clientY > dragY) cancelEdit();
    else expandPanel(e.clientY < dragY);
    swiped = true;
    e.preventDefault();
  }
};
byId('searchbox').addEventListener('click', e => {
  if (isMobile() && e.target === byId('searchbox')) expandPanel(true);
});

function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  try {
    localStorage.setItem(favoritesKey, JSON.stringify([...favorites]));
  } catch {
    showToast('즐겨찾기가 현재 탭에만 저장됩니다.');
  }
  for (const button of document.querySelectorAll(`[data-fave="${id}"]`)) {
    button.outerHTML = favoriteButton(places[id]);
  }
  if (showingFavorites && !activeField && !trip) renderResults(false);
}

function chooseResult(id) {
  if (activeField) {
    const field = activeField;
    const place = places[id] || searchResults.find(p => p.id === id);
    if (place) setPoint(field, place);
    if (field === 'from' && !to) byId('to').focus();
    return;
  }
  setPoint(from ? 'to' : 'from', places[id]);
  if (from && to && from.id !== to.id) findRoute();
}
document.addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const d = btn.dataset;
  if (d.atlas) {
    openAtlas(d.atlas);
    return;
  }
  if (d.viewfloor) {
    const [b, n] = d.viewfloor.split('-');
    closeAtlas();
    showBuilding(b, Number(n), null, d.viewlist === 'true');
    return;
  }
  if (d.clear) {
    const k = d.clear;
    if (k === 'from') from = null;
    else to = null;
    changeTrip(null);
    byId(k).value = '';
    byId(k).focus();
    startEditing(k, false);
    renderMap();
    return;
  }
  if (d.choose) chooseResult(d.choose);
  if (d.set && selectedPlace) {
    const wasRouting = !!trip;
    setPoint(d.set, selectedPlace);
    if (!wasRouting && d.set === 'to' && from && from.id !== to.id) findRoute();
  }
  if (d.fave) toggleFavorite(d.fave);
  if (d.building != null) showBuilding(d.building);
  if (d.floor) showBuilding(building, d.floor);
  if (d.focusfloor) {
    let p = places[d.focusfloor];
    showBuilding(p.b, p.f, p, !onPlan(p));
  }
  if (d.leg != null || d.step != null) showSegment(Number(d.leg ?? d.step), d.leg != null);
  switch (d.action) {
    case 'listToggle':
      showBuilding(building, level, null, !listOnly);
      break;
    case 'bookmarks':
      showingFavorites = !showingFavorites;
      renderResults();
      break;
    case 'cancel':
      cancelEdit();
      break;
    case 'close':
      clearChoice();
      break;
    case 'end':
      changeTrip(null);
      clearChoice();
      building = '';
      renderResults();
      renderMap();
      expandPanel(false);
      break;
    case 'info':
      byId('info').showModal();
      break;
    case 'example':
      from = places['C6-433'];
      to = places['C6-LA'];
      bindFields();
      findRoute();
      break;
  }
});
switcher.onchange = e => {
  if (e.target.id !== 'arrival' || !trip) return;
  trip = route(from, to, places[e.target.value]);
  showSegment(trip.seg.length - 1);
};
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !activeField) clearChoice();
});

const references = [
  [semesterSource, '2026년 2학기 개설교과목'],
  [campusSource, '캠퍼스맵'],
  ['https://www.joongbu.ac.kr/gallery.es?act=view&bid=0014&list_no=18409&mid=c20503000000', '인농관 가는 길'],
  ['https://www.joongbu.ac.kr/menu.es?mid=a10405000000', '서애로 안내'],
  [places['C6-EL1'].source, '세종관 4층 도면'],
  [places['C7-511'].source, '스튜디오 구축안'],
];
byId('infotext').innerHTML = `
  <p>중부대학교 고양창의캠퍼스 비공식 지도입니다. 즐겨찾기는 이 브라우저에만 저장됩니다.</p>
  <h3>길찾기</h3>
  <p>출발지를 직접 선택하세요. 보라색 원은 출발지, 빨간 핀은 도착지입니다. 지도 상단에서 구간을 바꿀 수 있습니다.
  세종관 4층에서는 이용한 계단이나 엘리베이터를 시작점으로 선택하세요.</p>
  <h3>실내 경로</h3>
  <p>캠퍼스 보행로와 세종관 4층 일부 복도, 인농관 5층 스튜디오 앞 복도에 경로를 표시합니다.
  세종관 430~432호는 위치만 표시하며 다른 층은 호실 목록과 확인된 구역의 도면을 제공합니다.</p>
  <p>약도와 공사 설계안은 실제 거리나 배치와 다를 수 있습니다. 출입 가능 여부는 현장 표지를 확인하세요.</p>
  <h3>강의실 배정</h3>
  <p>2026년 8월 28일자 2학기 배정표에 나온 세종관·인농관 144개 호실을 검색할 수 있습니다.
  강의실 변경 여부는 수강 시간표를 확인하세요.</p>
  <h3>학교 자료</h3>
  <p>${references.map(([url, title]) => link(url, title)).join('')}</p>
  <div class="meta">등록 장소 ${all.length}곳 · 2026년 12월 기준</div>`;
let lastWidth = 0,
  lastHeight = 0;
new ResizeObserver(() => {
  let w = viewport.clientWidth,
    h = viewport.clientHeight;
  if (w === lastWidth && h === lastHeight) return;
  lastWidth = w;
  lastHeight = h;
  renderMap();
}).observe(viewport);

const atlas = byId('atlas'),
  planPage = byId('planPage');
let previousHash = '';

function setHash(hash) {
  if (location.hash === hash) return;
  try {
    history.replaceState(null, '', location.pathname + location.search + hash);
  } catch {
    // 주소 변경이 제한된 환경에서도 지도 이동은 계속한다.
  }
}

function validFloor(key) {
  const [b, n] = key.split('-');
  return ['C6', 'C7'].includes(b) && floorList(b).includes(Number(n)) && b + '-' + Number(n) === key;
}
const validKey = k => validFloor(k) || ['C7-9', 'C7-air', 'C6-4B'].includes(k);
const baseKey = k => k.replace(/B$/, '');
const placesOnFloor = k => all.filter(p => p.b + '-' + p.f === k);

const sheetTypes = {
  복도: '복도 약도',
  좌석: '좌석 배치',
  부분: '부분 도면',
  관계: '위치 관계',
};
const sheetLabel = kind => sheetTypes[kind] || '층 미확인';

function sourceButtons(refs) {
  const links = refs.map(([title, url]) => link(url, title + ' ↗'));
  return `<div class="referenceLinks">${links.join('')}</div>`;
}

function closeAtlas(restore = true) {
  if (!atlas.open) return;
  atlas.close();
  if (restore) setHash(previousHash);
}

function floorTab(id, current) {
  const sheet = sheets.find(s => s.key === id);
  const title = id === 'C7-air' ? '항공실습실' : id.slice(3) + '층';
  const subtitle = id === 'C7-9' ? '미확인' : sheet ? sheetLabel(sheet.kind) : '목록';
  let style = 'plain';
  if (sheet)
    style =
      {
        복도: 'walk',
        좌석: 'seats',
      }[sheet.kind] || 'section';
  if (id === 'C7-air') style = 'airWide section';
  const label = `<strong>${title}</strong><span>${subtitle}</span>`;
  return pillButton(`data-atlas="${id}"`, label, id === current, style);
}

function atlasNavigation(b, k) {
  byId('planBuildings').innerHTML = [
    pillButton('data-atlas="C6-4"', names.C6, b === 'C6'),
    pillButton('data-atlas="C7-2"', names.C7, b === 'C7' && k !== 'C7-air'),
    pillButton('data-atlas="C7-air"', '항공실습실', k === 'C7-air', 'airMobile'),
  ].join('');
  const floors = Array.from(
    {
      length: b === 'C6' ? 8 : 10,
    },
    (_, i) => `${b}-${i + 1}`
  );
  if (b === 'C7') floors.push('C7-air');
  const rail = byId('planFloors');
  rail.classList.toggle('eight', b === 'C6');
  rail.innerHTML = floors.map(id => floorTab(id, k)).join('');
  const active = rail.querySelector('.active');
  if (active?.offsetWidth) {
    rail.scrollLeft = active.offsetLeft - (rail.clientWidth - active.clientWidth) / 2;
    rail.scrollTop = active.offsetTop - (rail.clientHeight - active.clientHeight) / 2;
  }
}

function floorLinks(key, count) {
  if (!count) return '';
  const mapButton = indoor[key]
    ? `<button class="primary" data-viewfloor="${key}">${icon('map')}지도에서 보기</button>`
    : '';
  return `<div class="planActions">
    ${mapButton}
    <button class="secondary" data-viewfloor="${key}" data-viewlist="true">${icon('layers')}장소 ${count}곳 보기</button>
  </div>`;
}

function sejongVersions(key) {
  return `<div class="variants">
    ${pillButton('data-atlas="C6-4"', '2024년 평면도', key === 'C6-4')}
    ${pillButton('data-atlas="C6-4B"', '2026년 공용공간', key === 'C6-4B')}
  </div>`;
}

function openAtlas(key) {
  if (!validKey(key)) key = 'C6-4';
  if (!atlas.open) {
    previousHash = location.hash;
    atlas.showModal();
    byId('atlasClose').focus({
      preventScroll: true,
    });
  }
  setHash('#plans=' + key);
  const k = baseKey(key);
  const data = sheets.find(s => s.key === key);
  const items = placesOnFloor(k);
  atlasNavigation(key.slice(0, 2), k);
  const type = key === 'C7-air' ? '설계안' : sheetLabel(data?.kind);
  const year = data ? ` · ${data.year}년 ${type}` : '';
  const header = `<div class="planKicker"><span>${keyName(key)}</span>${year}</div>`;
  const floorActions = floorLinks(k, items.length);
  if (data) {
    const graphic = data
      .draw()
      .replace('role="img"', `role="img" aria-label="${keyName(key)} ${escapeHtml(data.title)} 약도"`);
    const note =
      data.kind === '관계'
        ? '공간끼리의 관계만 표시했습니다. 실제 방향과 방 순서, 거리, 복도 형태는 미확인입니다.'
        : '공개 자료를 바탕으로 그린 약도입니다. 실제 축척과 다르며 공사 후 배치가 달라질 수 있습니다.';
    planPage.innerHTML = `${header}
      <h3>${escapeHtml(data.title)}</h3>
      ${k === 'C6-4' ? sejongVersions(key) : ''}
      <div class="planFrame">
        <div class="planScroll" tabindex="0" aria-label="도면 확대 후 스크롤">${graphic}</div>
        <button id="magnify" aria-pressed="false" aria-label="도면 확대">${icon('plus')}</button>
      </div>
      <p class="planDesc">${escapeHtml(data.caption)}</p>
      <div class="referenceBox"><strong>원문 자료</strong>${sourceButtons(data.refs)}</div>
      ${floorActions}
      <p class="fineprint">${note}</p>`;
    byId('magnify').onclick = e => {
      const btn = e.currentTarget,
        canvas = planPage.querySelector('.planScroll');
      const enlarged = canvas.classList.toggle('magnified');
      btn.setAttribute('aria-pressed', String(enlarged));
      btn.setAttribute('aria-label', enlarged ? '도면 원래 크기' : '도면 확대');
      btn.innerHTML = icon(enlarged ? 'minus' : 'plus');
      canvas.scrollTop = (canvas.scrollHeight - canvas.clientHeight) / 2;
      canvas.scrollLeft = (canvas.scrollWidth - canvas.clientWidth) / 2;
    };
  } else {
    const [lead, name, url] = directoryEvidence[k];
    const records = items
      .filter(p => p.no)
      .sort((p, q) =>
        p.no.localeCompare(q.no, 'ko', {
          numeric: true,
        })
      );
    const rows = records.map(
      p => `<a href="${escapeHtml(p.source)}" rel="noopener noreferrer" target="_blank">
      <b>${p.no}호</b><span>${p.name === '호실' ? '용도 미확인' : escapeHtml(p.name)}</span><span>↗</span>
    </a>`
    );
    planPage.innerHTML = `${header}
      <h3>${items.length ? '호실 목록' : '공개 자료 미확인'}</h3>
      <p class="planDesc">${items.length ? '전체 도면 미확인 · ' : ''}${escapeHtml(lead)}</p>
      ${rows.length ? '<div class="verifiedList">' + rows.join('') + '</div>' : ''}
      ${name ? sourceButtons([[name, url]]) : ''}
      ${floorActions}
      <div class="requestHelp">
        <strong>층별 안내도 문의</strong>
        <p>고양창의캠퍼스 시설관재과(시설) <a href="tel:03180751110">031-8075-1110</a></p>
        ${link('https://www.joongbu.ac.kr/menu.es?mid=a10108020100', '학교 연락처 ↗')}
      </div>`;
  }
  planPage.scrollTop = 0;
}

byId('showPlans').innerHTML = icon('layers') + '층별 도면';

byId('showPlans').onclick = () => {
  const target = trip?.seg[segmentIndex]?.floor || (trip?.b.f ? trip.b : trip?.a.f ? trip.a : null);
  openAtlas(target ? target.b + '-' + target.f : building ? building + '-' + level : 'C6-4');
};
byId('atlasClose').onclick = () => closeAtlas();
atlas.addEventListener('cancel', e => {
  e.preventDefault();
  closeAtlas();
});
atlas.addEventListener('click', e => {
  if (e.target === atlas) closeAtlas();
});

function openShared() {
  const query = new URLSearchParams(location.hash.slice(1));
  const first = query.get('from'),
    lastID = query.get('to');
  const planKey = query.get('plans'),
    floorKey = query.get('floor');
  if (atlas.open) closeAtlas(false);
  if (planKey && validKey(planKey)) {
    reset();
    openAtlas(planKey);
    return;
  }
  if (floorKey && validFloor(floorKey)) {
    const [b, n] = floorKey.split('-');
    reset();
    showBuilding(b, Number(n), null, query.get('list') === '1');
    return;
  }
  if (first !== lastID && Object.hasOwn(places, first) && Object.hasOwn(places, lastID)) {
    activeField = '';
    from = places[first];
    to = places[lastID];
    bindFields();
    findRoute();
  } else reset();
}

window.addEventListener('hashchange', openShared);
openShared();
