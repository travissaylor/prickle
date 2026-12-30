import { AUBERGINE, FROSTED, GOURD, KINDS, MARROW, MOSSY, NUTSHELL, TOTAL } from '../../src/sim/balloons.ts';
import { DEFENDERS } from '../../src/sim/defenders.ts';
import { Game, statsFor, type Level, type Saved, type Tower } from '../../src/sim/game.ts';
import { H, W } from '../../src/sim/maps.ts';
import { Rng } from '../../src/sim/rng.ts';
import type { Boons } from '../../src/sim/trail.ts';
import power from './power.json' with { type: 'json' };
import { keyOf, type Power } from './power.ts';

const P = power as Power;
/** Careless buys on a whim, sensible reads the hints and the panel, expert also saves up and plans ahead. */
export type Skill = 'careless' | 'sensible' | 'expert';
export interface BotOptions { skill: Skill; seed: number; /** Only these defenders may be bought. */ only?: string[]; /** How many defenders are unlocked: total rounds cleared before this game. */ rounds?: number; /** Bought before this game. */ boons?: Boons }
interface Spot { x: number; y: number; cover: number }

/** How much path a defender reaches from a spot, as a share of the spot its power was measured in. */
function coverage(g: Game, kind: number, x: number, y: number): number {
  const s = DEFENDERS[kind].base(), a = s.attacks[0], r = Math.min(150, a?.mode === 'snipe' ? 150 : s.range + (a?.mode === 'ring' ? 10 : 0)), lob = !a || ['lob', 'bees', 'gust', 'trap', 'pulse', 'roll'].includes(a.mode);
  let n = 0;
  for (const p of g.map.paths) for (let i = 0; i < p.xs.length; i += 6) {
    const d = (p.xs[i] - x) ** 2 + (p.ys[i] - y) ** 2;
    if (d < r * r && (lob || g.sees(x, y, p.xs[i], p.ys[i]))) n += 6;
  }
  return n / g.map.paths.length / (r * 2.1);
}

export class Bot {
  private rng: Rng; private spots = new Map<number, Spot[]>(); private lastLives: number; spent = 0;
  constructor(readonly g: Game, readonly o: BotOptions) { this.rng = new Rng(o.seed * 31 + 7); this.lastLives = g.lives; }
  private open(kind: number): boolean {
    const d = DEFENDERS[kind];
    return !this.g.closed(kind) && (!this.o.only || this.o.only.includes(d.id)) && (this.o.rounds ?? 1e9) + this.g.round >= d.unlock && (!d.water || this.g.map.pools.length > 0);
  }
  private spot(kind: number): Spot | null {
    let list = this.spots.get(kind);
    if (!list) {
      list = []; for (let x = 20; x < W - 16; x += 13) for (let y = 20; y < H - 16; y += 13) if (!this.g.blocked(kind, x, y)) { const cover = coverage(this.g, kind, x, y); if (cover > 0.15) list.push({ x, y, cover }); }
      list.sort((a, b) => b.cover - a.cover); this.spots.set(kind, list);
    }
    if (this.o.skill === 'careless') { let best: Spot | null = null; for (let i = 0; i < 8; i++) { const s = list[this.rng.int(Math.max(1, list.length))]; if (s && !this.g.blocked(kind, s.x, s.y) && (!best || s.cover > best.cover)) best = s; } return best; }
    const aura = DEFENDERS[kind].id === 'toadstool' || DEFENDERS[kind].id === 'squirrel';
    let best: Spot | null = null, top = -1, seen = 0;
    for (const s of list) {
      if (this.g.blocked(kind, s.x, s.y)) continue; if (++seen > 60) break;
      // Helpers go where they reach the most defenders. Fighters like company too.
      let near = 0; for (const t of this.g.towers) if (Math.hypot(t.x - s.x, t.y - s.y) < 85 && t.own.attacks.length) near++;
      const v = DEFENDERS[kind].id === 'squirrel' ? 1 / (s.cover + 1) : aura ? near + s.cover * 0.1 : s.cover * (1 + Math.min(near, 4) * 0.03);
      if (v > top) { top = v; best = s; }
    }
    if (DEFENDERS[kind].id === 'squirrel') for (let i = list.length - 1, n = 0; i >= 0 && n < 30; i--) if (!this.g.blocked(kind, list[i].x, list[i].y)) { best = list[i]; break; }
    return best;
  }
  /** What the next few rounds ask for: plain, shells, moss, deep and airships, and whether any hide in mist. */
  private need(ahead: number): { d: number[]; mist: number; cold: number } {
    const d = [0, 0, 0, 0, 0]; let mist = 0, all = 0, cold = 0;
    for (let i = 1; i <= ahead; i++) for (const q of this.g.wave(this.g.round + i)) {
      const v = TOTAL[q.kind] * q.count / i; all += v; if (q.mist) mist += v; if (q.kind === FROSTED) cold += v;
      d[q.kind === NUTSHELL ? 1 : q.kind === MOSSY ? 2 : q.kind >= MARROW ? 4 : q.kind >= 7 && q.kind <= GOURD ? 3 : 0] += v; if (q.kind >= MARROW) d[3] += v * 0.6; if (q.kind === AUBERGINE) d[3] += v * 0.2;
    }
    return { d: d.map((v) => v / all), mist: mist / all, cold };
  }
  private have = new Map<number, { cover: number }>();
  private strength(t: { kind: number; levels: readonly [number, number] }, cover: number): number[] {
    const own = P[keyOf(t.kind, t.levels)] ?? [0, 0, 0, 0, 0], id = DEFENDERS[t.kind].id, c = Math.min(1.25, cover), out = own.map((v) => v * c), [a, b] = t.levels;
    // Slowing and shoving are worth something the damage table cannot see.
    if (id === 'snowdrop') for (let i = 0; i < 4; i++) out[i] += (5 + a * 4 + (a > 2 ? 14 : 0) + (b > 1 ? 6 : 0) + (a > 3 ? 40 : 0)) * c;
    if (id === 'snowdrop' && (a > 3 || b > 3)) out[4] += 50 * c;
    if (id === 'dandelion') for (let i = 0; i < 4; i++) out[i] += (5 + a * 3 + (a > 2 ? 20 : 0) + (a > 3 ? 50 : 0)) * c;
    if (id === 'beehive' && b > 0) for (let i = 0; i < 4; i++) out[i] += b * 3 * c;
    return out;
  }
  private keen(kind: number, levels: readonly [number, number]): boolean { return statsFor(DEFENDERS[kind], levels).keen; }
  private worth(sum: number[], n: { d: number[]; mist: number }, seen: number, total: number): number {
    let u = 0; for (let i = 0; i < 5; i++) u += (n.d[i] + 0.02) * Math.log(1 + sum[i]);
    return u + n.mist * 1.6 * Math.log(1 + (seen / (total + 1)) * 12);
  }
  /** The expert tries several ways to spend, plays the next rounds of each in their head, and keeps the best. */
  adopt(have: Map<number, { cover: number }>, style: { reach: number; ahead: number; noise: number; bulk: number }): void { this.have = have; this.style = style; }
  private style = { reach: 1.9, ahead: 7, noise: 0, bulk: 0.92 };
  plan(): void {
    if (this.o.skill !== 'expert') return this.shop();
    const g = this.g, base = [{ reach: 1.2, ahead: 3, noise: 0.4, bulk: 0.92 }, { reach: 1.2, ahead: 6, noise: 0.4, bulk: 0.85 }, { reach: 1, ahead: 3, noise: 0.4, bulk: 1 }, { reach: 2, ahead: 8, noise: 0.3, bulk: 0.8 }];
    const far = g.round < 30 ? 6 : g.round < 45 ? 4 : 3, whims = new Rng(this.o.seed * 97 + g.round);
    let best = -Infinity, pick = base[0], pickSeed = 0; const saved = g.save(), state = this.rng.state;
    for (let i = 0; i < 18; i++) {
      // Foreseeing no trouble, the first few plans are enough.
      if (i >= base.length && best > g.lives - 1) break;
      const style = base[i] ?? { reach: whims.range(0.8, 2.4), ahead: 2 + whims.int(9), noise: whims.range(0.4, 1.6), bulk: whims.range(0.7, 1.05) };
      const c = Game.load(saved), b = new Bot(c, this.o); c.loud = false; b.have = new Map(this.have); b.lastLives = this.lastLives; b.spots = new Map(this.spots); b.style = style; b.rng.state = state + i; b.shop();
      for (let r = 0; r < far && !c.over && c.round < c.rules.win; r++) { c.startRound(); let n = 0; while (c.running) { c.step(); if (++n % 30 === 0) b.watch(); } b.style = base[0]; b.shop(); }
      const v = (c.over === 'lost' ? -1000 + c.round * 50 : c.lives) + b.outlook() * 12; if (v > best) { best = v; pick = style; pickSeed = state + i; }
    }
    this.style = pick; this.rng.state = pickSeed; this.shop();
  }
  /** How well the garden stands up to what is coming. */
  private outlook(): number {
    const g = this.g, n = this.need(10), sum = [0, 0, 0, 0, 0]; let seen = 0, total = 0, income = 0;
    for (const t of g.towers) { const b = 1 / t.stats.aura.rate + (t.stats.aura.dmg ? 0.5 : 0); let v = 0; this.strength(t, this.have.get(t.id)?.cover ?? 0.6).forEach((q, i) => { sum[i] += q * b; v += q; }); total += v; if (t.stats.keen) seen += v; income += t.own.income; }
    return this.worth(sum, n, seen, total) + Math.min(1, (income * (g.rules.win - g.round)) / 20000);
  }
  /** Spends what makes sense to spend right now. */
  shop(): void {
    const g = this.g, { skill } = this.o;
    if (skill === 'careless') return this.whim();
    const st = this.style, ahead = skill === 'expert' ? st.ahead : 3, worried = g.lives < this.lastLives, left = g.rules.win - g.round; this.lastLives = g.lives;
    for (let turn = 0; turn < 14; turn++) {
      const n = this.need(ahead), sum = [0, 0, 0, 0, 0]; let seen = 0, total = 0;
      const covers = g.towers.map((t) => this.have.get(t.id)?.cover ?? 0.6), parts = g.towers.map((t, i) => this.strength(t, covers[i]));
      // Helpers multiply what their neighbours do.
      const boost = g.towers.map((t) => 1 / t.stats.aura.rate + (t.stats.aura.dmg ? 0.5 : 0));
      parts.forEach((p, i) => { let v = 0; p.forEach((q, j) => { sum[j] += q * boost[i]; v += q; }); total += v; if (g.towers[i].stats.keen) seen += v; });
      const now = this.worth(sum, n, seen, total); let best: { ratio: number; cost: number; buy: () => boolean } | null = null;
      const consider = (gain: number, cost: number, buy: () => boolean) => { const ratio = gain / cost ** (skill === 'expert' ? st.bulk : 0.92) * (skill === 'expert' ? 1 + st.noise * (this.rng.next() - 0.5) : 0.8 + this.rng.next() * 0.4); if (ratio > 0 && (!best || ratio > best.ratio)) best = { ratio, cost, buy }; };
      const reach = skill === 'expert' ? g.cash * st.reach + 450 * st.reach : g.cash * 1.25 + 200, cap = worried ? g.cash : reach;
      DEFENDERS.forEach((d, kind) => {
        if (!this.open(kind)) return; const cost = g.price(kind); if (cost > cap) return;
        if (d.id === 'squirrel') { const mine = g.towers.filter((t) => t.def.id === 'squirrel').length; if (!worried && mine < 2 && left > 16 && g.round > 3) consider(0.32 * cost ** 0.92 / 1000 * Math.min(1.5, (left * 90) / (cost * 2)), cost, () => this.put(kind)); return; }
        if (d.id === 'toadstool') { const mine = g.towers.filter((t) => t.def.id === 'toadstool').length; if (mine < 1 + Math.floor(g.towers.length / 8) && g.towers.length > 4) consider(0.12 + (n.mist > 0.2 && seen < total * 0.4 ? 0.2 : 0), cost, () => this.put(kind)); return; }
        const s = this.spot(kind); if (!s) return; const add = this.strength({ kind, levels: [0, 0] }, s.cover), v = add.reduce((a, b) => a + b, 0), k = this.keen(kind, [0, 0]);
        consider(this.worth(sum.map((q, i) => q + add[i]), n, seen + (k ? v : 0), total + v) - now, cost, () => this.put(kind));
      });
      g.towers.forEach((t, i) => { for (const p of [0, 1] as const) {
        if (!g.canGrow(t.levels, p)) continue; const cost = g.upgradeCost(t, p); if (cost > cap) continue;
        const to: [number, number] = [...t.levels]; to[p]++; const id = t.def.id;
        if (id === 'squirrel') { const pay = statsFor(t.def, to).income - t.own.income; if (!worried && pay * left * 0.85 > cost * 1.4) consider(((pay * left) / cost) * 0.16 * cost ** 0.92 / 1000, cost, () => g.upgrade(t, p)); continue; }
        if (id === 'toadstool') {
          const near = g.towers.reduce((v, o, j) => (o !== t && Math.hypot(o.x - t.x, o.y - t.y) < t.own.range ? v + parts[j].reduce((a, b) => a + b, 0) : v), 0) / (total + 1), a = statsFor(t.def, to).aura, was = t.own.aura;
          consider(near * (Math.log(1 / a.rate) - Math.log(1 / was.rate) + (a.dmg - was.dmg) * 0.35 + (a.keen && !was.keen ? n.mist * 1.5 : 0) + (a.etch && !was.etch ? (n.d[1] + n.d[2]) * 1.2 : 0) + 0.02) + (to[1] > 2 && p === 1 ? 0.25 : 0), cost, () => g.upgrade(t, p)); continue;
        }
        const next = this.strength({ kind: t.kind, levels: to }, covers[i] * (1 + 0.1 * +(statsFor(t.def, to).range > t.own.range))), was = parts[i], v = next.reduce((a, b, j) => a + b - was[j], 0), k = this.keen(t.kind, to) || t.stats.keen, own = was.reduce((a, b) => a + b, 0);
        consider(this.worth(sum.map((q, j) => q + (next[j] - was[j]) * boost[i]), n, seen + (k ? v + (t.stats.keen ? 0 : own) : 0), total + v) - now + (to[p] < 3 ? 0.004 : 0), cost, () => g.upgrade(t, p));
      } });
      const pick = best as { ratio: number; cost: number; buy: () => boolean } | null; if (!pick) return;
      if (pick.cost > g.cash) return; // Save for it.
      if (!pick.buy()) return;
    }
  }
  put(kind: number): boolean {
    const s = this.spot(kind); if (!s) return false; const t = this.g.place(kind, s.x, s.y); if (!t) return false; this.have.set(t.id, { cover: s.cover }); this.spent += t.spent;
    if (this.o.skill === 'expert' && ['mantis', 'beetle'].includes(t.def.id)) t.aim = 'strong'; return true;
  }
  /** Buys whatever looks nice, wherever, and forgets about half the money. */
  private whim(): void {
    const g = this.g;
    for (let i = 0; i < 5; i++) {
      if (this.rng.next() < 0.25) return;
      if (g.towers.length > 2 && this.rng.next() < 0.6) { const t = g.towers[this.rng.int(g.towers.length)], p = this.rng.int(2) as 0 | 1; g.upgrade(t, g.canGrow(t.levels, p) ? p : ((1 - p) as 0 | 1)); }
      else { const can = DEFENDERS.map((_, k) => k).filter((k) => this.open(k) && g.price(k) <= g.cash); if (can.length) this.put(can[this.rng.int(can.length)]); }
    }
  }
  /** Called through the round: use abilities when it matters. */
  watch(): void {
    if (this.o.skill === 'careless') return; const g = this.g;
    for (const t of g.towers as Tower[]) { if (!g.ready(t)) continue; const id = t.own.ability; if (id === 'stash') { g.useAbility(t); continue; }
      let far = 0, load = 0; for (const b of g.balloons) { far = Math.max(far, b.dist / g.map.paths[b.path].length); load += KINDS[b.kind].boss ? 60 : 1; }
      if (far > (this.o.skill === 'expert' ? 0.6 : 0.75) || load > 160) { g.useAbility(t); if (this.o.skill === 'sensible') return; } }
  }
}
export interface Outcome { map: string; level: Level; skill: Skill; seed: number; won: boolean; round: number; lives: number; low: number; towers: string; ms: number; cash: number; trace: number[] }
/** Plays one game from the first round to the end of the level. */
export function playGame(map: string, level: Level, o: BotOptions, stop = 1e9): { game: Game; out: Outcome } {
  const t0 = performance.now(), g = new Game(map, level, o.seed, o.boons), bot = new Bot(g, o), trace: number[] = []; g.loud = false;
  while (!g.over && g.round < stop) {
    bot.plan(); g.startRound(); let n = 0;
    while (g.running) { g.step(); if (++n % 30 === 0) { bot.watch(); if (n % 240 === 0) bot.shop(); } if (n > 30 * 60 * 12) throw new Error(`Round ${g.round} never ended on ${map} ${level}`); }
    trace.push(g.lives);
  }
  return { game: g, out: { map, level, skill: o.skill, seed: o.seed, won: g.over === 'won', round: g.round, lives: g.lives, low: Math.min(...trace), towers: g.towers.map((t) => `${t.def.id}${t.levels.join('')}`).sort().join(' '), ms: Math.round(performance.now() - t0), cash: g.cash, trace } };
}
/** A stubborn player: after each loss it goes back some rounds and spends differently. Shows whether a level can be won at all. */
export function solve(map: string, level: Level, seed: number, budget = 60000, only?: string[]): { won: boolean; round: number; lives: number; tries: number; ms: number; towers: string } {
  const t0 = performance.now(), whims = new Rng(seed * 13 + 1), bests: { save: Saved; have: Map<number, { cover: number }> }[] = [];
  let g = new Game(map, level, seed), have = new Map<number, { cover: number }>(), tries = 0, back = 4, far = 0; g.loud = false;
  while (performance.now() - t0 < budget) {
    const bot = new Bot(g, { skill: 'expert', seed: whims.int(1e6), only }); bot.adopt(have, { reach: whims.range(0.9, 2), ahead: 2 + whims.int(9), noise: whims.range(0.2, 1.2), bulk: whims.range(0.75, 1.02) });
    while (!g.over) {
      bests[g.round] = { save: g.save(), have: new Map(have) }; bot.shop(); g.startRound(); let n = 0;
      while (g.running) { g.step(); if (++n % 30 === 0) { bot.watch(); if (n % 240 === 0) bot.shop(); } }
      // Losing half the lives in one round is as good as losing on the hardest level.
      if (!g.over && g.lives < bests[g.round - 1].save.lives - g.rules.lives * 0.4) break;
    }
    if (g.over === 'won') return { won: true, round: g.round, lives: g.lives, tries, ms: performance.now() - t0, towers: g.towers.map((t) => `${t.def.id}${t.levels.join('')}`).sort().join(' ') };
    tries++; if (g.round > far) { far = g.round; back = 4; } else if (tries % 5 === 0) back += 3;
    const to = Math.max(0, Math.min(far, g.round) - 1 - whims.int(back)), b = bests[to]; g = Game.load(b.save); g.loud = false; have = new Map(b.have);
  }
  return { won: false, round: far, lives: 0, tries, ms: performance.now() - t0, towers: '' };
}
