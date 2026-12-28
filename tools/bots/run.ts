/** Plays many games and prints how they went: npx vite-node tools/bots/run.ts -- maps levels skills seeds [only] */
import type { Level } from '../../src/sim/game.ts';
import { MAPS } from '../../src/sim/maps.ts';
import { playGame, type Skill } from './bot.ts';

const [maps = 'all', levels = 'easy,medium,hard', skills = 'careless,sensible,expert', seeds = '4', only, show] = process.argv.slice(2).filter((a) => a !== '--');
for (const m of maps === 'all' ? MAPS.map((q) => q.id) : maps.split(',')) for (const l of levels.split(',') as Level[]) for (const s of skills.split(',') as Skill[]) {
  const out = Array.from({ length: +seeds }, (_, i) => playGame(m, l, { skill: s, seed: i + 1, only: only && only !== '-' ? only.split('+') : undefined }).out);
  const won = out.filter((o) => o.won), n = (v: number[]) => (v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0);
  console.log(`${m.padEnd(11)}${l.padEnd(7)}${s.padEnd(9)} won ${won.length}/${out.length}  lives left ${String(n(won.map((o) => o.lives))).padStart(3)}  lowest ${out.filter((o) => o.won).map((o) => o.low).join(' ') || '-'}  lost at ${out.filter((o) => !o.won).map((o) => o.round).join(' ') || '-'}  ${n(out.map((o) => o.ms))} ms`);
  if (show) for (const o of out) console.log(`   ${o.towers}\n   cash ${o.cash}  ${o.trace.join(' ')}`);
}
