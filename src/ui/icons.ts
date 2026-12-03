/**
 * 统一工业像素风矢量图标系统（16×16 网格，彻底替代杂乱的原生彩色 Emoji）
 */
export type UiIconName =
  | 'wild'
  | 'tome'
  | 'telemetry'
  | 'bolt'
  | 'inspect'
  | 'pipe'
  | 'recycle'
  | 'bounty'
  | 'codex'
  | 'shop'
  | 'heart'
  | 'sword'
  | 'shield'
  | 'target'
  | 'dna'
  | 'warn'
  | 'lock'
  | 'boss'
  | 'rice'
  | 'token'
  | 'gem'
  | 'close'
  | 'play'
  | 'book'
  | 'flame'
  | 'radar'
  | 'check'
  | 'reset'
  | 'spark'
  | 'speed'
  | 'bug'
  | 'ledger'
  | 'ban'
  | 'stealth'
  | 'filter'
  | 'support';

const PATHS: Record<UiIconName, string> = {
  wild: '<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M8 4.8l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill="currentColor" stroke="none"/>',
  tome: '<path d="M3 3h4.5c1 0 1.5.5 1.5 1.5V13c0-.8-.7-1.2-1.5-1.2H3V3z"/><path d="M13 3H8.5C7.5 3 7 3.5 7 4.5V13c0-.8.7-1.2 1.5-1.2H13V3z"/>',
  telemetry: '<path d="M3 13V9"/><path d="M6.5 13V6"/><path d="M10 13V7.5"/><path d="M13 13V3.5"/><path d="M2 13h12"/>',
  bolt: '<path d="M9 1.8L3.6 8.6h4L6.8 14.2l5.6-7h-4L9 1.8z" fill="currentColor" stroke="none"/>',
  inspect: '<circle cx="7" cy="7" r="4.2"/><path d="M10.2 10.2L13.8 13.8"/><path d="M7 5v4M5 7h4"/>',
  pipe: '<circle cx="3.5" cy="4.5" r="1.8"/><circle cx="12.5" cy="11.5" r="1.8"/><path d="M5.3 4.5H8v7h2.7"/>',
  recycle: '<path d="M4.2 6.5A4.4 4.4 0 0 1 11.4 4.8"/><path d="M11.6 2.8v2.4H9.2"/><path d="M11.8 9.5a4.4 4.4 0 0 1-7.2 1.7"/><path d="M4.4 13.2v-2.4h2.4"/>',
  bounty: '<path d="M3.5 2.5h9v11l-4.5-2.2-4.5 2.2v-11z"/><path d="M6 5.8h4M6 8.2h2.8"/>',
  codex: '<rect x="3" y="2.2" width="10" height="11.6" rx="1.2"/><path d="M5.5 2.2v11.6"/><path d="M7.5 5.6h3.5M7.5 8.2h3.5"/>',
  shop: '<path d="M2.5 6.2h11l-.9-3.2H3.4l-.9 3.2z"/><path d="M3.5 6.2v6.8h9V6.2"/><path d="M6.5 13V9.2h3V13"/>',
  heart: '<path d="M8 13.4L3.2 8.7A3.1 3.1 0 0 1 7.6 4.4L8 4.8l.4-.4a3.1 3.1 0 0 1 4.4 4.3L8 13.4z" fill="currentColor" stroke="none"/>',
  sword: '<path d="M12.8 2.8l-7.2 7.2"/><path d="M10.4 2.8h2.4v2.4"/><path d="M4 8.6l3.4 3.4"/><path d="M3 13l2.2-2.2"/>',
  shield: '<path d="M8 2.2l4.8 1.8v4c0 3-2 4.8-4.8 5.8C5.2 12.8 3.2 11 3.2 8V4L8 2.2z"/>',
  target: '<circle cx="8" cy="8" r="5.2"/><circle cx="8" cy="8" r="2.2"/><path d="M8 1.6v1.6M8 12.8v1.6M1.6 8h1.6M12.8 8h1.6"/>',
  dna: '<path d="M4.5 2.5c0 3.2 7 3.2 7 6.5s-7 3.2-7 4.5"/><path d="M11.5 2.5c0 3.2-7 3.2-7 6.5s7 3.2 7 4.5"/><path d="M5.4 5h5.2M5.4 11h5.2"/>',
  warn: '<path d="M8 2.4L14 13H2L8 2.4z"/><path d="M8 6.4v3.2"/><circle cx="8" cy="11.3" r="0.7" fill="currentColor" stroke="none"/>',
  lock: '<rect x="3.5" y="7.2" width="9" height="6.2" rx="1.2"/><path d="M5.5 7.2V5.4a2.5 2.5 0 0 1 5 0v1.8"/>',
  boss: '<path d="M2.5 11.5l1-6.2 2.8 2.4L8 3.8l1.7 3.9 2.8-2.4 1 6.2H2.5z"/><path d="M3 13.2h10"/>',
  rice: '<path d="M2.5 8.6h11c-.4 2.8-2.4 4.6-5.5 4.6s-5.1-1.8-5.5-4.6z"/><path d="M3.6 8.6c.4-2.5 2.1-4.1 4.4-4.1s4 1.6 4.4 4.1"/><path d="M6.2 6.8h.8M8.8 6.3h.8M7.5 7.6h.8"/>',
  token: '<circle cx="8" cy="8" r="5.4"/><path d="M8 5v6M6 6.8h4M6 9.2h4"/>',
  gem: '<path d="M5.2 2.8h5.6l2.7 3.4L8 13.4 2.5 6.2l2.7-3.4z"/><path d="M2.8 6.2h10.4"/>',
  close: '<path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/>',
  play: '<path d="M4.5 3.2l8.5 4.8-8.5 4.8V3.2z" fill="currentColor" stroke="none"/>',
  book: '<path d="M3 2.8h8.5a1.5 1.5 0 0 1 1.5 1.5v8.9H4.5A1.5 1.5 0 0 1 3 11.7V2.8z"/><path d="M5.5 5.8h5M5.5 8.2h3.5"/>',
  flame: '<path d="M8.4 2.2c.6 2.2-1.8 3.4-1.8 5.2 0 1 .7 1.7 1.6 1.7.9 0 1.6-.7 1.8-1.9 1.3 1.1 2 2.4 2 3.8a4 4 0 0 1-8 0c0-2.5 1.7-4.7 4.4-8.8z"/>',
  radar: '<circle cx="8" cy="8" r="5.4"/><circle cx="8" cy="8" r="2.2"/><path d="M8 8l3.8-3.8"/>',
  check: '<path d="M3.2 8.4l3.1 3.1 6.5-6.8"/>',
  reset: '<path d="M4 7.5A4.3 4.3 0 1 1 5.2 11"/><path d="M3.4 4.6v3.1h3.1"/>',
  spark: '<path d="M8 2l1.4 4.6L14 8l-4.6 1.4L8 14l-1.4-4.6L2 8l4.6-1.4L8 2z" fill="currentColor" stroke="none"/>',
  speed: '<path d="M2.5 6h7.5M4 8.5h9.5M2.5 11h6.5"/>',
  bug: '<rect x="5.2" y="5" width="5.6" height="7" rx="2.4"/><path d="M6.2 4.8L4.8 3M9.8 4.8L11.2 3M2.8 7.5h2.4M10.8 7.5h2.4M2.8 10.5h2.4M10.8 10.5h2.4"/>',
  ledger: '<rect x="3" y="2.2" width="10" height="11.6" rx="1.2"/><path d="M5.5 5.4h5M5.5 8h5M5.5 10.6h3"/>',
  ban: '<circle cx="8" cy="8" r="5.3"/><path d="M4.3 4.3l7.4 7.4"/>',
  stealth: '<path d="M2.5 8s2.2-3.5 5.5-3.5S13.5 8 13.5 8s-2.2 3.5-5.5 3.5S2.5 8 2.5 8z"/><path d="M3.2 3.2l9.6 9.6"/>',
  filter: '<path d="M2.8 3.5h10.4L9.4 8v4.2l-2.8 1.2V8L2.8 3.5z"/>',
  support: '<path d="M8 3.2v9.6M3.2 8h9.6"/>',
};

export function uiSvg(name: UiIconName, cls = ''): string {
  const extra = cls ? ` ${cls}` : '';
  return `<svg class="ui-ico${extra}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${PATHS[name]}</svg>`;
}

export function uiSvgEl(name: UiIconName, cls = ''): HTMLElement {
  const wrap = document.createElement('span');
  wrap.className = 'ui-ico-wrap';
  wrap.innerHTML = uiSvg(name, cls);
  return (wrap.firstElementChild as HTMLElement) || wrap;
}
