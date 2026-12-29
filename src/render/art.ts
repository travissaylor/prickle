import { DEFENDERS } from '../sim/defenders.ts';
import type { Batch, Tex } from './gl.ts';
import SHEETS from './sheets.json';

const FILES = import.meta.glob<string>('../art/*.webp', { eager: true, query: '?url', import: 'default' });
export const artUrl = (name: string): string => FILES[`../art/${name}.webp`];

export type SheetName = keyof typeof SHEETS;
export interface Sheet { img: HTMLImageElement; tex: Tex; w: number; h: number; cols: number; rows: number; span: number; base: number }
export const BOSSES: SheetName[] = ['marrow', 'melon', 'aubergine', 'moon'];
export type Art = Record<SheetName, Sheet>;

export async function loadArt(batch: Batch, progress: (part: number) => void): Promise<Art> {
  // The hero picture is for the title screen only, as a plain image.
  const names = (Object.keys(SHEETS) as SheetName[]).filter((n) => n !== 'hero'), out = {} as Art; let done = 0;
  const hero = new Image(); hero.src = artUrl('hero'); void hero.decode().catch(() => {});
  await Promise.all(names.map(async (n) => {
    const img = new Image(); img.src = artUrl(n);
    await img.decode();
    out[n] = { ...SHEETS[n], img, tex: batch.texture(img, img.width, img.height) };
    progress(++done / names.length);
  }));
  return out;
}
/** Which cell of a defender sheet shows this look, turn and pose. */
export function defenderCell(levels: readonly [number, number], turn: number, attack: boolean): number {
  const [a, b] = levels, look = a >= b ? a : 4 + b;
  return look * 6 + turn * 2 + (attack ? 1 : 0);
}
/** A picture of one cell as a canvas, for buttons and the field guide. */
export function cellCanvas(s: Sheet, cell: number, size: number, trim = 0): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = size; c.height = Math.round((size * s.h) / s.w);
  const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high';
  g.drawImage(s.img, (cell % s.cols) * s.w + trim * s.w, Math.floor(cell / s.cols) * s.h + trim * s.h, s.w * (1 - 2 * trim), s.h * (1 - 2 * trim), 0, 0, c.width, c.height);
  return c;
}
const cache = new Map<string, string>();
export function cellUrl(art: Art, name: SheetName, cell: number, trim = 0): string {
  const key = `${name}:${cell}:${trim}`; let u = cache.get(key);
  if (!u) { const s = art[name]; u = cellCanvas(s, cell, Math.round(s.w * (1 - 2 * trim)), trim).toDataURL(); cache.set(key, u); }
  return u;
}
export const portrait = (art: Art, kind: number, levels: readonly [number, number] = [0, 0]): string => cellUrl(art, DEFENDERS[kind].id as SheetName, defenderCell(levels, 0, false), 0.09);

/** Small effect shapes, painted once into one texture. */
export const FX = { snap: 0, shard: 1, puff: 2, spark: 3, flake: 4, leaf: 5, mist: 6, sprout: 7, chevron: 8, petal: 9, white: 10, bubble: 11, wind: 12, zzz: 13, plus: 14, eye: 15 } as const;
export const FX_CELL = 96, FX_COLS = 4;
export function paintFx(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = FX_CELL * FX_COLS; c.height = FX_CELL * 4;
  const g = c.getContext('2d')!, R = FX_CELL / 2;
  const cell = (i: number, fn: () => void) => { g.save(); g.translate((i % FX_COLS) * FX_CELL + R, Math.floor(i / FX_COLS) * FX_CELL + R); g.beginPath(); fn(); g.restore(); };
  const ink = '#2b1a28';
  const star = (n: number, r1: number, r2: number, wob = 0) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, r = (i % 2 ? r2 : r1) * (1 - wob * ((i * 7) % 5) * 0.06); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
  cell(FX.snap, () => { star(9, 44, 20, 1); g.fillStyle = '#fff'; g.fill(); });
  cell(FX.shard, () => { g.moveTo(-26, 8); g.quadraticCurveTo(-10, -26, 18, -16); g.quadraticCurveTo(34, -4, 22, 10); g.quadraticCurveTo(2, 0, -26, 8); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(60,30,50,.55)'; g.stroke(); });
  cell(FX.puff, () => { for (const [x, y, r] of [[0, 6, 24], [-18, 4, 17], [18, 6, 16], [-7, -12, 17], [11, -10, 15]]) { const q = g.createRadialGradient(x - 4, y - 6, 2, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(0.7, 'rgba(255,255,255,.92)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  cell(FX.spark, () => { star(4, 44, 8); g.fillStyle = '#fff'; g.fill(); });
  cell(FX.flake, () => { g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 36); g.moveTo(-10, 30); g.lineTo(0, 20); g.lineTo(10, 30); g.stroke(); } });
  cell(FX.leaf, () => { g.moveTo(-34, 4); g.quadraticCurveTo(0, -30, 36, 0); g.quadraticCurveTo(0, 26, -34, 4); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = 'rgba(40,60,30,.45)'; g.lineWidth = 4; g.stroke(); g.beginPath(); g.moveTo(-28, 4); g.lineTo(28, 0); g.stroke(); });
  cell(FX.mist, () => { for (const [x, y, r] of [[-20, 6, 22], [2, -4, 26], [22, 8, 20], [0, 14, 22]]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  cell(FX.sprout, () => { g.lineCap = 'round'; g.lineJoin = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(s * 8, -34, s * 40, -26); g.quadraticCurveTo(s * 34, 4, 0, 6); g.fillStyle = s < 0 ? '#59c23a' : '#8fe05a'; g.fill(); g.lineWidth = 7; g.strokeStyle = ink; g.stroke(); } g.beginPath(); g.moveTo(0, 6); g.lineTo(0, 34); g.lineWidth = 14; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#59c23a'; g.stroke(); });
  cell(FX.chevron, () => { g.moveTo(-14, -28); g.lineTo(16, 0); g.lineTo(-14, 28); g.lineWidth = 17; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#fff'; g.stroke(); });
  cell(FX.petal, () => { g.ellipse(0, 0, 32, 18, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); });
  cell(FX.white, () => { g.fillStyle = '#fff'; g.fillRect(-R, -R, FX_CELL, FX_CELL); });
  cell(FX.bubble, () => { g.arc(0, 0, 36, 0, 7); g.fillStyle = 'rgba(220,245,255,.35)'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.arc(-12, -14, 8, 0, 7); g.fillStyle = '#fff'; g.fill(); });
  cell(FX.wind, () => { g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round'; for (const [y, w, r] of [[-16, 24, 9], [4, 32, 10], [22, 18, 0]]) { g.beginPath(); g.moveTo(-36, y); g.lineTo(w - 12, y); if (r) g.arc(w - 12, y - r, r, Math.PI / 2, -Math.PI, true); g.stroke(); } });
  cell(FX.zzz, () => { g.fillStyle = '#fff'; g.arc(0, 0, 30, 0, 7); g.fill(); });
  cell(FX.plus, () => { g.fillStyle = '#fff'; g.roundRect(-9, -32, 18, 64, 6); g.roundRect(-32, -9, 64, 18, 6); g.fill(); });
  cell(FX.eye, () => { g.moveTo(-38, 0); g.quadraticCurveTo(0, -34, 38, 0); g.quadraticCurveTo(0, 34, -38, 0); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 7; g.strokeStyle = ink; g.stroke(); g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fillStyle = ink; g.fill(); });
  return c;
}
