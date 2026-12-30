import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { H, MAPS, W } from '../src/sim/maps.ts';
import { HOME, gardenOf, landOf, stopOf, stretchOf, trailId } from '../src/sim/trail.ts';
import { sound, stops } from './helpers.ts';

describe('gardens on the trail', () => {
  for (const from of [4, 24, 44, 400]) it(`stops ${from} to ${from + 19} have whole paths and room for every defender`, () => {
    for (const { stop, side } of stops(20, from)) {
      const m = gardenOf(trailId(stop, side)); expect(m.theme).toBe(landOf(stop).theme); sound(m);
      for (const p of m.paths) for (let d = 100; d < p.length; d += 10) expect(p.x(d) > 30 && p.y(d) > 30 && p.x(d) < W - 30 && p.y(d) < H - 30, `${m.id} at ${d}`).toBe(true);
    }
  });
  it('are all different, and of every sort', () => {
    const all = stops(60).map((s) => gardenOf(trailId(s.stop, s.side)));
    expect(new Set(all.map((m) => m.paths[0].xs.join())).size).toBe(all.length); expect(new Set(all.map((m) => m.theme)).size).toBe(9);
    for (const ok of [(m: typeof all[0]) => m.paths.length > 1, (m: typeof all[0]) => m.pools.length > 0, (m: typeof all[0]) => m.blurb.includes('crosses'), (m: typeof all[0]) => m.things.some((t) => t.tall)]) expect(all.filter(ok).length).toBeGreaterThan(5);
  });
  // Saved games only hold a garden's id. If this changes, the path moves under everybody's defenders.
  it('never change', () => {
    const at = stops(20, 1 + HOME), print = createHash('sha256').update(JSON.stringify(at.map(({ stop, side }) => { const m = gardenOf(trailId(stop, side)); return [m.name, m.pace, m.end, m.pools, m.things, m.paths.map((p) => [p.length, Math.round(p.x(500)), Math.round(p.y(500))])]; }))).digest('hex').slice(0, 16);
    expect(print).toBe('0a9939a0babde7f1');
  });
  it('start with the six drawn by hand, two to a stop', () => { expect(stops(HOME).map((s) => gardenOf(trailId(s.stop, s.side)))).toEqual(MAPS); expect(stops(HOME).map((s) => trailId(s.stop, s.side))).toEqual(['kitchen', 'lily', 'topiary', 'orchard', 'glasshouse', 'rockery']); });
  it('have ids that lead back to them', () => {
    for (const at of stops(40)) expect(stopOf(trailId(at.stop, at.side))).toEqual(at); expect(trailId(HOME + 1, 0)).toBe('trail-1-0');
    for (const id of ['nowhere', 'trail-0-0', 'trail-1-2', 'trail-1', 'trail--1-0', 'trail-1-0x']) expect(stopOf(id)).toEqual({ stop: 1, side: 0 });
  });
  it('fall into stretches with no stop left out', () => { let n = 1; while (n < 60) { const here = stretchOf(n); for (const s of here) { expect(s).toBe(n++); expect(stretchOf(s)).toEqual(here); expect(landOf(s)).toEqual(landOf(here[0])); } } });
});
