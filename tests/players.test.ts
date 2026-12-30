import { describe, expect, it } from 'vitest';
import type { Level } from '../src/sim/game.ts';
import { playGame, type BotOptions } from '../tools/bots/bot.ts';

const wins = (map: string, level: Level, n: number, o: Omit<BotOptions, 'seed'>) => Array.from({ length: n }, (_, i) => playGame(map, level, { ...o, seed: i + 1 }).out).filter((q) => q.won).length;

// A small version of tools/bots/run.ts. The full sweep is run by hand after changing any numbers.
describe('simulated players', () => {
  it('a careless beginner usually wins the first garden on easy', () => expect(wins('kitchen', 'easy', 10, { skill: 'careless', rounds: 0 })).toBeGreaterThanOrEqual(7), 60000);
  it('a careless player does not win on medium past the first stop', () => expect(wins('topiary', 'medium', 6, { skill: 'careless' })).toBeLessThanOrEqual(1), 60000);
  it('a sensible player usually wins on medium', () => { for (const map of ['kitchen', 'topiary', 'rockery']) expect(wins(map, 'medium', 5, { skill: 'sensible' }), map).toBeGreaterThanOrEqual(4); }, 60000);
  it('no single defender wins on medium by the third stop', () => { for (const id of ['hedgehog', 'cactus', 'chestnut', 'mantis', 'mole', 'beehive', 'dandelion', 'snowdrop', 'beetle']) for (const map of ['glasshouse', 'rockery']) expect(wins(map, 'medium', 1, { skill: 'sensible', only: [id, 'squirrel'] }), `${id} in ${map}`).toBe(0); expect(wins('rockery', 'medium', 2, { skill: 'sensible', only: ['pufferfish', 'squirrel'] })).toBe(0); }, 60000);
});
