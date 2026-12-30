import { ANY, AUBERGINE, CHILL, KINDS, MARROW, NUTSHELL, PLUM, leak } from './balloons.ts';
import { ABILITIES, DEFENDERS, canStep, type Attack, type Defender, type Stats } from './defenders.ts';
import { H, ROAD, W, type GardenMap } from './maps.ts';
import { Rng } from './rng.ts';
import { ROUNDS, bossGrowth, payRate, roundGroups, type Group } from './rounds.ts';
import { HOME, depthOf, gardenOf, stopOf, trailRules, trailWave, type Boons } from './trail.ts';

export const HZ = 30, DT = 1 / HZ;
export type Level = 'easy' | 'medium' | 'hard';
export type Aim = 'first' | 'last' | 'close' | 'strong';
export const AIMS: Aim[] = ['first', 'last', 'close', 'strong'];
export interface Rules {
  name: string; price: number; lives: number; speed: number; win: number; cash: number; note: string;
  /** Designed rounds skipped before the first one, and how many go by with each round. */ from: number; stride: number;
  /** Seeds for a finished round, before the round number is added. Nothing at all when 0. */ bonus: number;
  /** Most defenders that fit. */ room: number; /** Highest upgrade step. */ steps: number; /** Kinds that may not be placed. */ away: number[];
  /** What boons lend every defender: reach and time between attacks as factors, and balloons more for each shot. */ reach: number; rate: number; pierce: number; /** Share of the usual wait for abilities. */ dew: number;
}
const PLAIN = { from: 0, stride: 1, bonus: 100, room: Infinity, steps: 4, away: [], reach: 1, rate: 1, pierce: 0, dew: 1 };
/** What each level starts from. `trailRules` works out the rest for every stop. */
export const LEVELS: Record<Level, Rules> = {
  easy: { name: 'Easy', price: 0.7, lives: 200, speed: 0.8, win: 40, cash: 800, note: 'Cheaper defenders, slower balloons.', ...PLAIN },
  medium: { name: 'Medium', price: 1.1, lives: 100, speed: 1.08, win: 60, cash: 650, note: 'The garden as it was meant to be.', ...PLAIN },
  hard: { name: 'Hard', price: 1.2, lives: 60, speed: 1.12, win: 80, cash: 650, note: 'Dearer, faster, and few second chances.', ...PLAIN },
};
export const SELL = 0.75;

export class Balloon {
  id = 0; kind = 0; hp = 1; maxHp = 1; path = 0; dist = 0; was = 0; x = 0; y = 0;
  mist = false; sprout = false; top = 0; grow = 0;
  /** Lowest layer that has already paid, so regrown layers pay nothing. */ paid = 99;
  freeze = 0; slow = 0; slowFor = 0; stun = 0; push = 0; burn = 0; burnFor = 0; wind = 0; hurt = 0;
  /** Time left in which nothing can hold it again, so no balloon is ever stuck for good. */ loose = 0;
  /** How often it was blown back. Each puff moves it less than the last. */ shoved = 0;
  /** The last shot that opened this balloon, which must not hit what fell out of it. */ from = 0;
  dead = false;
}
export class Shot {
  id = 0; owner: Tower; atk: Attack; x = 0; y = 0; px = 0; py = 0; vx = 0; vy = 0; left = 0; pierce = 1; dmg = 1; type = 0; keen = false; look = 0;
  mode: Attack['mode']; target: Balloon | null = null; tx = 0; ty = 0; path = 0; dist = 0; age = 0; hits: number[] = []; dead = false;
  constructor(owner: Tower, atk: Attack) { this.owner = owner; this.atk = atk; this.mode = atk.mode; }
}
export interface Pile { id: number; owner: Tower; atk: Attack; x: number; y: number; path: number; dist: number; left: number; full: number; dmg: number; type: number; rounds: number; hits: number[] }
export interface Tower {
  id: number; kind: number; def: Defender; x: number; y: number; levels: [number, number]; aim: Aim; spent: number; pops: number; earned: number;
  own: Stats; stats: Stats; cool: number[]; charge: number; angle: number; fired: number; wild: number; fresh: boolean; spots: { path: number; dist: number }[] | null;
}
export type Event =
  | { t: 'pop'; x: number; y: number; kind: number; big: boolean }
  | { t: 'tink' | 'hurt'; x: number; y: number }
  | { t: 'fire'; tower: Tower; mode: Attack['mode'] }
  | { t: 'blast'; x: number; y: number; r: number; look: number }
  | { t: 'pulse'; tower: Tower; r: number; chill: boolean }
  | { t: 'dart'; x: number; y: number; tx: number; ty: number; look: number }
  | { t: 'leak'; x: number; y: number; lives: number }
  | { t: 'ability'; id: string; tower: Tower }
  | { t: 'pay'; x: number; y: number; amount: number }
  | { t: 'roundEnd'; round: number; bonus: number }
  | { t: 'roundStart'; round: number }
  | { t: 'boss'; kind: number }
  | { t: 'win' | 'lose' };

export interface Saved {
  /** Version 1 is from when the six gardens were a mode of their own, with 40, 60 or 80 rounds. */ v: 1 | 2; map: string; level: Level; boons?: Boons; seed: number; rng: number; round: number; cash: number; lives: number; pops: number; free: boolean; nextId: number; owed: number;
  towers: { k: string; x: number; y: number; l: [number, number]; a: Aim; s: number; p: number; e: number; c: number; f: boolean; i: number }[];
  piles: { o: number; at: number; path: number; left: number; full: number; rounds: number }[];
}

const CELL = 40, COLS = Math.ceil(W / CELL) + 4, ROWS = Math.ceil(H / CELL) + 4;

export class Game {
  readonly map: GardenMap; readonly rules: Rules; readonly rng: Rng;
  round = 0; cash: number; lives: number; pops = 0; tick = 0; running = false; over: 'won' | 'lost' | null = null; free = false; auto = false; autoWait = 0;
  balloons: Balloon[] = []; shots: Shot[] = []; piles: Pile[] = []; towers: Tower[] = []; events: Event[] = [];
  /** Set false by headless runs that never read events. */ loud = true;
  /** What each round brings. Tests swap in their own waves. */ wave: (n: number) => Group[] = roundGroups;
  private groups: (Group & { sent: number; t: number })[] = []; private nextId = 1; private flip = 0; private clock = 0;
  private head = new Int32Array(COLS * ROWS); private link = new Int32Array(1024); private bigs: Balloon[] = [];

  /** `long` finishes a game saved in one of the six gardens before they joined the trail, by the rules it began with. */
  constructor(mapId: string, readonly level: Level, readonly seed: number, readonly boons: Boons = {}, readonly long = false) {
    const at = stopOf(mapId);
    this.map = gardenOf(mapId); this.rules = long ? LEVELS[level] : trailRules(at, level, LEVELS[level], boons); this.rng = new Rng(seed);
    if (!long) this.wave = trailWave(at, this.rules);
    this.cash = this.rules.cash; this.lives = this.rules.lives;
  }

  /** How far into the designed rounds this one is. */
  get depth(): number { return depthOf(this.rules, this.round); }

  // ---- What the player can do ----

  /** Why no more of this kind may be placed anywhere, or null. */
  closed(kind: number): string | null {
    return this.rules.away.includes(kind) ? `${DEFENDERS[kind].name} has the day off` : this.towers.length >= this.rules.room ? `There is only room for ${this.rules.room} defenders` : null;
  }
  /** Whether a defender may take the next step on a path, money aside. */
  canGrow(levels: readonly [number, number], path: 0 | 1): boolean { return levels[path] < this.rules.steps && canStep(levels, path); }
  price(kind: number): number { return Math.round((DEFENDERS[kind].cost * this.rules.price) / 5) * 5; }
  upgradeCost(t: Tower, path: 0 | 1): number {
    const up = t.def.paths[path][t.levels[path]];
    if (!up) return 0;
    let cut = 0;
    for (const o of this.towers) if (o !== t && o.own.aura.thrift > cut && near(o, t, o.own.range)) cut = o.own.aura.thrift;
    return Math.round((up.cost * this.rules.price * (1 - cut)) / 5) * 5;
  }
  sellValue(t: Tower): number { return t.fresh ? t.spent : Math.floor(t.spent * SELL); }

  /** Why a defender cannot go here, or null when it can. */
  blocked(kind: number, x: number, y: number): string | null {
    const d = DEFENDERS[kind], r = d.r;
    if (x < r || y < r || x > W - r || y > H - r) return 'Outside the garden';
    const wet = this.map.pools.some((p) => ((x - p.x) / (p.rx - r * 0.7)) ** 2 + ((y - p.y) / (p.ry - r * 0.7)) ** 2 <= 1);
    const damp = this.map.pools.some((p) => ((x - p.x) / (p.rx + r * 0.6)) ** 2 + ((y - p.y) / (p.ry + r * 0.6)) ** 2 <= 1);
    if (d.water && !wet) return 'Needs water';
    if (!d.water && damp) return 'Too wet here';
    for (const p of this.map.paths) if (p.nearest(x, y).gap < ROAD + r * 0.8) return 'On the path';
    for (const o of this.map.things) if (o.block && Math.hypot(o.x - x, o.y - y) < o.block + r * 0.7) return 'Something is in the way';
    if (Math.hypot(this.map.end.x - x, this.map.end.y - y) < 34 + r * 0.7) return 'Too close to the prize pumpkin';
    for (const t of this.towers) if (Math.hypot(t.x - x, t.y - y) < t.def.r + r - 3) return 'Too close to a neighbour';
    return null;
  }
  place(kind: number, x: number, y: number): Tower | null {
    if (this.over === 'lost') return null;
    const cost = this.price(kind);
    if (cost > this.cash || this.closed(kind) || this.blocked(kind, x, y)) return null;
    this.cash -= cost;
    const t = this.makeTower(kind, x, y);
    t.spent = cost; t.fresh = !this.running;
    this.towers.push(t); this.refresh();
    return t;
  }
  canUpgrade(t: Tower, path: 0 | 1): boolean { return this.canGrow(t.levels, path) && this.cash >= this.upgradeCost(t, path); }
  upgrade(t: Tower, path: 0 | 1): boolean {
    if (this.over === 'lost' || !this.towers.includes(t) || !this.canUpgrade(t, path)) return false;
    const cost = this.upgradeCost(t, path), had = t.own.ability;
    this.cash -= cost; t.spent += cost; t.levels[path]++;
    t.own = this.statsOf(t.def, t.levels);
    while (t.cool.length < t.own.attacks.length) t.cool.push(0);
    if (t.own.ability && !had) t.charge = 0;
    this.refresh();
    return true;
  }
  sell(t: Tower): number {
    const i = this.towers.indexOf(t);
    if (i < 0 || this.over === 'lost') return 0;
    const v = this.sellValue(t);
    this.cash += v; this.towers.splice(i, 1);
    this.refresh();
    return v;
  }
  startRound(): boolean {
    if (this.running || this.over) return false;
    this.round++; this.running = true; this.clock = 0; this.autoWait = 0;
    this.groups = this.wave(this.round).map((g) => ({ ...g, sent: 0, t: g.at }));
    for (const t of this.towers) t.fresh = false;
    this.emit({ t: 'roundStart', round: this.round });
    return true;
  }
  ready(t: Tower): boolean { return !!t.own.ability && t.charge <= 0; }
  useAbility(t: Tower): boolean {
    if (!this.ready(t) || !this.running || !this.towers.includes(t)) return false;
    const id = t.own.ability!;
    t.charge = ABILITIES[id].cooldown * this.rules.dew;
    this.emit({ t: 'ability', id, tower: t });
    if (id === 'stash') { this.cash += 3000; t.earned += 3000; this.emit({ t: 'pay', x: t.x, y: t.y, amount: 3000 }); }
    if (id === 'overgrow') for (const o of this.towers) if (near(o, t, t.own.range)) o.wild = 10;
    if (id === 'midwinter') for (const b of [...this.balloons]) { const boss = KINDS[b.kind].boss; if (!(KINDS[b.kind].resist & CHILL)) b.freeze = Math.max(b.freeze, boss ? 2.5 : 6); this.harm(b, boss ? 120 : 5, ANY, t, 0, 0); }
    if (id === 'sneeze') for (const b of this.balloons) b.push = Math.max(b.push, KINDS[b.kind].boss ? 170 : 520);
    if (id === 'unfurl') {
      const a: Attack = { ...t.stats.attacks[0], mode: 'shot', dmg: 6, pierce: 25, speed: 520, type: ANY, tough: 24, look: 1 };
      for (let i = 0; i < 48; i++) this.shoot(t, a, (i / 48) * Math.PI * 2, 900, true);
    }
    if (id === 'avalanche') this.map.paths.forEach((p, i) => {
      const a: Attack = { ...t.stats.attacks[0], mode: 'roll', dmg: 60, pierce: 600, speed: 240, reach: p.length, radius: 34, tough: 500, look: 14, burn: 0, knock: 0 };
      const s = this.shoot(t, a, 0, p.length, true); s.path = i; s.dist = p.length - 4; s.x = s.px = p.x(s.dist); s.y = s.py = p.y(s.dist);
    });
    return true;
  }
  /** Carry on past the last round of the difficulty. */
  keepGoing(): void { if (this.over === 'won') { this.over = null; this.free = true; } }

  // ---- One tick ----

  step(): void {
    if (this.over) return;
    this.tick++;
    if (!this.running) {
      if (this.auto && this.round > 0 && (this.autoWait += DT) > 1.2) this.startRound();
      this.index(); this.moveShots();
      return;
    }
    this.clock += DT;
    this.spawn(); this.moveBalloons(); if (this.over) return;
    this.index(); this.act(); this.moveShots(); this.trip(); this.sweep();
    if (!this.balloons.length && this.groups.every((g) => g.sent >= g.count)) this.endRound();
  }

  private spawn(): void {
    for (const g of this.groups) while (g.sent < g.count && g.t <= this.clock) {
      const b = this.makeBalloon(g.kind, this.map.paths.length > 1 ? this.flip++ % this.map.paths.length : 0, 0);
      b.mist = g.mist; b.sprout = g.sprout; g.sent++; g.t += g.gap;
      if (KINDS[g.kind].boss) this.emit({ t: 'boss', kind: g.kind });
    }
  }
  private makeBalloon(kind: number, path: number, dist: number): Balloon {
    const b = new Balloon(), k = KINDS[kind];
    b.id = this.nextId++; b.kind = b.top = kind; b.path = path; b.dist = b.was = dist;
    b.hp = b.maxHp = k.boss ? Math.round(k.hp * bossGrowth(this.depth)) : k.hp;
    b.x = this.map.paths[path].x(dist); b.y = this.map.paths[path].y(dist);
    this.balloons.push(b);
    return b;
  }
  private moveBalloons(): void {
    const chills = this.towers.filter((t) => t.own.aura.chill > 0 || t.own.aura.chillBoss > 0);
    const winds = this.balloons.filter((b) => b.kind === AUBERGINE);
    for (const b of this.balloons) {
      const k = KINDS[b.kind], path = this.map.paths[b.path];
      b.was = b.dist;
      if (b.hurt > 0) b.hurt -= DT;
      if (b.push > 0) { const m = Math.min(b.push, 420 * DT); b.push -= m; b.dist = Math.max(0, b.dist - m); if (b.push <= 0) b.loose = LOOSE; }
      else if (b.freeze > 0) { if ((b.freeze -= DT) <= 0) b.loose = LOOSE; }
      else if (b.stun > 0) { if ((b.stun -= DT) <= 0) b.loose = LOOSE; }
      else {
        if (b.loose > 0) b.loose -= DT;
        let v = k.speed * this.rules.speed * this.map.pace;
        const cold = !(k.resist & CHILL);
        if (b.slowFor > 0) { b.slowFor -= DT; if (cold) v *= 1 - b.slow * (k.boss ? 0.4 : 1); }
        if (cold) { let c = 0; for (const t of chills) { const f = k.boss ? t.own.aura.chillBoss : t.own.aura.chill; if (f > c && near(t, b, t.own.range)) c = f; } v *= 1 - c; }
        b.wind = 0;
        if (b.kind !== AUBERGINE) for (const w of winds) if (near(w, b, 95)) { v *= 1.4; b.wind = 1; break; }
        b.dist += v * DT;
      }
      if (b.burnFor > 0) { const was = Math.ceil(b.burnFor); b.burnFor -= DT; if (Math.ceil(b.burnFor) < was && b.burn > 0) this.harm(b, b.burn, ANY, null, 0, 0); if (b.dead) continue; }
      if (b.sprout && b.kind < b.top && b.freeze <= 0 && (b.grow += DT) > 2.6) { b.grow = 0; b.kind = Math.min(b.kind + 1, PLUM); b.hp = b.maxHp = 1; }
      if (b.dist >= path.length) {
        const cost = Math.min(this.lives, leak(b.kind)); b.dead = true; this.lives -= cost;
        this.emit({ t: 'leak', x: path.x(path.length), y: path.y(path.length), lives: cost });
        if (this.lives <= 0) { this.over = 'lost'; this.running = false; this.emit({ t: 'lose' }); return; }
      }
      b.x = path.x(b.dist); b.y = path.y(b.dist);
    }
  }
  /** Sorts balloons into cells, so a shot only checks the ones around it. */
  private index(): void {
    const n = this.balloons.length;
    if (this.link.length < n * 3) this.link = new Int32Array(n * 4);
    this.head.fill(-1); this.bigs.length = 0;
    for (let i = 0; i < n; i++) this.file(i);
  }
  private file(i: number): void {
    const b = this.balloons[i];
    if (KINDS[b.kind].boss) { this.bigs.push(b); return; }
    if (i >= this.link.length) { const l = new Int32Array(i * 2); l.set(this.link); this.link = l; }
    const c = cell(b.x, b.y); this.link[i] = this.head[c]; this.head[c] = i;
  }
  private around(x: number, y: number, r: number, fn: (b: Balloon) => boolean | void): void {
    for (let i = 0; i < this.bigs.length; i++) { const b = this.bigs[i]; if (!b.dead && Math.hypot(b.x - x, b.y - y) < r + KINDS[b.kind].r && fn(b)) return; }
    const m = r + 18, x0 = col(x - m), x1 = col(x + m), y0 = row(y - m), y1 = row(y + m);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (let i = this.head[cy * COLS + cx]; i >= 0; i = this.link[i]) {
      const b = this.balloons[i], q = r + KINDS[b.kind].r;
      if (!b.dead && (b.x - x) ** 2 + (b.y - y) ** 2 < q * q && fn(b)) return;
    }
  }

  private pick(t: Tower, a: Attack, range: number): Balloon | null {
    let best: Balloon | null = null, score = -Infinity;
    const lob = a.mode === 'lob' || a.mode === 'bees' || a.mode === 'horn' || a.mode === 'gust';
    for (const b of this.balloons) {
      if (b.dead || (b.mist && !t.stats.keen) || b.dist < 6) continue;
      const k = KINDS[b.kind], d2 = (b.x - t.x) ** 2 + (b.y - t.y) ** 2, q = range + k.r;
      if (d2 > q * q || (a.dmg > 0 && !a.knock && (k.resist & a.type) === a.type) || (a.knock && k.boss && !a.shovesBoss)) continue;
      const left = this.map.paths[b.path].length - b.dist;
      const s = a.mode === 'horn' ? b.kind * 1e5 - left : t.aim === 'first' ? -left : t.aim === 'last' ? left : t.aim === 'close' ? -d2 : b.kind * 1e5 - left;
      if (s > score && (lob || this.sees(t.x, t.y, b.x, b.y))) { score = s; best = b; }
    }
    return best;
  }
  sees(x: number, y: number, tx: number, ty: number): boolean {
    for (const o of this.map.things) if (o.tall && o.block && segGap(x, y, tx, ty, o.x, o.y) < o.block * 0.85) return false;
    return true;
  }
  private act(): void {
    for (const t of this.towers) {
      if (t.charge > 0) t.charge -= DT;
      if (t.wild > 0) t.wild -= DT;
      if (t.fired > 0) t.fired -= DT;
      const s = t.stats, haste = t.wild > 0 ? 2.4 : 1;
      for (let i = 0; i < s.attacks.length; i++) {
        const a = s.attacks[i];
        if ((t.cool[i] -= DT * haste) > 0) continue;
        if (this.attack(t, a)) { t.cool[i] = Math.max(t.cool[i], -DT) + a.rate; t.fired = 0.16; this.emit({ t: 'fire', tower: t, mode: a.mode }); } else t.cool[i] = 0;
      }
    }
  }
  private attack(t: Tower, a: Attack): boolean {
    const s = t.stats, range = s.range;
    if (a.mode === 'trap') return this.toss(t, a);
    if (a.mode === 'pulse') {
      let n = 0;
      this.around(t.x, t.y, range, (b) => {
        if ((b.mist && !s.keen) || ((a.type === CHILL) && (KINDS[b.kind].resist & CHILL))) return;
        n++; const boss = KINDS[b.kind].boss;
        if (a.freeze && !(KINDS[b.kind].resist & CHILL) && !boss) { if (!held(b)) b.freeze = a.freeze; if (a.slowFor) { b.slow = a.slow; b.slowFor = a.slowFor; } }
        if (a.dmg) this.harm(b, a.dmg, a.type, t, a.tough, this.nextId);
        if (a.burn && !b.dead) { b.burn = a.burn; b.burnFor = 3; }
        return n >= a.pierce;
      });
      if (!n) return false;
      this.nextId++;
      this.emit({ t: 'pulse', tower: t, r: range, chill: a.type === CHILL });
      return true;
    }
    const b = this.pick(t, a, range);
    if (!b) return false;
    t.angle = Math.atan2(b.y - t.y, b.x - t.x);
    if (a.mode === 'horn') { this.harm(b, a.dmg, a.type, t, a.tough, 0); if (!b.dead && !held(b)) b.stun = a.stun; this.emit({ t: 'blast', x: b.x, y: b.y, r: 16, look: 0 }); return true; }
    if (a.mode === 'snipe') { this.snipe(t, a, b); return true; }
    if (a.mode === 'ring') { const o = this.rng.next(); for (let i = 0; i < a.shots; i++) this.shoot(t, a, ((i + o) / a.shots) * Math.PI * 2, a.reach, false); return true; }
    if (a.mode === 'roll') {
      let best = Infinity, path = 0, dist = 0;
      this.map.paths.forEach((p, i) => { const n = p.nearest(t.x, t.y); if (n.gap < best && (i === b.path || best === Infinity)) { best = n.gap; path = i; dist = n.at; } });
      const p = this.map.paths[path], shot = this.shoot(t, a, 0, a.reach, true);
      shot.path = path; shot.dist = Math.min(p.length, dist + 30); shot.x = shot.px = p.x(shot.dist); shot.y = shot.py = p.y(shot.dist);
      t.angle = Math.atan2(shot.y - t.y, shot.x - t.x);
      return true;
    }
    // Lead the target along its own path.
    const p = this.map.paths[b.path], gap = Math.hypot(b.x - t.x, b.y - t.y), v = b.freeze > 0 || b.push > 0 ? 0 : (b.dist - b.was) / DT;
    const ahead = b.dist + Math.max(0, v) * (gap / a.speed), tx = p.x(ahead), ty = p.y(ahead), dir = Math.atan2(ty - t.y, tx - t.x);
    if (a.mode === 'lob') {
      const flight = Math.max(0.12, Math.hypot(tx - t.x, ty - t.y) / a.speed), shot = this.shoot(t, a, dir, 1e4, true);
      shot.tx = tx; shot.ty = ty; shot.vx = (tx - t.x) / flight; shot.vy = (ty - t.y) / flight; shot.left = flight;
      return true;
    }
    const n = a.shots, spread = n > 1 ? a.spread * (n - 1) : 0;
    for (let i = 0; i < n; i++) {
      const ang = dir + (n > 1 ? -spread / 2 + (spread * i) / (n - 1) : 0);
      const reach = a.mode === 'bees' ? a.reach : a.mode === 'gust' ? range + 30 : Math.min(620, range * 1.35 + 60);
      const shot = this.shoot(t, a, ang, reach, a.mode !== 'shot');
      if (a.mode === 'bees') shot.target = b;
    }
    return true;
  }
  private shoot(t: Tower, a: Attack, ang: number, reach: number, over: boolean): Shot {
    const s = new Shot(t, a);
    s.id = this.nextId++; s.x = s.px = t.x; s.y = s.py = t.y; s.vx = Math.cos(ang) * a.speed; s.vy = Math.sin(ang) * a.speed;
    s.left = reach / a.speed; s.pierce = a.pierce; s.dmg = a.dmg; s.type = a.type; s.keen = t.stats.keen; s.look = a.look; s.ty = over ? 1 : 0;
    this.shots.push(s);
    return s;
  }
  private snipe(t: Tower, a: Attack, first: Balloon): void {
    let x = t.x, y = t.y, b: Balloon | null = first; const hit: number[] = [], shot = this.nextId++;
    for (let i = 0; i <= a.skip && b; i++) {
      this.emit({ t: 'dart', x, y, tx: b.x, ty: b.y, look: a.look });
      x = b.x; y = b.y; hit.push(b.id);
      if (a.stun && !held(b)) b.stun = a.stun;
      this.harm(b, a.dmg, a.type, t, a.tough, shot);
      let next: Balloon | null = null, gap = 120 * 120;
      if (i < a.skip) for (const o of this.balloons) { if (o.dead || (o.mist && !t.stats.keen) || o.from === shot || hit.includes(o.id)) continue; const d = (o.x - x) ** 2 + (o.y - y) ** 2; if (d < gap) { gap = d; next = o; } }
      b = next;
    }
  }
  private toss(t: Tower, a: Attack): boolean {
    if (!t.spots) {
      t.spots = [];
      this.map.paths.forEach((p, i) => { for (let d = 30; d < p.length - 20; d += 9) if (Math.hypot(p.x(d) - t.x, p.y(d) - t.y) < t.stats.range) t.spots!.push({ path: i, dist: d }); });
    }
    if (!t.spots.length || this.piles.length > 260) return false;
    // Cap how many wait on the path, so an early start cannot bury a whole map.
    let mine = 0; for (const p of this.piles) if (p.owner === t) mine++;
    if (mine >= 14) return false;
    const s = t.spots[this.rng.int(t.spots.length)], p = this.map.paths[s.path];
    const x = p.x(s.dist) + this.rng.range(-7, 7), y = p.y(s.dist) + this.rng.range(-7, 7);
    t.angle = Math.atan2(y - t.y, x - t.x);
    this.piles.push({ id: this.nextId++, owner: t, atk: a, x, y, path: s.path, dist: s.dist, left: a.pierce, full: a.pierce, dmg: a.dmg, type: a.type, rounds: 2, hits: [] });
    return true;
  }

  private moveShots(): void {
    for (const s of this.shots) {
      s.px = s.x; s.py = s.y; s.age += DT;
      if ((s.left -= DT) <= 0) { if (s.mode === 'lob') this.burst(s, s.tx, s.ty); s.dead = true; if (s.mode !== 'lob' && s.atk.radius && s.mode === 'shot') this.burst(s, s.x, s.y); continue; }
      if (s.mode === 'lob') { s.x += s.vx * DT; s.y += s.vy * DT; continue; }
      if (s.mode === 'roll') {
        const p = this.map.paths[s.path]; s.dist -= s.atk.speed * DT;
        if (s.dist <= 0) { s.dead = true; continue; }
        s.x = p.x(s.dist); s.y = p.y(s.dist);
      } else {
        if (s.mode === 'bees') this.steer(s);
        s.x += s.vx * DT; s.y += s.vy * DT;
        if (s.x < -60 || s.y < -60 || s.x > W + 60 || s.y > H + 60) { s.dead = true; continue; }
        if (!s.ty && this.stopped(s)) { s.dead = true; if (s.atk.radius) this.burst(s, s.x, s.y); continue; }
      }
      // Fast shots are checked at two points, so they cannot slip past a balloon between ticks.
      const thick = s.mode === 'gust' || s.mode === 'roll' ? s.atk.radius : s.mode === 'bees' ? 5 : 4;
      if (Math.hypot(s.vx, s.vy) * DT > 12) this.touch(s, (s.x + s.px) / 2, (s.y + s.py) / 2, thick);
      if (!s.dead) this.touch(s, s.x, s.y, thick);
    }
    keep(this.shots, (s) => !s.dead);
  }
  private stopped(s: Shot): boolean {
    for (const o of this.map.things) if (o.tall && o.block && (o.x - s.x) ** 2 + (o.y - s.y) ** 2 < (o.block * 0.8) ** 2) return true;
    return false;
  }
  private steer(s: Shot): void {
    let b = s.target;
    if (!b || b.dead || s.hits.includes(b.id) || b.from === s.id) {
      b = null; let gap = 190 * 190;
      for (const o of this.balloons) {
        if (o.dead || (o.mist && !s.keen) || o.from === s.id || (KINDS[o.kind].resist & s.type) === s.type || s.hits.includes(o.id)) continue;
        const d = (o.x - s.x) ** 2 + (o.y - s.y) ** 2 - (s.atk.tough > 8 && KINDS[o.kind].tough ? 9000 : 0); if (d < gap) { gap = d; b = o; }
      }
      s.target = b;
    }
    if (!b) return;
    const want = Math.atan2(b.y - s.y, b.x - s.x), now = Math.atan2(s.vy, s.vx);
    let d = want - now; d = Math.atan2(Math.sin(d), Math.cos(d));
    const turn = Math.max(-11 * DT, Math.min(11 * DT, d)), v = s.atk.speed;
    s.vx = Math.cos(now + turn) * v; s.vy = Math.sin(now + turn) * v;
  }
  private touch(s: Shot, x: number, y: number, thick: number): void {
    this.around(x, y, thick, (b) => {
      if ((b.mist && !s.keen) || b.from === s.id || s.hits.includes(b.id)) return;
      if (s.mode === 'shot' && s.atk.radius) { this.burst(s, x, y); s.dead = true; return true; }
      s.hits.push(b.id);
      const boss = KINDS[b.kind].boss;
      if (s.atk.knock && (!boss || s.atk.shovesBoss) && b.push <= 0 && b.loose <= 0) { b.push = (boss ? 34 : s.atk.knock) / (1 + b.shoved * 0.35); b.shoved++; }
      if (s.dmg) {
        const felt = this.harm(b, s.dmg, s.type, s.owner, s.atk.tough, s.id);
        // A shell stops a sharp shot dead.
        if (!felt && b.kind === NUTSHELL && s.mode !== 'gust' && s.mode !== 'roll') { s.dead = true; return true; }
        if (!b.dead) { if (s.atk.slowFor) { b.slow = s.atk.slow; b.slowFor = s.atk.slowFor; } if (s.atk.burn) { b.burn = s.atk.burn; b.burnFor = 3; } }
      }
      if (--s.pierce <= 0) { s.dead = true; return true; }
      return;
    });
  }
  private burst(s: Shot, x: number, y: number): void {
    const a = s.atk; let n = 0;
    this.around(x, y, a.radius, (b) => {
      if ((b.mist && !s.keen) || b.from === s.id) return;
      if (a.stun && !KINDS[b.kind].boss && !held(b)) b.stun = a.stun;
      this.harm(b, s.dmg, s.type, s.owner, a.tough, s.id);
      return ++n >= a.pierce;
    });
    this.emit({ t: 'blast', x, y, r: a.radius, look: s.look });
    if (a.scatter && s.mode === 'lob') {
      const bit: Attack = { ...a, scatter: 0, radius: 22, pierce: 7, speed: 170, mode: 'lob', stun: 0 }, o = this.rng.next();
      for (let i = 0; i < a.scatter; i++) {
        const ang = ((i + o) / a.scatter) * Math.PI * 2, reach = a.radius * 0.95, c = this.shoot(s.owner, bit, ang, reach, true);
        c.x = c.px = x; c.y = c.py = y; c.tx = x + Math.cos(ang) * reach; c.ty = y + Math.sin(ang) * reach; c.keen = s.keen;
      }
    }
  }
  private trip(): void {
    for (const p of this.piles) this.around(p.x, p.y, p.atk.radius * 0.6, (b) => {
      if (p.left <= 0) return true;
      if (b.from === p.id || b.push > 0 || (KINDS[b.kind].resist & p.type) === p.type) return;
      const boss = KINDS[b.kind].boss;
      // An airship takes several thorns from a pile as it drags over it.
      if (boss) { const k = p.hits.indexOf(b.id); if (k >= 0 && p.hits[k + 1] > this.tick) return; if (k >= 0) p.hits[k + 1] = this.tick + 5; else p.hits.push(b.id, this.tick + 5); }
      p.left--;
      if (p.atk.scatter) { let n = 0; this.around(p.x, p.y, 42, (o) => { this.harm(o, p.dmg + 2, p.type, p.owner, p.atk.tough, p.id); return ++n > 20; }); this.emit({ t: 'blast', x: p.x, y: p.y, r: 42, look: 17 }); p.left -= 1; }
      else this.harm(b, p.dmg, p.type, p.owner, p.atk.tough, p.id);
      if (!b.dead && p.atk.slowFor) { b.slow = p.atk.slow; b.slowFor = p.atk.slowFor; }
      return;
    });
    keep(this.piles, (p) => p.left > 0);
  }

  /** Hurts a balloon and opens as many layers as the damage reaches. False when it did not care. */
  private harm(b: Balloon, dmg: number, type: number, by: Tower | null, tough: number, shot: number): boolean {
    if (b.dead) return false;
    if ((KINDS[b.kind].resist & type) === type) { this.emit({ t: 'tink', x: b.x, y: b.y }); return false; }
    let left = dmg + (KINDS[b.kind].tough ? tough : 0);
    for (;;) {
      const k = KINDS[b.kind];
      if (by) by.pops += Math.min(b.hp, left);
      if (b.hp > left) { b.hp -= left; b.hurt = 0.1; if (k.hp > 1) this.emit({ t: 'hurt', x: b.x, y: b.y }); return true; }
      left -= b.hp;
      // Popped.
      this.pops++;
      this.emit({ t: 'pop', x: b.x, y: b.y, kind: b.kind, big: k.boss });
      if (b.kind < b.paid) this.pay(k.boss ? [60, 180, 220, 800][b.kind - MARROW] : 1, by);
      b.paid = Math.min(b.paid, b.kind); b.from = shot; b.grow = 0; b.burnFor = 0;
      if (!k.inside.length) { b.dead = true; return true; }
      // The shot goes on into what falls out, except that airships and Gourds absorb it all.
      if (k.tough) left = 0;
      for (let i = 1; i < k.inside.length; i++) {
        const gap = k.boss ? 16 : 9, c = this.makeBalloon(k.inside[i], b.path, Math.max(0, b.dist - i * gap));
        Object.assign(c, { was: c.dist, mist: b.mist, sprout: b.sprout && c.kind <= PLUM, from: shot, freeze: b.freeze, slow: b.slow, slowFor: b.slowFor, stun: k.boss ? 0 : b.stun, loose: b.loose, shoved: b.shoved, paid: b.paid });
        this.file(this.balloons.length - 1);
        if (left > 0) this.harm(c, left, type, by, 0, shot);
      }
      b.kind = k.inside[0]; b.top = Math.min(b.top, Math.max(b.kind, PLUM)); b.hp = b.maxHp = KINDS[b.kind].boss ? Math.round(KINDS[b.kind].hp * bossGrowth(this.depth)) : KINDS[b.kind].hp;
      if (k.boss && !KINDS[b.kind].boss) this.file(this.balloons.indexOf(b));
      if (left <= 0) return true;
      if ((KINDS[b.kind].resist & type) === type) return true;
    }
  }
  private owed = 0;
  private pay(n: number, by: Tower | null): void {
    this.owed += n * payRate(this.depth) * (1 + (by?.stats.aura.bounty ?? 0));
    const whole = Math.floor(this.owed + 1e-6); this.owed -= whole; this.cash += whole;
  }
  private sweep(): void { keep(this.balloons, (b) => !b.dead); }

  private endRound(): void {
    this.running = false;
    const bonus = this.rules.bonus && this.rules.bonus + this.depth;
    this.cash += bonus;
    for (const t of this.towers) {
      if (t.own.income) { this.cash += t.own.income; t.earned += t.own.income; this.emit({ t: 'pay', x: t.x, y: t.y, amount: t.own.income }); }
      if (t.own.lives) this.lives = Math.min(this.rules.lives, this.lives + t.own.lives);
      if (t.charge > 0) t.charge = Math.max(0, t.charge - 8);
    }
    for (const p of this.piles) p.rounds--;
    keep(this.piles, (p) => p.rounds > 0);
    this.emit({ t: 'roundEnd', round: this.round, bonus });
    if (this.round === this.rules.win && !this.free) { this.over = 'won'; this.emit({ t: 'win' }); }
  }

  /** Works out what neighbours lend each defender. The best of each kind counts, never the sum. */
  private refresh(): void {
    for (const t of this.towers) {
      const s: Stats = { ...t.own, aura: noBoost(), attacks: t.own.attacks };
      const g = s.aura;
      for (const o of this.towers) {
        if (o === t || !near(o, t, o.own.range)) continue;
        const a = o.own.aura;
        g.rate = Math.min(g.rate, a.rate); g.range = Math.max(g.range, a.range); g.dmg = Math.max(g.dmg, a.dmg); g.pierce = Math.max(g.pierce, a.pierce); g.bounty = Math.max(g.bounty, a.bounty);
        if (a.keen) g.keen = true; if (a.etch) g.etch = true;
      }
      s.keen = s.keen || g.keen; s.range = t.own.range * g.range;
      s.attacks = t.own.attacks.map((a) => ({ ...a, rate: a.rate * g.rate, dmg: a.dmg ? a.dmg + g.dmg : 0, pierce: a.pierce + g.pierce, type: g.etch ? ANY : a.type, reach: a.mode === 'ring' ? a.reach * g.range : a.reach }));
      t.stats = s; t.spots = null;
    }
  }
  private statsOf(def: Defender, levels: readonly [number, number]): Stats {
    const s = statsFor(def, levels), { reach, rate, pierce } = this.rules;
    s.range *= reach; for (const a of s.attacks) { a.rate *= rate; a.pierce += pierce; if (a.mode === 'ring') a.reach *= reach; }
    return s;
  }
  private makeTower(kind: number, x: number, y: number): Tower {
    const def = DEFENDERS[kind], own = this.statsOf(def, [0, 0]);
    return { id: this.nextId++, kind, def, x, y, levels: [0, 0], aim: 'first', spent: 0, pops: 0, earned: 0, own, stats: own, cool: own.attacks.map(() => 0.2), charge: 0, angle: Math.PI / 2, fired: 0, wild: 0, fresh: false, spots: null };
  }
  private emit(e: Event): void { if (this.loud) this.events.push(e); }

  // ---- Saving ----

  save(): Saved {
    return {
      v: this.long ? 1 : 2, map: this.map.id, level: this.level, boons: this.boons, seed: this.seed, rng: this.rng.state, round: this.round, cash: this.cash, lives: this.lives, pops: this.pops, free: this.free, nextId: this.nextId, owed: this.owed,
      towers: this.towers.map((t) => ({ k: t.def.id, x: t.x, y: t.y, l: [...t.levels], a: t.aim, s: t.spent, p: t.pops, e: t.earned, c: Math.max(0, t.charge), f: t.fresh, i: t.id })),
      piles: this.piles.map((p) => ({ o: p.owner.id, at: p.dist, path: p.path, left: p.left, full: p.full, rounds: p.rounds })),
    };
  }
  static load(s: Saved): Game {
    const g = new Game(s.map, s.level, s.seed, s.boons, s.v === 1 && stopOf(s.map).stop <= HOME);
    Object.assign(g, { round: s.round, cash: s.cash, lives: s.lives, pops: s.pops, free: s.free });
    g.rng.state = s.rng; g.owed = s.owed ?? 0;
    for (const q of s.towers) {
      const kind = DEFENDERS.findIndex((d) => d.id === q.k); if (kind < 0) continue;
      const t = g.makeTower(kind, q.x, q.y);
      Object.assign(t, { id: q.i, levels: [...q.l], aim: q.a, spent: q.s, pops: q.p, earned: q.e, charge: q.c, fresh: q.f });
      t.own = t.stats = g.statsOf(t.def, t.levels); t.cool = t.own.attacks.map(() => 0.2);
      g.towers.push(t);
    }
    g.refresh();
    for (const q of s.piles) {
      const o = g.towers.find((t) => t.id === q.o); if (!o) continue;
      const a = o.stats.attacks[0], p = g.map.paths[q.path];
      g.piles.push({ id: g.nextId++, owner: o, atk: a, x: p.x(q.at), y: p.y(q.at), path: q.path, dist: q.at, left: q.left, full: q.full, dmg: a.dmg, type: a.type, rounds: q.rounds, hits: [] });
    }
    g.nextId = s.nextId;
    return g;
  }
  /** A short summary of everything that matters, for comparing two runs. */
  digest(): string {
    return JSON.stringify([this.tick, this.round, this.cash, this.lives, this.pops, this.rng.state, this.balloons.map((b) => [b.kind, b.hp, Math.round(b.dist * 100)]), this.towers.map((t) => [t.kind, t.pops, t.levels])]);
  }
}
export const lastRound = ROUNDS.length;
export function statsFor(def: Defender, levels: readonly [number, number]): Stats {
  const s = def.base();
  // The lighter path first, so the main path's last word stands.
  const order: (0 | 1)[] = levels[0] >= levels[1] ? [1, 0] : [0, 1];
  for (const p of order) for (let i = 0; i < levels[p]; i++) def.paths[p][i].apply(s);
  return s;
}
const noBoost = () => ({ rate: 1, range: 1, dmg: 0, pierce: 0, keen: false, etch: false, thrift: 0, bounty: 0, chill: 0, chillBoss: 0 });
const LOOSE = 1.1;
const held = (b: Balloon): boolean => b.loose > 0 || b.freeze > 0 || b.stun > 0;
const near = (a: { x: number; y: number }, b: { x: number; y: number }, r: number): boolean => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= r * r;
const col = (x: number): number => Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL) + 2));
const row = (y: number): number => Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL) + 2));
const cell = (x: number, y: number): number => row(y) * COLS + col(x);
function segGap(x1: number, y1: number, x2: number, y2: number, x: number, y: number): number {
  const dx = x2 - x1, dy = y2 - y1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x1 + dx * t - x, y1 + dy * t - y);
}
function keep<T>(a: T[], ok: (v: T) => boolean): void { let n = 0; for (const v of a) if (ok(v)) a[n++] = v; a.length = n; }
