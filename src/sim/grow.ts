import { H, ROAD, W, type GardenMap, type Pool, type Theme, type Thing } from './maps.ts';
import { Path, type Pt } from './path.ts';
import { Rng } from './rng.ts';

/** What stands about in each kind of garden, by cell of the `prop` sheet. Tall things stop straight shots: cell, size, room taken. */
interface Bed { tall: [number, number, number][]; low: number[]; small: number[]; wet: number }
const BEDS: Record<Theme, Bed> = {
  spring: { tall: [[0, 1.1, 24], [1, 1, 22], [3, 1, 22]], low: [6, 9, 14], small: [12, 13, 16], wet: 0.35 },
  pond: { tall: [[0, 1.1, 24], [4, 1, 20]], low: [6, 9], small: [12, 17, 16], wet: 1 },
  formal: { tall: [[8, 1, 26], [8, 0.8, 20]], low: [6, 15], small: [16, 12], wet: 0.3 },
  autumn: { tall: [[2, 1.1, 22], [1, 0.9, 20], [4, 1, 20]], low: [14, 9], small: [14, 12], wet: 0.25 },
  winter: { tall: [[5, 1.1, 22], [22, 0.9, 18], [19, 1.35, 50]], low: [7, 10], small: [10], wet: 0.4 },
  night: { tall: [[11, 1.1, 27], [4, 1, 20], [25, 1, 28]], low: [11], small: [24, 23], wet: 0.3 },
  lavender: { tall: [[3, 1.1, 23], [0, 1, 22]], low: [6, 15], small: [12, 16], wet: 0.35 },
  shore: { tall: [[10, 1.2, 28], [9, 1.2, 28]], low: [10, 9], small: [17, 16], wet: 0.9 },
  dusk: { tall: [[2, 1.1, 22], [11, 1.1, 27]], low: [9, 14], small: [24, 23, 14], wet: 0.25 },
};
const FIRST = 'Bramble Thistle Clover Nettle Foxglove Sorrel Teasel Burdock Marigold Hazel Juniper Wren Magpie Badger Otter Barley Tansy Yarrow Campion Bracken Mallow Comfrey Plover Linnet Damson Quince Medlar Rowan Alder Fennel Borage Chicory Heron Dormouse Acorn Cobweb Puddle Pebble Honey Pepper'.split(' ');
const LAST = { wet: ['Pool', 'Mere', 'Ford', 'Dip', 'Basin'], fork: ['Fork', 'Gates', 'Meeting', 'Junction'], dry: ['Bend', 'Hollow', 'Corner', 'Patch', 'Row', 'Nook', 'Green', 'Steps', 'Acre', 'Lane', 'Knot', 'Rise'] };
const GRIDS = [[5, 3], [6, 3], [5, 4], [6, 4], [7, 4]], WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function shuffled<T>(rng: Rng, a: readonly T[]): T[] { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = rng.int(i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; }
/** Closest distance to any route. Coarser than `Path.nearest`, and much quicker. */
function gapTo(paths: Path[], x: number, y: number): number { let m = Infinity; for (const p of paths) for (let i = 0; i < p.xs.length; i += 4) m = Math.min(m, (p.xs[i] - x) ** 2 + (p.ys[i] - y) ** 2); return Math.sqrt(m); }

/**
 * Wanders over a grid from the pumpkin out to an edge, never into a cell twice, so lanes always keep their distance.
 * With `cross` it may go straight over an earlier straight stretch, once.
 */
function wander(rng: Rng, cols: number, rows: number, start: number, want: number, taken: number[], cross: boolean): number[] | null {
  const route = [start], used = new Set([...taken, start]); let tries = 0, crossed = !cross;
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < cols && y < rows;
  const go = (): boolean => {
    const at = route.at(-1)!, x = at % cols, y = Math.floor(at / cols);
    if (route.length >= want && (x === 0 || y === 0 || x === cols - 1 || y === rows - 1)) return true;
    if (route.length > want + 4 || ++tries > 500) return false;
    for (const [dx, dy] of shuffled(rng, WAYS)) {
      if (!inside(x + dx, y + dy)) continue;
      const next = at + dx + dy * cols;
      if (!used.has(next)) { route.push(next); used.add(next); if (go()) return true; route.pop(); used.delete(next); continue; }
      const i = route.indexOf(next), over = next + dx + dy * cols;
      if (crossed || i < 1 || i >= route.length - 2 || !inside(x + 2 * dx, y + 2 * dy) || used.has(over)) continue;
      const side = dx ? cols : 1; if (Math.abs(route[i + 1] - next) !== side || Math.abs(route[i - 1] - next) !== side) continue;
      crossed = true; route.push(next, over); used.add(over); if (go()) return true; route.length -= 2; used.delete(over); crossed = false;
    }
    return false;
  };
  return go() && (!cross || crossed) ? route : null;
}
/** Whether two stretches of path run too close to tell apart, or to stand between. Where a path crosses itself they may. */
function tangled(paths: Path[], cross: Pt | null, shared: number): boolean {
  const pts = paths.flatMap((p, k) => Array.from({ length: Math.floor(p.length / 16) }, (_, i) => ({ k, d: i * 16, x: p.x(i * 16), y: p.y(i * 16) })));
  return pts.some((a, i) => pts.some((b, j) => j > i && (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < 66 ** 2 && (a.k === b.k ? b.d - a.d > 170 : Math.min(paths[a.k].length - a.d, paths[b.k].length - b.d) > shared + 150) && !(cross && Math.hypot(a.x - cross.x, a.y - cross.y) < 95)));
}

function routes(rng: Rng, theme: Theme, two: boolean): { paths: Path[]; end: Pt; crossed: boolean } | null {
  const [cols, rows] = GRIDS[two ? 2 + rng.int(3) : rng.int(GRIDS.length)], cw = W / cols, ch = H / rows, pitch = (cw + ch) / 2, neat = theme === 'formal', loose = rng.range(0.08, 0.24);
  const spots: Pt[] = Array.from({ length: cols * rows }, (_, i) => ({ x: Math.round((i % cols + 0.5 + (neat ? 0 : rng.range(-loose, loose))) * cw), y: Math.round((Math.floor(i / cols) + 0.5 + (neat ? 0 : rng.range(-loose, loose))) * ch) }));
  const start = 1 + rng.int(cols - 2) + cols * rng.int(rows), bend = neat ? 0.18 : rng.range(0.42, 0.6), all: number[][] = []; let shared = 0; const over = !two && rng.next() < 0.22;
  for (let i = 0; i < (two ? 2 : 1); i++) {
    const want = Math.min(Math.floor(cols * rows * (two ? 0.42 : 0.72)), Math.round(rng.range(two ? 850 : 1200, two ? 1400 : 2100) / pitch));
    // A second route branches off the first a few steps before the pumpkin, so the balloons meet up again.
    const join = two && i ? 2 + rng.int(2) : 0, r = wander(rng, cols, rows, all[0]?.[join] ?? start, want - join, all[0] ?? [], over); if (!r) return null;
    all.push(join ? [...all[0].slice(0, join), ...r] : r); shared = join * pitch;
  }
  const paths = all.map((r) => {
    const at = r.at(-1)!, x = at % cols, y = Math.floor(at / cols), p = spots[at], out: Pt[] = [];
    if (x === 0) out.push({ x: -30, y: p.y }); if (x === cols - 1) out.push({ x: W + 30, y: p.y }); if (y === 0) out.push({ x: p.x, y: -30 }); if (y === rows - 1) out.push({ x: p.x, y: H + 30 });
    // Skipping most points on the straights leaves long, easy curves.
    const keep = r.filter((c, i) => neat || i === 0 || i === r.length - 1 || r[i + 1] - c !== c - r[i - 1] || r.indexOf(c) !== r.lastIndexOf(c) || rng.next() < 0.3);
    return new Path([out[rng.int(out.length)], ...keep.map((c) => spots[c]).reverse()], bend);
  }), twice = all[0].find((c, i) => all[0].indexOf(c) !== i);
  if (tangled(paths, twice === undefined ? null : spots[twice], shared)) return null;
  // Once inside, a path stays clear of the edges, or the balloons on it would be cut off.
  for (const p of paths) for (let i = 45; i < p.xs.length; i++) if (p.xs[i] < 42 || p.ys[i] < 42 || p.xs[i] > W - 32 || p.ys[i] > H - 32) return null;
  return { paths, end: spots[start], crossed: over };
}

/** The biggest pond that fits between the lanes. */
function pond(rng: Rng, paths: Path[], end: Pt): Pool | null {
  let best: Pool | null = null;
  for (let i = 0; i < 160; i++) {
    const p = { x: Math.round(rng.range(60, W - 60)), y: Math.round(rng.range(50, H - 50)), rx: Math.round(rng.range(50, 130)), ry: Math.round(rng.range(40, 74)) };
    if (best && p.rx * p.ry <= best.rx * best.ry) continue;
    let ok = gapTo(paths, p.x, p.y) > ROAD + 50;
    for (let k = 0; ok && k < 20; k++) { const a = (k / 20) * Math.PI * 2, x = p.x + Math.cos(a) * p.rx, y = p.y + Math.sin(a) * p.ry; ok = x > 6 && y > 6 && x < W - 6 && y < H - 6 && gapTo(paths, x, y) > ROAD + 17 && Math.hypot(x - end.x, y - end.y) > 58; }
    if (ok) best = p;
  }
  return best;
}

function furnish(rng: Rng, bed: Bed, paths: Path[], end: Pt, pools: Pool[]): Thing[] {
  const out: Thing[] = [], sizes: number[] = [];
  const stand = (r: number, clear: number): Pt | null => {
    for (let i = 0; i < 70; i++) {
      const x = Math.round(rng.range(16, W - 16)), y = Math.round(rng.range(16, H - 16));
      if (gapTo(paths, x, y) < ROAD + r + clear || Math.hypot(x - end.x, y - end.y) < r + 46) continue;
      if (pools.some((p) => ((x - p.x) / (p.rx + r + 12)) ** 2 + ((y - p.y) / (p.ry + r + 12)) ** 2 < 1) || out.some((o, k) => Math.hypot(o.x - x, o.y - y) < r + sizes[k] + 16)) continue;
      return { x, y };
    }
    return null;
  };
  const add = (p: number, s: number, r: number, block: boolean, tall: boolean) => { const at = stand(r, block ? 5 : 2); if (at) { out.push({ p, ...at, s, ...(block ? { block: r } : {}), ...(tall ? { tall } : {}) }); sizes.push(r); } };
  for (let i = rng.int(4); i > 0; i--) { const [p, s, r] = bed.tall[rng.int(bed.tall.length)]; if (r < 40 || !out.some((o) => o.p === p)) add(p, s, r, true, true); }
  for (let i = 1 + rng.int(2); i > 0; i--) add(bed.low[rng.int(bed.low.length)], 0.9, 18, true, false);
  for (let i = 3 + rng.int(4); i > 0; i--) add(bed.small[rng.int(bed.small.length)], 0.75, 13, false, false);
  for (const p of pools) for (const a of [rng.range(0, 3), rng.range(3, 6)]) out.push({ p: 18, x: Math.round(p.x + Math.cos(a) * p.rx * 0.6), y: Math.round(p.y + Math.sin(a) * p.ry * 0.6), s: 0.6 });
  return out;
}

/** Whether there is room to defend: enough open ground close to the path. */
function roomy(paths: Path[], end: Pt, pools: Pool[], things: Thing[]): boolean {
  let n = 0;
  for (let x = 20; x < W; x += 20) for (let y = 20; y < H; y += 20) {
    const gap = gapTo(paths, x, y); if (gap < ROAD + 17 || gap > 90 || Math.hypot(x - end.x, y - end.y) < 48) continue;
    if (pools.some((p) => ((x - p.x) / (p.rx + 12)) ** 2 + ((y - p.y) / (p.ry + 12)) ** 2 < 1) || things.some((t) => t.block && Math.hypot(t.x - x, t.y - y) < t.block + 14)) continue; n++;
  }
  return n >= 110;
}

/** Lays out a new garden. The same seed always gives the same one. */
export function growGarden(id: string, seed: number, theme: Theme, mayFork: boolean): GardenMap {
  for (let go = 0; ; go++) {
    const rng = new Rng(seed * 7919 + go * 15485863), bed = BEDS[theme], two = mayFork && rng.next() < 0.3, r = routes(rng, theme, two); if (!r) continue;
    const long = r.paths.map((p) => p.length), mean = long.reduce((a, b) => a + b, 0) / long.length;
    if (Math.min(...long) < (two ? 920 : 1150) || Math.max(...long) > 2350 || Math.max(...long) > Math.min(...long) * 1.4) continue;
    const pool = rng.next() < bed.wet ? pond(rng, r.paths, r.end) : null, pools = pool ? [pool] : [], things = furnish(rng, bed, r.paths, r.end, pools);
    if ((bed.wet === 1 && !pool) || !roomy(r.paths, r.end, pools, things)) continue;
    const last = LAST[two ? 'fork' : pool ? 'wet' : 'dry'], path = two ? 'Two gates that meet before the pumpkin.' : `A ${mean < 1400 ? 'short' : mean > 1900 ? 'long, winding' : 'winding'} path${r.crossed ? ' that crosses itself' : ''}.`;
    return {
      id, name: `${FIRST[rng.int(FIRST.length)]} ${last[rng.int(last.length)]}`, tier: 0, theme, pace: Math.round((0.55 + mean / 4100) * (two ? 0.95 : 1) * 100) / 100, paths: r.paths, end: r.end, pools, things,
      blurb: [path, pool && 'There is water for a Pufferfish.', things.some((t) => t.tall) && 'Tall things block straight shots.'].filter(Boolean).join(' '),
    };
  }
}
