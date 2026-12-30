import { AUBERGINE, CHILL, GOURD, KINDS, MARROW } from '../sim/balloons.ts';
import { DEFENDERS } from '../sim/defenders.ts';
import type { Balloon, Event, Game, Shot, Tower } from '../sim/game.ts';
import { H, W } from '../sim/maps.ts';
import { BOSSES, FX, FX_CELL, FX_COLS, defenderCell, paintFx, type Art, type Sheet, type SheetName } from './art.ts';
import { Batch, type Tex } from './gl.ts';
import { isDark, paintGround } from './ground.ts';

export interface Rect { x: number; y: number; w: number; h: number }
export interface Ghost { kind: number; x: number; y: number; ok: boolean }
export interface Overlay { selected: Tower | null; hover: Tower | null; ghost: Ghost | null; time: number }
interface Bit { on: boolean; f: number; x: number; y: number; vx: number; vy: number; g: number; drag: number; t: number; life: number; s0: number; s1: number; rot: number; vr: number; c: number; a: number; add: number; sx: number }
const INK = 0x2b1a28;
const POP: number[] = [0xff8f9a, 0xff8a1f, 0xffd21f, 0x35c46a, 0x2f8dff, 0x9a4dff, 0x4a5490, 0xffc9e0, 0xa8743f, 0x7fb83e, 0xbfe9ff, 0x8edb45, 0xf2a83a, 0x4fae45, 0x3f9f62, 0x7a40c0, 0xff9a30];
const LIFT = 11, TOWER = 74;

export class View {
  readonly batch: Batch; private fxTex: Tex; private ground: Tex | null = null; private bits: Bit[]; private next = 0;
  /** Screen pixels per garden unit, and where the garden's corner sits, in device pixels. */
  scale = 1; ox = 0; oy = 0; upright = false; dpr = 1; private w = 1; private h = 1; private pad = 0; private gx = 1;
  slide = 0; slideTo = 0; shake = 0; hurt = 0; calm = false; fewer = false; private born = new Map<number, number>(); private seenLevels = new Map<number, number>(); private popsNow = 0; private time = 0; 

  constructor(readonly canvas: HTMLCanvasElement, batch: Batch, readonly art: Art) {
    this.batch = batch; const c = paintFx(); this.fxTex = batch.texture(c, c.width, c.height);
    this.bits = Array.from({ length: 900 }, () => ({ on: false, f: 0, x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, t: 0, life: 1, s0: 1, s1: 1, rot: 0, vr: 0, c: 0xffffff, a: 1, add: 0, sx: 1 }));
  }
  /** Fits the garden into `area` (CSS pixels) and repaints the ground to fill the window. */
  layout(game: Game, width: number, height: number, dpr: number, area: Rect, upright: boolean): void {
    this.dpr = dpr; this.w = Math.round(width * dpr); this.h = Math.round(height * dpr); this.upright = upright;
    if (this.canvas.width !== this.w || this.canvas.height !== this.h) { this.canvas.width = this.w; this.canvas.height = this.h; }
    const mw = upright ? H : W, mh = upright ? W : H;
    this.scale = Math.min(area.w / mw, area.h / mh) * dpr;
    this.ox = Math.round((area.x + area.w / 2) * dpr - (mw * this.scale) / 2); this.oy = Math.round((area.y + area.h / 2) * dpr - (mh * this.scale) / 2);
    // The ground runs past the bottom edge, so sliding the view up never shows a gap.
    this.pad = Math.round(190 * dpr); this.gx = Math.min(1, 2 / dpr);
    const c = paintGround(game.map, this.art.prop, { w: this.w * this.gx, h: (this.h + this.pad) * this.gx, scale: this.scale * this.gx, ox: this.ox * this.gx, oy: this.oy * this.gx, upright });
    this.batch.drop(this.ground); this.ground = this.batch.texture(c, c.width, c.height);
  }
  forget(): void { this.born.clear(); this.seenLevels.clear(); for (const b of this.bits) b.on = false; this.slide = this.slideTo = this.shake = this.hurt = 0; }
  sx(x: number, y: number): number { return (this.upright ? y : x) * this.scale + this.ox; }
  sy(x: number, y: number): number { return (this.upright ? x : y) * this.scale + this.oy - this.slide * this.dpr; }
  /** A garden position in CSS pixels. */
  toScreen(x: number, y: number): { x: number; y: number } { return { x: this.sx(x, y) / this.dpr, y: this.sy(x, y) / this.dpr }; }
  toGarden(cx: number, cy: number): { x: number; y: number } {
    const a = (cx * this.dpr - this.ox) / this.scale, b = ((cy + this.slide) * this.dpr - this.oy) / this.scale;
    return this.upright ? { x: b, y: a } : { x: a, y: b };
  }
  get unit(): number { return this.scale / this.dpr; }

  private cell(s: Sheet, i: number, x: number, y: number, w: number, h: number, rot = 0, alpha = 1, color = 0xffffff, fx = 0, flip = false): void {
    const cx = i % s.cols, cy = Math.floor(i / s.cols), e = 0.5, u0 = (cx * s.w + e) / s.tex.w, u1 = ((cx + 1) * s.w - e) / s.tex.w;
    this.batch.draw(s.tex, flip ? u1 : u0, (cy * s.h + e) / s.tex.h, flip ? u0 : u1, ((cy + 1) * s.h - e) / s.tex.h, x, y, w, h, rot, alpha, color, fx);
  }
  private fx(f: number, x: number, y: number, w: number, h: number, rot = 0, alpha = 1, color = 0xffffff): void {
    const cx = f % FX_COLS, cy = Math.floor(f / FX_COLS), t = this.fxTex, e = 1;
    this.batch.draw(t, (cx * FX_CELL + e) / t.w, (cy * FX_CELL + e) / t.h, ((cx + 1) * FX_CELL - e) / t.w, ((cy + 1) * FX_CELL - e) / t.h, x, y, w, h, rot, alpha, color);
  }
  /** Soft disc, ring (thickness 0-1 of the radius) or filled zone, in garden units. */
  private disc(x: number, y: number, r: number, color: number, alpha: number, soft = 0.2, squash = 1, add = 0): void { this.batch.draw(this.fxTex, 0, 0, 0, 0, x, y, r * 2 * this.scale, r * 2 * squash * this.scale, 0, alpha, color, 2 + soft, add); }
  private ring(x: number, y: number, r: number, thick: number, color: number, alpha: number): void { this.batch.draw(this.fxTex, 0, 0, 0, 0, x, y, r * 2 * this.scale, r * 2 * this.scale, 0, alpha, color, 3 + Math.min(0.99, thick / r)); }

  // ---- Effects ----

  private bit(f: number, x: number, y: number, o: Partial<Bit>): void {
    const b = this.bits[this.next]; this.next = (this.next + 1) % this.bits.length;
    Object.assign(b, { on: true, f, x, y, vx: 0, vy: 0, g: 0, drag: 0, t: 0, life: 0.4, s0: 10, s1: 10, rot: 0, vr: 0, c: 0xffffff, a: 1, add: 0, sx: 1 }, o);
  }
  /** Turns what happened in the garden into sparks, puffs and rings. Positions are in view units. */
  react(e: Event): void {
    const R = Math.random, many = this.fewer ? 0.35 : 1;
    const pt = (x: number, y: number): [number, number] => (this.upright ? [y, x] : [x, y]);
    if (e.t === 'pop') {
      this.popsNow++; const [x, y0] = pt(e.x, e.y), y = y0 - LIFT, c = POP[e.kind];
      if (e.big) {
        for (let i = 0; i < 26 * many; i++) { const a = R() * 6.28, v = 60 + R() * 190; this.bit(i % 2 ? FX.shard : FX.puff, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 160, drag: 1.6, life: 0.6 + R() * 0.6, s0: 16 + R() * 22, s1: 4, rot: a, vr: 6 * (R() - 0.5), c: i % 2 ? c : i % 4 ? 0xffffff : 0xffe7a8 }); }
        this.bit(-1, x, y, { life: 0.5, s0: 20, s1: 120, c: 0xffffff, a: 0.9 }); this.shake = Math.max(this.shake, 7); return;
      }
      if (this.popsNow > 46) return;
      this.bit(FX.snap, x, y, { life: 0.13, s0: 22, s1: 38, rot: R() * 6, a: 1 });
      if (this.popsNow > 24) return;
      const n = Math.round((this.popsNow > 10 ? 2 : 5) * many);
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + R(), v = 70 + R() * 80; this.bit(FX.shard, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, g: 260, drag: 1.4, life: 0.34 + R() * 0.2, s0: 12 + R() * 5, s1: 5, rot: a, vr: 14 * (R() - 0.5), c }); }
    } else if (e.t === 'blast') {
      const [x, y0] = pt(e.x, e.y), y = y0 - (e.look === 17 ? 2 : LIFT), wet = e.look === 19 || e.look === 20, c = wet ? 0xbfeaff : e.look === 5 ? 0xe3f59a : 0xffe08a;
      this.bit(-1, x, y, { life: 0.24, s0: e.r * 0.5, s1: e.r * 1.05, c, a: 0.95 }); this.bit(FX.snap, x, y, { life: 0.14, s0: e.r * 1.1, s1: e.r * 1.9, rot: R() * 6, c: 0xffffff, a: 0.85 });
      for (let i = 0; i < Math.min(7, e.r / 6) * many; i++) { const a = R() * 6.28, v = e.r * (1 + R() * 1.6); this.bit(wet ? FX.bubble : FX.puff, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, drag: 3, life: 0.3 + R() * 0.22, s0: e.r * 0.5, s1: e.r * (wet ? 0.2 : 0.85), a: 0.75, c }); }
    } else if (e.t === 'tink') { if (R() < 0.5) { const [x, y] = pt(e.x, e.y); this.bit(FX.spark, x + R() * 10 - 5, y - LIFT + R() * 10 - 5, { life: 0.16, s0: 7, s1: 16, rot: R(), c: 0xffffff }); }
    } else if (e.t === 'pulse') {
      const [x, y] = pt(e.tower.x, e.tower.y), hot = e.tower.def.id === 'cactus', spore = e.tower.def.id === 'toadstool', c = e.chill ? 0xd8f3ff : hot ? 0xff9a3a : spore ? 0xc79bff : 0xd8f3ff;
      this.bit(-2, x, y, { life: 0.34, s0: e.r * 0.3, s1: e.r, c, a: hot ? 0.75 : 0.6 });
      for (let i = 0; i < (hot ? 14 : 10) * many; i++) { const a = R() * 6.28, v = e.r * (1.6 + R()); this.bit(hot ? FX.puff : spore ? FX.zzz : FX.flake, x, y - 8, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.4, life: 0.4 + R() * 0.25, s0: hot ? 14 : 9, s1: hot ? 5 : 7, rot: a, vr: 4 * (R() - 0.5), c: hot ? (i % 2 ? 0xffd84a : 0xff7a2a) : c, a: 0.9 }); }
    } else if (e.t === 'dart') {
      const [x, y] = pt(e.x, e.y), [tx, ty] = pt(e.tx, e.ty), l = Math.hypot(tx - x, ty - y);
      this.bit(FX.white, (x + tx) / 2, (y + ty) / 2 - LIFT, { life: 0.13, s0: 3.4, s1: 0.6, sx: l, rot: Math.atan2(ty - y, tx - x), c: e.look ? 0xffe98a : 0xf4ffd8, a: 0.85 }); this.bit(FX.spark, tx, ty - LIFT, { life: 0.15, s0: 16, s1: 30, rot: R() * 3 });
    } else if (e.t === 'leak') { this.hurt = 0.5; this.shake = Math.max(this.shake, Math.min(8, 2 + e.lives * 0.4)); const [x, y] = pt(e.x, e.y); for (let i = 0; i < 6; i++) this.bit(FX.puff, x, y - 16, { vx: 90 * (R() - 0.5), vy: -50 * R(), life: 0.4, s0: 14, s1: 24, c: 0xffa27a, a: 0.8 }); }
    else if (e.t === 'pay') { const [x, y] = pt(e.x, e.y); for (let i = 0; i < 5; i++) this.bit(-3, x, y - 26, { vx: 70 * (R() - 0.5), vy: -60 - 50 * R(), g: 240, life: 0.6, s0: 13, s1: 11, vr: 4 * (R() - 0.5) }); }
    else if (e.t === 'ability') {
      this.shake = Math.max(this.shake, 4); const [x, y] = pt(e.tower.x, e.tower.y); this.bit(-1, x, y, { life: 0.6, s0: 10, s1: 200, c: 0xfff2b0, a: 0.8 });
      const [mw, mh] = pt(W, H), f = e.id === 'midwinter' ? FX.flake : e.id === 'sneeze' ? FX.wind : e.id === 'overgrow' ? FX.leaf : 0;
      if (f) for (let i = 0; i < 60 * many; i++) this.bit(f, R() * mw, R() * mh, { vx: e.id === 'sneeze' ? -200 : 20 * (R() - 0.5), vy: 20 + 20 * R(), life: 0.6 + R() * 0.8, s0: 10 + R() * 16, s1: 8, rot: e.id === 'sneeze' ? 0 : R() * 6, vr: R(), c: f === FX.leaf ? 0xa8f06a : 0xffffff, a: 0.85 });
    } else if (e.t === 'win') this.confetti();
  }
  confetti(): void { if (this.fewer) return; const [mw, mh] = this.upright ? [H, W] : [W, H], cs = [0xff5f7a, 0xffd23f, 0x4fc3ff, 0x7ddc4f, 0xb48cff]; for (let i = 0; i < 160; i++) this.bit(i % 3 ? FX.petal : FX.leaf, Math.random() * mw, -40 - Math.random() * mh * 0.8, { vx: 30 * (Math.random() - 0.5), vy: 70 + 50 * Math.random(), life: 4 + Math.random() * 2, s0: 11, s1: 10, rot: Math.random() * 6, vr: 5 * (Math.random() - 0.5), c: cs[i % 5] }); }
  sparkle(t: Tower, big: boolean): void { const [x, y] = this.upright ? [t.y, t.x] : [t.x, t.y]; for (let i = 0; i < (big ? 14 : 8); i++) { const a = (i / (big ? 14 : 8)) * 6.28, v = big ? 90 : 60; this.bit(big ? FX.spark : FX.puff, x, y - 10, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3, life: 0.45, s0: big ? 15 : 13, s1: big ? 5 : 20, c: big ? 0xffe98a : 0xfff6df, a: big ? 1 : 0.7 }); } }

  // ---- The frame ----

  frame(g: Game, mix: number, dt: number, o: Overlay): void {
    if (this.batch.lost || !this.ground) return;
    this.time += dt; this.popsNow = 0;
    this.slide += (this.slideTo - this.slide) * Math.min(1, dt * 12); if (Math.abs(this.slideTo - this.slide) < 0.4) this.slide = this.slideTo;
    this.shake = this.calm ? 0 : Math.max(0, this.shake - dt * 22); this.hurt = Math.max(0, this.hurt - dt);
    const b = this.batch, S = this.scale, k = this.shake * this.dpr * 0.6, ox = this.ox, oy = this.oy;
    if (k > 0) { this.ox += Math.sin(this.time * 71) * k; this.oy += Math.cos(this.time * 83) * k; }
    b.begin(this.w, this.h);
    const gh = this.ground.h / this.gx, gw = this.ground.w / this.gx;
    b.draw(this.ground, 0, 0, 1, 1, gw / 2 + this.ox - ox, gh / 2 - this.slide * this.dpr + this.oy - oy, gw, gh);
    if (g.round === 0 || (!g.running && g.round < 2)) this.arrows(g);
    for (const p of g.piles) { const x = this.sx(p.x, p.y), y = this.sy(p.x, p.y), s = (p.atk.look === 18 ? 60 : 44) * S * (0.72 + 0.28 * Math.min(1, p.left / p.full)); this.disc(x, y + 3 * S, 13, INK, 0.25, 0, 0.6); this.cell(this.art.shot, p.atk.look, x, y, s, s, (p.id * 2.4) % 6.28); }
    const focus = o.selected ?? o.hover;
    if (focus && g.towers.includes(focus)) this.reach(focus.x, focus.y, focus.stats.range, 0xffffff, focus.def.id === 'squirrel' && !focus.levels[1]);
    this.pumpkin(g);
    const ts = [...g.towers].sort((p, q) => (this.upright ? p.x - q.x : p.y - q.y));
    for (const t of ts) this.disc(this.sx(t.x, t.y) + 3 * S, this.sy(t.x, t.y) + 3 * S, 25, INK, 0.42, 0.1, 0.55);
    for (const t of ts) this.tower(g, t, dt, t === o.selected);
    for (const s of g.shots) if (s.mode === 'roll') this.shot(s, mix);
    this.balloons(g, mix);
    this.gates(g);
    for (const s of g.shots) if (s.mode !== 'roll') this.shot(s, mix);
    this.particles(dt);
    if (o.ghost) this.ghost(o.ghost);
    b.flush(); this.ox = ox; this.oy = oy;
  }
  private arrows(g: Game): void {
    for (const p of g.map.paths) for (let d = (this.time * 46) % 74; d < p.length - 12; d += 74) {
      const x = this.sx(p.x(d), p.y(d)), y = this.sy(p.x(d), p.y(d)), x2 = this.sx(p.x(d + 6), p.y(d + 6)), y2 = this.sy(p.x(d + 6), p.y(d + 6)), a = Math.min(1, d / 60, (p.length - d) / 60);
      this.fx(FX.chevron, x, y, 21 * this.scale, 21 * this.scale, Math.atan2(y2 - y, x2 - x), 0.75 * a);
    }
  }
  private reach(x: number, y: number, r: number, color: number, none = false): void {
    if (none || r > 2000) return;
    this.batch.draw(this.fxTex, 0, 0, 0, 0, this.sx(x, y), this.sy(x, y), r * 2 * this.scale, r * 2 * this.scale, 0, 0.62, color, 4);
  }
  /** Balloons come out from behind a hedge, so nobody sees them appear. */
  private gates(g: Game): void {
    const s = this.art.prop, p0 = g.map.theme === 'winter' ? 7 : g.map.theme === 'night' ? 11 : g.map.theme === 'shore' ? 9 : 6, S = this.scale;
    for (const p of g.map.paths) {
      const dx = p.xs[8] - p.xs[0], dy = p.ys[8] - p.ys[0], l = Math.hypot(dx, dy) || 1, spots = [-25, 25, -9, 11].map((o, i) => [p.xs[0] - (dy / l) * o - (dx / l) * (i < 2 ? 4 : -4), p.ys[0] + (dx / l) * o - (dy / l) * (i < 2 ? 4 : -4)]).sort((a, b) => this.sy(a[0], a[1]) - this.sy(b[0], b[1]));
      for (const [wx, wy] of spots) { const z = 84 * S; this.cell(s, p0, this.sx(wx, wy), this.sy(wx, wy) - (s.base / s.span) * z * 0.7, z, z); }
    }
  }
  private pumpkin(g: Game): void {
    const e = g.map.end, x = this.sx(e.x, e.y), y = this.sy(e.x, e.y), S = this.scale, s = this.art.prop, h = this.hurt > 0 ? Math.sin(this.hurt * 60) * 3 * S : 0, sq = 1 + 0.02 * Math.sin(this.time * 2.2), z = 92 * S;
    this.disc(x + 4 * S, y + 4 * S, 34, INK, 0.4, 0.1, 0.6);
    this.cell(s, 20, x + h, y - (s.base / s.span) * z * sq, z / sq, z * sq, 0, 1, this.hurt > 0.3 ? 0xffb0a0 : 0xffffff);
  }
  private tower(g: Game, t: Tower, dt: number, picked: boolean): void {
    const S = this.scale, s = this.art[t.def.id as SheetName], x = this.sx(t.x, t.y), y = this.sy(t.x, t.y);
    let born = this.born.get(t.id); if (born === undefined) { born = g.tick < 2 ? 1 : 0; this.born.set(t.id, born); if (!born) this.sparkle(t, false); }
    if (born < 1) this.born.set(t.id, (born = Math.min(1, born + dt * 2.6)));
    const lv = t.levels[0] * 5 + t.levels[1], was = this.seenLevels.get(t.id); if (was !== undefined && was !== lv) { this.born.set(t.id, 0.25); this.sparkle(t, true); } this.seenLevels.set(t.id, lv);
    const spring = born < 1 ? 1 + Math.sin(born * 9.5) * 0.28 * (1 - born) - (1 - born) ** 4 * 0.5 : 1;
    const act = t.fired > 0, kick = act ? t.fired / 0.16 : 0;
    // Look towards the target, and glance about when there is nothing to do.
    let ax = Math.cos(t.angle), ay = Math.sin(t.angle); if (this.upright) [ax, ay] = [ay, ax];
    if (!g.running) { const look = Math.sin(this.time * 0.35 + t.id * 1.7); ax = look > 0 ? 0.5 : -0.5; ay = 0.86; }
    const a = Math.atan2(Math.abs(ax), ay), turn = a < 0.95 ? 0 : a < 2.05 ? 1 : 2, flip = ax < 0;
    const breath = 1 + 0.022 * Math.sin(this.time * 2.6 + t.id * 1.3), z = TOWER * S * spring * (s.span / 3.2), wide = (1 + 0.07 * kick) / breath, tall = breath * (1 - 0.06 * kick);
    const kx = -ax * kick * 3 * S, ky = -ay * kick * 3 * S, up = (s.base / s.span) * z * tall;
    if (t.wild > 0) this.disc(x, y - 8 * S, 34, 0xc8ff6a, 0.55 + 0.2 * Math.sin(this.time * 9), 0, 1, 0.7);
    if (picked) this.ring(x, y + 1 * S, 27 + Math.sin(this.time * 5), 3, 0xffffff, 0.95);
    this.cell(s, defenderCell(t.levels, turn, act), x + kx, y + ky - up + 3 * S, z * wide, z * tall, 0, 1, 0xffffff, 0, flip);
    if (t.own.ability && t.charge <= 0 && g.running) this.fx(FX.spark, x + 17 * S, y - 32 * S, 17 * S * (1 + 0.2 * Math.sin(this.time * 6)), 17 * S * (1 + 0.2 * Math.sin(this.time * 6)), this.time, 1, 0xffe14a);
    // Upgrade steps show as beads at its feet.
    const n = t.levels[0] + t.levels[1];
    for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 6.4 * S, py = y + 14 * S, first = i < t.levels[0]; this.disc(px, py, 3.7, INK, 0.95, 0.9); this.disc(px, py - 0.3 * S, 2.5, first ? 0xb6f24a : 0xffb03a, 1, 0.9); }
  }
  private balloons(g: Game, mix: number): void {
    const S = this.scale, bs = g.balloons, sheet = this.art.balloon, paths = g.map.paths, shade = isDark(g.map.theme) ? 0.42 : 0.3;
    for (const b of bs) if (!KINDS[b.kind].boss) { const p = paths[b.path], d = b.was + (b.dist - b.was) * mix; this.disc(this.sx(p.x(d), p.y(d)) + 2 * S, this.sy(p.x(d), p.y(d)) + 7 * S, 11, INK, b.mist ? shade * 0.5 : shade, 0.15, 0.55); }
    for (let i = bs.length - 1; i >= 0; i--) {
      const b = bs[i], k = KINDS[b.kind]; if (k.boss) continue;
      const p = paths[b.path], d = b.was + (b.dist - b.was) * mix, x = this.sx(p.x(d), p.y(d)), still = b.freeze > 0 || b.stun > 0;
      const bob = still ? 0 : Math.sin(this.time * 3 + b.id) * 1.4, y = this.sy(p.x(d), p.y(d)) - (LIFT + bob) * S, h = 47 * (k.r / 13) * S, w = (h * sheet.w) / sheet.h;
      const rot = still ? (b.stun > 0 ? Math.sin(this.time * 24 + b.id) * 0.1 : 0) : Math.sin(this.time * 2.1 + b.id * 1.7) * 0.09;
      const cellNo = b.kind === GOURD ? 12 + (b.hp < 4.1 ? 2 : b.hp < 8.1 ? 1 : 0) : b.kind, cold = !(k.resist & CHILL);
      const tint = b.freeze > 0 && cold ? 0x9fdcff : b.slowFor > 0 && cold ? (b.slow === 0.5 || b.slow === 0.35 ? 0xffe0a0 : 0xd8ecff) : b.burnFor > 0 ? 0xffc9a0 : 0xffffff;
      if (b.wind && !still) this.fx(FX.wind, x - 12 * S, y, 24 * S, 18 * S, 0, 0.6);
      this.cell(sheet, cellNo, x, y, w, h, rot, b.mist ? 0.5 : 1, tint, b.hurt > 0 && k.hp > 1 ? 0.45 : 0);
      if (b.mist) { const q = this.time * 1.5 + b.id; this.fx(FX.mist, x + Math.sin(q) * 5 * S, y + 7 * S, 40 * S, 30 * S, 0, 0.8); this.fx(FX.mist, x - Math.sin(q * 0.8) * 6 * S, y - 8 * S, 32 * S, 24 * S, 0, 0.55); }
      if (b.sprout) this.fx(FX.sprout, x + 1 * S, y - 20 * S, 21 * S, 21 * S, Math.sin(this.time * 4 + b.id) * 0.2);
      if (b.freeze > 0 && cold) this.fx(FX.flake, x, y - 1 * S, 19 * S, 19 * S, b.id, 0.9);
    }
    for (let i = bs.length - 1; i >= 0; i--) if (KINDS[bs[i].kind].boss) this.boss(g, bs[i], mix);
  }
  private boss(g: Game, b: Balloon, mix: number): void {
    const S = this.scale, n = b.kind - MARROW, s = this.art[BOSSES[n]], p = g.map.paths[b.path], d = b.was + (b.dist - b.was) * mix, x = this.sx(p.x(d), p.y(d)), y0 = this.sy(p.x(d), p.y(d));
    const x2 = this.sx(p.x(d + 14), p.y(d + 14)) - this.sx(p.x(d - 14), p.y(d - 14)), y2 = this.sy(p.x(d + 14), p.y(d + 14)) - this.sy(p.x(d - 14), p.y(d - 14)), a = Math.atan2(Math.abs(x2), y2);
    const turn = Math.min(4, Math.round(a / 0.7854)), hp = b.hp / b.maxHp, stage = hp > 0.75 ? 0 : hp > 0.5 ? 1 : hp > 0.25 ? 2 : 3, z = [128, 164, 142, 214][n] * S, y = y0 - (12 + Math.sin(this.time * 1.7 + b.id) * 3) * S;
    this.disc(x + 6 * S, y0 + 16 * S, KINDS[b.kind].r * 1.15, INK, 0.36, 0.1, 0.55);
    if (b.kind === AUBERGINE) for (let i = 0; i < 4; i++) { const q = (this.time * 0.9 + i * 0.25) % 1, r = 92 * (1 - q * 0.3); this.fx(FX.wind, x + Math.cos(i * 1.7 + this.time) * r * 0.7 * S, y + Math.sin(i * 1.7 + this.time) * r * 0.5 * S, 34 * S, 26 * S, 0, 0.55 * Math.sin(q * 3.14)); }
    this.cell(s, stage * s.cols + turn, x, y, z, z, Math.sin(this.time * 1.3 + b.id) * 0.03, b.mist ? 0.6 : 1, b.freeze > 0 ? 0xbfe6ff : 0xffffff, b.hurt > 0 ? 0.28 : 0, x2 < 0 && turn > 0 && turn < 4);
    if (stage === 3 && !this.fewer && Math.random() < 0.2) this.bit(FX.puff, (x - this.ox) / S + 20 * (Math.random() - 0.5), (y - this.oy + this.slide * this.dpr) / S, { vy: -30, life: 0.7, s0: 8, s1: 22, c: 0x9a8f98, a: 0.55 });
    const bw = [46, 62, 52, 92][n] * S, bh = 7 * S, by = y - z * 0.36, f = this.fxTex;
    const bar = (w: number, h: number, bx: number, c: number, al = 1) => this.batch.draw(f, (2.5 * FX_CELL) / f.w, (2.5 * FX_CELL) / f.h, (2.6 * FX_CELL) / f.w, (2.6 * FX_CELL) / f.h, bx, by, w, h, 0, al, c);
    bar(bw + 4 * S, bh + 4 * S, x, INK, 0.92); bar(bw, bh, x, 0x5b3a4a); bar(bw * hp, bh, x - (bw * (1 - hp)) / 2, hp > 0.5 ? 0x8fe04a : hp > 0.25 ? 0xffc53a : 0xff5a4a);
  }
  private shot(s: Shot, mix: number): void {
    const S = this.scale, wx = s.px + (s.x - s.px) * mix, wy = s.py + (s.y - s.py) * mix, x = this.sx(wx, wy), y = this.sy(wx, wy) - LIFT * S, sh = this.art.shot;
    let vx = s.vx, vy = s.vy; if (this.upright) [vx, vy] = [vy, vx]; const rot = Math.atan2(vy, vx);
    if (s.mode === 'gust') { const a = Math.min(1, s.age * 8, s.left * 5); for (let i = 0; i < 3; i++) this.fx(FX.wind, x + Math.sin(i * 2 + s.age * 9) * 9 * S, y + (i - 1) * s.atk.radius * 0.55 * S, 46 * S, 34 * S, rot, 0.8 * a); return; }
    if (s.mode === 'roll') { const z = s.atk.radius * 3.75 * S; this.disc(x + 4 * S, y + (LIFT + 6) * S, s.atk.radius * 1.1, INK, 0.4, 0.1, 0.6); this.cell(sh, s.look, x, y + 4 * S, z, z, -s.dist * 0.055 * (this.upright ? -1 : 1)); return; }
    if (s.mode === 'lob') { const t = s.age / (s.age + s.left), arc = 4 * t * (1 - t) * Math.min(46, 14 + s.age * 60 + s.left * 60), z = (s.atk.scatter ? 36 : 30) * S * (s.atk.radius < 23 ? 0.65 : 1); this.disc(x, y + LIFT * S, 7, INK, 0.25, 0, 0.6); this.cell(sh, s.look, x, y - arc * S, z, z, s.age * 9); return; }
    const z = (s.mode === 'bees' ? (s.look === 10 ? 34 : 36) : s.look === 19 ? 27 : s.look === 20 ? 34 : s.look === 2 ? 40 : 31) * S;
    if (s.mode === 'bees' && s.look === 8) { const left = vx < 0; this.cell(sh, 8, x, y, z, z * (left ? -1 : 1) * (1 + 0.12 * Math.sin(this.time * 50 + s.id)), rot); return; }
    this.cell(sh, s.look, x, y, z, z, rot);
  }
  private particles(dt: number): void {
    const S = this.scale, oy = this.oy - this.slide * this.dpr;
    for (const b of this.bits) {
      if (!b.on) continue;
      if ((b.t += dt) >= b.life) { b.on = false; continue; }
      b.vy += b.g * dt; const f = Math.max(0, 1 - b.drag * dt); b.vx *= f; b.vy *= f; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
      const q = b.t / b.life, e = 1 - (1 - q) ** 2, s = b.s0 + (b.s1 - b.s0) * e, a = b.a * (q < 0.5 ? 1 : 1 - (q - 0.5) * 2), x = b.x * S + this.ox, y = b.y * S + oy;
      if (b.f === -1) this.ring(x, y, s, 5 * (1 - q) + 1, b.c, a);
      else if (b.f === -2) this.batch.draw(this.fxTex, 0, 0, 0, 0, x, y, s * 2 * S, s * 2 * S, 0, a * 0.7, b.c, 4);
      else if (b.f === -3) this.cell(this.art.icon, 0, x, y, s * S * 1.4, s * S * 1.4, b.rot, a);
      else this.fx(b.f, x, y, (b.sx > 1 ? b.sx : s) * S, s * S, b.rot, a, b.c);
    }
  }
  private ghost(h: Ghost): void {
    const d = DEFENDERS[h.kind], s = this.art[d.id as SheetName], S = this.scale, x = this.sx(h.x, h.y), y = this.sy(h.x, h.y), z = TOWER * S * (s.span / 3.2), r = d.base().range;
    this.reach(h.x, h.y, r, h.ok ? 0xffffff : 0xff4a4a);
    this.disc(x, y, d.r + 5, h.ok ? 0x9dff5a : 0xff3a3a, 0.75, 0.75);
    this.cell(s, 0, x, y - (s.base / s.span) * z + 3 * S - Math.abs(Math.sin(this.time * 4)) * 2 * S, z, z, 0, h.ok ? 0.95 : 0.72, h.ok ? 0xffffff : 0xff9a9a);
  }
}
