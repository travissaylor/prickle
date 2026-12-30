import { describe, expect, it } from 'vitest';
import { byId } from '../src/sim/defenders.ts';
import { Game, LEVELS, type Level } from '../src/sim/game.ts';
import { depthOf, trailId, trailRules } from '../src/sim/trail.ts';
import { playGame } from '../tools/bots/bot.ts';
import { spend } from '../tools/bots/spend.ts';
import { group, plant, play, stops } from './helpers.ts';

const LEVEL = ['easy', 'medium', 'hard'] as Level[];

describe('a game on the trail', () => {
  it('gets harder along the way, then levels off', () => {
    for (const l of LEVEL) { const r = (stop: number) => trailRules({ stop, side: 0 }, l, { ...LEVELS[l] }, {}), last = (stop: number) => depthOf(r(stop), r(stop).win); for (let s = 1; s < 60; s++) expect(last(s + 1)).toBeGreaterThanOrEqual(last(s)); expect(last(30)).toBeGreaterThan(last(1) + 10); expect(last(10000)).toBe(last(200)); }
    for (const at of stops(80)) { const [e, m, h] = LEVEL.map((l) => { const r = trailRules(at, l, LEVELS[l], {}); return depthOf(r, r.win); }); expect(e).toBeLessThan(m); expect(m).toBeLessThan(h); }
  });
  it('carries on exactly as saved, with the boons it began with', () => {
    const g = new Game(trailId(10, 1), 'medium', 5, { reach: 2, brisk: 3, points: 1, dew: 2 }); g.loud = false; g.cash = 1e6; for (const [id, x, y] of [['hedgehog', 200, 200], ['snowdrop', 350, 250], ['cactus', 480, 200]] as const) if (!g.closed(byId(id))) plant(g, id, x, y, 2, 2); for (let i = 0; i < 3; i++) play(g);
    const s = JSON.parse(JSON.stringify(g.save())), a = Game.load(s), b = Game.load(s); a.loud = b.loud = false; expect(a.save()).toEqual(s); expect(a.rules).toEqual(g.rules); expect(a.towers.map((t) => t.stats)).toEqual(g.towers.map((t) => t.stats)); play(a); play(b); expect(a.digest()).toBe(b.digest());
  });
  it('finishes a game saved in the six gardens before they joined the trail by the rules it began with', () => {
    const s = { ...new Game('kitchen', 'easy', 1).save(), v: 1 as const, round: 33 }; delete s.boons; const g = Game.load(s); g.loud = false; expect(g.rules).toBe(LEVELS.easy); expect(g.save().v).toBe(1); expect(Game.load(g.save()).rules).toBe(LEVELS.easy);
    g.lives = 1e6; for (let i = 0; i < 7; i++) { expect(g.over).toBeNull(); play(g); } expect(g.round).toBe(40); expect(g.over).toBe('won');
  });
  it('opens a game saved further along the trail back then unchanged', () => { const g = new Game('trail-4-0', 'medium', 1, { rind: 2 }), old = Game.load({ ...g.save(), v: 1 }); expect(old.rules).toEqual(g.rules); expect(old.wave(5)).toEqual(g.wave(5)); expect(old.save()).toEqual(g.save()); });
  it('is won at its own last round', () => { const g = new Game(trailId(1, 0), 'easy', 1); g.loud = false; g.wave = () => [group(0, 1)]; plant(g, 'hedgehog', 350, 230); g.round = g.rules.win - 1; g.lives = 5; play(g); expect(g.over).toBe('won'); });
  for (const [stop, level, skill] of [[1, 'easy', 'careless'], [4, 'easy', 'careless'], [8, 'medium', 'sensible'], [15, 'hard', 'sensible'], [43, 'medium', 'sensible']] as const) it(`simulated players finish stop ${stop} on ${level} by the rules`, () => {
    for (const side of [0, 1]) {
      const { game: g, out } = playGame(trailId(stop, side), level, { skill, seed: 4, boons: spend((stop - 1) * 2) });
      expect(out.won ? g.lives > 0 && g.round === g.rules.win : g.lives === 0).toBe(true); expect(Number.isInteger(g.cash) && g.cash >= 0).toBe(true); expect(g.towers.length).toBeLessThanOrEqual(g.rules.room);
      for (const t of g.towers) { expect(Math.max(...t.levels)).toBeLessThanOrEqual(g.rules.steps); expect(g.rules.away).not.toContain(t.kind); for (const p of g.map.paths) expect(p.nearest(t.x, t.y).gap).toBeGreaterThan(30); }
    }
  });
  it('a sensible player usually wins the early stops on medium', () => { let n = 0; for (const { stop, side } of stops(8)) if (playGame(trailId(stop, side), 'medium', { skill: 'sensible', seed: 2, boons: spend((stop - 1) * 2) }).out.won) n++; expect(n).toBeGreaterThanOrEqual(13); });
});
