import { BOONS, boonCost, type Boons } from '../../src/sim/trail.ts';

/** Spends stars evenly, the cheapest step first. */
export function spend(stars: number): Boons {
  const out: Boons = {};
  for (;;) { const next = BOONS.map((b) => ({ id: b.id, cost: boonCost(b, out[b.id] ?? 0) })).sort((a, b) => a.cost - b.cost)[0]; if (next.cost > stars) return out; stars -= next.cost; out[next.id] = (out[next.id] ?? 0) + 1; }
}
