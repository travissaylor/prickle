import { describe, expect, it } from 'vitest';
import { KINDS, TOTAL } from '../src/sim/balloons.ts';
import { DEFENDERS, byId } from '../src/sim/defenders.ts';
import { Game, LEVELS, type Level } from '../src/sim/game.ts';
import { H, W } from '../src/sim/maps.ts';
import { roundGroups } from '../src/sim/rounds.ts';
import { BOONS, HOME, TWISTS, depthOf, isBig, reached, settle, starsAt, starsFor, starsLeft, stopOf, trailId, trailRules, twistsOf, type Boons, type Haul, type TwistId } from '../src/sim/trail.ts';
import { spend } from '../tools/bots/spend.ts';
import { plant, stops } from './helpers.ts';

const LEVEL = ['easy', 'medium', 'hard'] as Level[];
/** A garden on the trail with this twist, on its own if there is one. */
const having = (id: TwistId) => { const at = stops(60).filter((s) => twistsOf(s.stop, s.side).some((t) => t.id === id)).sort((a, b) => twistsOf(a.stop, a.side).length - twistsOf(b.stop, b.side).length)[0]; return trailId(at.stop, at.side); };
const every: Boons = Object.fromEntries(BOONS.map((b) => [b.id, b.costs.length]));

describe('twists', () => {
  it('do not come back within three stops, and all turn up', () => {
    const seen = new Set<string>();
    for (let stop = 1; stop <= HOME; stop++) for (const side of [0, 1]) expect(twistsOf(stop, side)).toEqual([]);
    for (let n = 1; n <= 90; n++) {
      const stop = n + HOME, here = [0, 1].flatMap((side) => twistsOf(stop, side)); expect(here.length).toBe(isBig(stop) || n > 15 ? 4 : 2); here.forEach((t) => { expect(t.from).toBeLessThanOrEqual(n); seen.add(t.id); });
      if (n % 3 === 1) { const deal = [0, 1, 2].flatMap((n) => [0, 1].flatMap((side) => twistsOf(stop + n, side).map((t) => t.id))); expect(new Set(deal).size, `from stop ${stop}`).toBe(deal.length); }
    }
    expect(seen.size).toBe(TWISTS.length);
  });
  for (const t of TWISTS) it(`${t.name} changes the game, and its waves can be played`, () => {
    const { stop, side } = stopOf(having(t.id)), g = new Game(trailId(stop, side), 'medium', 1), plain = (n: number) => roundGroups(depthOf(g.rules, n));
    if (t.rules) { const r = { ...LEVELS.medium }; t.rules(r, { stop, side }); expect(r).not.toEqual(LEVELS.medium); }
    if (t.wave) { let n = 0; for (let r = 1; r <= 25; r++) if (JSON.stringify(g.wave(r)) !== JSON.stringify(plain(r))) n++; expect(n).toBeGreaterThan(5); }
    for (let r = 1; r <= 60; r++) for (const q of g.wave(r)) { expect(Number.isInteger(q.count) && q.count > 0 && q.gap > 0 && q.at >= 0 && !!KINDS[q.kind], `round ${r}`).toBe(true); }
  });
  it('that swap crowds keep about as many pops, and two of them both show', () => {
    const load = (g: { kind: number; count: number }[]) => g.reduce((s, q) => s + q.count * TOTAL[q.kind], 0), swaps = TWISTS.filter((t) => ['nuts', 'moss', 'pods', 'cold'].includes(t.id));
    for (const a of swaps) for (const b of swaps) if (a !== b) {
      let was = 0, now = 0; const kinds = [new Set<number>(), new Set<number>()];
      for (let r = 5; r < 45; r++) { const g = roundGroups(r), one = a.wave!(g, r), two = b.wave!(one, r); was += load(g); now += load(two); g.forEach((q, i) => { if (one[i].kind !== q.kind) { kinds[0].add(one[i].kind); expect(two[i].kind).toBe(one[i].kind); } if (two[i].kind !== one[i].kind) kinds[1].add(two[i].kind); }); }
      expect(kinds.map((k) => k.size), `${a.id} then ${b.id}`).toEqual([1, 1]); expect(now / was).toBeGreaterThan(0.8); expect(now / was).toBeLessThan(1.3);
    }
  });
  it('that limit defenders are held to', () => {
    const rich = (id: TwistId) => { const g = new Game(having(id), 'easy', 1); g.cash = 1e7; return g; };
    const plot = rich('plot'), open = () => { for (let x = 24; x < W; x += 12) for (let y = 24; y < H; y += 12) if (!plot.blocked(0, x, y)) return [x, y] as const; throw new Error('full'); };
    for (let i = 0; i < 10; i++) expect(plot.place(0, ...open())).not.toBeNull(); const cash = plot.cash; expect(plot.place(0, ...open())).toBeNull(); expect(plot.cash).toBe(cash); plot.sell(plot.towers[0]); expect(plot.place(0, ...open())).not.toBeNull();
    const young = rich('young'), t = plant(young, 'hedgehog', 350, 230, 4, 0); expect(t.levels).toEqual([3, 0]); expect(young.upgrade(t, 0)).toBe(false);
    const away = rich('away'); expect(away.rules.away.length).toBe(3); DEFENDERS.forEach((d, i) => { if (!d.water) expect(!!away.closed(i)).toBe(away.rules.away.includes(i)); }); expect(() => plant(away, DEFENDERS[away.rules.away[0]].id, 350, 230)).toThrow('No room');
  });
  it('never send home everybody who cracks nutshells', () => { const out = TWISTS.find((t) => t.id === 'away')!; for (const at of stops(500, 1 + HOME)) { const r = { ...LEVELS.easy }; out.rules!(r, at); expect(new Set(r.away).size).toBe(3); expect(r.away.includes(byId('chestnut')) && r.away.includes(byId('snowdrop'))).toBe(false); expect(r.away.some((i) => DEFENDERS[i].water)).toBe(false); } });
});

describe('boons', () => {
  it('each step helps, from the first stop on', () => {
    for (const b of BOONS) for (let n = 1; n <= b.costs.length; n++) expect(trailRules({ stop: 1, side: 0 }, 'medium', LEVELS.medium, { [b.id]: n }), `${b.id} ${n}`).not.toEqual(trailRules({ stop: 1, side: 0 }, 'medium', LEVELS.medium, { [b.id]: n - 1 }));
    const own = (map: string, boons: Boons) => { const g = new Game(map, 'easy', 1, boons); g.cash = 1e7; return plant(g, 'hedgehog', 350, 230, 2, 0).own; };
    const a = own(trailId(1, 0), {}), b = own(trailId(1, 0), every);
    expect(b.range).toBeCloseTo(a.range * 1.15); expect(b.attacks[0].rate).toBeCloseTo(a.attacks[0].rate / 1.15); expect(b.attacks[0].pierce).toBe(a.attacks[0].pierce + 2);
  });
  it('do not undo a twist', () => { expect(new Game(having('thin'), 'easy', 1, every).lives).toBe(20); expect(new Game(having('lean'), 'easy', 1, every).rules.bonus).toBe(0); });
  it('cannot be pushed past the last step', () => expect(trailRules({ stop: 1, side: 0 }, 'easy', LEVELS.easy, { rind: 99 })).toEqual(trailRules({ stop: 1, side: 0 }, 'easy', LEVELS.easy, { rind: 5 })));
});

describe('stars', () => {
  const won = (...w: [number, number, Level][]) => { const m: Record<string, Partial<Record<Level, number>>> = {}; for (const [stop, side, l] of w) (m[trailId(stop, side)] ??= {})[l] = 1; return m; };
  const haul = (medals: Haul['medals'], o: Partial<Haul> = {}): Haul => ({ medals, boons: {}, gift: 0, opened: 1, ...o });
  it('count the best win at a stop, once', () => {
    expect(starsAt({}, 1)).toBe(0); expect(starsAt(won([1, 0, 'easy'], [1, 1, 'hard']), 1)).toBe(3); expect(starsLeft(haul(won([1, 0, 'easy'], [1, 1, 'medium'], [1, 0, 'medium'])))).toBe(2);
    expect(LEVEL.map((l) => starsFor(4, l))).toEqual([1, 2, 3]); expect(LEVEL.map((l) => starsFor(8, l))).toEqual([2, 4, 6]);
  });
  it('open one stop at a time, whichever garden and level was won', () => { expect(reached(haul({}))).toBe(1); expect(reached(haul(won([1, 1, 'easy'])))).toBe(2); expect(reached(haul(won([1, 0, 'hard'], [2, 1, 'easy'])))).toBe(3); expect(reached(haul({ kitchen: {} }))).toBe(1); });
  it('go on boons', () => { const m = won([1, 0, 'hard'], [2, 0, 'medium']); expect(starsLeft(haul(m))).toBe(5); expect(starsLeft(haul(m, { boons: { rind: 2, reach: 1 } }))).toBe(1); });
  it('are never lost by anybody who played before the six gardens joined the trail', () => {
    // It used to be a star for every medal at home, and the best win at each stop after that.
    const before = (m: Haul['medals']) => { let n = 0; for (const [id, w] of Object.entries(m)) { const { stop } = stopOf(id); if (stop <= HOME) n += Object.keys(w).length; } for (let s = HOME + 1; starsAt(m, s); s++) n += starsAt(m, s); return n; };
    const all = stops(HOME).flatMap(({ stop, side }) => LEVEL.map((l) => [stop, side, l] as [number, number, Level]));
    for (const m of [{}, won([1, 0, 'easy']), won([1, 0, 'hard']), won([4, 0, 'medium'], [5, 1, 'easy']), won([1, 0, 'easy'], [1, 1, 'easy'], [4, 1, 'hard']), won(...all), won(...all, [4, 0, 'hard'])]) expect(starsLeft(haul(m, settle(m, 3)))).toBeGreaterThanOrEqual(before(m));
    expect(starsLeft(haul(won(...all), settle(won(...all), 9)))).toBe(18);
    // Whoever has played keeps every stop that was open to them. Newcomers start at the first.
    expect(reached(haul({}, settle({}, 1)))).toBe(HOME + 1); expect(reached(haul(won([4, 0, 'easy']), settle(won([4, 0, 'easy']), 2)))).toBe(HOME + 2); expect(settle({}, 0)).toEqual({ gift: 0, opened: 1 });
  });
  it('are always enough on Easy to buy everything in the end', () => { const all = BOONS.flatMap((b) => b.costs).reduce((a, b) => a + b, 0); let n = 0, stop = 0; while (n < all) n += starsFor(++stop, 'easy'); expect(stop).toBeLessThanOrEqual(120); expect(spend(all)).toEqual(every); });
});
