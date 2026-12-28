import { describe, expect, it } from 'vitest';
import type { Level } from '../src/sim/game.ts';
import { MAPS } from '../src/sim/maps.ts';
import { playGame } from '../tools/bots/bot.ts';

describe('simulated players', () => {
  for (const m of MAPS) it(`finish a legal game on ${m.name} at every level`, () => {
    for (const l of ['easy', 'medium', 'hard'] as Level[]) for (const skill of ['careless', 'sensible'] as const) {
      const { game: g, out } = playGame(m.id, l, { skill, seed: 4 });
      expect(out.won ? g.lives > 0 && g.round === g.rules.win : g.lives === 0).toBe(true); expect(g.cash).toBeGreaterThanOrEqual(0); expect(Number.isInteger(g.cash)).toBe(true);
      for (const t of g.towers) { expect(Math.min(...t.levels)).toBeLessThanOrEqual(2); for (const p of g.map.paths) expect(p.nearest(t.x, t.y).gap).toBeGreaterThan(30); }
    }
  }, 60000);
});
