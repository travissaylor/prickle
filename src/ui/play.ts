import { KINDS } from '../sim/balloons.ts';
import { ABILITIES, DEFENDERS } from '../sim/defenders.ts';
import { AIMS, DT, Game, LEVELS, type Event, type Level, type Saved, type Tower } from '../sim/game.ts';
import { HINTS } from '../sim/rounds.ts';
import { depthOf, starsLeft, stopOf, twistNote, twistsOf } from '../sim/trail.ts';
import { cellUrl, portrait, type Art } from '../render/art.ts';
import type { Ghost, View } from '../render/view.ts';
import type { Sound } from '../audio/sound.ts';
import { data, defenderOpen, store } from '../store.ts';
import { ICON, h, num } from './dom.ts';
import { Coach } from './coach.ts';
import { twistPic } from './pics.ts';

const SPEEDS = [1, 2, 3], HOLD = 74;
export interface PlayHooks { pause: () => void; done: (won: boolean) => void }

/** One game on screen: the counters, the tray, placing, the upgrade panel and the clock. */
export class Play {
  game!: Game; selected: Tower | null = null; hover: Tower | null = null; paused = false; speed = 0; demo = false; /** Stars the last win was worth. */ gained = 0;
  private acc = 0; private ghost: Ghost | null = null; private mode: 'none' | 'drag' | 'adjust' = 'none'; private grab: { id: number; x: number; y: number; gx: number; gy: number; moved: boolean } | null = null;
  private trail: { t: number; x: number; y: number }[] = []; private shown: Record<string, string> = {}; private panelKey = ''; private abilityKey = ''; private toastTimer = 0; private openedAt = 0;
  readonly root: HTMLElement; private el: Record<string, HTMLElement> = {}; private tray: HTMLButtonElement[] = []; private coach: Coach | null = null; private glide = 0;
  upright = true; private wide = false; private lastHurt = 0;

  constructor(readonly view: View, readonly art: Art, readonly sound: Sound, readonly hooks: PlayHooks) {
    const e = this.el, icon = (n: number, c = '') => h('img', { src: cellUrl(art, 'icon', n), class: c, alt: '', draggable: 'false' });
    e.lives = h('b'); e.cash = h('b'); e.round = h('b');
    e.pause = h('button', { class: 'round-btn', 'aria-label': 'Pause', html: ICON.pause, onclick: () => hooks.pause() });
    e.bar = h('div', { class: 'bar' }, h('div', { class: 'count lives', title: 'Lives' }, icon(1), e.lives), h('div', { class: 'count cash', title: 'Seeds' }, icon(0), e.cash), h('div', { class: 'count round' }, h('span', {}, 'Round'), e.round), e.pause);
    e.tray = h('div', { class: 'tray', role: 'toolbar', 'aria-label': 'Defenders' });
    DEFENDERS.forEach((d, i) => {
      const b = h('button', { class: 'pick', 'data-id': d.id, 'aria-label': `${d.name}, ${d.job}` }, h('img', { src: portrait(art, i), alt: '', draggable: 'false' }), h('span', { class: 'name' }, d.name), h('span', { class: 'price' }), d.water && h('i', { class: 'wet', html: ICON.drop }), h('kbd', {}, d.key));
      b.addEventListener('pointerdown', (ev) => this.pickDown(ev, i)); b.addEventListener('click', (ev) => { if (ev.detail === 0) this.tapPick(i); });
      this.tray.push(b); e.tray.append(b);
    });
    e.panel = h('div', { class: 'panel', hidden: true }); e.confirm = h('div', { class: 'confirm', hidden: true });
    e.go = h('button', { class: 'go', 'aria-label': 'Start round', onclick: () => this.go() });
    e.auto = h('button', { class: 'auto', 'aria-label': 'Start rounds automatically', onclick: () => this.setAuto(!this.game.auto) }, h('span', { html: ICON.auto }), h('em', {}, 'Auto'));
    e.dock = h('div', { class: 'dock' }, h('div', { class: 'slot' }, e.tray, e.panel, e.confirm), h('div', { class: 'side' }, e.go, e.auto));
    e.abilities = h('div', { class: 'abilities' }); e.toast = h('div', { class: 'toast', role: 'status' }); e.hint = h('div', { class: 'hint', hidden: true }); e.edge = h('div', { class: 'edge' });
    this.root = h('div', { class: 'play' }, e.edge, e.bar, e.abilities, e.hint, e.toast, e.dock);
    e.dock.addEventListener('pointerdown', (ev) => ev.stopPropagation());
    // Safari sends the click of a tap to whatever is under the finger afterwards, so a panel that just opened must not take it.
    for (const box of [e.panel, e.confirm]) box.addEventListener('click', (ev) => { if (ev.detail > 0 && performance.now() - this.openedAt < 320) { ev.stopPropagation(); ev.preventDefault(); } }, { capture: true });
    this.listen();
  }

  start(map: string, level: Level, run?: Saved): void {
    this.show(run ? Game.load(run) : new Game(map, level, (Math.random() * 2 ** 31) | 0, data.progress.boons));
    this.game.auto = data.settings.auto; this.speed = 0; this.acc = 0; this.shown = {}; this.abilityKey = ''; this.el.hint.hidden = true; this.el.toast.classList.remove('on');
    this.coach?.stop(); this.coach = !run && !data.progress.taught ? new Coach(this, this.root) : null;
    if (!run) { data.progress.games++; data.run = null; store(); }
    this.layout(); this.save();
    const at = stopOf(map), ts = twistsOf(at.stop, at.side); if (ts.length && !run && !this.coach) this.hint(twistPic(this.art, ts[0].id), ts.map((t) => t.name).join(' and '), ts.map((t) => twistNote(t, at)).join(' '));
  }
  /** Puts another game on screen. Whatever was open belongs to the old one, and its buttons would do nothing here. */
  show(game: Game): void { this.select(null); this.hover = null; this.cancelPlacing(); this.game = game; this.paused = false; this.view.forget(); }
  save(): void { if (this.demo || this.game.over === 'lost') return; data.run = this.game.over === 'won' ? null : this.game.save(); store(); }

  // ---- Layout ----

  layout(): void {
    const w = innerWidth, H = innerHeight, probe = getComputedStyle(document.getElementById('safe')!), s = { t: parseFloat(probe.paddingTop), r: parseFloat(probe.paddingRight), b: parseFloat(probe.paddingBottom), l: parseFloat(probe.paddingLeft) };
    this.upright = H > w; this.wide = !this.upright;
    const root = this.root.style, cls = this.root.classList; let area;
    if (this.upright) {
      const top = s.t + 48, foot = Math.max(s.b - 8, 6), tall = H - top - 126 - foot >= w * 1.5 * 0.92, dock = (tall ? 126 : 70) + foot;
      cls.toggle('tall', tall); area = { x: 0, y: top, w, h: H - top - dock };
      root.setProperty('--dock', `${dock}px`);
    } else {
      cls.remove('tall'); const side = Math.round(Math.max(H < 375 ? 222 : 184, Math.min(300, w * 0.2))) + Math.max(0, s.r - 10), foot = s.b * 0.6;
      root.setProperty('--side', `${side}px`); area = { x: s.l, y: 0, w: w - s.l - side, h: H - foot };
    }
    cls.toggle('wide', this.wide); cls.toggle('roomy', this.wide && H > 560); cls.toggle('squat', this.wide && H < 375);
    for (const k of ['t', 'r', 'b', 'l'] as const) root.setProperty(`--s${k}`, `${s[k]}px`);
    if (this.game) this.view.layout(this.game, w, H, Math.min(devicePixelRatio || 1, 3), area, this.upright);
    this.panelKey = '';
  }

  // ---- The clock ----

  frame(dt: number): void {
    const g = this.game; if (!g) return;
    if (!this.paused) {
      this.acc = Math.min(this.acc + dt * SPEEDS[this.speed], DT * 9);
      while (this.acc >= DT) { this.acc -= DT; g.step(); if (g.events.length) { for (const e of g.events) this.heard(e); g.events.length = 0; } if (g.over) { this.acc = 0; break; } }
    }
    if (this.selected && !g.towers.includes(this.selected)) this.select(null);
    this.view.frame(g, this.paused || g.over ? 1 : this.acc / DT, this.paused ? 0 : dt, { selected: this.selected, hover: this.hover, ghost: this.ghost, time: 0 });
    if (!this.demo) this.refresh();
    this.coach?.tick();
  }
  private heard(e: Event): void {
    this.view.react(e); if (this.demo) return;
    const s = this.sound, p = data.progress;
    switch (e.t) {
      case 'pop': if (e.big) s.play('bossPop'); else s.pop(e.kind); if (!p.met.includes(e.kind)) p.met.push(e.kind); break;
      case 'fire': if (e.mode === 'shot' || e.mode === 'ring' || e.mode === 'trap') s.play('shot'); else if (e.mode === 'gust') s.play('gust'); else if (e.mode === 'roll') s.play('roll'); break;
      case 'dart': s.play('dart'); break;
      case 'blast': s.play('blast'); break;
      case 'pulse': s.play(e.chill ? 'frost' : 'heat'); break;
      case 'tink': s.play('tink'); break;
      case 'hurt': s.play('crack'); break;
      case 'boss': s.play('boss'); if (!p.met.includes(e.kind)) p.met.push(e.kind); this.toast(`${KINDS[e.kind].name} is here!`); break;
      case 'leak': s.play('leak'); this.lastHurt = performance.now(); break;
      case 'ability': s.play(e.id === 'midwinter' ? 'frost' : 'ability'); break;
      case 'roundStart': s.play('start'); this.dropHint(); for (const q of this.game.wave(e.round)) if (!p.met.includes(q.kind)) p.met.push(q.kind); break;
      case 'roundEnd': this.roundEnd(e.round, e.bonus); break;
      case 'win': case 'lose': this.finish(e.t === 'win'); break;
    }
  }
  private roundEnd(round: number, bonus: number): void {
    const p = data.progress, had = DEFENDERS.map((_, i) => defenderOpen(i)), key = `${this.game.map.id}:${this.game.level}`;
    p.rounds++; p.best[key] = Math.max(p.best[key] ?? 0, round);
    this.sound.play('clear'); this.toast(`Round ${round} clear. +${num(bonus)} seeds`);
    const fresh = DEFENDERS.findIndex((_, i) => !had[i] && defenderOpen(i));
    if (fresh >= 0) { this.sound.play('unlock'); this.hint(portrait(this.art, fresh), `New defender: ${DEFENDERS[fresh].name}`, DEFENDERS[fresh].note); }
    else { const n = HINTS[depthOf(this.game.rules, round + 1)]; if (n) { const kind = this.game.wave(round + 1).reduce((a, b) => (b.kind > a.kind ? b : a)).kind; this.hint(kind < 13 ? cellUrl(this.art, 'balloon', kind) : cellUrl(this.art, (['marrow', 'melon', 'aubergine', 'moon'] as const)[kind - 13], 0), `Round ${round + 1}`, n); } }
    this.save();
  }
  private finish(win: boolean): void {
    const g = this.game, p = data.progress, had = starsLeft(p); p.pops += g.pops; this.cancelPlacing(); this.select(null);
    if (win) { (p.medals[g.map.id] ??= {})[g.level] = Math.max(p.medals[g.map.id]?.[g.level] ?? 0, 1); this.sound.play('win'); } else this.sound.play('lose');
    this.gained = starsLeft(p) - had; data.run = null; store();
    window.setTimeout(() => this.hooks.done(win), win ? 900 : 500);
  }

  // ---- Buttons ----

  go(): void {
    const g = this.game; if (this.paused || g.over) return;
    if (!g.running) { if (this.mode === 'adjust') this.cancelPlacing(); g.startRound(); } else { this.speed = (this.speed + 1) % SPEEDS.length; this.sound.play('click'); }
  }
  setAuto(on: boolean): void { this.game.auto = data.settings.auto = on; this.game.autoWait = 0; store(); this.sound.play('click'); this.toast(on ? 'Rounds start on their own' : 'You start each round'); }
  toast(text: string): void { const t = this.el.toast; t.textContent = text; t.classList.add('on'); clearTimeout(this.toastTimer); this.toastTimer = window.setTimeout(() => t.classList.remove('on'), 1900); }
  private hint(img: string, title: string, text: string): void {
    const e = this.el.hint; e.replaceChildren(h('img', { src: img, alt: '' }), h('div', {}, h('b', {}, title), h('p', {}, text)), h('button', { class: 'x', 'aria-label': 'Close', html: ICON.close, onclick: () => { e.hidden = true; } })); e.hidden = false; this.hintAt = performance.now();
  }
  /** A tip stays readable for a few seconds even when rounds start on their own. */
  private dropHint(): void { const e = this.el.hint, at = this.hintAt; window.setTimeout(() => { if (this.hintAt === at) e.hidden = true; }, Math.max(0, 5000 - (performance.now() - at))); }
  private hintAt = 0;
  button(id: string): HTMLElement { return this.tray[DEFENDERS.findIndex((d) => d.id === id)] ?? this.el[id]; }

  select(t: Tower | null): void {
    if (t === this.selected) return;
    this.selected = t; this.panelKey = ''; this.openedAt = performance.now(); if (t) { this.sound.play('click'); this.cancelPlacing(); }
    if (!t) { this.view.slideTo = 0; this.el.panel.hidden = true; this.el.tray.hidden = false; this.root.classList.remove('picked'); }
  }
  private buy(path: 0 | 1): void {
    const t = this.selected; if (!t) return;
    if (!this.game.canGrow(t.levels, path)) return this.sound.play('no');
    const cost = this.game.upgradeCost(t, path);
    if (this.game.upgrade(t, path)) { this.sound.play('upgrade'); this.save2(); } else { this.sound.play('no'); this.toast(`${num(cost - this.game.cash)} more seeds needed`); }
  }
  /** Between rounds, purchases are saved straight away. A round in progress is replayed from its start. */
  private save2(): void { if (!this.game.running) this.save(); }
  private sellNow(): void { const t = this.selected; if (!t) return; const v = this.game.sell(t); this.select(null); this.sound.play('sell'); this.toast(`+${num(v)} seeds`); this.save2(); }

  private put(key: string, el: HTMLElement, v: string): void { if (this.shown[key] !== v) { this.shown[key] = v; el.textContent = v; } }
  private refresh(): void {
    const g = this.game, e = this.el;
    this.put('lives', e.lives, num(g.lives)); this.put('cash', e.cash, num(g.cash)); this.put('round', e.round, g.free ? `${g.round}` : `${Math.max(1, g.round + (g.running || g.over || !g.round ? 0 : 0))}/${g.rules.win}`);
    e.edge.classList.toggle('on', performance.now() - this.lastHurt < 260 && !data.settings.calm);
    const go = g.running ? `s${this.speed}` : 'go';
    if (this.shown.go !== go) { this.shown.go = go; e.go.classList.toggle('run', g.running); e.go.innerHTML = g.running ? `<b>${SPEEDS[this.speed]}×</b><em>Speed</em>` : `${ICON.play}<em>Start</em>`; e.go.setAttribute('aria-label', g.running ? `Speed ${SPEEDS[this.speed]} times. Tap to change` : 'Start round'); }
    if (this.shown.auto !== `${g.auto}`) { this.shown.auto = `${g.auto}`; e.auto.classList.toggle('on', g.auto); e.auto.setAttribute('aria-pressed', `${g.auto}`); }
    const wet = g.map.pools.length > 0;
    DEFENDERS.forEach((d, i) => {
      const open = defenderOpen(i), cost = g.price(i), away = g.rules.away.includes(i), st = !open ? 'lock' : away || (d.water && !wet) ? 'dry' : g.cash < cost || g.closed(i) ? 'dear' : 'ok', key = `${st}${open ? cost : d.unlock - data.progress.rounds}`;
      if (this.shown[`t${i}`] === key) return; this.shown[`t${i}`] = key;
      const b = this.tray[i]; b.dataset.state = st; b.querySelector('.price')!.textContent = open ? (away ? 'Away' : num(cost)) : `${d.unlock - data.progress.rounds} to go`;
    });
    this.drawPanel(); this.drawAbilities();
  }
  private drawPanel(): void {
    const t = this.selected, g = this.game, e = this.el.panel; if (!t) return;
    const costs = [g.upgradeCost(t, 0), g.upgradeCost(t, 1)], can = [g.canUpgrade(t, 0), g.canUpgrade(t, 1)], sell = g.sellValue(t);
    const key = [t.id, t.levels, t.aim, costs, can, sell, t.fresh, this.wide, this.root.className].join('|');
    if (key !== this.panelKey) {
      this.panelKey = key; e.hidden = false; this.el.tray.hidden = true; this.root.classList.add('picked');
      const fights = t.own.attacks.some((a) => a.mode !== 'trap' && a.mode !== 'pulse' && a.mode !== 'ring');
      const card = (p: 0 | 1) => {
        const up = t.def.paths[p][t.levels[p]], open = g.canGrow(t.levels, p), young = t.levels[p] === g.rules.steps, full = t.levels[p] >= 4;
        const pips = h('span', { class: 'pips' }, ...[0, 1, 2, 3].map((i) => h('i', { class: i < t.levels[p] ? 'on' : i >= g.rules.steps || (t.levels[1 - p] > 2 && i > 1) ? 'shut' : '' })));
        return h('button', { class: `card p${p} ${full ? 'full' : !open ? 'shut' : can[p] ? 'can' : 'dear'}`, 'data-path': `${p}`, onclick: () => this.buy(p) },
          h('b', {}, full ? 'Fully grown' : open ? up.name : young ? 'Young garden' : 'Path closed'), h('small', {}, full ? `${t.def.pathNames[p]} path complete.` : open ? up.note : young ? `Nobody here grows past step ${g.rules.steps}.` : `This one chose the ${t.def.pathNames[1 - p]} path.`),
          h('span', { class: 'foot' }, !full && open && h('span', { class: 'cost' }, h('img', { src: cellUrl(this.art, 'icon', 0), alt: '' }), num(costs[p]), h('kbd', {}, p ? 'E' : 'Q')), pips));
      };
      const sellB = h('button', { class: `sell ${t.fresh ? 'undo' : ''}` }); let armed = 0;
      const label = () => { sellB.innerHTML = `<em>${t.fresh ? 'Undo' : 'Sell'}</em><b>+${num(this.game.sellValue(t))}</b>`; }; label();
      sellB.addEventListener('click', () => { if (t.fresh || armed) { clearTimeout(armed); this.sellNow(); } else { sellB.classList.add('sure'); sellB.innerHTML = '<em>Tap again</em><b>to sell</b>'; armed = window.setTimeout(() => { armed = 0; sellB.classList.remove('sure'); label(); }, 2400); } });
      this.armSell = () => sellB.click();
      const count = h('small', { class: 'pops' }); this.shown.pops = '';
      e.replaceChildren(
        h('div', { class: 'head' }, h('img', { class: 'face', src: portrait(this.art, t.kind, t.levels), alt: '' }), h('div', { class: 'who' }, h('b', {}, t.def.name), count),
          fights && h('button', { class: 'aim', 'aria-label': `Target ${t.aim}. Tap to change`, onclick: () => this.nextAim() }, h('em', {}, 'Target'), h('b', {}, t.aim[0].toUpperCase() + t.aim.slice(1))),
          sellB, h('button', { class: 'x', 'aria-label': 'Close', html: ICON.close, onclick: () => this.select(null) })),
        h('div', { class: 'cards' }, card(0), card(1)));
      // Slide the garden up only as far as it takes to keep the defender in sight.
      if (this.upright) requestAnimationFrame(() => { if (this.selected !== t) return; const top = e.getBoundingClientRect().top, at = this.view.toScreen(t.x, t.y).y + this.view.slide; this.view.slideTo = Math.max(0, Math.min(180, at + 34 * this.view.unit + 8 - top)); }); else this.view.slideTo = 0;
    }
    const c = e.querySelector('.pops') as HTMLElement | null; if (c) this.put('pops', c, t.def.id === 'squirrel' ? `${num(t.earned)} earned` : t.def.id === 'toadstool' && !t.pops ? 'Helping out' : `${num(t.pops)} pops`);
  }
  private armSell: () => void = () => {};
  private nextAim(): void { const t = this.selected; if (!t) return; t.aim = AIMS[(AIMS.indexOf(t.aim) + 1) % 4]; this.sound.play('click'); this.save2(); }
  private drawAbilities(): void {
    const g = this.game, by = new Map<string, Tower[]>(); for (const t of g.towers) if (t.own.ability) (by.get(t.own.ability) ?? by.set(t.own.ability, []).get(t.own.ability)!).push(t);
    const key = [...by].map(([k, v]) => `${k}${v.length}`).join();
    if (key !== this.abilityKey) {
      this.abilityKey = key;
      this.el.abilities.replaceChildren(...[...by].map(([id, ts]) => h('button', { class: 'ability', 'data-id': id, 'aria-label': ABILITIES[id as keyof typeof ABILITIES].name, title: ABILITIES[id as keyof typeof ABILITIES].note, onclick: () => this.use(id) }, h('img', { src: portrait(this.art, ts[0].kind, ts[0].levels), alt: '' }), h('i'), h('span', {}, ABILITIES[id as keyof typeof ABILITIES].name))));
    }
    for (const b of this.el.abilities.children as unknown as HTMLElement[]) {
      const id = b.dataset.id!, ts = by.get(id)!, wait = Math.min(...ts.map((t) => Math.max(0, t.charge))), part = Math.ceil((wait / ABILITIES[id as keyof typeof ABILITIES].cooldown) * 60) / 60, v = `${part}${g.running}`;
      if (this.shown[`a${id}`] !== v) { this.shown[`a${id}`] = v; b.style.setProperty('--left', `${part * 360}deg`); b.classList.toggle('ready', !part && g.running); }
    }
  }
  private use(id: string): void { const t = this.game.towers.find((q) => q.own.ability === id && this.game.ready(q)); if (this.paused) return; if (!t) return this.sound.play('no'); if (!this.game.running) return this.toast('Save it for the round'); this.game.useAbility(t); }

  // ---- Placing ----

  private refuse(kind: number): boolean {
    const d = DEFENDERS[kind], g = this.game, why = !defenderOpen(kind) ? `${d.name} joins after ${d.unlock - data.progress.rounds} more rounds` : d.water && !g.map.pools.length ? `${d.name} needs a pond` : g.closed(kind) ?? (g.cash < g.price(kind) ? `${num(g.price(kind) - g.cash)} more seeds needed` : null);
    if (why) { this.sound.play('no'); this.toast(why); }
    return !!why;
  }
  private pickDown(ev: PointerEvent, kind: number): void {
    if (this.paused || this.game.over || ev.button) return;
    const b = this.tray[kind], x0 = ev.clientX, y0 = ev.clientY, touch = ev.pointerType !== 'mouse', tray = this.el.tray, from = tray.scrollLeft, over = tray.getBoundingClientRect().top; let live = false, sliding = false, speed = 0, last = { x: x0, t: ev.timeStamp };
    cancelAnimationFrame(this.glide);
    const move = (e: PointerEvent) => {
      if (e.pointerId !== ev.pointerId) return;
      if (!live) {
        const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.hypot(dx, dy) < 9 && !sliding) return;
        // A sideways swipe slides the tray, until the finger leaves it for the garden. iOS would take slanted drags for swipes too, so the browser is not asked to scroll.
        if (touch && tray.scrollWidth > tray.clientWidth + 2 && e.clientY > over - 6 && (sliding || Math.abs(dx) > Math.abs(dy) * 1.3)) {
          sliding = true; tray.scrollLeft = from - dx; const dt = Math.max(1, e.timeStamp - last.t); speed = speed * 0.4 + ((last.x - e.clientX) / dt) * 0.6; last = { x: e.clientX, t: e.timeStamp }; return;
        }
        sliding = false;
        if (this.refuse(kind)) return end();
        live = true; this.select(null); this.mode = 'drag'; this.ghost = { kind, x: -99, y: -99, ok: false }; this.trail = []; b.classList.add('held'); this.root.classList.add('placing');
      }
      const p = this.reachPoint(e.clientX, e.clientY, touch); this.aimGhost(p.x, p.y); this.trail.push({ t: e.timeStamp, x: p.x, y: p.y }); if (this.trail.length > 40) this.trail.shift();
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== ev.pointerId) return; end();
      if (sliding) { if (e.timeStamp - last.t < 80) this.coast(speed * 16); return; }
      if (!live) return this.tapPick(kind);
      // Lifting a finger smears the last few points, so go back to where it rested.
      const rest = touch ? [...this.trail].reverse().find((q) => e.timeStamp - q.t > 55) : null, end2 = this.trail.at(-1);
      if (rest && end2 && Math.hypot(rest.x - end2.x, rest.y - end2.y) < 16) this.aimGhost(rest.x, rest.y);
      this.drop();
    };
    const cancel = (e: PointerEvent) => { if (e.pointerId === ev.pointerId) { end(); if (live) this.cancelPlacing(); } };
    const end = () => { b.classList.remove('held'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
  }
  private coast(v: number): void { this.el.tray.scrollLeft += v; if (Math.abs(v) > 0.4) this.glide = requestAnimationFrame(() => this.coast(v * 0.94)); }
  /** Where a held defender sits: above the finger, and beside it near the bottom edge, never under it. */
  private reachPoint(x: number, y: number, touch: boolean): { x: number; y: number } {
    if (!touch) return { x, y };
    const low = this.wide ? Math.max(0, Math.min(1, (y - (innerHeight - 130)) / 110)) : 0, a = (low * Math.PI) / 2, side = x > innerWidth * 0.25 ? -1 : 1;
    return { x: x + side * Math.sin(a) * HOLD, y: y - Math.cos(a) * HOLD };
  }
  private aimGhost(cx: number, cy: number): void { const p = this.view.toGarden(cx, cy); this.setGhost(p.x, p.y); }
  private setGhost(x: number, y: number): void { const g = this.ghost; if (!g) return; g.x = x; g.y = y; g.ok = !this.game.blocked(g.kind, x, y); if (this.mode === 'adjust') this.drawConfirm(); }
  private inGarden(): boolean { const g = this.ghost!; return g.x > -18 && g.y > -18 && g.x < 738 && g.y < 498; }
  private drop(): void {
    const g = this.ghost!; if (!this.inGarden()) return this.cancelPlacing();
    if (g.ok && !data.settings.confirm) return this.place();
    if (!g.ok) this.sound.play('no');
    this.adjust();
  }
  private adjust(): void { this.mode = 'adjust'; this.openedAt = performance.now(); this.root.classList.add('placing', 'adjusting'); this.el.confirm.hidden = false; this.el.tray.hidden = true; this.shown.confirm = ''; this.drawConfirm(); }
  private place(): void {
    const g = this.ghost!, t = this.game.place(g.kind, g.x, g.y); if (!t) { this.sound.play('no'); return; }
    this.sound.play('place'); if (navigator.vibrate && !data.settings.calm) navigator.vibrate(12);
    const d = t.def; if (!data.progress.seen.includes(d.id)) data.progress.seen.push(d.id);
    this.cancelPlacing(); this.save2();
  }
  cancelPlacing(): void {
    this.ghost = null; this.mode = 'none'; this.grab = null; this.root.classList.remove('placing', 'adjusting'); this.el.confirm.hidden = true; if (!this.selected) this.el.tray.hidden = false;
  }
  private tapPick(kind: number, mouse?: { x: number; y: number }): void {
    if (this.paused || this.game.over) return;
    if (this.ghost?.kind === kind) return this.cancelPlacing();
    if (this.refuse(kind)) return;
    this.select(null); this.sound.play('click'); const s = this.suggest(kind); this.ghost = { kind, ...s, ok: true }; this.adjust();
    if (mouse) this.aimGhost(mouse.x, mouse.y); else this.setGhost(s.x, s.y);
  }
  /** The free spot that covers the most path, to start from. */
  suggest(kind: number): { x: number; y: number } {
    const g = this.game, r = Math.min(130, DEFENDERS[kind].base().range); let best = { x: 360, y: 240 }, top = -1;
    for (let x = 24; x < 700; x += 14) for (let y = 24; y < 460; y += 14) {
      if (g.blocked(kind, x, y)) continue; let n = 0; for (const p of g.map.paths) for (let i = 0; i < p.xs.length; i += 12) if ((p.xs[i] - x) ** 2 + (p.ys[i] - y) ** 2 < r * r) n++;
      n -= Math.hypot(x - 360, y - 240) * 0.012; if (n > top) { top = n; best = { x, y }; }
    }
    return best;
  }
  private drawConfirm(): void {
    const q = this.ghost!, d = DEFENDERS[q.kind], why = this.game.blocked(q.kind, q.x, q.y), key = `${q.kind}${why}`; if (this.shown.confirm === key) return; this.shown.confirm = key;
    this.el.confirm.replaceChildren(
      h('button', { class: 'no', 'aria-label': 'Cancel', html: ICON.close, onclick: () => { this.sound.play('click'); this.cancelPlacing(); } }),
      h('div', { class: 'about' }, h('b', {}, d.name), h('small', { class: why ? 'bad' : '' }, why ?? `${d.job}. Drag to move it.`)),
      h('button', { class: 'yes', disabled: !!why, 'aria-label': `Place ${d.name}`, html: ICON.check, onclick: () => this.place() }));
  }

  // ---- Touches on the garden, and keys ----

  private towerAt(cx: number, cy: number, reach: number): Tower | null {
    let best: Tower | null = null, gap = reach; for (const t of this.game.towers) { const p = this.view.toScreen(t.x, t.y), d = Math.hypot(p.x - cx, p.y - 13 * this.view.unit - cy); if (d < gap) { gap = d; best = t; } } return best;
  }
  private listen(): void {
    const c = this.view.canvas;
    c.addEventListener('pointerdown', (e) => {
      if (this.demo || this.paused || this.game.over || e.button || this.grab) return;
      this.grab = { id: e.pointerId, x: e.clientX, y: e.clientY, gx: this.ghost?.x ?? 0, gy: this.ghost?.y ?? 0, moved: false };
    });
    addEventListener('pointermove', (e) => {
      if (this.demo || !this.game) return;
      if (e.pointerType === 'mouse' && !e.buttons) { this.hover = e.target === c ? this.towerAt(e.clientX, e.clientY, 30 * this.view.unit) : null; if (this.mode === 'adjust' && e.target === c) this.aimGhost(e.clientX, e.clientY); }
      const g = this.grab; if (!g || g.id !== e.pointerId) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.moved && Math.hypot(dx, dy) < 7) return; g.moved = true;
      if (this.mode === 'adjust' && this.ghost && e.pointerType !== 'mouse') { const a = this.view.toGarden(g.x, g.y), b = this.view.toGarden(e.clientX, e.clientY); this.setGhost(Math.max(10, Math.min(710, g.gx + b.x - a.x)), Math.max(10, Math.min(470, g.gy + b.y - a.y))); }
    });
    addEventListener('pointerup', (e) => {
      const g = this.grab; if (!g || g.id !== e.pointerId) return; this.grab = null; if (g.moved || this.demo || this.paused) return;
      if (this.mode === 'adjust') { this.aimGhost(e.clientX, e.clientY); if (e.pointerType === 'mouse' && this.ghost?.ok) { const k = this.ghost.kind; this.place(); if (e.shiftKey && this.game.cash >= this.game.price(k)) this.tapPick(k, { x: e.clientX, y: e.clientY }); } else if (e.pointerType === 'mouse') this.sound.play('no'); return; }
      this.select(this.towerAt(e.clientX, e.clientY, Math.max(26, 26 * this.view.unit)));
    });
    addEventListener('pointercancel', () => { this.grab = null; });
    c.addEventListener('contextmenu', (e) => { e.preventDefault(); if (this.mode !== 'none') this.cancelPlacing(); else this.select(null); });
    addEventListener('pointerdown', (e) => { this.mouse = { x: e.clientX, y: e.clientY }; }); addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.mouse = { x: e.clientX, y: e.clientY }; });
  }
  private mouse = { x: 0, y: 0 };
  key(e: KeyboardEvent): boolean {
    if (this.demo || e.metaKey || e.ctrlKey || e.altKey) return false;
    const k = e.key.toLowerCase();
    if (k === 'escape') { if (this.mode !== 'none') this.cancelPlacing(); else if (this.selected) this.select(null); else this.hooks.pause(); return true; }
    if (k === 'p') { this.hooks.pause(); return true; }
    const i = DEFENDERS.findIndex((d) => d.key === k);
    if (i >= 0) { const r = this.view.canvas.getBoundingClientRect(), over = document.elementFromPoint(this.mouse.x, this.mouse.y) === this.view.canvas; this.tapPick(i, over && r.width ? this.mouse : undefined); return true; }
    if (k === ' ') { if (!this.game.running) this.go(); return true; }
    if (k === 'enter' && this.mode === 'adjust') { if (this.ghost?.ok) this.place(); return true; }
    if (k === 'f') { if (this.game.running) this.go(); return true; }
    if (k === 'q' || k === 'e') { this.buy(k === 'q' ? 0 : 1); return true; }
    if (k === 't') { this.nextAim(); return true; }
    if (k === 'x' || k === 'backspace') { if (this.selected) this.armSell(); return true; }
    if (k === 'r') { const t = this.game.towers.find((q) => this.game.ready(q)); if (t) this.use(t.own.ability!); return true; }
    if (k.startsWith('arrow') && this.mode === 'adjust' && this.ghost) { const d = e.shiftKey ? 12 : 3, a = this.view.toScreen(this.ghost.x, this.ghost.y); this.aimGhost(a.x + (k === 'arrowleft' ? -d : k === 'arrowright' ? d : 0), a.y + (k === 'arrowup' ? -d : k === 'arrowdown' ? d : 0)); return true; }
    return false;
  }
  get levelName(): string { return LEVELS[this.game.level].name; }
}
