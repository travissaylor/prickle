/** Writes the build order of a won simulated game, for full-game.mjs to follow: npx vite-node tools/play/record.ts */
import { writeFileSync } from 'node:fs';
import { DEFENDERS } from '../../src/sim/defenders.ts';
import { Game } from '../../src/sim/game.ts';
import { Bot } from '../bots/bot.ts';

for (let seed = 1; ; seed++) {
  const g = new Game('kitchen', 'easy', seed), bot = new Bot(g, { skill: 'sensible', seed, rounds: 0 }), log: unknown[] = []; g.loud = false;
  const place = g.place.bind(g), upgrade = g.upgrade.bind(g);
  g.place = (k, x, y) => { const t = place(k, x, y); if (t) log.push({ round: g.round, place: DEFENDERS[k].id, x, y }); return t; };
  g.upgrade = (t, p) => { const ok = upgrade(t, p); if (ok) log.push({ round: g.round, upgrade: g.towers.indexOf(t), path: p }); return ok; };
  while (!g.over) { bot.shop(); g.startRound(); while (g.running) g.step(); }
  if (g.over === 'won' && g.lives > 150) { writeFileSync('tools/play/kitchen-easy.json', JSON.stringify(log).replaceAll('},', '},\n') + '\n'); console.log('seed', seed, 'lives', g.lives, log.length, 'steps'); break; }
}
