/** Walks the garden trail and prints how each stop went: npx vite-node tools/bots/trail.ts -- from to levels skills seeds [stars a stop] */
import type { Level } from '../../src/sim/game.ts';
import { trailGarden, trailId, twistsOf } from '../../src/sim/trail.ts';
import { playGame, type Skill } from './bot.ts';
import { spend } from './spend.ts';

const [from = '1', to = '10', levels = 'easy,medium,hard', skills = 'sensible', seeds = '3', each = '2.5'] = process.argv.slice(2).filter((a) => a !== '--');
for (const level of levels.split(',') as Level[]) for (const skill of skills.split(',') as Skill[]) {
  let won = 0, all = 0;
  for (let stop = +from; stop <= +to; stop++) for (const side of [0, 1]) {
    const id = trailId(stop, side), boons = spend((stop - 1) * +each), out = Array.from({ length: +seeds }, (_, i) => playGame(id, level, { skill, seed: i + 1, boons }).out), wins = out.filter((o) => o.won).length; won += wins; all += out.length;
    console.log(`${String(stop).padStart(3)}${'ab'[side]} ${trailGarden(id).name.padEnd(18)} ${twistsOf(stop, side).map((t) => t.id).join('+').padEnd(13)} ${level.padEnd(7)}${skill.padEnd(9)} won ${wins}/${out.length}  lives ${out.map((o) => o.lives).join(' ').padEnd(12)} lost at ${out.filter((o) => !o.won).map((o) => o.round).join(' ') || '-'}  ${Math.round(out.reduce((s, o) => s + o.ms, 0) / out.length)} ms`);
  }
  console.log(`${level} ${skill}: won ${won}/${all}`);
}
