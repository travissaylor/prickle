import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Fills in the offline list of the service worker once the site is built. */
const offline = (): Plugin => ({
  name: 'offline', apply: 'build',
  closeBundle() {
    const skip = /^(sw\.js|card\.jpg)$/, files = (readdirSync('dist', { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).replaceAll('\\', '/').slice(5)).filter((f) => !skip.test(f)).sort();
    const id = createHash('sha256'); for (const f of files) id.update(f).update(readFileSync(`dist/${f}`));
    writeFileSync('dist/sw.js', readFileSync('src/sw.js', 'utf8').replace('__VERSION__', id.digest('hex').slice(0, 12)).replace("'__FILES__'", JSON.stringify(files.map((f) => (f === 'index.html' ? './' : f))).slice(1, -1)));
  },
});

export default defineConfig({
  base: '/prickle/',
  build: { target: 'es2022', chunkSizeWarningLimit: 700, assetsInlineLimit: 0 },
  plugins: [offline()],
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60000 },
} as Parameters<typeof defineConfig>[0]);
