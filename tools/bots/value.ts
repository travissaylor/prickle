/** Spends the same seeds on every defender and path, on top of one fixed garden, and prints how much more damage the garden deals. */
import { DEFENDERS, canStep } from '../../src/sim/defenders.ts';
import { DT, Game } from '../../src/sim/game.ts';
import { parseRound } from '../../src/sim/rounds.ts';
import { Bot } from './bot.ts';

const WAVES = { crowd: 'g220/.1 h200/.12 f260/.09', armour: 'N420/.09 M420/.09 h120/.2', deep: 'G300/.14 h300/.14', boss: '2x12/3 1x40/.8' };
const BASE: [string, number, number, number][] = [['hedgehog', 2, 2, 3], ['chestnut', 2, 2, 2], ['mantis', 2, 2, 1], ['toadstool', 0, 2, 1]];
let last = 0;
export function gain(budget: number, add: { kind: number; to: [number, number] } | null, wave: string): number {
  const g = new Game(add && DEFENDERS[add.kind].water ? 'lily' : 'kitchen', 'medium', 3), bot = new Bot(g, { skill: 'expert', seed: 1 }); g.loud = false; g.lives = 1e9; g.wave = () => parseRound(wave);
  const put = (kind: number, to: [number, number]) => { g.cash = 1e9; const n = g.towers.length; bot.put(kind); const t = g.towers[n]; if (!t) return 1e9; for (const p of [0, 1] as const) while (t.levels[p] < to[p] && canStep(t.levels, p)) g.upgrade(t, p); return t.spent; };
  for (const [id, a, b, n] of BASE) for (let i = 0; i < n; i++) put(DEFENDERS.findIndex((d) => d.id === id), [a, b]);
  if (add) for (let left = budget; ;) { const d = DEFENDERS[add.kind], cost = d.cost + d.paths.reduce((s, q, p) => s + q.slice(0, add.to[p]).reduce((v, u) => v + u.cost, 0), 0); if (cost > left * 1.7) break; left -= put(add.kind, add.to); if (left <= 0) break; }
  g.startRound(); for (let i = 0; i < 60 / DT && g.running; i++) { if (i % 30 === 0) bot.watch(); g.step(); }
  last = g.towers.slice(7).reduce((s, t) => s + t.spent, 0); return g.towers.reduce((s, t) => s + t.pops, 0);
}
if (process.argv[1]?.includes('vite-node')) {
  const [budget = '8000', only] = process.argv.slice(2).filter((a) => a !== '--'), names = Object.keys(WAVES), base = Object.values(WAVES).map((w) => gain(0, null, w));
  console.log('extra damage per 1,000 seeds, spending', budget, 'seeds'.padEnd(8), names.map((n) => n.padStart(8)).join(''), '  (garden alone', base.map((b) => b.toFixed(0)).join(' ') + ')');
  DEFENDERS.forEach((d, kind) => { if (d.id === 'squirrel' || (only && !only.split('+').includes(d.id))) return;
    for (const to of [[0, 0], [1, 0], [0, 1], [2, 0], [0, 2], [2, 2], [3, 0], [0, 3], [3, 2], [2, 3], [4, 2], [2, 4]] as [number, number][]) { const v = Object.values(WAVES).map((w, i) => ((gain(+budget, { kind, to }, w) - base[i]) / last) * 1000); console.log(`${d.id} ${to.join('/')}`.padEnd(40), v.map((q) => (last ? q.toFixed(0) : 'too dear').padStart(9)).join(''), ' sum', v.reduce((a, b) => a + b, 0).toFixed(0)); } });
}
