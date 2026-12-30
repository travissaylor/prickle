import { describe, expect, it } from 'vitest';
import { KINDS, TOTAL } from '../src/sim/balloons.ts';
import { ABILITIES, DEFENDERS, canStep } from '../src/sim/defenders.ts';
import { LEVELS, statsFor, type Level } from '../src/sim/game.ts';
import { MAPS } from '../src/sim/maps.ts';
import { HINTS, ROUNDS, bossGrowth, parseRound, payRate, roundGroups } from '../src/sim/rounds.ts';
import { sound } from './helpers.ts';

describe('what is in the game', () => {
  it('has everything the brief asks for', () => {
    expect(KINDS.filter((k) => !k.boss && !k.resist && !k.tough && k.hp === 1).length).toBeGreaterThanOrEqual(7);
    expect(KINDS.filter((k) => k.boss).length).toBeGreaterThanOrEqual(3);
    expect(DEFENDERS.length).toBeGreaterThanOrEqual(10);
    expect(DEFENDERS.filter((d) => d.paths.flat().some((u) => { const s = d.base(); d.paths.forEach((p) => p.includes(u) && p.forEach((q) => q.apply(s))); return s.ability; })).length).toBeGreaterThanOrEqual(2);
    expect(new Set(DEFENDERS.flatMap((d) => [statsFor(d, [4, 0]).ability, statsFor(d, [0, 4]).ability]).filter(Boolean))).toEqual(new Set(Object.keys(ABILITIES)));
    for (const tier of [0, 1, 2]) expect(MAPS.filter((m) => m.tier === tier).length).toBeGreaterThan(0);
    expect(MAPS.some((m) => m.pools.length) && MAPS.some((m) => m.paths.length > 1) && MAPS.some((m) => m.things.some((t) => t.tall))).toBe(true);
    expect(ROUNDS.length).toBeGreaterThanOrEqual(LEVELS.hard.win); expect(LEVELS.hard.win).toBeGreaterThanOrEqual(60);
  });
  it('gives every plain layer its own speed', () => { const v = KINDS.slice(0, 8).map((k) => k.speed); expect(new Set(v).size).toBe(8); });
  it('never lets a balloon hold something bigger than itself', () => KINDS.forEach((k, i) => k.inside.forEach((c) => { expect(c).toBeLessThan(i); expect(TOTAL[c]).toBeLessThan(TOTAL[i]); })));
  it('names, keys and upgrades are all different', () => {
    const all = (v: string[]) => expect(new Set(v).size).toBe(v.length);
    all(KINDS.map((k) => k.name)); all(DEFENDERS.map((d) => d.name)); all(DEFENDERS.map((d) => d.key)); all(MAPS.map((m) => m.name));
    for (const d of DEFENDERS) { expect(d.paths.map((p) => p.length)).toEqual([4, 4]); all(d.paths.flat().map((u) => u.name)); for (const p of d.paths) for (let i = 1; i < 4; i++) expect(p[i].cost).toBeGreaterThan(p[i - 1].cost); }
  });
  it('every upgrade changes something', () => { for (const d of DEFENDERS) for (const p of [0, 1] as const) for (let i = 0; i < 4; i++) { const l: [number, number] = [0, 0]; l[p] = i; const a = JSON.stringify(statsFor(d, l)); l[p]++; expect(JSON.stringify(statsFor(d, l)), `${d.id} ${p}/${i}`).not.toBe(a); } });
  it('committing to one path closes the other', () => { expect(canStep([3, 2], 1)).toBe(false); expect(canStep([2, 2], 1)).toBe(true); expect(canStep([2, 3], 0)).toBe(false); expect(canStep([4, 1], 1)).toBe(true); expect(canStep([4, 0], 0)).toBe(false); });
});

describe('gardens', () => {
  for (const m of MAPS) it(`${m.name} has whole paths and room for every defender`, () => sound(m));
});

describe('rounds', () => {
  it('all parse, and grow harder over any ten rounds', () => {
    ROUNDS.forEach((r) => parseRound(r).forEach((g) => { expect(g.count).toBeGreaterThan(0); expect(g.gap).toBeGreaterThan(0); }));
    const load = ROUNDS.map((r, n) => parseRound(r).reduce((s, g) => s + g.count * TOTAL[g.kind], 0) * (n > 0 ? 1 : 1)), mean = (a: number) => load.slice(a, a + 10).reduce((s, v) => s + v, 0);
    for (let i = 0; i + 20 <= load.length; i += 10) expect(mean(i + 10)).toBeGreaterThan(mean(i) * 1.3);
  });
  it('go on for ever, the same way each time', () => { for (const n of [81, 95, 150, 400]) { const a = roundGroups(n); expect(a.length).toBeGreaterThan(0); expect(roundGroups(n)).toEqual(a); expect(a.reduce((s, g) => s + g.count, 0)).toBeLessThan(900); } expect(bossGrowth(120)).toBeGreaterThan(bossGrowth(80)); });
  it('pay less late on', () => { for (let n = 2; n < 100; n++) expect(payRate(n)).toBeLessThanOrEqual(payRate(n - 1)); });
  it('warns about each new thing in the round it arrives', () => {
    const first = (ok: (g: ReturnType<typeof parseRound>[0]) => boolean) => ROUNDS.findIndex((r) => parseRound(r).some(ok)) + 1;
    for (const n of [first((g) => g.sprout), first((g) => g.mist), ...[8, 9, 10, 11, 12, 13, 14, 15].map((k) => first((g) => g.kind === k))]) expect(HINTS[n], `round ${n}`).toBeTruthy();
  });
  it('every level can be reached', () => { for (const l of ['easy', 'medium', 'hard'] as Level[]) expect(LEVELS[l].win).toBeLessThanOrEqual(ROUNDS.length); });
});
