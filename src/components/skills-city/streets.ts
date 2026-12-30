// How the streets join up: junctions, footpaths, crossings and lights. Shared by the page and by scripts/city.
import { along, bank, crossings, deck, EDGE, far, RIVER, ROADS, ROUNDABOUT, trace, type Path, type Point } from "./layout";

/** A street leaving a junction: `dir` points away from the middle, cars coming in stop `stop` short of it. */
export type Arm = { road: number; dir: 1 | -1; s: number; stop: number };
export type Node = { x: number; z: number; round: boolean; roads: Array<{ road: number; s: number }>; arms: Arm[] };
/** A footpath, the stretches of it that cross a road, and the corners where one can turn into another. Those on the bank pass below the bridges. */
export type Foot = { path: Path; bank: boolean; cross: Array<{ from: number; to: number; node: number }>; links: Array<{ s: number; to: number; at: number }> };

/** The middle of a footpath, from the edge of the road. */
export const WALK = 0.13;
const within = (x: number, z: number) => Math.abs(x) < EDGE.x - 0.5 && Math.abs(z) < EDGE.back;

/** Distance to a line, and how far along it that is. Points further off than `reach` are not looked at. */
export function closest(p: Path, x: number, z: number, reach = 1e9) {
  let k = 0, q = reach;
  // Points are never more than 0.13 apart, so the ones that cannot be nearer yet are passed over.
  for (let i = 0; i < p.points.length; ) { const o = p.points[i], v = far(o[0] - x, o[1] - z); if (v < q) { q = v; k = i; } i += Math.max(1, Math.floor((v - q) / 0.13)); }
  let best = { d: q, s: p.at[k] };
  for (const i of [k, k + 1]) {
    if (i < 1 || i >= p.points.length) continue;
    const [ax, az] = p.points[i - 1], [bx, bz] = p.points[i], l = p.at[i] - p.at[i - 1];
    if (!l) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l))), d = far(ax + (bx - ax) * t - x, az + (bz - az) * t - z);
    if (d < best.d) best = { d, s: p.at[i - 1] + t * l };
  }
  return best;
}

/** Whether a street comes this near. */
const touches = ({ path }: { path: Path }, x: number, z: number, reach: number) => closest(path, x, z, reach + path.gap / 2).d < reach;

export const NODES: Node[] = [];
{
  const meet = (x: number, z: number, roads: Node["roads"]) => {
    let n = NODES.find((o) => far(o.x - x, o.z - z) < 0.6);
    if (!n) NODES.push((n = { x, z, round: far(x - ROUNDABOUT.x, z - ROUNDABOUT.z) < 0.6, roads: [], arms: [] }));
    for (const r of roads) if (!n.roads.some((o) => o.road === r.road)) n.roads.push(r);
  };
  ROADS.forEach((a, i) => ROADS.forEach((b, j) => { if (j > i) for (const c of crossings(a.path, b.path)) meet(c.x, c.z, [{ road: i, s: c.a }, { road: j, s: c.b }]); }));
  // Streets that end at another one.
  ROADS.forEach(({ path }, i) => [0, path.length].forEach((s) => {
    const [x, z] = along(path, s);
    if (!within(x, z)) return;
    const near = ROADS.map((o, road) => ({ road, ...closest(o.path, x, z) })).filter((o) => o.road !== i).sort((a, b) => a.d - b.d)[0];
    meet(x, z, [{ road: near.road, s: near.s }, { road: i, s }]);
  }));
  for (const n of NODES) for (const { road, s } of n.roads) for (const dir of [1, -1] as const) {
    const { path } = ROADS[road];
    if (s + dir < 0 || s + dir > path.length) continue;
    let stop = 0;
    for (let u = 0; u < 1.6; u += 0.02) {
      const [x0, z0, dx, dz] = along(path, s + dir * u);
      // Both edges of the lane that comes in have to be clear of the crossing.
      for (const o of [0, dir * ROADS[road].half * 0.9]) { const x = x0 - dz * o, z = z0 + dx * o; if (n.round ? far(x - ROUNDABOUT.x, z - ROUNDABOUT.z) < ROUNDABOUT.r + WALK + 0.09 : n.roads.some((q) => q.road !== road && touches(ROADS[q.road], x, z, ROADS[q.road].half + WALK + 0.09))) stop = u; }
    }
    n.arms.push({ road, dir, s, stop: stop + 0.02 });
  }
}

/** The junctions along each street. */
export const JUNCTIONS = ROADS.map((_, road) => NODES.flatMap((n) => { const arms = n.arms.filter((a) => a.road === road); return arms.length ? [{ s: arms[0].s, gap: Math.max(...arms.map((a) => a.stop)) }] : []; }));

export const FEET: Foot[] = [];
{
  const owner: number[] = [];
  const add = (points: Point[], road: number) => { if (points.length > 3) { FEET.push({ path: trace(points), bank: road < 0, cross: [], links: [] }); owner.push(road); } };
  ROADS.forEach(({ path, half }, road) => {
    const mine = NODES.map((n, i) => ({ n, i })).filter(({ n }) => n.roads.some((o) => o.road === road));
    for (const side of [-1, 1]) {
      const o = side * (half + WALK), points: Point[] = [], beside = (s: number, more = 0): Point => { const [x, z, dx, dz] = along(path, s); return [x - dz * o + dx * more, z + dx * o + dz * more]; };
      // Where the street ends at another, its footpaths carry on over the crossing to the far side.
      const end = (s: number, out: number): Point[] => {
        const n = mine.find(({ n: q }) => q.roads.some((r) => r.road === road && Math.abs(r.s - s) < 0.01))?.n;
        if (!n || n.roads.length !== 2) return [];
        const other = ROADS[n.roads.find((r) => r.road !== road)!.road], extra: Point[] = [];
        for (let m = 0.05; m < 1.2; m += 0.05) { const p = beside(s, out * m); extra.push(p); if (closest(other.path, ...p).d >= other.half + WALK) return extra; }
        return [];
      };
      points.push(...end(0, -1).reverse());
      for (let s = 0; s < path.length; s += 0.1) points.push(beside(s));
      points.push(beside(path.length), ...end(path.length, 1));
      for (const p of points) { const x = p[0] - ROUNDABOUT.x, z = p[1] - ROUNDABOUT.z, q = far(x, z), r = ROUNDABOUT.r + WALK; if (q < r && q > 0) { p[0] = ROUNDABOUT.x + (x / q) * r; p[1] = ROUNDABOUT.z + (z / q) * r; } }
      // Otherwise they stop at the footpath of the street they meet.
      const inside = ([x, z]: Point) => mine.some(({ n }) => n.roads.length > 2 && far(n.x - x, n.z - z) < 1.6 && n.roads.some((r) => r.road !== road && touches(ROADS[r.road], x, z, ROADS[r.road].half + WALK)));
      while (points.length && within(...points[0]) && inside(points[0])) points.shift();
      while (points.length && within(...points[points.length - 1]) && inside(points[points.length - 1])) points.pop();
      add(points, road);
    }
  });
  // Promenades on both banks, broken where a street comes over.
  for (const near of [true, false]) {
    let run: Point[] = [];
    for (let s = 0; s < RIVER.length; s += 0.1) {
      const [x, z, dx, dz] = along(RIVER, s), o = (bank(s, near) + 0.1) * (near ? 1 : -1), p: Point = [x - dz * o, z + dx * o];
      if (ROADS.some((r) => touches(r, ...p, r.half + WALK))) { add(run, -1); run = []; } else run.push(p);
    }
    add(run, -1);
  }
  FEET.forEach((f, i) => {
    if (owner[i] < 0) return;
    let open: Foot["cross"][number] | null = null;
    for (let s = 0; s <= f.path.length; s += 0.02) {
      const [x, z] = along(f.path, s), node = NODES.findIndex((n) => far(n.x - x, n.z - z) < 1.8 && n.roads.some((r) => r.road === owner[i]) && n.roads.some((r) => r.road !== owner[i] && touches(ROADS[r.road], x, z, ROADS[r.road].half + 0.012)));
      if (node >= 0) { if (open) open.to = s; else f.cross.push((open = { from: s, to: s, node })); } else open = null;
    }
  });
  const free = (f: Foot, s: number) => f.cross.every((c) => s < c.from - 0.03 || s > c.to + 0.03);
  const link = (a: number, sa: number, b: number, sb: number) => { if (free(FEET[a], sa) && free(FEET[b], sb)) { FEET[a].links.push({ s: sa, to: b, at: sb }); FEET[b].links.push({ s: sb, to: a, at: sa }); } };
  FEET.forEach((a, i) => {
    FEET.forEach((b, j) => { if (j > i && owner[i] >= 0 && owner[j] >= 0 && owner[i] !== owner[j] && NODES.some((n) => n.roads.some((r) => r.road === owner[i]) && n.roads.some((r) => r.road === owner[j]))) for (const c of crossings(a.path, b.path)) link(i, c.a, j, c.b); });
    for (const s of [0, a.path.length]) {
      const [x, z] = along(a.path, s);
      if (!within(x, z)) continue;
      const near = FEET.map((f, j) => ({ j, ...closest(f.path, x, z) })).filter((o) => o.j !== i && owner[o.j] >= 0).sort((p, q) => p.d - q.d)[0];
      if (near.d < 0.6 && !(a.bank && deck(x, z) > 0.02)) link(i, s, near.j, near.s);
    }
  });
  for (const f of FEET) f.links.sort((a, b) => a.s - b.s);
  // Where streets meet at an angle a crossing can reach further out, so cars stop further back.
  FEET.forEach((f) => { for (const c of f.cross) for (let s = c.from; s <= c.to; s += 0.02) for (const a of NODES[c.node].arms) {
    const { path, half } = ROADS[a.road], q = closest(path, ...(along(f.path, s).slice(0, 2) as Point)), out = (q.s - a.s) * a.dir;
    if (q.d < half && out > 0 && out < 1.6 && a.stop < out + 0.05) a.stop = out + 0.09;
  } });
}

/** Traffic lights stand on the left of the cars they stop. */
export const SIGNALS = NODES.flatMap((n, node) => n.arms.filter((a) => ROADS[a.road].half > 0.14).map((a) => {
  const [x, z, dx, dz] = along(ROADS[a.road].path, a.s + a.dir * (a.stop + 0.03)), o = a.dir * (ROADS[a.road].half + 0.045);
  return { x: x - dz * o, z: z + dx * o, node, road: a.road };
}));
