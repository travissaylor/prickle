import { describe, expect, it } from 'vitest';
import { FROSTED, GOURD, KINDS, MARROW, MOON, MOSSY, NUTSHELL, TOTAL } from '../src/sim/balloons.ts';
import { DEFENDERS, byId } from '../src/sim/defenders.ts';
import { Game, SELL } from '../src/sim/game.ts';
import { garden, group, mixed, plant, play } from './helpers.ts';

describe('the same seed plays the same game', () => {
  it('tick for tick', () => { const run = () => { const g = mixed(garden()); g.round = 27; for (let r = 0; r < 4; r++) play(g); return g.digest(); }; expect(run()).toBe(run()); });
  it('however many ticks are run at a time', () => {
    const run = (chunk: number) => { const g = mixed(garden()); g.round = 30; g.auto = true; g.startRound(); for (let i = 0; i < 6000; i += chunk) for (let j = 0; j < chunk; j++) g.step(); return g.digest(); };
    expect(run(1)).toBe(run(3)); expect(run(1)).toBe(run(8));
  });
  it('listening for events changes nothing', () => { const run = (loud: boolean) => { const g = mixed(garden()); g.loud = loud; g.round = 24; play(g); return g.digest(); }; expect(run(true)).toBe(run(false)); });
});

describe('placing, upgrading and selling', () => {
  it('refuses the path, the edge, water, props and neighbours, and never charges for it', () => {
    const g = new Game('kitchen', 'medium', 1), cash = g.cash, hog = byId('hedgehog');
    for (const [x, y, why] of [[196, 140, 'On the path'], [4, 4, 'Outside the garden'], [612, 170, 'Something is in the way'], [640, 262, 'Too close to the prize pumpkin']] as const) { expect(g.blocked(hog, x, y)).toBe(why); expect(g.place(hog, x, y)).toBeNull(); }
    expect(g.cash).toBe(cash); plant(g, 'hedgehog', 246, 178); expect(g.blocked(hog, 250, 180)).toBe('Too close to a neighbour');
    const p = new Game('lily', 'medium', 1); expect(p.blocked(hog, 336, 240)).toBe('Too wet here'); expect(p.blocked(byId('pufferfish'), 336, 240)).toBeNull(); expect(p.blocked(byId('pufferfish'), 600, 440)).toBe('Needs water');
  });
  it('never lets the purse go below nothing', () => { const g = new Game('kitchen', 'medium', 1); g.cash = 100; expect(g.place(0, 246, 178)).toBeNull(); g.cash = g.price(0); const t = g.place(0, 246, 178)!; expect(g.cash).toBe(0); expect(g.upgrade(t, 0)).toBe(false); expect(g.cash).toBe(0); expect(t.levels).toEqual([0, 0]); });
  it('gives everything back before the round starts, and most of it after', () => {
    const g = garden(), was = g.cash, t = plant(g, 'hedgehog', 246, 178, 1, 0), spent = was - g.cash; expect(g.sellValue(t)).toBe(spent); g.sell(t); expect(g.cash).toBe(was);
    const u = plant(g, 'hedgehog', 246, 178, 1, 0); play(g); expect(g.sellValue(u)).toBe(Math.floor(spent * SELL)); const c = g.cash; g.sell(u); expect(g.cash).toBe(c + Math.floor(spent * SELL)); expect(g.sell(u)).toBe(0); expect(g.cash).toBe(c + Math.floor(spent * SELL));
  });
  it('charges by level', () => { const p = (l: 'easy' | 'medium' | 'hard') => new Game('kitchen', l, 1).price(2); expect(p('easy')).toBeLessThan(p('medium')); expect(p('medium')).toBeLessThan(p('hard')); });
});

describe('balloons', () => {
  it('open layer by layer and pay for each', () => { const g = garden([group(4, 1)]); plant(g, 'hedgehog', 246, 178); plant(g, 'hedgehog', 330, 182); const c = g.cash; play(g); expect(g.pops).toBe(5); expect(g.cash - c).toBe(5 + 101); expect(g.lives).toBe(g.rules.lives); });
  it('cost lives when they get through', () => { const g = garden([group(2, 2)]); play(g); expect(g.lives).toBe(g.rules.lives - 6); });
  it('end the game when the lives run out', () => { const g = garden([group(MOON, 1)]); play(g, 900); expect(g.over).toBe('lost'); expect(g.lives).toBe(0); expect(g.startRound()).toBe(false); expect(g.place(0, 246, 178)).toBeNull(); });
  const against = (kind: number, id: string, a = 0, b = 0) => { const g = garden([group(kind, 8, 1.2)]); g.lives = 1e6; const t = plant(g, id, 246, 178, a, b); play(g); return t.pops; };
  it('shrug off what they resist', () => {
    expect(against(NUTSHELL, 'hedgehog')).toBe(0); expect(against(NUTSHELL, 'beehive')).toBe(0); expect(against(NUTSHELL, 'chestnut')).toBeGreaterThan(0);
    expect(against(MOSSY, 'chestnut')).toBe(0); expect(against(MOSSY, 'hedgehog')).toBeGreaterThan(0);
    const g = garden([group(FROSTED, 1)]); plant(g, 'snowdrop', 246, 178); g.startRound(); for (let i = 0; i < 900; i++) { g.step(); for (const b of g.balloons) if (b.kind === FROSTED) expect(b.freeze + b.slowFor).toBe(0); }
  });
  it('hide in the mist from all but keen eyes', () => { const see = (b: number) => { const g = garden([group(3, 6, 1, { mist: true })]); g.lives = 1e6; const t = plant(g, 'hedgehog', 246, 178, 0, b); play(g); return t.pops; }; expect(see(1)).toBe(0); expect(see(2)).toBeGreaterThan(0); });
  it('with a sprout grow back, but do not pay twice', () => { const g = garden([group(5, 1, 1, { sprout: true })]); g.lives = 1e6; plant(g, 'hedgehog', 246, 178); plant(g, 'hedgehog', 600, 350); let grew = false, low = 9; const c = g.cash; g.startRound(); while (g.running) { g.step(); for (const b of g.balloons) { if (b.kind > low) grew = true; low = b.kind; } } expect(grew).toBe(true); expect(g.cash - c - 101).toBeLessThanOrEqual(6); });
  it('always reach an end, whatever holds them', () => {
    const g = garden([group(5, 40, 0.2), group(GOURD, 10, 0.4), group(MARROW, 3, 1)]); g.lives = 1e6; let n = 0;
    for (let x = 30; x < 700; x += 36) for (let y = 30; y < 460; y += 36) if (!g.blocked(byId('dandelion'), x, y)) { plant(g, n % 3 ? 'snowdrop' : 'dandelion', x, y, n % 3 ? 2 : 0, 0); n++; }
    play(g, 600); expect(n).toBeGreaterThan(60); expect(g.running).toBe(false);
  });
  it('spill everything an airship carries', () => { const g = garden([group(MARROW, 1)], 'kitchen'); g.round = 49; g.lives = 1e6; mixed(g); play(g); expect(g.pops).toBe(1 + KINDS[MARROW].inside.reduce((s, c) => s + TOTAL[c], 0)); });
});

describe('sight, helpers and abilities', () => {
  it('tall things stop straight shots but not lobbed ones', () => { const g = new Game('topiary', 'easy', 1); expect(g.sees(164, 120, 164, 200)).toBe(false); expect(g.sees(60, 40, 200, 40)).toBe(true); });
  it('a toadstool lends its spores to neighbours only', () => { const g = garden(), a = plant(g, 'hedgehog', 246, 178), far = plant(g, 'hedgehog', 600, 350), r = a.stats.attacks[0].rate; const t = plant(g, 'toadstool', 246, 215, 1, 2); expect(a.stats.attacks[0].rate).toBeLessThan(r); expect(a.stats.keen).toBe(true); expect(a.stats.range).toBeGreaterThan(a.own.range); expect(far.stats.attacks[0].rate).toBe(r); g.sell(t); expect(a.stats.attacks[0].rate).toBe(r); });
  for (const [id, l] of [['hedgehog', [4, 0]], ['snowdrop', [4, 0]], ['squirrel', [0, 4]], ['toadstool', [0, 4]], ['dandelion', [4, 0]], ['beetle', [4, 0]]] as const) it(`${id} can use its ability, then has to wait`, () => {
    const g = garden([group(6, 40, 0.3)]), t = plant(g, id, 246, 178, ...l); expect(g.useAbility(t)).toBe(false); g.startRound(); for (let i = 0; i < 200; i++) g.step(); const before = [g.pops, g.cash, g.balloons.reduce((s, b) => s + b.dist, 0), t.wild].join();
    expect(g.useAbility(t)).toBe(true); expect(g.useAbility(t)).toBe(false); for (let i = 0; i < 30; i++) g.step(); expect([g.pops, g.cash, g.balloons.reduce((s, b) => s + b.dist, 0), t.wild].join()).not.toBe(before); expect(t.charge).toBeGreaterThan(20);
  });
});

describe('saving', () => {
  it('a saved garden carries on exactly as it would have', () => {
    const g = mixed(garden()); g.round = 24; for (let r = 0; r < 3; r++) play(g);
    const s = JSON.parse(JSON.stringify(g.save())), a = Game.load(s), b = Game.load(s); a.loud = b.loud = false; expect(a.save()).toEqual(s);
    expect(a.round).toBe(g.round); expect(a.cash).toBe(g.cash); expect(a.lives).toBe(g.lives); expect(a.towers.map((t) => [t.def.id, t.x, t.y, t.levels, t.spent, t.pops, t.stats])).toEqual(g.towers.map((t) => [t.def.id, t.x, t.y, t.levels, t.spent, t.pops, t.stats]));
    play(a); play(b); expect(a.digest()).toBe(b.digest());
  });
  it('wins at the last round, then lets you play on', () => { const g = garden([group(0, 1)], 'kitchen', 'easy'); plant(g, 'hedgehog', 246, 178); g.round = g.rules.win - 1; play(g); expect(g.over).toBe('won'); g.keepGoing(); play(g); expect(g.round).toBe(g.rules.win + 1); expect(g.over).toBeNull(); expect(Game.load(g.save()).free).toBe(true); });
  it('knows every defender by name', () => { const g = garden(undefined, 'lily'); DEFENDERS.forEach((d) => { for (let x = 24; x < 700; x += 12) for (let y = 24; y < 460; y += 12) if (!g.towers.some((t) => t.def === d)) g.place(byId(d.id), x, y); }); expect(Game.load(g.save()).towers.map((t) => t.def.id)).toEqual(DEFENDERS.map((d) => d.id)); });
});
