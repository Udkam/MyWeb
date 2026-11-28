export function esc(value: unknown): string {
  const map: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, (ch) => map[ch] ?? ch);
}

export function html(strings: TemplateStringsArray, ...values: unknown[]): string {
  return strings.reduce((out, str, i) => out + str + (i < values.length ? esc(values[i]) : ''), '');
}

export interface WindowBarOptions {
  icon: string;
  title: string;
  subtitle: string;
  meta?: string;
}

export function windowBar(opts: WindowBarOptions): string {
  return `<div class="os-window__bar">
      <span class="os-window__icon">${opts.icon}</span>
      <div class="os-window__heading"><b>${esc(opts.title)}</b><small>${esc(opts.subtitle)}</small></div>
      ${opts.meta ? `<div class="os-window__meta">${opts.meta}</div>` : ''}
    </div>`;
}

export interface WindowShellOptions extends WindowBarOptions {
  body: string;
  bodyClass?: string;
}

export function windowShell(opts: WindowShellOptions): string {
  const bodyClass = opts.bodyClass ? ` ${opts.bodyClass}` : '';
  return `<div class="os-window">${windowBar(opts)}<div class="os-window__body${bodyClass}">${opts.body}</div></div>`;
}

export interface ChipOptions {
  value?: string | number;
  cls?: string;
  title?: string;
}

export function chip(label: string, opts: ChipOptions = {}): string {
  const value = opts.value !== undefined ? ` <b>${esc(opts.value)}</b>` : '';
  const cls = opts.cls ? ` ${opts.cls}` : '';
  const title = opts.title ? ` title="${esc(opts.title)}"` : '';
  return `<span class="meta-chip${cls}"${title}>${esc(label)}${value}</span>`;
}

export interface BtnOptions {
  cls?: string;
  attrs?: string;
}

export function btn(label: string, opts: BtnOptions = {}): string {
  const cls = opts.cls ? ` ${opts.cls}` : '';
  const attrs = opts.attrs ? ` ${opts.attrs}` : '';
  return `<button class="btn${cls}"${attrs}>${esc(label)}</button>`;
}
