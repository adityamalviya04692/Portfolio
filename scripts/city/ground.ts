// Lie of the land: streets, river, bridges, metro, and what is still free to build on.
import * as T from "three";
import { box, cone, disc, hoop, Kit, KIND, rbox, turn, ball } from "./kit";
import { along, bank, BRIDGES, deck, PIPE_Y, PIPES, RAIL, RIVER, ROADS, ROUNDABOUT, seen, type Path, type Point } from "../../src/components/skills-city/layout";
import { FEET, JUNCTIONS, NODES } from "../../src/components/skills-city/streets";

const CREAM = "#fbf1df", PATH = "#f7ebd4", TARMAC = "#cdbb9f", KERB = "#fffaf0", STONE = "#ecd9b9", HONEY = "#e9ab49", WATER = "#7fc0cd";
const R = Math.PI / 2, FAR = 18;
export const GRASS = "#b5c386";
export const PONDS: Array<[number, number, number]> = [[-2.3, -4.95, 0.5], [-2.25, 10.45, 0.75], [4.95, 10.75, 0.8], [-5.3, -10.9, 0.78]];
export const pondEdge = (a: number, n: number) => 1 + 0.14 * Math.sin(a * 2 + n * 1.7) + 0.09 * Math.sin(a * 3 + n);
/** Parks: x, z, radius. */
const PARKS: Array<[number, number, number]> = [...PONDS.map(([x, z, r]) => [x, z, r + 0.75] as [number, number, number]), [-5.2, -2.3, 1.1], [-14.4, -11.6, 2.2], [-8.3, 8.6, 0.9], [-2.1, 7.7, 0.9], [-13.9, -1.4, 1.5], [-9.6, 0, 1.7], [13.4, 3.7, 1], [11.5, 7.6, 1.2], [-5.8, 2.1, 1], [14.8, 7.9, 1.2], [-14.2, 4.6, 1.3], [8.8, -3.3, 0.9], [-13.8, -6.1, 1]];

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const downtown = (x: number, z: number) => Math.exp(-(((x - 0.8) / 6.4) ** 2) - ((z + 2.6) / 4.6) ** 2);
export function green(x: number, z: number) {
  const n = 0.5 + 0.2 * Math.sin(x * 0.9 + z * 0.4) + 0.17 * Math.sin(z * 1.3 - x * 0.55 + 2) + 0.12 * Math.sin(x * 2.1 + 1) * Math.sin(z * 1.9);
  let g = smooth(0.52, 0.6, n + 0.16 * (1 - downtown(x, z)) - 0.2 * downtown(x, z));
  for (const [a, b, r] of PARKS) g = Math.max(g, smooth(r, r * 0.86, Math.hypot(x - a, z - b)));
  return g;
}

/** A flat strip along a line, following the bridges. */
export function strip(p: Path, left: number | ((s: number) => number), right: number | ((s: number) => number), y: number, from = 0, to = p.length, over = true) {
  const pos: number[] = [], f = (v: number | ((s: number) => number), s: number) => (typeof v === "number" ? v : v(s));
  const rows: Array<[number[], number[]]> = [];
  for (let s = from; ; s = Math.min(to, s + 0.12)) {
    const [x, z, dx, dz] = along(p, s), h = y + (over ? deck(x, z) : 0), a = f(left, s), b = f(right, s);
    rows.push([[x + dz * a, h, z - dx * a], [x - dz * b, h, z + dx * b]]);
    if (s >= to) break;
  }
  for (let i = 1; i < rows.length; i++) { const [a, b] = rows[i - 1], [c, d] = rows[i]; pos.push(...a, ...b, ...d, ...a, ...d, ...c); }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return geo;
}
/** A solid kerb, wall or beam following a line at a distance to one side. */
export function curb(p: Path, side: number | ((s: number) => number), wide: number, y0: number, y1: number, from = 0, to = p.length, over = false) {
  const pos: number[] = [], nor: number[] = [], rows: number[][][] = [];
  for (let s = from; ; s = Math.min(to, s + 0.1)) {
    const [x, z, dx, dz] = along(p, s), h = over ? deck(x, z) : 0, o = typeof side === "number" ? side : side(s), at = (q: number, y: number) => [x - dz * q, y + h, z + dx * q];
    rows.push([at(o - wide / 2, y0), at(o - wide / 2, y1), at(o + wide / 2, y1), at(o + wide / 2, y0), [-dz, 0, dx]]);
    if (s >= to) break;
  }
  for (let i = 1; i < rows.length; i++) for (const [a, b, n] of [[0, 1, rows[i][4].map((v) => -v)], [1, 2, [0, 1, 0]], [2, 3, rows[i][4]]] as const) {
    const A = rows[i - 1], B = rows[i]; pos.push(...A[a], ...B[a], ...B[b], ...A[a], ...B[b], ...A[b]); for (let q = 0; q < 6; q++) nor.push(...n);
  }
  const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  return geo;
}
/** The same small thing repeated along a line. */
export function march(p: Path, step: number, side: number, make: (x: number, z: number, angle: number, s: number) => void, from = 0, to = p.length) {
  for (let s = from; s <= to; s += step) { const [x, z, dx, dz] = along(p, s); make(x - dz * side, z + dx * side, Math.atan2(-dz, dx), s); }
}
const flatShape = (points: Point[]) => new T.ShapeGeometry(new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))).toNonIndexed().rotateX(-R);

export function terrain(kit: Kit) {
  // Land, cut open along the river.
  const paving = new T.Color("#ead9ba"), grass = new T.Color(GRASS), mix = new T.Color();
  const edge = (i: number, near: boolean): Point => { const s = RIVER.at[i], [x, z, dx, dz] = along(RIVER, s), h = bank(s, near) * (near ? 1 : -1); return [x - dz * h, z + dx * h]; };
  for (const near of [false, true]) {
    const pos: number[] = [], rows = 90, end = near ? FAR : -FAR;
    const at = (i: number, j: number) => { const [x, z] = edge(i, near), t = j / rows; return [x, 0, z + (end - z) * t]; };
    for (let i = 1; i < RIVER.points.length; i++) for (let j = 0; j < rows; j++) { const a = at(i - 1, j), b = at(i, j), c = at(i, j + 1), d = at(i - 1, j + 1); pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    kit.shade = (x, z) => mix.copy(paving).lerp(grass, green(x, z));
    kit.add(geo, "#fff", KIND.ground);
    kit.shade = null;
    // Embankment, coping and promenade.
    const wall: number[] = [], nor: number[] = [];
    for (let i = 1; i < RIVER.points.length; i++) {
      const [ax, az] = edge(i - 1, near), [bx, bz] = edge(i, near), l = Math.hypot(bx - ax, bz - az) || 1, f = near ? -1 : 1, n = [(-(bz - az) / l) * f, 0, ((bx - ax) / l) * f];
      wall.push(ax, -0.3, az, bx, -0.3, bz, bx, 0.02, bz, ax, -0.3, az, bx, 0.02, bz, ax, 0.02, az); for (let q = 0; q < 6; q++) nor.push(...n);
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(wall, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    kit.add(g, STONE);
    kit.add(curb(RIVER, (s) => bank(s, near) * (near ? 1 : -1), 0.06, 0, 0.05), CREAM);
    const reach = (s: number) => bank(s, near) + 0.26, inner = (s: number) => -bank(s, near);
    kit.add(near ? strip(RIVER, inner, reach, 0.004, 0, RIVER.length, false) : strip(RIVER, reach, inner, 0.004, 0, RIVER.length, false), PATH, KIND.ground);
  }
  kit.put(box(), WATER, 0, -0.25, 0, 0, [FAR * 2.2, 0.05, FAR * 2], KIND.water);

  // Streets: footpath, kerb, roadway, markings.
  // Every layer lies a hair above the last, so crossings never share a plane.
  ROADS.forEach(({ path, half }, i) => kit.add(strip(path, half + 0.18, half + 0.18, 0.0045 + i * 0.00015), PATH, KIND.ground));
  ROADS.forEach(({ path, half }, i) => kit.add(strip(path, half + 0.022, half + 0.022, 0.0085 + i * 0.00015), KERB, KIND.ground));
  ROADS.forEach(({ path, half }, i) => kit.add(strip(path, half, half, 0.0125 + i * 0.00015), TARMAC, KIND.ground));
  const { x: rx, z: rz, r: rr } = ROUNDABOUT;
  kit.put(disc(rr + 0.2, 0.0078, 48, 0.001), PATH, rx, 0, rz, 0, 1, KIND.ground); kit.put(disc(rr + 0.022, 0.0118, 48, 0.001), KERB, rx, 0, rz, 0, 1, KIND.ground);
  kit.put(disc(rr, 0.0152, 48, 0.001), TARMAC, rx, 0, rz, 0, 1, KIND.ground);
  ROADS.forEach(({ path, half }, i) => {
    const clear = (s: number, x: number, z: number, m: number) => JUNCTIONS[i].every((j) => Math.abs(j.s - s) > j.gap + m) && Math.hypot(x - rx, z - rz) > rr + m;
    march(path, half > 0.2 ? 0.3 : 0.36, 0, (x, z, a, s) => { if (seen(x, z) && clear(s, x, z, 0.1)) kit.put(box(), "#fff6e4", x, 0.0145 + deck(x, z), z, a, [0.14, 0.003, 0.016], KIND.ground); });
  });
  // Zebra stripes lie where the footpaths cross, and the cars stop at a line behind them.
  for (const f of FEET) for (const c of f.cross) { const n = Math.max(3, Math.round((c.to - c.from) / 0.062)); for (let q = 0; q < n; q++) { const [x, z, dx, dz] = along(f.path, c.from + ((q + 0.5) / n) * (c.to - c.from)); if (seen(x, z)) kit.put(box(), "#fffcf4", x, 0.0145 + deck(x, z), z, Math.atan2(-dz, dx), [0.034, 0.003, 0.12], KIND.ground); } }
  for (const n of NODES) for (const a of n.arms) { const { path, half } = ROADS[a.road], [x, z, dx, dz] = along(path, a.s + a.dir * (a.stop + 0.012)), o = a.dir * half * 0.5; if (seen(x, z)) kit.put(box(), "#fffcf4", x - dz * o, 0.0145 + deck(x, z), z + dx * o, Math.atan2(-dz, dx), [0.022, 0.003, half * 0.88], KIND.ground); }
  kit.put(disc(rr - 0.2, 0.03, 40, 0.008), KERB, rx, 0, rz, 0, 1, KIND.ground);

  // Bridges ride over the river on low arches.
  for (const b of BRIDGES) {
    if (!seen(b.x, b.z)) continue;
    const { path, half } = ROADS[b.r], w = half * 2 + 0.36;
    march(path, 0.08, 0, (x, z, a) => {
      const y = deck(x, z); if (y <= 0) return;
      kit.put(box(), "#f3e0c0", x, y - 0.14, z, a, [0.1, 0.1, w]);
    }, b.s - b.half - 0.7, b.s + b.half + 0.7);
    for (const s of [-1, 1]) kit.add(curb(path, s * (w / 2 + 0.01), 0.036, -0.09, 0.075, b.s - b.half - 0.5, b.s + b.half + 0.5, true), CREAM);
    for (const o of [-0.34, 0.34]) { const [x, z, dx, dz] = along(path, b.s + o * b.half); kit.put(rbox(0.13, w - 0.04, deck(x, z) + 0.2, 0.06, 0.012), "#f3e0c0", x, -0.25, z, Math.atan2(-dz, dx)); }
    for (const e of [-1, 1]) for (const s of [-1, 1]) { const [x, z, dx, dz] = along(path, b.s + e * b.half * 0.75), o = s * (w / 2 + 0.012); kit.put(ball(1), "#ffe9b8", x - dz * o, deck(x, z) + 0.1, z + dx * o, 0, 0.03, KIND.lamp); }
  }
  // Ponds in the parks.
  PONDS.forEach(([x, z, r], n) => {
    const blob = (k: number): Point[] => Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, q = r * k * pondEdge(a, n); return [Math.cos(a) * q, Math.sin(a) * q * 0.9]; });
    kit.at(x, 0, z, 0, () => { kit.put(flatShape(blob(1.32)), PATH, 0, 0.006, 0, 0, 1, KIND.ground); kit.put(flatShape(blob(1.16)), GRASS, 0, 0.009, 0, 0, 1, KIND.ground); kit.put(flatShape(blob(1.05)), KERB, 0, 0.012, 0, 0, 1, KIND.ground); kit.put(flatShape(blob(1)), WATER, 0, 0.015, 0, 0, 1, KIND.water); });
  });

  // Elevated metro, low enough to look over.
  march(RAIL.path, 1.15, 0, (x, z, a) => { if (!seen(x, z) || ROADS.some(({ path, half }) => path.points.some(([p, q]) => Math.hypot(p - x, q - z) < half + 0.04))) return; kit.put(rbox(0.09, 0.09, RAIL.y + 0.25, 0.03, 0.01), "#fff5e3", x, -0.25, z, a); kit.put(rbox(0.12, 0.26, 0.06, 0.03, 0.014), "#fff5e3", x, RAIL.y - 0.055, z, a); }, 0.5);
  kit.add(curb(RAIL.path, 0, 0.16, RAIL.y - 0.02, RAIL.y + 0.05), "#f4e2c4");
  for (const s of [-1, 1]) { kit.add(curb(RAIL.path, s * 0.075, 0.016, RAIL.y + 0.04, RAIL.y + 0.075), "#fff5e3"); kit.add(curb(RAIL.path, s * 0.032, 0.012, RAIL.y + 0.04, RAIL.y + 0.062), "#c0a988"); }
  // Data pipelines.
  const tube = turn([[0, 0], [0.04, 0], [0.04, 1], [0, 1]], 10);
  for (const p of PIPES) {
    march(p, 0.1, 0, (x, z, a) => kit.at(x, PIPE_Y, z, a, () => { kit.matrix.multiply(new T.Matrix4().makeRotationZ(-R)); kit.put(tube, "#8fc3d6", 0, -0.06, 0, 0, [1, 0.12, 1]); }), 0, p.length);
    march(p, 0.55, 0, (x, z, a) => { if (!ROADS.some(({ path, half }) => path.points.some(([u, v]) => Math.hypot(u - x, v - z) < half + 0.04))) kit.put(cone(0.014, 0.012, PIPE_Y, 6), "#fff5e3", x, 0, z); kit.at(x, PIPE_Y, z, a + R, () => kit.put(hoop(0.048, 0.011, 6.283, 12), HONEY)); }, 0.15);
    for (const e of [0, p.length]) { const [x, z] = along(p, e); kit.put(ball(2), "#8fc3d6", x, PIPE_Y, z, 0, 0.055); kit.put(cone(0.04, 0.04, PIPE_Y, 10), "#8fc3d6", x, 0, z); }
  }
}

/** How far every spot is from streets, water, metro and whatever else has been claimed. */
export class Plot {
  private readonly step = 0.125; private readonly w = 321; private readonly h = 257; private field: Float32Array; private taken: Array<[number, number, number]> = [];
  constructor(fixed: (x: number, z: number) => number) {
    this.field = new Float32Array(this.w * this.h);
    const lines: Array<[Path, number]> = [...ROADS.map((r) => [r.path, r.half + 0.19] as [Path, number]), [RAIL.path, 0.15], ...PIPES.map((p) => [p, 0.07] as [Path, number])];
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) {
      const x = -20 + i * this.step, z = -16 + j * this.step;
      let d = fixed(x, z);
      for (const [p, m] of lines) { let q = 1e9; for (const [a, b] of p.points) q = Math.min(q, (a - x) ** 2 + (b - z) ** 2); d = Math.min(d, Math.sqrt(q) - m); }
      let q = 1e9, k = 0; RIVER.points.forEach(([a, b], n) => { const t = (a - x) ** 2 + (b - z) ** 2; if (t < q) { q = t; k = n; } });
      const [, , dx, dz] = along(RIVER, RIVER.at[k]), [a, b] = RIVER.points[k], near = (x - a) * -dz + (z - b) * dx > 0;
      d = Math.min(d, Math.sqrt(q) - bank(RIVER.at[k], near) - 0.27, Math.hypot(x - ROUNDABOUT.x, z - ROUNDABOUT.z) - ROUNDABOUT.r - 0.2);
      PONDS.forEach(([px, pz, r], n) => { d = Math.min(d, Math.hypot(x - px, z - pz) - r * 1.33 * pondEdge(Math.atan2(z - pz, x - px), n)); });
      this.field[j * this.w + i] = d;
    }
  }
  room(x: number, z: number) {
    const i = Math.round((x + 20) / this.step), j = Math.round((z + 16) / this.step);
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return -1;
    let d = this.field[j * this.w + i];
    for (const [a, b, r] of this.taken) d = Math.min(d, Math.hypot(a - x, b - z) - r);
    return d;
  }
  claim(x: number, z: number, r: number) { this.taken.push([x, z, r]); }
  /** Circles that stand in for a turned rectangle. */
  static spots(x: number, z: number, angle: number, w: number, d: number): Array<[number, number, number]> {
    const long = Math.max(w, d), short = Math.min(w, d), n = Math.max(1, Math.round(long / short + 0.25)), r = Math.hypot(short / 2, long / n / 2) * 0.96, a = w >= d ? angle : angle - R;
    return Array.from({ length: n }, (_, i) => { const o = ((i + 0.5) / n - 0.5) * long; return [x + Math.cos(a) * o, z - Math.sin(a) * o, r]; });
  }
  take(x: number, z: number, angle: number, w: number, d: number, gap = 0.03) {
    const spots = Plot.spots(x, z, angle, w, d);
    if (!spots.every(([a, b, r]) => this.room(a, b) > r + gap)) return false;
    for (const s of spots) this.claim(...s);
    return true;
  }
}
