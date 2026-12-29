/**
 * Plays a whole game in a real browser, from the title screen to the win, with touches or mouse and keys only.
 * It reads the game's state to decide, but never changes it.
 *   node tools/play/full-game.mjs <portrait|landscape|small|safari|safari-landscape|firefox|laptop> [url] [rounds]
 */
import { readFileSync, mkdirSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';

const [mode = 'portrait', url = 'http://localhost:4173/prickle/', stopAt = '99'] = process.argv.slice(2), shots = 'art-preview/play'; mkdirSync(shots, { recursive: true });
const SIZE = { portrait: [390, 844, 3], landscape: [844, 390, 3], small: [375, 553, 2], safari: [390, 664, 3], 'safari-landscape': [844, 340, 3], firefox: [1366, 768, 1], laptop: [1440, 900, 1] }[mode];
const touch = !['firefox', 'laptop'].includes(mode), engine = mode.startsWith('safari') ? webkit : mode === 'firefox' ? firefox : chromium;
const browser = await engine.launch(engine === chromium ? { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] } : {});
const context = await browser.newContext({ viewport: { width: SIZE[0], height: SIZE[1] }, deviceScaleFactor: SIZE[2], hasTouch: touch, ...(engine === firefox ? {} : { isMobile: touch }) });
const page = await context.newPage(), errors = [];
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const cdp = engine === chromium && touch ? await context.newCDPSession(page) : null, wait = (ms) => page.waitForTimeout(ms), shot = (n) => page.screenshot({ path: `${shots}/${mode}-${n}.png` });

const at = async (sel) => { const b = await page.locator(sel).first().boundingBox(); if (!b) throw new Error(`${sel} is not on the screen`); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
const tapAt = (x, y) => (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
const tap = async (sel) => { const p = await at(sel); await tapAt(p.x, p.y); await wait(90); };
async function drag(a, b) {
  const send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
  await send('touchStart', a); for (let i = 1; i <= 10; i++) { await send('touchMove', { x: a.x + ((b.x - a.x) * i) / 10, y: a.y + ((b.y - a.y) * i) / 10 }); await wait(16); } await wait(90); await send('touchEnd');
}
const state = () => page.evaluate(() => { const { play } = window.prickle, g = play.game; return { round: g.round, running: g.running, over: g.over, cash: g.cash, lives: g.lives, speed: play.speed, towers: g.towers.length, spent: g.towers.reduce((s, t) => s + t.spent, 0), selected: !!play.selected, step: g.tick }; });
const spot = (x, y) => page.evaluate(([x, y]) => window.prickle.play.view.toScreen(x, y), [x, y]);

const t0 = Date.now(); await page.goto(`${url}#debug`); await page.waitForSelector('.loaded'); await wait(600); await shot('0-title');
await tap('text=Play'); await wait(200); await tap('[data-id=kitchen]'); await wait(200); await tap('[data-level=easy]'); await wait(700); await shot('1-first');
const plan = JSON.parse(readFileSync(new URL('./kitchen-easy.json', import.meta.url), 'utf8')), keys = { hedgehog: '1', cactus: '2', chestnut: '3', snowdrop: '4', mantis: '5', squirrel: '6', mole: '7', toadstool: '8', pufferfish: '9', beehive: '0', dandelion: '-', beetle: '=' };
let next = 0, misses = 0, last = 0, abilities = 0, used = { drag: 0, tap: 0, upgrade: 0 };
const cost = (s) => page.evaluate((s) => { const g = window.prickle.play.game; if (s.place) { const b = document.querySelector(`.pick[data-id=${s.place}]`); return b.dataset.state === 'lock' ? 1e9 : Number(b.querySelector('.price').textContent.replaceAll(',', '')); } const t = g.towers[s.upgrade]; return t ? g.upgradeCost(t, s.path) : 1e9; }, s);

for (;;) {
  const s = await state(); if (s.over) break; if (s.round > +stopAt) break;
  if (Date.now() - t0 > 20 * 60000) throw new Error(`Took too long, at round ${s.round}`);
  if (s.round !== last && [5, 12, 20, 30, 38].includes(s.round)) await shot(`2-round-${s.round}`); last = s.round;
  const step = plan[next];
  if (step && s.cash >= (await cost(step))) {
    const nudge = misses ? [Math.cos(misses * 2) * misses * 3, Math.sin(misses * 2) * misses * 3] : [0, 0], p = step.place ? await spot(step.x + nudge[0], step.y + nudge[1]) : null;
    if (step.place && !touch) { await page.mouse.move(p.x, p.y); await page.keyboard.press(keys[step.place]); await page.mouse.move(p.x + 1, p.y); await wait(40); await page.mouse.click(p.x, p.y); await wait(60); }
    else if (step.place) {
      const pick = `.pick[data-id=${step.place}]`; if (s.selected) { await tap('.panel .x'); await wait(120); } await page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: 'nearest', inline: 'center' }), pick); await wait(60); const from = await at(pick);
      // Half by dragging, with the defender floating above the finger, and half by tapping and confirming.
      const room = p.y + 74 < SIZE[1] - 130;
      if (cdp && next % 2 === 0 && room) { await drag(from, { x: p.x, y: p.y + 74 }); used.drag++; if (await page.locator('.confirm').isVisible()) { await tapAt(p.x, p.y); await wait(60); await tap('.confirm .yes'); } }
      else { await tap(pick); await wait(330); await tapAt(p.x, p.y); await wait(80); await tap('.confirm .yes'); used.tap++; }
    } else {
      const t = await page.evaluate((i) => { const t = window.prickle.play.game.towers[i]; return { ...window.prickle.play.view.toScreen(t.x, t.y), id: t.id, l: t.levels.join('') }; }, step.upgrade);
      const is = await page.evaluate((i) => window.prickle.play.selected === window.prickle.play.game.towers[i], step.upgrade);
      if (!is) { if (s.selected) { if (touch) await tap('.panel .x'); else await page.keyboard.press('Escape'); await wait(330); } const q = await spot(...(await page.evaluate((i) => { const t = window.prickle.play.game.towers[i]; return [t.x, t.y]; }, step.upgrade))); await tapAt(q.x, q.y - 10); await wait(420);
        if (used.upgrade === 0) await shot('3-panel');
        const hidden = await page.evaluate((i) => { const { play } = window.prickle, t = play.game.towers[i], p = play.view.toScreen(t.x, t.y), r = document.querySelector('.panel .head')?.getBoundingClientRect(), e = document.elementFromPoint(p.x, p.y - 8); return !!r && e !== play.view.canvas; }, step.upgrade); if (hidden) errors.push(`the panel covers defender ${step.upgrade}`); }
      if (touch) await tap(`.card[data-path="${step.path}"]`); else { await page.keyboard.press(step.path ? 'e' : 'q'); await wait(60); }
      used.upgrade++;
    }
    if (await page.locator('.confirm .no').isVisible()) { await wait(330); if (touch) await tap('.confirm .no'); else await page.keyboard.press('Escape'); await wait(80); }
    const n = await state(); if (n.spent > s.spent) { next++; misses = 0; } else if (++misses > 6) { await shot('stuck'); console.log('stuck on', JSON.stringify(step), JSON.stringify(n)); next++; misses = 0; }
    continue;
  }
  if (!s.running) { if (touch) await tap('.go'); else await page.keyboard.press('Space'); await wait(60); }
  else if (s.speed < 2) { if (touch) await tap('.go'); else await page.keyboard.press('f'); await wait(60); }
  if (s.running && (await page.locator('.ability.ready').count()) && s.round > 20) { await tap('.ability.ready'); abilities++; }
  if (await page.locator('.hint .x').isVisible()) await tap('.hint .x');
  await wait(250);
}
await wait(1500); await shot('4-end'); const e = await state();
console.log(`${mode}: ${e.over ?? 'stopped'} at round ${e.round}, ${e.lives} lives, ${e.towers} defenders, ${next}/${plan.length} steps, ${used.drag} drags, ${used.tap} taps to place, ${used.upgrade} upgrades, ${abilities} abilities, ${Math.round((Date.now() - t0) / 1000)} s`);
console.log(errors.length ? `ERRORS\n${[...new Set(errors)].join('\n')}` : 'no errors'); await browser.close(); process.exit(errors.length || (e.over !== 'won' && +stopAt > 40) ? 1 : 0);
