import { BLAST, CHILL, KINDS, MARROW, SHARP, STING } from '../sim/balloons.ts';
import { DEFENDERS } from '../sim/defenders.ts';
import { LEVELS, type Level } from '../sim/game.ts';
import { H, MAPS, W, type GardenMap } from '../sim/maps.ts';
import { BOSSES, artUrl, cellUrl, defenderCell, portrait, type Art, type SheetName } from '../render/art.ts';
import { paintGround } from '../render/ground.ts';
import type { Sound } from '../audio/sound.ts';
import { data, defenderOpen, mapOpen, store, wipe, won } from '../store.ts';
import { ICON, h, num, twoStep } from './dom.ts';
import type { Play } from './play.ts';

const TIERS = ['Gentle', 'Tricky', 'Fierce'], LV: Level[] = ['easy', 'medium', 'hard'];
export interface MenuHooks { play: (map: string, level: Level) => void; resume: () => void; home: () => void; unpause: () => void; restart: () => void; freePlay: () => void; look: () => void }

/** Every screen that is not the garden itself. One is shown at a time, over the game. */
export class Menus {
  readonly root = h('div', { class: 'menus' }); private thumbs = new Map<string, string>();
  constructor(private art: Art, private sound: Sound, private hooks: MenuHooks) { this.root.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('button,a')) sound.play('click'); }); }
  private show(kind: string, ...kids: (Node | string | null | false)[]): HTMLElement { const s = h('div', { class: `screen ${kind}` }, ...kids); this.root.replaceChildren(s); return s; }
  close(): void { this.root.replaceChildren(); }
  /** Whether a plain paper page covers the garden. */
  get paper(): boolean { return !!this.root.querySelector('.list'); }
  get open(): boolean { return this.root.childElementCount > 0; }
  private icon(n: number, c = ''): HTMLElement { return h('img', { src: cellUrl(this.art, 'icon', n), class: c, alt: '' }); }
  private head(title: string, back: () => void): HTMLElement { return h('header', {}, h('button', { class: 'round-btn', 'aria-label': 'Back', html: ICON.back, onclick: back }), h('h1', {}, title)); }

  title(): void {
    this.sound.tune('menu'); const run = data.run, m = run && MAPS.find((q) => q.id === run.map);
    this.show('title',
      h('div', { class: 'logo' }, h('img', { class: 'hero', src: artUrl('hero'), alt: '' }), h('h1', { 'aria-label': 'Prickle' }, ...[...'Prickle'].map((c, i) => h('span', { style: `--i:${i}` }, c))), h('p', {}, 'A balloon-popping garden defense')),
      h('nav', {},
        run && m && h('button', { class: 'big go-green', onclick: this.hooks.resume }, 'Continue', h('small', {}, `${m.name}, round ${Math.max(1, run.round + 1)}, ${LEVELS[run.level].name}`)),
        h('button', { class: `big ${run ? 'sun' : 'go-green'}`, onclick: () => this.maps() }, run ? 'New game' : 'Play'),
        h('div', { class: 'pair' }, h('button', { class: 'mid', onclick: () => this.guide() }, h('i', { html: ICON.book }), 'Field guide'), h('button', { class: 'mid', onclick: () => this.settings(() => this.title()) }, h('i', { html: ICON.gear }), 'Settings'))));
  }

  private thumb(m: GardenMap): string {
    let u = this.thumbs.get(m.id);
    if (!u) { const s = 0.62, c = paintGround(m, this.art.prop, { w: W * s, h: H * s, scale: s, ox: 0, oy: 0, upright: false }), g = c.getContext('2d')!, p = this.art.prop, z = 100 * s; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.drawImage(p.img, (20 % p.cols) * p.w, Math.floor(20 / p.cols) * p.h, p.w, p.h, m.end.x * s - z / 2, m.end.y * s - z * 0.72, z, z); u = c.toDataURL('image/webp', 0.85); this.thumbs.set(m.id, u); }
    return u;
  }
  maps(): void {
    const list = h('div', { class: 'maps' });
    for (const tier of [0, 1, 2]) {
      const open = MAPS.some((m) => m.tier === tier && mapOpen(m));
      list.append(h('h2', { class: `tier t${tier}` }, TIERS[tier], !open && h('small', {}, `Win any ${TIERS[tier - 1].toLowerCase()} garden to open`)));
      for (const m of MAPS.filter((q) => q.tier === tier)) list.append(h('button', { class: `map ${open ? '' : 'shut'}`, disabled: !open, 'data-id': m.id, onclick: () => this.level(m) },
        h('img', { class: 'shot', src: this.thumb(m), alt: '' }), !open && this.icon(6, 'padlock'), h('span', { class: 'label' }, h('b', {}, m.name), h('span', { class: 'medals' }, ...LV.map((l, i) => h('img', { src: cellUrl(this.art, 'icon', 2 + i), class: won(m.id, l) ? '' : 'none', alt: won(m.id, l) ? `${LEVELS[l].name} won` : '' }))))));
    }
    this.show('list', this.head('Pick a garden', () => this.title()), list);
  }
  private level(m: GardenMap): void {
    const run = data.run, best = (l: Level) => data.progress.best[`${m.id}:${l}`] ?? 0;
    this.show('list level', this.head(m.name, () => this.maps()), h('img', { class: 'wide-shot', src: this.thumb(m), alt: '' }), h('p', { class: 'blurb' }, m.blurb),
      h('div', { class: 'levels' }, ...LV.map((l, i) => h('button', { class: `lv ${l}`, 'data-level': l, onclick: () => this.hooks.play(m.id, l) }, h('img', { src: cellUrl(this.art, 'icon', 2 + i), class: won(m.id, l) ? '' : 'none', alt: '' }), h('span', {}, h('b', {}, LEVELS[l].name), h('small', {}, `${LEVELS[l].win} rounds, ${LEVELS[l].lives} lives. ${LEVELS[l].note}`), best(l) > 0 && h('small', { class: 'best' }, won(m.id, l) ? `Won. Best round ${best(l)}` : `Best round ${best(l)}`))))),
      run && h('p', { class: 'warn' }, `Starting a new game ends the one saved in ${MAPS.find((q) => q.id === run.map)?.name}, round ${run.round + 1}.`));
  }

  guide(tab: 'balloons' | 'defenders' = 'balloons'): void {
    const body = h('div', { class: 'guide-body' }), tabs = h('div', { class: 'tabs' }, ...(['balloons', 'defenders'] as const).map((t) => h('button', { class: t === tab ? 'on' : '', onclick: () => this.guide(t) }, t[0].toUpperCase() + t.slice(1))));
    if (tab === 'balloons') KINDS.forEach((k, i) => {
      const met = data.progress.met.includes(i), img = i >= MARROW ? cellUrl(this.art, BOSSES[i - MARROW], 1) : cellUrl(this.art, 'balloon', i);
      const resist = [[SHARP, 'sharp'], [STING, 'stings'], [BLAST, 'blasts'], [CHILL, 'cold']].filter(([b]) => k.resist & (b as number)).map(([, n]) => n);
      body.append(h('div', { class: `entry ${met ? '' : 'unmet'}` }, h('img', { src: img, alt: '' }), h('div', {}, h('b', {}, met ? k.name : 'Not met yet'), met && h('p', {}, k.note), met && h('small', {}, [k.hp > 1 ? `Takes ${num(k.hp)} hits` : '', k.speed >= 90 ? 'Fast' : k.speed <= 35 ? 'Slow' : '', resist.length ? `Resists ${resist.join(' and ')}` : ''].filter(Boolean).join(' · ')))));
    });
    else {
      body.append(h('div', { class: 'entry note' }, h('i', { html: ICON.eye }), h('div', {}, h('b', {}, 'Mist and sprouts'), h('p', {}, 'Balloons in the mist are only seen by some defenders. Look for upgrades that mention mist. A balloon with a sprout grows its layers back if you give it time.'))));
      DEFENDERS.forEach((d, i) => { const open = defenderOpen(i); body.append(h('button', { class: `entry def ${open ? '' : 'unmet'}`, onclick: () => this.defender(i) }, h('img', { src: portrait(this.art, i), alt: '' }), h('div', {}, h('b', {}, d.name), h('p', {}, d.job), !open && h('small', {}, `Joins after ${d.unlock - data.progress.rounds} more rounds`)))); });
    }
    this.show('list guide', this.head('Field guide', () => this.title()), tabs, body);
  }
  private defender(i: number): void {
    const d = DEFENDERS[i], pic = (a: number, b: number) => cellUrl(this.art, d.id as SheetName, defenderCell([a, b], 0, false), 0.05);
    this.show('list guide', this.head(d.name, () => this.guide('defenders')), h('div', { class: 'guide-body' }, h('div', { class: 'about-def' }, h('img', { src: pic(0, 0), alt: '' }), h('div', {}, h('b', {}, `${d.job}. ${num(d.cost)} seeds`), h('p', {}, d.note))),
      ...([0, 1] as const).map((p) => h('section', { class: `path p${p}` }, h('h2', {}, `${d.pathNames[p]} path`), ...d.paths[p].map((u, j) => h('div', { class: 'step' }, h('img', { src: pic(p ? 0 : j + 1, p ? j + 1 : 0), alt: '' }), h('div', {}, h('b', {}, u.name), h('p', {}, u.note)), h('span', { class: 'cost' }, this.icon(0), num(u.cost))))))));
  }

  private settingRows(play?: Play): HTMLElement {
    const s = data.settings, save = () => { store(); this.sound.levels(s.sound, s.music); this.hooks.look(); };
    const slider = (label: string, k: 'music' | 'sound') => { const i = h('input', { type: 'range', min: 0, max: 100, value: Math.round(s[k] * 100), 'aria-label': label }); const fill = () => i.style.setProperty('--v', `${i.value}%`); fill(); i.addEventListener('input', () => { s[k] = +i.value / 100; fill(); save(); }); i.addEventListener('change', () => { if (k === 'sound') this.sound.play('place'); }); return h('label', { class: 'row' }, h('span', {}, label), i); };
    const flip = (label: string, note: string, k: 'calm' | 'fewer' | 'confirm' | 'auto') => { const b = h('button', { class: 'row flip', role: 'switch', 'aria-checked': `${s[k]}`, onclick: () => { s[k] = !s[k]; b.setAttribute('aria-checked', `${s[k]}`); if (k === 'auto' && play?.game) play.game.auto = s.auto; save(); } }, h('span', {}, label, h('small', {}, note)), h('i')); return b; };
    return h('div', { class: 'rows' }, slider('Music', 'music'), slider('Sounds', 'sound'), flip('Start rounds automatically', 'Goes on to the next round by itself.', 'auto'), flip('Always confirm placing', 'Dropping a defender asks before it spends seeds.', 'confirm'), flip('Reduce motion', 'No shaking or flashing.', 'calm'), flip('Fewer effects', 'Calmer screen, and lighter on older phones.', 'fewer'));
  }
  settings(back: () => void, play?: Play): void {
    const reset = h('button', { class: 'plain danger' }); twoStep(reset, () => 'Erase all progress', () => 'Tap again to erase everything', () => { wipe(); this.sound.levels(data.settings.sound, data.settings.music); this.hooks.look(); this.title(); });
    const keys = matchMedia('(hover: hover)').matches && h('div', { class: 'keys' }, h('h2', {}, 'Keyboard'), ...[['1 to 0, - =', 'Pick a defender'], ['Space', 'Start the round'], ['F', 'Change speed'], ['Q, E', 'Buy an upgrade'], ['T', 'Change target'], ['X', 'Sell'], ['R', 'Use an ability'], ['P', 'Pause']].map(([k, v]) => h('div', {}, h('kbd', {}, k), h('span', {}, v))));
    this.show('list', this.head('Settings', back), this.settingRows(play), keys || null, !play && reset, h('p', { class: 'fine' }, 'Everything is stored in this browser. Prickle has no accounts, ads or trackers.'));
  }

  pause(play: Play): void {
    const restart = h('button', { class: 'mid' }); twoStep(restart, () => 'Restart', () => 'Tap again', this.hooks.restart); const g = play.game;
    this.show('card-screen', h('div', { class: 'sheet' }, h('h1', {}, 'Paused'), h('p', {}, `${g.map.name}, ${LEVELS[g.level].name}, round ${Math.max(1, g.round)}`), h('button', { class: 'big go-green', onclick: this.hooks.unpause }, 'Resume'),
      h('div', { class: 'pair' }, h('button', { class: 'mid', onclick: () => this.settings(() => this.pause(play), play) }, 'Settings'), restart), h('button', { class: 'mid', onclick: this.hooks.home }, 'Home'), h('p', { class: 'fine' }, g.running ? 'Your garden is saved at the start of this round.' : 'Your garden is saved.')));
  }
  result(play: Play, win: boolean): void {
    const g = play.game, star = [...g.towers].sort((a, b) => b.pops - a.pops)[0];
    this.show('card-screen', h('div', { class: `sheet result ${win ? 'win' : 'lose'}` }, win ? this.icon(2 + LV.indexOf(g.level), 'medal') : h('img', { class: 'medal sad', src: cellUrl(this.art, 'prop', 20), alt: '' }),
      h('h1', {}, win ? 'Garden saved!' : 'The pumpkin is gone'), h('p', {}, win ? `${g.map.name} on ${LEVELS[g.level].name}, with ${num(g.lives)} lives left.` : `You held ${g.map.name} until round ${g.round} of ${g.rules.win}.`),
      h('div', { class: 'stats' }, h('div', {}, h('b', {}, num(g.pops)), 'pops'), h('div', {}, h('b', {}, `${g.round}`), 'rounds'), star && star.pops > 0 ? h('div', {}, h('img', { src: portrait(this.art, star.kind, star.levels), alt: '' }), h('b', {}, num(star.pops)), `by your best ${star.def.name}`) : null),
      win ? h('button', { class: 'big go-green', onclick: () => this.maps() }, 'Next garden') : h('button', { class: 'big go-green', onclick: this.hooks.restart }, 'Try again'),
      h('div', { class: 'pair' }, win ? h('button', { class: 'mid', onclick: this.hooks.freePlay }, 'Keep playing') : h('button', { class: 'mid', onclick: () => this.maps() }, 'Other garden'), h('button', { class: 'mid', onclick: this.hooks.home }, 'Home'))));
  }
}
