/** Frame times in a crowded late round at 3x, by processor slowdown: node tools/play/frames.mjs [url] */
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://localhost:4173/prickle/', out = 'art-preview/play';
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
for (const slow of [1, 4, 6]) for (const fewer of slow === 6 ? [false, true] : [false]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }), page = await context.newPage(), cdp = await context.newCDPSession(page);
  await page.goto(`${url}#debug`); await page.waitForSelector('.loaded');
  await page.evaluate((fewer) => { const { data, view } = window.prickle; Object.assign(data.progress, { taught: true, rounds: 99 }); data.settings.fewer = view.fewer = fewer; }, fewer);
  await page.click('text=Play'); await page.click('[data-id=kitchen]'); await page.click('[data-level=medium]'); await page.waitForTimeout(400);
  const setup = await page.evaluate(() => {
    const { play } = window.prickle, g = play.game; g.cash = 1e9; g.lives = 1e9; g.round = 57; let kind = 0;
    for (let y = 50; y < 440; y += 34) for (let x = 50; x < 680; x += 34) { if (g.towers.length >= 40) break; const t = g.place(kind % 12, x, y) ?? g.place((kind + 1) % 12, x, y); if (!t) continue; const p = kind % 2; for (let i = 0; i < 3; i++) g.upgrade(t, p); for (let i = 0; i < 2; i++) g.upgrade(t, 1 - p); kind++; }
    // The measurement itself tops the path up to 250 balloons before every frame, so that all of it is heavy.
    g.wave = () => [{ kind: 6, count: 900, gap: 0.05, at: 0, mist: false, sprout: true }, { kind: 9, count: 200, gap: 0.25, at: 2, mist: false, sprout: false }]; play.speed = 2; g.startRound(); return g.towers.length;
  });
  await page.waitForTimeout(3000); await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  const r = await page.evaluate(async () => {
    const { play } = window.prickle, gaps = [], work = [], crowd = []; const g = play.game, frame = play.frame.bind(play), far = g.map.paths[0].length ?? 1500; let n = 0;
    const fill = () => { while (g.balloons.length < 250) g.makeBalloon([6, 7, 8, 9][n % 4], 0, ((n++ * 97) % 1000) / 1000 * far * 0.9); };
    play.frame = (dt) => { fill(); const a = performance.now(); frame(dt); work.push(performance.now() - a); }; let last = 0; const end = performance.now() + 8000;
    await new Promise((done) => { const f = (t) => { if (last) gaps.push(t - last); last = t; crowd.push(play.game.balloons.length); performance.now() < end ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
    const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)].toFixed(1), mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    return { fps: +(1000 / mean(gaps)).toFixed(1), gap50: q(gaps, 0.5), gap95: q(gaps, 0.95), gap99: q(gaps, 0.99), work50: q(work, 0.5), work95: q(work, 0.95), balloons: Math.round(mean(crowd)), shots: g.shots.length, reach: Math.round(far), heapMB: Math.round(performance.memory.usedJSHeapSize / 1e6), over: play.game.over };
  });
  console.log(`${slow}x slower${fewer ? ', fewer effects' : ''}: ${setup} defenders`, JSON.stringify(r)); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await page.screenshot({ path: `${out}/frames-${slow}.png` }); await context.close();
}
await browser.close();
