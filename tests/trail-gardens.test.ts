import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { growGarden } from '../src/sim/grow.ts';
import { H, W } from '../src/sim/maps.ts';
import { landOf, parseTrail, trailGarden, trailId } from '../src/sim/trail.ts';
import { sound, stops } from './helpers.ts';

describe('gardens on the trail', () => {
  for (const from of [1, 21, 41, 400]) it(`stops ${from} to ${from + 19} have whole paths and room for every defender`, () => {
    for (const { stop, side } of stops(20, from)) {
      const m = trailGarden(trailId(stop, side)); expect(m.theme).toBe(landOf(stop).theme); sound(m);
      for (const p of m.paths) for (let d = 100; d < p.length; d += 10) expect(p.x(d) > 30 && p.y(d) > 30 && p.x(d) < W - 30 && p.y(d) < H - 30, `${m.id} at ${d}`).toBe(true);
    }
  });
  it('are all different, and of every sort', () => {
    const all = stops(60).map((s) => trailGarden(trailId(s.stop, s.side)));
    expect(new Set(all.map((m) => m.paths[0].xs.join())).size).toBe(all.length); expect(new Set(all.map((m) => m.theme)).size).toBe(9);
    for (const ok of [(m: typeof all[0]) => m.paths.length > 1, (m: typeof all[0]) => m.pools.length > 0, (m: typeof all[0]) => m.blurb.includes('crosses'), (m: typeof all[0]) => m.things.some((t) => t.tall)]) expect(all.filter(ok).length).toBeGreaterThan(5);
  });
  // Saved games only hold a garden's id. If this changes, the path moves under everybody's defenders.
  it('never change', () => {
    const at = stops(20), print = createHash('sha256').update(JSON.stringify(at.map(({ stop, side }) => { const m = growGarden(trailId(stop, side), stop * 2 + side, landOf(stop).theme, stop > 2); return [m.name, m.pace, m.end, m.pools, m.things, m.paths.map((p) => [p.length, Math.round(p.x(500)), Math.round(p.y(500))])]; }))).digest('hex').slice(0, 16);
    expect(print).toBe('0a9939a0babde7f1');
  });
  it('only answer to their own ids', () => { expect(parseTrail('trail-12-1')).toEqual({ stop: 12, side: 1 }); for (const id of ['kitchen', 'trail-0-0', 'trail-1-2', 'trail-1', 'trail--1-0', 'trail-1-0x']) expect(parseTrail(id)).toBeNull(); });
});
