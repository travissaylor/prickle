// Takes the README pictures and the link preview from the running game: node tools/art/pictures.mjs [url]
import { chromium } from 'playwright';
import sharp from 'sharp';
const url = process.argv[2] ?? 'http://localhost:5199/prickle/', browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const UP = [['hedgehog', 246, 180, 4, 1], ['cactus', 116, 200, 1, 3], ['chestnut', 330, 182, 3, 1], ['snowdrop', 262, 330, 2, 1], ['beehive', 392, 312, 1, 3], ['mantis', 420, 140, 3, 0], ['dandelion', 560, 330, 1, 3], ['hedgehog', 500, 330, 0, 4], ['toadstool', 196, 262, 2, 0], ['beetle', 330, 60, 3, 1]];
async function open(w, h) { const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage(); await p.goto(`${url}#debug`); await p.waitForSelector('.loaded'); await p.waitForTimeout(1200); return p; }
const save = (buffer, name, w) => sharp(buffer).resize(w).jpeg({ quality: 84, mozjpeg: true }).toFile(name);
async function garden(w, h, map, round, towers, name, seconds) {
  const p = await open(w, h); await p.evaluate(() => Object.assign(window.prickle.data.progress, { taught: true, rounds: 99, medals: { kitchen: { easy: 1 }, topiary: { easy: 1 } } }));
  await p.click('text=Play'); await p.click(`[data-id=${map}]`); await p.click('[data-level=medium]'); await p.waitForTimeout(300);
  const missed = await p.evaluate(([round, towers]) => { const { play } = window.prickle, g = play.game, ids = [...document.querySelectorAll('.pick')].map((e) => e.dataset.id); g.cash = 1e7; const bad = []; for (const [id, x, y, a, b] of towers) { let t = null; for (let i = 0; i < 400 && !t; i++) t = g.place(ids.indexOf(id), x + Math.cos(i * 0.7) * i * 0.35, y + Math.sin(i * 0.7) * i * 0.35); if (!t) { bad.push(`${id} ${x},${y}: ${g.blocked(ids.indexOf(id), x, y)}`); continue; } t.fresh = false; for (let i = 0; i < a; i++) g.upgrade(t, 0); for (let i = 0; i < b; i++) g.upgrade(t, 1); } g.cash = 4260; g.round = round; g.startRound(); return bad; }, [round, towers]);
  if (missed.length) console.log(name, missed); await p.waitForTimeout(seconds * 1000); await save(await p.screenshot(), name, w > h ? 1280 : 620); await p.context().close();
}
async function title() { const p = await open(390, 844); await save(await p.screenshot(), 'docs/title.jpg', 620); await p.setViewportSize({ width: 1200, height: 630 }); await p.context().close(); }
async function card() { const p = await open(844, 443); await p.addStyleTag({ content: '.menus button { display: none !important; }' }); await p.waitForTimeout(200); await sharp(await p.screenshot()).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile('public/card.jpg'); await p.context().close(); }
await Promise.all([title(), card(), garden(390, 844, 'kitchen', 44, UP, 'docs/portrait.jpg', 9), garden(844, 390, 'lily', 38, [['hedgehog', 200, 130, 4, 0], ['pufferfish', 330, 200, 3, 1], ['pufferfish', 390, 215, 0, 3], ['cactus', 520, 130, 1, 3], ['chestnut', 230, 330, 3, 0], ['dandelion', 560, 330, 0, 3], ['snowdrop', 130, 240, 2, 0], ['mantis', 640, 90, 3, 0], ['beehive', 440, 330, 0, 3]], 'docs/landscape.jpg', 9)]);
await browser.close();
