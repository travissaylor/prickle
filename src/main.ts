import './ui/style.css';
import { Sound } from './audio/sound.ts';
import { loadArt } from './render/art.ts';
import { Batch } from './render/gl.ts';
import { grassOf } from './render/ground.ts';
import { View } from './render/view.ts';
import { byId } from './sim/defenders.ts';
import { Game, type Level } from './sim/game.ts';
import { data } from './store.ts';
import { Menus } from './ui/menus.ts';
import { Play } from './ui/play.ts';

const $ = (id: string): HTMLElement => document.getElementById(id)!;

async function start(): Promise<void> {
  const canvas = $('garden') as HTMLCanvasElement, batch = new Batch(canvas), bar = $('loading');
  const [art] = await Promise.all([loadArt(batch, (p) => bar.style.setProperty('--part', `${p}`)), document.fonts.load('20px "Prickle Round"')]);
  const sound = new Sound(), view = new View(canvas, batch, art); const look = () => { view.calm = data.settings.calm; view.fewer = data.settings.fewer; }; look(); sound.levels(data.settings.sound, data.settings.music);
  const tunes = { spring: 'day', pond: 'day', formal: 'day', autumn: 'day', winter: 'cool', night: 'night', lavender: 'cool', shore: 'day', dusk: 'night' } as const;

  const play: Play = new Play(view, art, sound, {
    pause: () => pause(),
    done: (win) => { menus.result(play, win); if (!win) sound.tune('menu'); },
  });
  const begin = (map: string, level: Level) => { play.demo = false; menus.close(); play.start(map, level); sound.tune(tunes[play.game.map.theme]); document.body.classList.add('playing'); };
  const home = () => { document.body.classList.remove('playing'); demo(); menus.title(); };
  const menus = new Menus(art, sound, {
    play: begin, home, look,
    resume: () => { const run = data.run; if (!run) return menus.title(); play.demo = false; menus.close(); play.start(run.map, run.level, run); sound.tune(tunes[play.game.map.theme]); document.body.classList.add('playing'); },
    unpause: () => { play.paused = false; menus.close(); },
    restart: () => begin(play.game.map.id, play.game.level),
    freePlay: () => { play.game.keepGoing(); play.save(); menus.close(); play.paused = false; },
  });
  const pause = () => { if (play.demo || play.paused || play.game.over) return; play.cancelPlacing(); play.paused = true; menus.pause(play); };

  /** The title screen shows a small garden playing by itself. */
  const demo = () => {
    play.demo = true; play.paused = false; play.game = new Game('kitchen', 'easy', 7); play.selected = null; view.forget();
    const g = play.game; g.cash = 1e6; g.lives = 1e6; g.round = 5;
    for (const [id, x, y, a, b] of [['hedgehog', 246, 180, 3, 1], ['cactus', 116, 200, 0, 2], ['chestnut', 330, 182, 1, 0], ['snowdrop', 262, 330, 1, 0], ['beehive', 392, 312, 0, 1], ['toadstool', 420, 140, 0, 0], ['dandelion', 560, 330, 0, 1], ['hedgehog', 500, 330, 0, 3]] as const) { const t = g.place(byId(id), x, y); if (t) { for (let i = 0; i < a; i++) g.upgrade(t, 0); for (let i = 0; i < b; i++) g.upgrade(t, 1); } }
    g.auto = true; play.layout(); g.startRound(); for (let i = 0; i < 260; i++) { g.step(); g.events.length = 0; }
  };
  $('app').append(play.root, menus.root);
  demo(); menus.title(); document.body.classList.add('loaded'); setTimeout(() => sound.build(), 0);

  // The status bar on a phone takes the colour of whatever is under it.
  const edge = $('edge'), tint = document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!; let shade = '';
  const match = () => { const c = menus.paper ? '#fff7e4' : grassOf(play.game.map.theme); if (c !== shade) { shade = c; edge.style.backgroundColor = document.body.style.backgroundColor = tint.content = c; } };

  let last = performance.now();
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    if (document.hidden) return;
    if (play.demo) { const g = play.game; g.lives = 1e6; if (g.round > 14) g.round = 8; }
    play.frame(dt); sound.tick(); match();
  };
  requestAnimationFrame(loop);

  let sized = `${innerWidth}x${innerHeight}`;
  const resize = () => { const s = `${innerWidth}x${innerHeight}`; if (s !== sized) { sized = s; play.layout(); } };
  addEventListener('resize', resize); addEventListener('orientationchange', () => { setTimeout(resize, 60); setTimeout(resize, 400); });
  for (const t of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) addEventListener(t, () => sound.wake(), { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { sound.sleep(document.hidden); if (document.hidden) pause(); last = performance.now(); });
  addEventListener('keydown', (e) => {
    if (e.repeat && !e.key.startsWith('Arrow')) return;
    if (menus.open) { if ((e.key === 'Escape' || e.key.toLowerCase() === 'p') && play.paused && document.querySelector('.card-screen')) { play.paused = false; menus.close(); } return; }
    if (e.key === ' ' && e.target instanceof HTMLButtonElement) e.target.blur();
    if (play.key(e)) e.preventDefault();
  });
  // Safari zooms on pinch and double tap whatever the viewport tag says.
  for (const t of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', (e) => { if (!(e.target instanceof HTMLInputElement)) e.preventDefault(); });
  document.addEventListener('touchmove', (e) => { if (!(e.target as HTMLElement).closest?.('.scroll, .list, input')) e.preventDefault(); }, { passive: false });
  if (location.hash === '#debug') Object.assign(window, { prickle: { play, menus, sound, view, data } });
}

start().catch((e: Error) => { $('loading').classList.add('failed'); $('loading').textContent = `Prickle could not start. ${e.message}`; });
if ('serviceWorker' in navigator && import.meta.env.PROD) addEventListener('load', () => void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`));
