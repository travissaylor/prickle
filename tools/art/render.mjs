// Renders the game's sprites from the distance-field models in tools/art/models.
// node tools/art/render.mjs [name ...] [--preview]
import { chromium } from 'playwright';
import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { MODELS } from './jobs.mjs';

const args = process.argv.slice(2), preview = args.includes('--preview'), names = args.filter((a) => !a.startsWith('--'));
const here = new URL('.', import.meta.url), read = (f) => readFileSync(new URL(f, here), 'utf8');
const SS = 3;
mkdirSync(new URL('../../art-preview/', here), { recursive: true });
mkdirSync(new URL('../../public/art/', here), { recursive: true });

// The game reads each sheet's grid from here.
writeFileSync(new URL('../../src/render/sheets.json', here), JSON.stringify(Object.fromEntries(Object.entries(MODELS).map(([n, m]) => [n, { w: m.w, h: m.h ?? m.w, cols: m.cols, rows: Math.ceil(m.jobs.length / m.cols), span: m.span, base: +((m.cy ?? 0.7) * Math.cos(m.pitch ?? 0.6)).toFixed(3) }])), null, 1) + '\n');

const browser = await chromium.launch({ args: [`--use-angle=${process.env.ANGLE ?? 'gl'}`, '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
const setupPage = async () => {
const page = await browser.newPage();
await page.evaluate(() => {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true });
  gl.getExtension('EXT_color_buffer_float');
  const vs = '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}';
  const prog = (fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + '\n');
      gl.attachShader(p, o);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link ' + gl.getProgramInfoLog(p));
    return p;
  };
  const tex = (w, h, ifmt, fmt, type) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
  let P, Q, fb, t0, t1, W, H2;
  window.setup = (model, ink, w, h) => {
    P = prog(model); Q ??= prog(ink); W = w; H2 = h; cv.width = w; cv.height = h;
    t0 = tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); t1 = tex(w, h, gl.RGBA32F, gl.RGBA, gl.FLOAT);
    fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t0, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, t1, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  };
  window.shot = (u, inkPx, inner, inkCol) => {
    gl.useProgram(P); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, W, H2); gl.enable(gl.SCISSOR_TEST);
    for (const [k, v] of Object.entries({ uAtk: 0, uA: 0, uB: 0, uVar: 0, ...u })) gl.uniform1f(gl.getUniformLocation(P, k), v);
    gl.uniform2f(gl.getUniformLocation(P, 'uRes'), W, H2);
    const px = new Uint8Array(4), N = 4;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { gl.scissor(Math.floor(W * x / N), Math.floor(H2 * y / N), Math.ceil(W / N) + 1, Math.ceil(H2 / N) + 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(Q);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t1); gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(gl.getUniformLocation(Q, 't0'), 0); gl.uniform1i(gl.getUniformLocation(Q, 't1'), 1); gl.uniform2f(gl.getUniformLocation(Q, 'uRes'), W, H2);
    gl.uniform1f(gl.getUniformLocation(Q, 'uInk'), inkPx); gl.uniform1f(gl.getUniformLocation(Q, 'uInner'), inner); gl.uniform3f(gl.getUniformLocation(Q, 'uInkCol'), ...inkCol);
    gl.drawArrays(gl.TRIANGLES, 0, 3); const er = gl.getError(); if (er || gl.isContextLost()) throw new Error('gl error ' + er + (gl.isContextLost() ? ' context lost' : '')); return cv.toDataURL('image/png');
  };
});
return page;
};

const todo = Object.entries(MODELS).filter(([n]) => !names.length || names.includes(n));
const worker = async () => {
  const page = await setupPage();
  for (let next; (next = todo.shift()); ) {
  const [name, m] = next;
  const t = Date.now(), jobs = preview ? (m.preview ?? m.jobs) : m.jobs;
  const w = m.w, h = m.h ?? m.w, ss = m.ss ?? SS;
  const src = read('lib.glsl') + read(`models/${m.glsl ?? name}.glsl`) + read('main.glsl');
  // Models that hold many separate things are compiled one thing at a time, which is far quicker.
  const build = (v) => page.evaluate(([a, b, c, d]) => setup(a, b, c, d), [v === undefined ? src : src.replace('int v=int(uVar+.5)', `const int v=${v}`), read('ink.glsl'), w * ss, h * ss]);
  try { if (!m.split) await build(); } catch (e) { console.error(name, e.message.slice(0, 1500)); process.exitCode = 1; continue; }
  const compiled = Date.now() - t, cells = [];
  for (const j of jobs) {
    if (m.split) await build(j.u.uVar);
    const url = await page.evaluate(([u, a, b, c]) => shot(u, a, b, c), [{ uSpan: m.span, uPitch: m.pitch ?? 0.6, uCy: m.cy ?? 0.7, uYaw: 0, ...j.u }, (m.ink ?? 2.1) * ss, (m.inner ?? 0.85) * ss, m.inkCol ?? [0.17, 0.1, 0.16]]);
    cells.push(await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(w, h, { kernel: 'lanczos3' }).png().toBuffer());
  }
  const cols = (preview && m.previewCols) || m.cols || Math.ceil(Math.sqrt(cells.length)), rows = Math.ceil(cells.length / cols);
  const sheet = sharp({ create: { width: cols * w, height: rows * h, channels: 4, background: preview ? '#8cc15a' : { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(cells.map((input, i) => ({ input, left: (i % cols) * w, top: Math.floor(i / cols) * h })));
  const out = preview ? `../../art-preview/${name}.png` : `../../public/art/${name}.webp`;
  const buf = preview ? await sheet.png().toBuffer() : await sheet.webp({ quality: 86, alphaQuality: 90, effort: 6 }).toBuffer();
  writeFileSync(new URL(out, here), buf);
  console.log(name, `${cells.length} cells, ${cols * w}x${rows * h}, ${(buf.length / 1024) | 0} KB, compile ${compiled} ms, total ${Date.now() - t} ms`);
}
};
await Promise.all([1, 2, 3].map(worker));
await browser.close();
