import { H, ROAD, W, type GardenMap, type Theme } from '../sim/maps.ts';
import { Rng } from '../sim/rng.ts';
import type { Sheet } from './art.ts';

interface Look { grass: [string, string, string]; blade: string[]; lip: string; edge: string; road: [string, string]; pebble: string[]; stone: string; water: [string, string, string]; bank: string; shade: string; glow: string; edgeProps: number[]; stripes: number; petals: string[]; dots: number }
const LOOKS: Record<Theme, Look> = {
  spring: { grass: ['#8fd14f', '#7bc043', '#a2dc5e'], blade: ['#5fa832', '#b8ec72', '#6fb83c'], lip: '#4c8a2c', edge: '#c08d53', road: ['#eac98f', '#dcb274'], pebble: ['#fbe7bf', '#b98a52', '#cfa56a'], stone: '#f4ead2', water: ['#57c4ee', '#2f93d4', '#a5ecff'], bank: '#e3c98e', shade: 'rgba(38,78,32,.34)', glow: 'rgba(255,248,190,.34)', edgeProps: [0, 1, 6, 0, 3], stripes: 0.1, petals: ['#fff', '#ffd84a', '#ff9dbd'], dots: 70 },
  pond: { grass: ['#7ecb62', '#68b955', '#95d973'], blade: ['#4d9e46', '#aee88a', '#5cad4c'], lip: '#3d7f3a', edge: '#b7a06a', road: ['#f1dda6', '#e2c583'], pebble: ['#fff3cf', '#bda26a', '#d6bc82'], stone: '#e8e4d8', water: ['#4cc0e6', '#2280c4', '#a8f0ff'], bank: '#eed9a0', shade: 'rgba(24,72,60,.34)', glow: 'rgba(225,255,240,.34)', edgeProps: [0, 6, 17, 0, 6], stripes: 0, petals: ['#fff', '#ffc3dc', '#c9b4ff'], dots: 60 },
  formal: { grass: ['#79c64a', '#6ab840', '#8ad257'], blade: ['#4f9e30', '#a4e46c', '#5cab38'], lip: '#3f7f2a', edge: '#b9b3a4', road: ['#f3eee0', '#dfd7c3'], pebble: ['#ffffff', '#bfb6a2', '#d3cbb8'], stone: '#ece6d6', water: ['#57c4ee', '#2f93d4', '#a5ecff'], bank: '#e8e2d0', shade: 'rgba(30,72,30,.34)', glow: 'rgba(255,250,215,.3)', edgeProps: [8, 6, 8, 16], stripes: 0.16, petals: ['#ff7b9c', '#fff', '#ffd84a'], dots: 40 },
  autumn: { grass: ['#cdbb4e', '#bba53f', '#dccb66'], blade: ['#94862c', '#efdf80', '#a5913a'], lip: '#80682a', edge: '#94613a', road: ['#d6a268', '#c08650'], pebble: ['#f0c896', '#8c5c36', '#aa7747'], stone: '#e8cfa4', water: ['#5ab4d4', '#2f7fae', '#b8ecf6'], bank: '#cda66c', shade: 'rgba(96,54,20,.34)', glow: 'rgba(255,220,140,.38)', edgeProps: [2, 2, 14, 1, 2], stripes: 0.05, petals: ['#f0772a', '#ffb13a', '#d94f2a', '#f3d14c'], dots: 170 },
  winter: { grass: ['#e6f1fa', '#d5e5f3', '#f4faff'], blade: ['#b9d0e6', '#ffffff', '#c6d9ea'], lip: '#9db9d6', edge: '#8fa3bd', road: ['#c3cfe0', '#adbdd3'], pebble: ['#eef5fc', '#8b9db8', '#a2b2ca'], stone: '#ffffff', water: ['#a9e4f8', '#6fbfe6', '#f0fcff'], bank: '#f4faff', shade: 'rgba(52,84,136,.28)', glow: 'rgba(255,255,255,.4)', edgeProps: [5, 5, 7, 10, 5], stripes: 0, petals: ['#fff', '#d8ecff'], dots: 90 },
  night: { grass: ['#3f5f8c', '#36537f', '#4b6e9b'], blade: ['#2a4470', '#6d95bf', '#335282'], lip: '#22365c', edge: '#4a4468', road: ['#8d86ae', '#766f99'], pebble: ['#b9b2d8', '#575078', '#6d668f'], stone: '#a9a4c8', water: ['#4b8fd0', '#2a5aa0', '#b0e0ff'], bank: '#7c78a4', shade: 'rgba(12,16,48,.45)', glow: 'rgba(170,200,255,.22)', edgeProps: [4, 11, 24, 4, 11], stripes: 0, petals: ['#c9b4ff', '#9fe8ff', '#fff'], dots: 50 },
  lavender: { grass: ['#b7a2dc', '#a58ecf', '#c8b5e8'], blade: ['#7f63b8', '#e4d6f8', '#6f9a5c'], lip: '#69529a', edge: '#b3946a', road: ['#f3e0b8', '#e0c794'], pebble: ['#fff4d8', '#b8996c', '#d2b688'], stone: '#f1e8f7', water: ['#5fc0ee', '#3a8ed6', '#b4ecff'], bank: '#ecdcb4', shade: 'rgba(50,32,92,.34)', glow: 'rgba(255,240,255,.34)', edgeProps: [3, 6, 3, 0, 6], stripes: 0.14, petals: ['#8a5fd0', '#fff', '#ff9fd0', '#6f49b8'], dots: 190 },
  shore: { grass: ['#eedba2', '#e2cb8b', '#f7e9bd'], blade: ['#bba561', '#fff5d2', '#93ad5e'], lip: '#b4975a', edge: '#7d5f42', road: ['#bd9468', '#a87f55'], pebble: ['#ead2ae', '#7f5f40', '#97744e'], stone: '#fff6e2', water: ['#4fd4d8', '#22a2bb', '#c6fff7'], bank: '#fff3cc', shade: 'rgba(104,74,30,.3)', glow: 'rgba(255,250,215,.36)', edgeProps: [9, 17, 10, 6, 17], stripes: 0, petals: ['#ffcfc2', '#fff', '#ffb39a'], dots: 80 },
  dusk: { grass: ['#c4776c', '#b1645e', '#d58c7d'], blade: ['#8a4351', '#f0b398', '#9f4f59'], lip: '#74374a', edge: '#65474f', road: ['#f2cba0', '#dfae82'], pebble: ['#ffe5c4', '#9a6c56', '#bd8a6c'], stone: '#f6d9c4', water: ['#7f8ade', '#5259b2', '#dcd8ff'], bank: '#e7b98f', shade: 'rgba(66,20,44,.38)', glow: 'rgba(255,205,125,.46)', edgeProps: [2, 11, 2, 9, 4], stripes: 0, petals: ['#ffb13a', '#ff7d3a', '#ffe08a'], dots: 110 },
};
export const grassOf = (t: Theme): string => LOOKS[t].grass[0];
export const isDark = (t: Theme): boolean => t === 'night';

let grain: HTMLCanvasElement | null = null;
/** A tile of soft, cloudy noise, used to break up every flat colour. */
function noiseTile(): HTMLCanvasElement {
  if (grain) return grain;
  const N = 256, rng = new Rng(11), out = new Float32Array(N * N);
  for (const [cells, amp] of [[4, 0.34], [8, 0.26], [24, 0.2], [64, 0.2]]) {
    const v = Float32Array.from({ length: cells * cells }, () => rng.next()), s = cells / N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fx = x * s, fy = y * s, ix = fx | 0, iy = fy | 0; let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = v[iy * cells + ix], b = v[iy * cells + ((ix + 1) % cells)], c = v[((iy + 1) % cells) * cells + ix], d = v[((iy + 1) % cells) * cells + ((ix + 1) % cells)];
      out[y * N + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty);
    }
  }
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!, im = g.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const v = (out[i] - 0.5) * 2.6, l = v > 0 ? 255 : 0; im.data[i * 4] = im.data[i * 4 + 1] = l; im.data[i * 4 + 2] = v > 0 ? 220 : 40; im.data[i * 4 + 3] = Math.min(255, Math.abs(v) * 150); }
  g.putImageData(im, 0, 0);
  return (grain = c);
}

export interface GroundView { w: number; h: number; scale: number; ox: number; oy: number; upright: boolean }
/** Paints the whole garden behind the action, edge to edge, for one screen size and orientation. */
export function paintGround(map: GardenMap, props: Sheet, v: GroundView): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = Math.ceil(v.w); c.height = Math.ceil(v.h);
  const g = c.getContext('2d')!, L = LOOKS[map.theme], rng = new Rng(map.id.length * 977 + 5);
  const at = (x: number, y: number): [number, number] => (v.upright ? [y, x] : [x, y]);
  const [mw, mh] = at(W, H), x0 = -v.ox / v.scale, y0 = -v.oy / v.scale, x1 = x0 + v.w / v.scale, y1 = y0 + v.h / v.scale;
  g.setTransform(v.scale, 0, 0, v.scale, v.ox, v.oy); g.lineJoin = g.lineCap = 'round'; g.imageSmoothingQuality = 'high';
  const tile = noiseTile(), pat = (size: number) => { const p = g.createPattern(tile, 'repeat')!; p.setTransform(new DOMMatrix().scale(size / 256)); return p; };
  const all = () => g.fillRect(x0, y0, x1 - x0, y1 - y0);

  // Lawn: base, mown stripes, clouds of light and dark, then blades.
  g.fillStyle = L.grass[0]; all();
  if (L.stripes) { g.save(); g.globalAlpha = L.stripes * 2.4; g.fillStyle = L.grass[1]; g.translate(mw / 2, mh / 2); g.rotate(-0.5); for (let i = -30; i < 30; i += 2) g.fillRect(i * 34, -900, 34, 1800); g.restore(); }
  for (const [size, a] of [[420, 0.34], [150, 0.2], [60, 0.16]]) { g.globalAlpha = a; g.fillStyle = pat(size); all(); }
  g.globalAlpha = 1;
  const roads = map.paths.map((p) => { const q = new Path2D(); for (let i = 0; i < p.xs.length; i += 3) q.lineTo(...at(p.xs[i], p.ys[i])); q.lineTo(...at(p.xs.at(-1)!, p.ys.at(-1)!)); return q; });
  const gapTo = (x: number, y: number) => { const [a, b] = at(x, y); let m = 1e9; for (const p of map.paths) for (let i = 0; i < p.xs.length; i += 6) m = Math.min(m, (p.xs[i] - a) ** 2 + (p.ys[i] - b) ** 2); return Math.sqrt(m); };
  const wet = (x: number, y: number, m: number) => { const [a, b] = at(x, y); return map.pools.some((p) => ((a - p.x) / (p.rx + m)) ** 2 + ((b - p.y) / (p.ry + m)) ** 2 < 1); };
  const blades = Math.round(((x1 - x0) * (y1 - y0)) / 190);
  g.lineWidth = 1.5;
  for (let i = 0; i < blades; i++) {
    const x = rng.range(x0, x1), y = rng.range(y0, y1), s = rng.range(2.5, 5.5);
    g.strokeStyle = L.blade[i % 3]; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(x - s * 0.6, y - s); g.quadraticCurveTo(x, y - s * 0.2, x, y); g.quadraticCurveTo(x, y - s * 0.3, x + s * 0.7, y - s * 0.9); g.stroke();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < L.dots; i++) {
    const x = rng.range(x0, x1), y = rng.range(y0, y1); if (wet(x, y, 8) || gapTo(x, y) < 27) continue;
    const col = L.petals[i % L.petals.length], s = rng.range(1.3, 2.3);
    if (map.theme === 'autumn') { g.save(); g.translate(x, y); g.rotate(rng.range(0, 6)); g.fillStyle = 'rgba(80,40,10,.25)'; g.beginPath(); g.ellipse(1, 1.6, s * 2.3, s * 1.2, 0, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, s * 2.3, s * 1.2, 0, 0, 7); g.fill(); g.restore(); continue; }
    g.fillStyle = 'rgba(20,40,20,.2)'; g.beginPath(); g.ellipse(x, y + s * 1.7, s * 2.2, s, 0, 0, 7); g.fill();
    g.fillStyle = col; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * s * 1.2, y + Math.sin(k * 1.257) * s * 1.2, s, 0, 7); g.fill(); }
    g.fillStyle = '#ffc62e'; g.beginPath(); g.arc(x, y, s * 0.8, 0, 7); g.fill();
  }

  // Ponds, sunk into the lawn.
  for (const p of map.pools) {
    const [px, py] = at(p.x, p.y), [rx, ry] = at(p.rx, p.ry), blob = (m: number, dy = 0) => { const q = new Path2D(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, w = 1 + 0.028 * Math.sin(a * 3 + p.x) + 0.02 * Math.sin(a * 5 + p.y); q.lineTo(px + Math.cos(a) * (rx * w + m), py + dy + Math.sin(a) * (ry * w + m)); } q.closePath(); return q; };
    g.fillStyle = L.lip; g.fill(blob(13, 1)); g.fillStyle = L.bank; g.fill(blob(10)); g.save(); g.clip(blob(10)); g.globalAlpha = 0.5; g.fillStyle = pat(70); g.fillRect(px - rx - 20, py - ry - 20, rx * 2 + 40, ry * 2 + 40); g.restore();
    g.fillStyle = 'rgba(20,50,80,.5)'; g.fill(blob(1.5, -1));
    const water = g.createLinearGradient(px, py - ry, px, py + ry); water.addColorStop(0, L.water[1]); water.addColorStop(0.55, L.water[0]); water.addColorStop(1, L.water[0]);
    g.fillStyle = water; g.fill(blob(-1, 2)); g.save(); g.clip(blob(-1, 2)); g.globalAlpha = 0.4; g.fillStyle = pat(230); g.fillRect(px - rx, py - ry, rx * 2, ry * 2); g.globalAlpha = 1;
    g.strokeStyle = 'rgba(16,60,110,.3)'; g.lineWidth = 9; g.stroke(blob(0, 0)); g.strokeStyle = L.water[2]; g.lineWidth = 2.2;
    for (let i = 0; i < (rx * ry) / 260; i++) { const a = rng.range(0, 6.28), r = Math.sqrt(rng.next()) * 0.86, x = px + Math.cos(a) * rx * r, y = py + Math.sin(a) * ry * r, l = rng.range(5, 13); g.globalAlpha = rng.range(0.35, 0.9); g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x, y - 3.4, x + l, y); g.stroke(); }
    g.restore();
  }

  // The path: a cut edge, a border, then packed earth with wear and pebbles.
  const line = (w: number, col: string, a = 1, dy = 0) => { g.save(); g.translate(0, dy); g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; for (const r of roads) g.stroke(r); g.restore(); };
  line(ROAD * 2 + 15, L.shade, 0.55, 2); line(ROAD * 2 + 9, L.lip); line(ROAD * 2 + 5, L.edge); line(ROAD * 2 + 2, L.road[1]); line(ROAD * 2 - 6, L.road[0], 0.55, 1); line(ROAD * 2 - 15, L.road[0], 0.75, 1);
  // Texture is filled on its own canvas and cut to the road, because Safari ignores the opacity of a line drawn with a pattern.
  const dirt = document.createElement('canvas'); dirt.width = g.canvas.width; dirt.height = g.canvas.height; const e = dirt.getContext('2d')!; e.setTransform(v.scale, 0, 0, v.scale, v.ox, v.oy);
  for (const [size, a] of [[130, 0.42], [38, 0.3]]) { e.globalAlpha = a; e.fillStyle = pat(size); e.fillRect(x0, y0, x1 - x0, y1 - y0); }
  e.globalAlpha = 1; e.globalCompositeOperation = 'destination-in'; e.lineWidth = ROAD * 2; e.lineJoin = e.lineCap = 'round'; const both = new Path2D(); for (const r of roads) both.addPath(r); e.stroke(both);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(dirt, 0, 0); g.restore(); dirt.width = dirt.height = 0;
  g.save(); g.globalAlpha = 0.28; g.strokeStyle = L.edge; g.lineWidth = 2; g.setLineDash([14, 22, 5, 30]); for (const p of map.paths) for (const off of [-7.5, 7]) { g.beginPath(); for (let i = 3; i < p.xs.length - 3; i += 4) { const dx = p.xs[i + 3] - p.xs[i - 3], dy = p.ys[i + 3] - p.ys[i - 3], l = Math.hypot(dx, dy) || 1; g.lineTo(...at(p.xs[i] - (dy / l) * off, p.ys[i] + (dx / l) * off)); } g.stroke(); } g.restore();
  for (const p of map.paths) for (let d = 0; d < p.length; d += 7) {
    const a = rng.range(0, 6.28), r = Math.sqrt(rng.next()) * (ROAD - 3), [x, y] = at(p.x(d) + Math.cos(a) * r, p.y(d) + Math.sin(a) * r), s = rng.range(0.9, 2.5);
    g.fillStyle = 'rgba(60,40,30,.28)'; g.beginPath(); g.ellipse(x + 0.4, y + s * 0.6, s * 1.25, s, 0, 0, 7); g.fill(); g.fillStyle = L.pebble[(d / 7) % 3 | 0]; g.beginPath(); g.ellipse(x, y, s * 1.2, s * 0.85, a, 0, 7); g.fill();
  }
  if (map.theme === 'formal' || map.theme === 'night') for (const p of map.paths) for (const s of [-1, 1]) for (let d = 0; d < p.length; d += 13) {
    const i = Math.max(1, Math.min(p.xs.length - 2, d >> 1)), dx = p.xs[i + 1] - p.xs[i - 1], dy = p.ys[i + 1] - p.ys[i - 1], l = Math.hypot(dx, dy) || 1, wx = p.xs[i] - (dy / l) * (ROAD + 2) * s, wy = p.ys[i] + (dx / l) * (ROAD + 2) * s;
    if (map.paths.some((q) => q.nearest(wx, wy).gap < ROAD - 1)) continue;
    const [x, y] = at(wx, wy); g.fillStyle = 'rgba(30,40,40,.35)'; g.beginPath(); g.ellipse(x, y + 2, 6.2, 4.6, 0, 0, 7); g.fill(); g.fillStyle = L.stone; g.beginPath(); g.ellipse(x, y, 5.6, 4, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(x - 1, y - 1.2, 3, 1.5, 0, 0, 7); g.fill();
  }
  // Tufts leaning over the edge hide the hard line.
  else for (const p of map.paths) for (const s of [-1, 1]) for (let d = 6; d < p.length - 6; d += 8) {
    if (rng.next() < 0.35) continue;
    const i = d >> 1, dx = p.xs[Math.min(i + 1, p.xs.length - 1)] - p.xs[i - 1], dy = p.ys[Math.min(i + 1, p.ys.length - 1)] - p.ys[i - 1], l = Math.hypot(dx, dy) || 1, o = ROAD + rng.range(1, 6), wx = p.xs[i] - (dy / l) * o * s, wy = p.ys[i] + (dx / l) * o * s;
    if (map.paths.some((q) => q.nearest(wx, wy).gap < ROAD - 1)) continue;
    const [x, y] = at(wx, wy), h = rng.range(4, 8); g.strokeStyle = L.blade[rng.int(3)]; g.lineWidth = 2; g.beginPath(); for (const k of [-1, 0, 1]) { g.moveTo(x + k, y + 2); g.quadraticCurveTo(x + k * 2, y - h * 0.5, x + k * h * 0.6, y - h); } g.stroke();
  }

  // Everything that stands up, back to front.
  type Stand = { p: number; x: number; y: number; s: number }; const stand: Stand[] = map.things.map((t) => { const [x, y] = at(t.x, t.y); return { p: t.p, x, y, s: t.s }; });
  const placed: [number, number][] = [];
  for (let i = 0; i < 900 && placed.length < 90; i++) {
    const x = rng.range(x0 - 20, x1 + 20), y = rng.range(y0 - 10, y1 + 60); if (x > -14 && x < mw + 14 && y > -8 && y < mh + 26) continue;
    if (gapTo(x, y) < 44 || placed.some(([a, b]) => Math.hypot(a - x, b - y) < 38)) continue;
    placed.push([x, y]); stand.push({ p: L.edgeProps[rng.int(L.edgeProps.length)], x, y, s: rng.range(0.8, 1.15) });
  }
  stand.sort((a, b) => a.y - b.y);
  for (const t of stand) {
    const flat = t.p === 18, size = 66 * t.s;
    if (!flat) { g.save(); g.translate(t.x + 5 * t.s, t.y + 2); g.scale(1, 0.5); const q = g.createRadialGradient(0, 0, 2, 0, 0, 27 * t.s); q.addColorStop(0, L.shade.replace(/[\d.]+\)$/, '.6)')); q.addColorStop(0.6, L.shade); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(-40 * t.s, -40 * t.s, 80 * t.s, 80 * t.s); g.restore(); }
    g.drawImage(props.img, (t.p % props.cols) * props.w, Math.floor(t.p / props.cols) * props.h, props.w, props.h, t.x - size / 2, t.y - size / 2 - (props.base / props.span) * size, size, size);
  }

  // Light from the top left, and darker corners.
  g.setTransform(1, 0, 0, 1, 0, 0);
  const sun = g.createRadialGradient(v.w * 0.2, v.h * 0.05, 0, v.w * 0.2, v.h * 0.05, Math.hypot(v.w, v.h) * 0.8); sun.addColorStop(0, L.glow); sun.addColorStop(1, 'rgba(255,255,255,0)'); g.globalCompositeOperation = 'soft-light'; g.fillStyle = sun; g.fillRect(0, 0, v.w, v.h); g.fillRect(0, 0, v.w, v.h);
  g.globalCompositeOperation = 'source-over'; const vg = g.createRadialGradient(v.w / 2, v.h / 2, Math.min(v.w, v.h) * 0.5, v.w / 2, v.h / 2, Math.hypot(v.w, v.h) * 0.56); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, L.shade); g.fillStyle = vg; g.fillRect(0, 0, v.w, v.h);
  return c;
}
