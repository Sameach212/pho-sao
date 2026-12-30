import { ITEMS, itemEmoji, itemName } from '../game/data';

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

export function btn(label: string, cls: string, onClick: (e: MouseEvent) => void): HTMLButtonElement {
  const b = h('button', `btn ${cls}`.trim());
  b.type = 'button';
  b.innerHTML = label;
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick(e);
  });
  return b;
}

export function card(...children: (HTMLElement | string | null | undefined)[]): HTMLDivElement {
  const c = h('div', 'card');
  for (const ch of children) {
    if (ch === null || ch === undefined) continue;
    c.append(typeof ch === 'string' ? document.createTextNode(ch) : ch);
  }
  return c;
}

export function row(cls: string, ...children: (HTMLElement | string | null | undefined)[]): HTMLDivElement {
  const r = h('div', `row ${cls}`.trim());
  for (const ch of children) {
    if (ch === null || ch === undefined) continue;
    r.append(typeof ch === 'string' ? document.createTextNode(ch) : ch);
  }
  return r;
}

export function bar(value: number, max: number, color = ''): HTMLDivElement {
  const b = h('div', `bar ${color}`.trim());
  const i = h('i');
  i.style.width = `${Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100))}%`;
  b.append(i);
  return b;
}

export function itemTag(id: string): string {
  return `${itemEmoji(id)} ${itemName(id)}`;
}

export function pill(text: string, cls = ''): HTMLSpanElement {
  return h('span', `pill ${cls}`.trim(), text);
}

export function fmtDuration(ms: number): string {
  if (ms <= 0) return 'xong';
  const m = Math.ceil(ms / 60_000);
  if (m < 60) return `${m} phút`;
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  if (hh >= 24) {
    const d = Math.floor(hh / 24);
    return `${d} ngày ${hh % 24} giờ`;
  }
  return mm > 0 ? `${hh} giờ ${mm} phút` : `${hh} giờ`;
}

export function sellableIds(): string[] {
  return Object.keys(ITEMS).filter((id) => ITEMS[id].sell > 0 && ITEMS[id].cat !== 'hat');
}

export function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
