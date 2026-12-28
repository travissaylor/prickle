import { Game, type Level, type Tower } from '../src/sim/game.ts';
import { byId, canStep } from '../src/sim/defenders.ts';
import { roundGroups, type Group } from '../src/sim/rounds.ts';

export const group = (kind: number, count: number, gap = 0.5, o: Partial<Group> = {}): Group => ({ kind, count, gap, at: 0, mist: false, sprout: false, ...o });
/** A garden with money to spare and a wave of its own. */
export function garden(wave?: Group[], map = 'kitchen', level: Level = 'medium', seed = 1): Game {
  const g = new Game(map, level, seed); g.cash = 1e7; g.loud = false; g.wave = wave ? () => wave : roundGroups; return g;
}
export function plant(g: Game, id: string, x: number, y: number, a = 0, b = 0): Tower {
  // The nearest legal spot, so a test need not know the garden to the pixel.
  let t: Tower | null = null; for (let r = 0; !t && r < 90; r += 3) for (let a = 0; !t && a < 12; a++) t = g.place(byId(id), x + Math.cos(a / 2) * r, y + Math.sin(a / 2) * r);
  if (!t) throw new Error(`No room for ${id} near ${x},${y}`);
  for (const [p, n] of [[0, a], [1, b]] as const) while (t.levels[p] < n && canStep(t.levels, p)) g.upgrade(t, p);
  return t;
}
export function play(g: Game, seconds = 400): Game { if (!g.running) g.startRound(); for (let i = 0; i < seconds * 30 && g.running; i++) g.step(); return g; }
/** An all-rounder garden on the first map. */
export function mixed(g: Game): Game {
  plant(g, 'hedgehog', 246, 178, 2, 3); plant(g, 'chestnut', 330, 182, 3, 2); plant(g, 'snowdrop', 262, 330, 2, 1); plant(g, 'beehive', 392, 312, 2, 2); plant(g, 'mole', 180, 330, 3, 0); plant(g, 'toadstool', 420, 140, 1, 2); plant(g, 'dandelion', 560, 330, 2, 1); plant(g, 'mantis', 420, 180, 0, 3); plant(g, 'beetle', 480, 400, 1, 2); plant(g, 'cactus', 116, 200, 3, 1); return g;
}
