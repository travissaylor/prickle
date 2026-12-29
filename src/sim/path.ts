export interface Pt { x: number; y: number }
const STEP = 2;

/** A route turned into evenly spaced points, so a distance along it maps straight to a position. */
export class Path {
  readonly xs: Float32Array; readonly ys: Float32Array; readonly length: number;
  constructor(points: Pt[], tension = 0.5) {
    const raw: Pt[] = [], n = points.length, at = (i: number) => points[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n - 1; i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      for (let k = 0; k < 40; k++) {
        const t = k / 40, t2 = t * t, t3 = t2 * t;
        const h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = -2 * t3 + 3 * t2, h4 = t3 - t2;
        raw.push({
          x: h1 * b.x + h2 * tension * (c.x - a.x) + h3 * c.x + h4 * tension * (d.x - b.x),
          y: h1 * b.y + h2 * tension * (c.y - a.y) + h3 * c.y + h4 * tension * (d.y - b.y),
        });
      }
    }
    raw.push(points[n - 1]);
    const xs = [raw[0].x], ys = [raw[0].y];
    let carry = 0;
    for (let i = 1; i < raw.length; i++) {
      const a = raw[i - 1], b = raw[i], l = Math.hypot(b.x - a.x, b.y - a.y);
      let s = STEP - carry;
      for (; s <= l; s += STEP) { xs.push(a.x + ((b.x - a.x) * s) / l); ys.push(a.y + ((b.y - a.y) * s) / l); }
      carry = l - (s - STEP);
    }
    this.xs = Float32Array.from(xs); this.ys = Float32Array.from(ys);
    this.length = (xs.length - 1) * STEP;
  }
  x(d: number): number { return lerpAt(this.xs, d); }
  y(d: number): number { return lerpAt(this.ys, d); }
  /** Closest distance from a point to the route, and where along it that is. */
  nearest(x: number, y: number): { gap: number; at: number } {
    let best = Infinity, at = 0;
    for (let i = 0; i < this.xs.length; i++) {
      const d = (this.xs[i] - x) ** 2 + (this.ys[i] - y) ** 2;
      if (d < best) { best = d; at = i; }
    }
    return { gap: Math.sqrt(best), at: at * STEP };
  }
}
function lerpAt(a: Float32Array, d: number): number {
  const f = d / STEP;
  if (f <= 0) return a[0];
  const i = Math.floor(f);
  if (i >= a.length - 1) return a[a.length - 1];
  return a[i] + (a[i + 1] - a[i]) * (f - i);
}
