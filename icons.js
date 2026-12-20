const symbols = {
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  reset: '<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  fit: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/><circle cx="12" cy="12" r="3"/>',
  swap: '<path d="M8 20V4L4 8m12-4v16l4-4"/>',
  go: '<path d="M4 18V9a2 2 0 0 1 2-2h7M9 3l4 4-4 4"/><circle cx="4" cy="19" r="2"/><path d="M19 21s-4-4-4-7a4 4 0 0 1 8 0c0 3-4 7-4 7Z"/><circle cx="19" cy="14" r=".7"/>',
  route:
    '<circle cx="5" cy="18" r="2.4"/><circle cx="18" cy="5" r="2.4"/><path d="M7.5 18H18a3 3 0 0 0 0-6H6a3.5 3.5 0 0 1 0-7h9.5"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  star: '<path d="m12 2 3.1 6.35 7 1-5.05 4.91 1.2 6.96L12 17.94l-6.25 3.28 1.2-6.96L1.9 9.35l7-1Z"/>',
  building: '<path d="M2 21h20M4 21V4l10-2v19M14 8h6v13M8 8h2m-2 4h2m-2 4h2m7-4h.5m-.5 4h.5"/>',
  book: '<path d="M12 6q-4-3-10-2v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15"/>',
  map: '<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3Zm6-3v15m8-12v15"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',
  food: '<path d="M4 3v5a3 3 0 0 0 6 0V3M7 3v18M19 3c-3 2-4 5-4 9h4m0-9v18"/>',
  coffee: '<path d="M3 8h14v6a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6Zm14 1h2a3 3 0 0 1 0 6h-2M7 2v2m4-2v2m4-2v2"/>',
  med: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M9 5V2h6v3m-3 5v6m-3-3h6"/>',
  shop: '<path d="M4 11v10h16V11M2 9l2-6h16l2 6a3.3 3.3 0 0 1-6.6 0 3.4 3.4 0 0 1-6.8 0A3.3 3.3 0 0 1 2 9Zm7 12v-6h6v6"/>',
  tree: '<path d="M12 21v-6m0-13-7 9h3l-5 6h18l-5-6h3Z"/>',
  class: '<path d="m2 9 10-5 10 5-10 5ZM6 11v6q6 5 12 0v-6m4-2v7"/>',
  layers: '<path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
};
export const icon = type =>
  `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${symbols[type] || symbols.pin}</svg>`;

export function tile({ name, category }) {
  if (name.includes('도서관')) return 'book';
  if (name.includes('학생식당')) return 'food';
  if (name.includes('카페테리아')) return 'coffee';
  if (name.includes('보건')) return 'med';
  if (name.includes('편의점')) return 'shop';
  if (category === '강의실') return 'class';
  if (category === '야외') return 'tree';
  if (category === '건물') return 'building';
  return 'pin';
}
