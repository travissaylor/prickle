// Makes the app icons from the hero render: node tools/art/icons.mjs
import sharp from 'sharp';
const hero = await sharp('src/art/hero.webp').trim().toBuffer(), { width: w, height: h } = await sharp(hero).metadata();
const back = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><radialGradient id="g" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#d8f58f"/><stop offset=".55" stop-color="#8fd04b"/><stop offset="1" stop-color="#4c9a34"/></radialGradient></defs><rect width="512" height="512" fill="url(#g)"/><ellipse cx="256" cy="436" rx="170" ry="34" fill="#2f6b25" opacity=".45"/></svg>`;
async function icon(name, size, fill) {
  const s = Math.min((512 * fill) / w, (512 * fill) / h), pic = await sharp(hero).resize(Math.round(w * s), Math.round(h * s)).toBuffer({ resolveWithObject: true });
  const all = await sharp(Buffer.from(back)).composite([{ input: pic.data, left: Math.round((512 - pic.info.width) / 2), top: Math.round((512 - pic.info.height) / 2) }]).png().toBuffer();
  await sharp(all).resize(size).flatten({ background: '#8fd04b' }).png({ palette: true, quality: 92 }).toFile(`public/${name}.png`);
}
await Promise.all([icon('icon-512', 512, 0.9), icon('icon-192', 192, 0.9), icon('icon-180', 180, 0.88), icon('icon-mask', 512, 0.68)]);
