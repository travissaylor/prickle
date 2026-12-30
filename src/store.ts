import { DEFENDERS } from './sim/defenders.ts';
import type { Level, Saved } from './sim/game.ts';
import { settle, type Haul } from './sim/trail.ts';

export interface Settings { music: number; sound: number; calm: boolean; fewer: boolean; confirm: boolean; auto: boolean }
export interface Progress extends Haul { best: Record<string, number>; rounds: number; pops: number; games: number; met: number[]; seen: string[]; taught: boolean }
interface Data { v: 1; settings: Settings; progress: Progress; run: Saved | null }
const KEY = 'prickle';
const fresh = (): Data => ({
  v: 1,
  settings: { music: 0.6, sound: 0.8, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, fewer: false, confirm: false, auto: false },
  progress: { medals: {}, best: {}, rounds: 0, pops: 0, games: 0, met: [], seen: [], taught: false, boons: {}, gift: 0, opened: 1 }, run: null,
});
function read(): Data {
  const base = fresh();
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Data | null;
    if (d?.v === 1 && d.progress.opened === undefined) Object.assign(d.progress, settle(d.progress.medals, d.progress.games));
    if (d?.v === 1) return { v: 1, settings: { ...base.settings, ...d.settings }, progress: { ...base.progress, ...d.progress }, run: d.run ?? null };
  } catch { /* unreadable or blocked storage starts afresh */ }
  return base;
}
export const data = read();
/** Private browsing can refuse to store. The game goes on without saving. */
export function store(): void { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* full or blocked */ } }
export function wipe(): void { Object.assign(data, fresh()); store(); }

export const won = (map: string, level: Level): boolean => !!data.progress.medals[map]?.[level];
export const defenderOpen = (kind: number): boolean => data.progress.rounds >= DEFENDERS[kind].unlock;
