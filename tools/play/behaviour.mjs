/** Checks the promises around the game itself, by touch: node tools/play/behaviour.mjs [url] [only the parts named like this] */
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:4173/prickle/', only = process.argv[3] ?? '', out = 'art-preview/play';
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), results = [];
const check = (name, ok, note = '') => { results.push(ok); console.log(ok ? 'ok  ' : 'FAIL', name, note); };
async function open(w, h, progress = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), page = await context.newPage(), errors = []; page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`${url}#debug`); await page.waitForSelector('.loaded', { timeout: 30000 }); await page.evaluate((p) => { Object.assign(window.prickle.data.progress, p); }, progress);
  const cdp = await context.newCDPSession(page), wait = (ms) => page.waitForTimeout(ms), send = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
  const box = async (sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; }, tap = async (sel) => { await page.locator(sel).first().scrollIntoViewIfNeeded(); await page.touchscreen.tap(...(await box(sel))); await wait(120); };
  const drag = async (a, b, hold = 90) => { await send('touchStart', a); for (let i = 1; i <= 8; i++) { await send('touchMove', [a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8]); await wait(16); } await wait(hold); await send('touchEnd'); await wait(80); };
  const game = () => page.evaluate(() => { const { play } = window.prickle, g = play.game; return { cash: g.cash, towers: g.towers.length, round: g.round, running: g.running, paused: play.paused, lives: g.lives, spent: g.towers.reduce((s, t) => s + t.spent, 0) }; });
  const begin = async (map = 'kitchen', level = 'easy') => { await tap('text=Play'); await tap(`[data-id=${map}]`); await tap(`[data-level=${level}]`); await wait(500); }, at = (x, y) => page.evaluate(([x, y]) => { const p = window.prickle.play.view.toScreen(x, y); return [p.x, p.y]; }, [x, y]);
  return { context, page, cdp, wait, send, box, tap, drag, game, begin, at, errors, shot: (n) => page.screenshot({ path: `${out}/b-${n}.png` }) };
}
const all = { taught: true, rounds: 99 };

async function slips(w, h, name) {
  const t = await open(w, h, all); await t.begin(); const { cash } = await t.game(), same = async () => { const g = await t.game(); return g.cash === cash && g.towers === 0; }, hog = await t.box('.pick[data-id=hedgehog]');
  const path = await t.at(196, 140); await t.drag(hog, [path[0], path[1] + 74]); check(`${name}: letting go on the path spends nothing`, await same()); check(`${name}: and offers to move it`, await t.page.locator('.confirm .no').isVisible()); await t.wait(330); await t.tap('.confirm .no');
  await t.drag(hog, [hog[0] + 14, hog[1] - 4]); check(`${name}: dropping it back on the tray spends nothing`, await same()); if (await t.page.locator('.confirm .no').isVisible()) { await t.wait(330); await t.tap('.confirm .no'); }
  const mid = await t.at(246, 178); await t.send('touchStart', hog); await t.send('touchMove', [mid[0], mid[1] + 74]); await t.wait(60); await t.send('touchCancel'); await t.wait(80); check(`${name}: an interrupted drag spends nothing`, await same());
  await t.tap('.pick[data-id=hedgehog]'); await t.page.touchscreen.tap(...mid); await t.wait(100); check(`${name}: tapping the garden only moves the ghost`, await same()); await t.wait(300); await t.tap('.confirm .no'); check(`${name}: cancel spends nothing`, await same());
  await t.drag(hog, [mid[0], mid[1] + 74]); let g = await t.game(); check(`${name}: a good drop places one`, g.towers === 1 && g.cash < cash);
  // A quick double tap on the defender must not run on into an upgrade or a sale.
  const c = g.cash, s = [mid[0], mid[1] - 8]; await t.page.touchscreen.tap(...s); await t.page.touchscreen.tap(...s); await t.wait(400); g = await t.game(); check(`${name}: a double tap on a defender buys and sells nothing`, g.cash === c && g.towers === 1);
  if (!(await t.page.locator('.panel').isVisible())) { await t.page.touchscreen.tap(...s); await t.wait(400); }
  await t.shot(`${name}-panel`); await t.tap('.card[data-path="0"]'); g = await t.game(); check(`${name}: one tap buys one upgrade`, g.spent - (cash - c) > 0 && (await t.page.evaluate(() => window.prickle.play.game.towers[0].levels.join())) === '1,0');
  await t.page.evaluate(() => { window.prickle.play.game.towers[0].fresh = false; }); await t.wait(60); await t.tap('.sell'); check(`${name}: selling asks first`, (await t.game()).towers === 1); await t.tap('.sell'); check(`${name}: and then sells`, (await t.game()).towers === 0);
  if (name !== 'sideways') {
    const slid = () => t.page.evaluate(() => document.querySelector('.tray').scrollLeft), wide = await t.page.evaluate(() => { const e = document.querySelector('.tray'); return e.scrollWidth > e.clientWidth + 2; }), a = await t.box('.pick[data-id=snowdrop]');
    if (wide) { await t.drag(a, [a[0] - 130, a[1] + 6], 0); await t.wait(500); check(`${name}: a sideways swipe slides the tray`, (await slid()) > 100 && (await t.game()).towers === 0, `${await slid()}`); await t.page.evaluate(() => { document.querySelector('.tray').scrollLeft = 0; }); }
    const p = await t.at(246, 178); await t.send('touchStart', hog); for (const x of [15, 35, 60]) { await t.send('touchMove', [hog[0] + x, hog[1] - x / 10]); await t.wait(16); } await t.drag([hog[0] + 60, hog[1] - 6], [p[0], p[1] + 74]); check(`${name}: a drag that starts sideways still places one`, (await t.game()).towers === 1);
  }
  check(`${name}: no errors`, !t.errors.length, t.errors.join()); await t.context.close();
}
async function visits() {
  const t = await open(390, 844, all), sound = () => t.page.evaluate(() => window.prickle.sound.state); await t.wait(400); const before = await sound(); await t.begin(); await t.wait(200); check('silent until the first touch, then sound', before === 'suspended' && (await sound()) === 'running', `${before}, ${await sound()}`); const mid = await t.at(246, 178), hog = await t.box('.pick[data-id=hedgehog]'); await t.drag(hog, [mid[0], mid[1] + 74]);
  await t.page.evaluate(() => navigator.serviceWorker.ready); for (let i = 0; i < 40 && !(await t.page.evaluate(async () => (await caches.keys()).length > 0 && (await (await caches.open((await caches.keys())[0])).keys()).length > 25)); i++) await t.wait(250);
  await t.tap('.go'); await t.wait(300); await t.tap('.go'); await t.tap('.go'); for (let i = 0; i < 100 && (await t.game()).running; i++) await t.wait(250); const was = await t.game(); check('a round can be finished', was.round === 1 && !was.running);
  await t.page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); check('it pauses when hidden', (await t.game()).paused && (await t.page.locator('text=Paused').isVisible()));
  await t.context.setOffline(true); await t.page.reload(); await t.page.waitForSelector('.loaded', { timeout: 15000 }); await t.wait(500); check('it opens without a connection', true); await t.shot('offline');
  await t.tap('text=Continue'); await t.wait(500); const now = await t.game(); check('and picks up the saved garden', now.round === was.round && now.cash === was.cash && now.towers === was.towers, JSON.stringify(now));
  await t.page.setViewportSize({ width: 844, height: 390 }); await t.wait(500); const g = await t.game(); check('turning the phone keeps the game', g.cash === now.cash && g.towers === 1); await t.shot('turned');
  const cfg = await t.page.evaluate(() => [visualViewport.scale, scrollX, scrollY, document.scrollingElement.scrollTop]); check('nothing zoomed or scrolled', cfg.join() === '1,0,0,0', cfg.join());
  check('visits: no errors', !t.errors.filter((e) => !e.includes('ERR_INTERNET')).length, t.errors.join()); await t.context.close();
}
async function abilities() {
  const t = await open(390, 844, all); await t.begin(); await t.page.evaluate(() => { const g = window.prickle.play.game; g.cash = 1e6; g.round = 30; const h = g.place(0, 246, 178), s = g.place(3, 262, 330); for (let i = 0; i < 4; i++) { g.upgrade(h, 0); g.upgrade(s, 0); g.upgrade(s, 1); } g.cash = 500; });
  await t.tap('.go'); await t.wait(2500); const ids = await t.page.locator('.ability').evaluateAll((e) => e.map((x) => x.dataset.id)); check('abilities show up once earned', ids.length > 0, ids.join()); await t.shot('ability');
  for (const id of ids) { await t.tap(`.ability[data-id=${id}]`); check(`a tap uses ${id}, and it recharges`, await t.page.evaluate((id) => window.prickle.play.game.towers.some((x) => x.own.ability === id && x.charge > 20), id)); }
  await t.wait(400); await t.shot('ability-used'); check('abilities: no errors', !t.errors.length, t.errors.join()); await t.context.close();
}
async function screens() {
  const t = await open(390, 844, { ...all, met: [0, 1, 2, 3, 4, 5, 6, 8, 9, 13], medals: { kitchen: { easy: 1, medium: 1 } } });
  await t.tap('text=Field guide'); await t.wait(300); await t.shot('guide'); await t.tap('.tabs button:nth-child(2)'); await t.shot('guide2'); await t.tap('.def'); await t.wait(200); await t.shot('defender'); await t.tap('header .round-btn'); await t.tap('header .round-btn'); await t.tap('text=Settings'); await t.wait(200); await t.shot('settings');
  await t.tap('text=Reduce motion'); check('settings from the title reach the garden', await t.page.evaluate(() => window.prickle.play.view.calm)); await t.tap('header .round-btn'); await t.tap('text=Play'); await t.wait(300); await t.shot('maps'); await t.tap('[data-stop="1"]'); await t.tap('[data-id=lily]'); await t.tap('[data-level=hard]'); await t.wait(400);
  await t.page.evaluate(() => { window.prickle.play.game.lives = 1; }); await t.tap('.go'); await t.tap('.go'); await t.tap('.go'); await t.page.waitForSelector('.result', { timeout: 60000 }); await t.wait(700); await t.shot('lost'); check('losing shows the lose screen', await t.page.locator('text=The pumpkin is gone').isVisible());
  await t.tap('text=Try again'); await t.wait(400); check('try again starts afresh', (await t.game()).round === 0 && (await t.game()).lives === 60);
  await t.page.evaluate(() => { const g = window.prickle.play.game; g.round = g.rules.win - 1; g.cash = 1e6; g.wave = () => [{ kind: 0, count: 1, gap: 1, at: 0, mist: false, sprout: false }]; g.place(0, 60, 150); }); await t.page.evaluate(() => { const g = window.prickle.play.game; g.lives = 60; }); await t.tap('.go'); await t.tap('.go'); await t.tap('.go'); await t.page.waitForSelector('.result', { timeout: 60000 }); await t.wait(900); await t.shot('won');
  await t.tap('text=Keep playing'); await t.wait(300); check('you can play on after winning', await t.page.evaluate(() => window.prickle.play.game.free && !window.prickle.play.game.over)); check('and that garden is kept', await t.page.evaluate(() => window.prickle.data.run?.free === true)); check('screens: no errors', !t.errors.length, t.errors.join()); await t.context.close();
}
async function trail(w, h, name) {
  const t = await open(w, h, all), page = t.page, keep = () => page.evaluate(() => JSON.parse(localStorage.prickle)), text = (sel) => page.locator(sel).first().textContent();
  // Cuts a game short: one balloon is left, and it is either stopped or not.
  const last = (win) => page.evaluate((win) => { const { play } = window.prickle, g = play.game; g.round = win ? g.rules.win - 1 : 2; g.wave = () => [{ kind: 0, count: 1, gap: 1, at: 0, mist: false, sprout: false }]; if (win) { g.cash = 1e6; for (let i = 0; i < 4; i++) { const s = play.suggest(0); g.place(0, s.x, s.y); } } else g.lives = 1; }, win), run = async () => { for (let i = 0; i < 3; i++) await t.tap('.go'); await page.waitForSelector('.result', { timeout: 60000 }); await t.wait(700); };
  const inside = async (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].every((e) => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight; }), sel);
  check(`${name}: the whole title menu fits`, await inside('.title button')); await t.tap('text=Play'); await t.wait(300); check(`${name}: only the first stop is open`, (await page.locator('.stop:not(:disabled)').count()) === 1); check(`${name}: nothing runs off the side`, await page.evaluate(() => document.querySelector('.list').scrollWidth <= innerWidth)); await t.shot(`trail-${name}`);
  await t.tap('.map'); await t.tap('[data-level=medium]'); await t.wait(500); await last(true); await run(); check(`${name}: winning earns stars`, (await text('.haul b')) === '+2', await text('.haul')); await t.shot(`trail-${name}-won`);
  await t.tap('text=Walk on'); await t.wait(300); check(`${name}: and opens the next stop`, (await page.locator('.stop:not(:disabled)').count()) === 2 && (await page.locator('.stop.on').getAttribute('data-stop')) === '2' && (await text('.purse b')) === '2');
  await t.tap('.map'); await t.tap('[data-level=easy]'); await t.wait(500); await last(false); await run(); check(`${name}: losing earns nothing and takes nothing`, (await page.locator('.haul').count()) === 0 && Object.keys((await keep()).progress.medals).join() === 'kitchen'); await t.tap('text=Try again'); await t.wait(400); check(`${name}: try again stays at the stop`, await page.evaluate(() => { const g = window.prickle.play.game; return g.map.id === 'topiary' && g.round === 0 && g.lives === 200; }));
  // Boons bought part way through count from the next game, not this one.
  await t.tap('.go'); await t.wait(300); await t.tap('.play .round-btn'); await t.tap('text=Home'); await t.wait(300); await t.tap('text=Garden trail'); await t.tap('text=Potting shed'); await t.wait(300); await t.tap('[data-boon=rind] .buy'); await t.shot(`trail-${name}-shed`); check(`${name}: a boon costs stars`, (await text('.purse b')) === '1' && (await keep()).progress.boons.rind === 1);
  await page.reload(); await page.waitForSelector('.loaded'); await t.wait(400); await t.tap('text=Continue'); await t.wait(500); check(`${name}: the saved garden comes back as it was`, await page.evaluate(() => { const g = window.prickle.play.game; return g.map.id === 'topiary' && g.rules.lives === 200 && !g.boons.rind; }));
  await t.tap('.play .round-btn'); await t.tap('text=Home'); await t.tap('text=Garden trail'); await t.tap('.map'); await t.tap('[data-level=easy]'); await t.wait(500); check(`${name}: and the next one has the boon`, (await t.game()).lives === 210); check(`${name}: no errors`, !t.errors.length, t.errors.join()); await t.context.close();
}
/** Leaving with a defender's panel open used to leave its dead buttons over the tray of the next game. */
async function leaving(w, h, name) {
  const t = await open(w, h, all), page = t.page, clear = () => page.evaluate(() => { const on = (sel) => { const e = document.querySelector(sel), b = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); }; return document.querySelector('.panel').hidden && ['.pick', '.go', '.play .bar .round-btn'].every(on); });
  const plant = async () => { const n = (await t.game()).towers, s = await page.evaluate(() => window.prickle.play.suggest(0)); await t.tap('.pick[data-id=hedgehog]'); await t.wait(330); await page.touchscreen.tap(...(await t.at(s.x, s.y))); await t.wait(100); await t.tap('.confirm .yes'); await t.wait(100); return (await t.game()).towers === n + 1; };
  const pick = async () => { const p = await page.evaluate(() => { const { play } = window.prickle, q = play.game.towers[0]; return [q.x, q.y]; }), [x, y] = await t.at(...p); await page.touchscreen.tap(x, y - 8); await t.wait(400); return page.locator('.panel').isVisible(); };
  await t.begin(); check(`${name}: a defender's panel opens`, (await plant()) && (await pick())); await t.tap('.play .bar .round-btn'); await t.tap('text=Home'); await t.wait(300); await t.tap('text=Continue'); await t.wait(500); check(`${name}: every button works after Home and Continue`, (await clear()) && (await plant()), JSON.stringify(await t.game()));
  await pick(); await t.tap('.play .bar .round-btn'); await t.tap('text=Restart'); await t.tap('text=Tap again'); await t.wait(500); check(`${name}: and after Restart`, (await clear()) && (await plant()));
  // Two twists make the tallest sheet there is.
  await page.evaluate(() => window.prickle.play.start('trail-16-0', 'easy')); await t.wait(200); await t.tap('.play .bar .round-btn'); await t.wait(300); const box = await page.locator('.sheet').boundingBox(), x = box.x + box.width / 2; await t.drag([x, h - 60], [x, 30], 0); await t.wait(500);
  check(`${name}: a finger can reach the end of the pause sheet`, await page.evaluate(() => { const b = [...document.querySelectorAll('.sheet button')].at(-1).getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; })); check(`${name}: no errors`, !t.errors.length, t.errors.join()); await t.context.close();
}
/** Progress and a game from before the six gardens joined the trail. */
async function joining() {
  const t = await open(390, 844), page = t.page; await page.evaluate(() => { const { data, play } = window.prickle; play.demo = false; play.start('lily', 'easy'); const p = data.progress; Object.assign(p, { taught: true, rounds: 60, games: 4, medals: { kitchen: { easy: 1, medium: 1 }, lily: { easy: 1 } }, boons: { rind: 1 } }); delete p.gift; delete p.opened; Object.assign(data.run, { v: 1, round: 33 }); localStorage.prickle = JSON.stringify(data); });
  await page.reload(); await page.waitForSelector('.loaded'); await t.wait(400); check('old progress: every star is still there', (await page.locator('.title .sky small').textContent()) === 'Stop 4, 2 stars to spend', await page.locator('.title .sky small').textContent());
  await t.tap('text=Continue'); await t.wait(400); check('old progress: an old game goes on by its old rules', await page.evaluate(() => { const g = window.prickle.play.game; return g.map.id === 'lily' && g.round === 33 && g.rules.win === 40; })); check('old progress: no errors', !t.errors.length, t.errors.join()); await t.context.close();
}
const parts = [
  ['leaving upright', () => leaving(390, 844, 'leaving upright')],
  ['leaving small', () => leaving(375, 553, 'leaving small')],
  ['leaving sideways', () => leaving(844, 390, 'leaving sideways')],
  ['joining', () => joining()],
  ['trail upright', () => trail(390, 844, 'trail upright')],
  ['trail small', () => trail(375, 553, 'trail small')],
  ['trail sideways', () => trail(844, 390, 'trail sideways')],
  ['upright', () => slips(390, 844, 'upright')],
  ['small', () => slips(375, 553, 'small')],
  ['sideways', () => slips(844, 390, 'sideways')],
  ['visits', () => visits()],
  ['abilities', () => abilities()],
  ['screens', () => screens()],
];
// A few at a time. All at once they starve each other, and pages take too long to load.
const queue = parts.filter(([name]) => name.includes(only)), work = async () => { for (let next; (next = queue.shift()); ) { const [name, run] = next; await run().catch((e) => check(`${name}: ran to the end`, false, e.message.split('\n').slice(0, 4).join(' '))); } };
await Promise.all(Array.from({ length: 6 }, work));
await browser.close(); console.log(`${results.filter(Boolean).length}/${results.length} passed`); process.exit(results.every(Boolean) ? 0 : 1);
