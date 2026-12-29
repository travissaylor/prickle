/** Measures what each defender does at every upgrade step, against five kinds of crowd. */
import { DEFENDERS, canStep } from '../../src/sim/defenders.ts';
import { DT, Game } from '../../src/sim/game.ts';
import { parseRound } from '../../src/sim/rounds.ts';

/** Plain crowds, nutshells, mossy, deep layers with Gourds, and airships. */
export const WAVES = ['c260/.15 e160/.25 f80/.5', 'N300/.12', 'M300/.12', 'h300/.12 G100/.35', '2x9/4 1x12/3'].map(parseRound);
export const KINDS_OF_WORK = WAVES.length;
export type Power = Record<string, number[]>;
export const keyOf = (kind: number, levels: readonly [number, number]): string => `${DEFENDERS[kind].id}${levels[0]}${levels[1]}`;
/** Every legal pair of upgrade levels. */
export const STEPS: [number, number][] = [];
for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) if (a <= 2 || b <= 2) STEPS.push([a, b]);

/** Damage a second dealt by one defender standing in the same good spot. */
export function measure(kind: number, levels: [number, number], work: number, seconds = 40): number {
  const d = DEFENDERS[kind], g = new Game(d.water ? 'lily' : 'kitchen', 'medium', 5); g.loud = false; g.wave = () => WAVES[work];
  g.cash = 1e9; g.lives = 1e9;
  const t = (d.water ? g.place(kind, 336, 200) : g.place(kind, 246, 178))!;
  for (const p of [0, 1] as const) while (t.levels[p] < levels[p] && canStep(t.levels, p)) g.upgrade(t, p);
  for (const b of WAVES[work]) if (b.mist) t.own.keen = true;
  if (work === 4) t.aim = 'strong';
  g.startRound(); const n = seconds / DT; for (let i = 0; i < n; i++) g.step();
  return t.pops / seconds;
}
export function table(seconds = 40): Power {
  const out: Power = {};
  DEFENDERS.forEach((d, kind) => { for (const l of STEPS) out[keyOf(kind, l)] = WAVES.map((_, w) => (d.base().attacks.length || l[1] > 2 ? Math.round(measure(kind, l, w, seconds) * 10) / 10 : 0)); });
  return out;
}
