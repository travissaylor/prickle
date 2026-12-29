type Kid = Node | string | null | undefined | false;
/** Builds an element. `on*` props become listeners, `html` sets markup we wrote ourselves, the rest are attributes. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'html') e.innerHTML = v as string;
    else if (k === 'class') e.className = v as string;
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of kids) if (c) e.append(c);
  return e;
}
export const num = (n: number): string => Math.floor(n).toLocaleString('en-US');
const svg = (d: string, extra = ''): string => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
const S = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
export const ICON = {
  play: svg('<path d="M7 4.6c0-1.3 1.4-2 2.5-1.4l11 7.1c1 .7 1 2.700 0 3.400l-11 7.100c-1.100.6-2.500-.1-2.500-1.400z" fill="currentColor"/>'),
  pause: svg('<rect x="5" y="4" width="5" height="16" rx="1.800" fill="currentColor"/><rect x="14" y="4" width="5" height="16" rx="1.800" fill="currentColor"/>'),
  auto: svg(`<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400" ${S}/><path d="M18.500 2.500v5h-5" ${S}/>`),
  close: svg(`<path d="M6 6l12 12M18 6L6 18" ${S} stroke-width="3.600"/>`),
  check: svg(`<path d="M5 12.500l5 5L19.500 7" ${S} stroke-width="4"/>`),
  back: svg(`<path d="M15 5l-7 7 7 7" ${S} stroke-width="3.600"/>`),
  aim: svg(`<circle cx="12" cy="12" r="6.500" ${S}/><path d="M12 2.500v4M12 17.500v4M2.500 12h4M17.500 12h4" ${S}/>`),
  drop: svg('<path d="M12 2.500c4 5 6.500 8.200 6.500 11.500a6.500 6.500 0 0 1-13 0c0-3.300 2.500-6.500 6.500-11.500z" fill="currentColor"/>'),
  book: svg(`<path d="M12 6c-2-1.600-5-2-8-1.500v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500v-13.500c-3-.5-6-.1-8 1.500zM12 6v13.500" ${S} stroke-width="2.600"/>`),
  gear: svg(`<circle cx="12" cy="12" r="3.400" ${S}/><path d="M12 2.800v3M12 18.200v3M2.800 12h3M18.200 12h3M5.500 5.500l2.100 2.100M16.400 16.400l2.100 2.100M18.500 5.500l-2.100 2.100M7.600 16.400l-2.100 2.100" ${S}/>`),
  home: svg(`<path d="M4 11.500l8-7 8 7M6.500 10v9.500h11v-9.500" ${S}/>`),
  eye: svg(`<path d="M2.500 12c2.500-4.300 6-6.500 9.500-6.500s7 2.200 9.500 6.500c-2.500 4.300-6 6.500-9.500 6.500s-7-2.200-9.500-6.500z" ${S} stroke-width="2.600"/><circle cx="12" cy="12" r="3" fill="currentColor"/>`),
};
/** Asks before doing something that cannot be undone: the first tap arms the button, a second one does it. */
export function twoStep(b: HTMLButtonElement, label: () => string, sure: () => string, go: () => void): void {
  let armed = 0; const set = (t: string) => { b.innerHTML = t; };
  const calm = () => { clearTimeout(armed); armed = 0; b.classList.remove('sure'); set(label()); };
  b.addEventListener('click', () => { if (armed) { calm(); go(); } else { b.classList.add('sure'); set(sure()); armed = window.setTimeout(calm, 2600); } });
  set(label());
}
