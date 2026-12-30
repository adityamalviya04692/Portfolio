// What moves in the city and by which rules. Traffic keeps left, follows the car in front, slows for bends and
// takes turns at the lights. People keep to the footpaths and cross on the stripes when the cars have stopped.
import { along, deck, EDGE, PIPE_Y, PIPES, PLACES, RAIL, RIVER, ROADS, ROUNDABOUT, SWANS, bank, trace, type Path, type Point } from "./layout";
import { FEET, NODES, SIGNALS } from "./streets";

/** Numbers per mover: x y z heading, size spin flap stride, r g b -. */
export const MOVER = 12;
/** Numbers per shadow or pool of light: x y z heading, half length, half width, r g b a. */
export const SHADE = 10;
const WATER = -0.19;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const PAINTS = ["#e2553d", "#f2b632", "#3f73b0", "#fdf6e8", "#e98a3a", "#7d9a55", "#34507e", "#d9d3c6"].map(rgb);
const COATS = ["#e2673f", "#3f6fa8", "#f0b64f", "#fff3dd", "#7d9a55", "#c95f7b", "#4aa3b0", "#8a5fa6", "#2f4a7c"].map(rgb);
const FLOW = rgb("#ffd27a"), CREAM = rgb("#fbf1df"), TERRA = rgb("#d2794a"), NAVY = rgb("#2f4a7c");

type Paint = [number, number, number];
const LAMPS = ["#ff4a36", "#ffb52e", "#4fe07a"].map(rgb);
/** One lane between two junctions, or one way through a junction. */
type Track = { line: Path; road: number; node: number; next: Track[]; limit: number; straight: boolean; lane: boolean; foes: Set<Track>; wide: Set<Track>; cars: Car[] };
/** `s` is where the front axle is; the back one trails behind it at x, z. */
type Car = { at: Track; to: Track | null; s: number; v: number; want: number; part: string; len: number; paint: Paint; x: number; z: number; go: boolean; held: number; stood: number; out: boolean };
/** Somebody on foot: where they are, their heels, and how far they have walked. */
type Body = { x: number; z: number; bx: number; bz: number; far: number; now: number; part: string; paint: Paint; size: number; side: number; lead: number };
type Walker = { foot: number; s: number; dir: 1 | -1; v: number; now: number; side: number; on: number; run: boolean; bodies: Body[] };

export function createLife(parts: string[]) {
  let seed = 90210;
  const r = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = <V,>(list: V[]) => list[Math.floor(r() * list.length)];

  const groups = Object.fromEntries(parts.map((p) => [p, { data: new Float32Array(MOVER * 32), count: 0 }]));
  const shades = { data: new Float32Array(SHADE * 512), count: 0 };
  const grow = (a: Float32Array<ArrayBuffer>, need: number) => { if (need <= a.length) return a; const b = new Float32Array(need * 2); b.set(a); return b; };
  const put = (part: string, x: number, y: number, z: number, heading = 0, size = 1, spin = 0, paint: Paint = CREAM, flap = 0, stride = 0) => {
    const g = groups[part], o = g.count++ * MOVER; g.data = grow(g.data, o + MOVER);
    g.data.set([x, y, z, heading, size, spin, flap, stride, ...paint, 0], o);
  };
  const shade = (x: number, y: number, z: number, heading: number, long: number, wide: number, dark: number, light?: Paint) => {
    const o = shades.count++ * SHADE; shades.data = grow(shades.data, o + SHADE);
    shades.data.set([x, y, z, heading, long, wide, ...(light ? light.map((v) => v * dark) : [0.02 * dark, 0.03 * dark, 0.07 * dark]), light ? 0 : dark], o);
  };
  /** The sun throws shadows up and to the right. */
  const shadow = (x: number, y: number, z: number, heading: number, long: number, wide: number, tall: number, dark = 0.34) => shade(x + tall * 0.42, y + 0.004, z - tall * 0.23, heading, long + tall * 0.3, wide + tall * 0.24, dark);

  let time = 0;
  const inside = (x: number, z: number) => Math.abs(x) < EDGE.x && Math.abs(z) < EDGE.back;
  /** Cars in each junction and people on its crossings: never both at once. */
  const busy = NODES.map(() => ({ cars: [] as Array<{ car: Car; way: Track }>, feet: 0 }));

  // ---- Streets as lanes, and the ways through each junction.
  const tracks: Track[] = [], gates: Track[] = [];
  const track = (points: Point[], road: number, node: number, lane: boolean): Track => { const t: Track = { line: trace(points), road, node, next: [], limit: 9, straight: true, lane, foes: new Set(), wide: new Set(), cars: [] }; tracks.push(t); return t; };
  const enter = new Map<string, Track>(), leave = new Map<string, Track>();
  ROADS.forEach(({ path, half }, road) => {
    const off = Math.min(0.07, half * 0.48), stops = NODES.flatMap((n, node) => n.arms.filter((a) => a.road === road).map((a) => ({ ...a, node })));
    for (const dir of [1, -1] as const) {
      // Going this way, a lane starts where an arm leaves a junction and ends at the next one's stop line.
      const starts = stops.filter((a) => a.dir === dir), ends = stops.filter((a) => a.dir === -dir), edge = dir > 0 ? 0 : path.length;
      const lane = (from: number, key: string | null) => {
        const end = ends.map((a) => ({ a, at: a.s + a.dir * a.stop })).filter((e) => (e.at - from) * dir > 0.1).sort((p, q) => (p.at - q.at) * dir)[0];
        const to = end ? end.at : dir > 0 ? path.length : 0, n = Math.ceil(Math.abs(to - from) / 0.08);
        const t = track(Array.from({ length: n + 1 }, (_, i) => { const [x, z, dx, dz] = along(path, from + ((to - from) * i) / n); return [x + dz * off * dir, z - dx * off * dir]; }), road, end ? end.a.node : -1, true);
        if (key) enter.set(key, t); else gates.push(t);
        if (end) leave.set(`${end.a.node} ${road} ${end.a.dir}`, t);
      };
      if (!inside(...(along(path, edge).slice(0, 2) as Point))) lane(edge, null);
      for (const a of starts) lane(a.s + dir * a.stop, `${a.node} ${road} ${a.dir}`);
    }
  });
  NODES.forEach((n, node) => {
    const ways: Track[] = [];
    for (const a of n.arms) for (const b of n.arms) {
      if (a === b) continue;
      const from = leave.get(`${node} ${a.road} ${a.dir}`)!, to = enter.get(`${node} ${b.road} ${b.dir}`)!;
      const [x0, z0, dx0, dz0] = along(from.line, from.line.length), [x1, z1, dx1, dz1] = along(to.line, 0);
      const bend = (p: Point, d: Point, q: Point, e: Point, k: number) => Array.from({ length: 25 }, (_, i): Point => { const t = i / 24, u = 1 - t, c = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map((v) => c[0] * p[v] + c[1] * (p[v] + d[v] * k) + c[2] * (q[v] - e[v] * k) + c[3] * q[v]) as Point; });
      let points: Point[];
      const { x: cx, z: cz, r } = ROUNDABOUT, ring = r - 0.1, a0 = Math.atan2(z0 - cz, x0 - cx) + 0.5; let a1 = Math.atan2(z1 - cz, x1 - cx) - 0.5;
      while (a1 < a0 - 0.6) a1 += Math.PI * 2;
      if (n.round && a1 > a0 + 0.1) {
        // Round the island, clockwise.
        const on = (t: number): Point => [cx + Math.cos(t) * ring, cz + Math.sin(t) * ring], way = (t: number): Point => [-Math.sin(t), Math.cos(t)], m = Math.ceil((a1 - a0) / 0.12);
        points = [...bend([x0, z0], [dx0, dz0], on(a0), way(a0), 0.13), ...Array.from({ length: m - 1 }, (_, i) => on(a0 + ((a1 - a0) * (i + 1)) / m)), ...bend(on(a1), way(a1), [x1, z1], [dx1, dz1], 0.13)];
      } else points = bend([x0, z0], [dx0, dz0], [x1, z1], [dx1, dz1], Math.hypot(x1 - x0, z1 - z0) * (a.road === b.road ? 0.34 : 0.56));
      const w = track(points, b.road, node, false); w.next = [to]; w.straight = a.road === b.road; from.next.push(w); ways.push(w);
      // How fast the tightest part of the bend can be taken.
      let tight = 9;
      for (let i = 3; i < points.length - 3; i++) { const [px, pz] = points[i - 3], [qx, qz] = points[i], [ox, oz] = points[i + 3], t1 = Math.atan2(qz - pz, qx - px), t2 = Math.atan2(oz - qz, ox - qx), turn = Math.abs(Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1))), step = (Math.hypot(qx - px, qz - pz) + Math.hypot(ox - qx, oz - qz)) / 2; if (turn > 0.02) tight = Math.min(tight, step / turn); }
      w.limit = Math.max(0.2, Math.sqrt(0.3 * tight));
    }
    // Ways that come too close to be used at once, and those too close for a bus or a truck.
    if (!n.round) for (const a of ways) for (const b of ways) if (a !== b) { let q = 1; for (const [x, z] of a.line.points) for (const [p, o] of b.line.points) q = Math.min(q, (p - x) ** 2 + (o - z) ** 2); if (q < 0.0156) a.foes.add(b); if (q < (a.straight && b.straight ? 0.0156 : 0.031)) a.wide.add(b); }
    // Cars from the same lane follow each other, so they never have to wait for one another.
    for (const a of n.arms) { const own = leave.get(`${node} ${a.road} ${a.dir}`)!.next; for (const p of own) for (const q of own) { p.foes.delete(q); p.wide.delete(q); } }
  });

  // ---- Lights. Each street gets its turn while cars are coming, and people get theirs when somebody is waiting.
  // At the roundabout everyone gives way to whoever is on it, and stops only for people crossing.
  const lights = NODES.map((n) => ({ on: 0, turns: n.round ? 1 : n.roads.length, t: r() * 4, off: -1, call: false }));
  const coming = NODES.map((n, node) => (n.round ? [-1] : n.roads.map((q) => q.road)).map((road) => tracks.filter((t) => t.lane && t.node === node && (road < 0 || t.road === road))));
  const light = (node: number, road: number) => { const l = lights[node]; return l.on === l.turns || (!NODES[node].round && NODES[node].roads[l.on].road !== road) || l.off > 0.8 ? "stop" : l.off >= 0 ? "amber" : "go"; };
  const walking = (node: number) => { const l = lights[node]; return l.on === l.turns && l.off < 0 && l.t < 1.8; };
  const change = (dt: number) => lights.forEach((l, node) => {
    const wanted = (k: number) => (k === l.turns ? l.call : coming[node][k].some((t) => t.cars.some((c) => t.line.length - c.s < 1.5)));
    // The time to walk starts once the last car is out of the way.
    l.t = l.on === l.turns && l.off < 0 && !busy[node].feet && busy[node].cars.length ? 0 : l.t + dt;
    if (l.off >= 0) {
      if ((l.off += dt) < 1.4) return;
      for (let k = 1; k <= l.turns + 1; k++) { const next = (l.on + k) % (l.turns + 1); if (wanted(next)) { l.on = next; l.t = 0; l.off = -1; if (next === l.turns) l.call = false; return; } }
    } else if (l.on === l.turns) { if (l.t > 1.8 && !busy[node].feet) l.off = 0.9; }
    else if (l.t > 2.4 && (l.t > 7 || !wanted(l.on)) && Array.from({ length: l.turns + 1 }, (_, k) => k).some((k) => k !== l.on && wanted(k))) l.off = 0;
  });

  // ---- Traffic.
  const cars: Car[] = [], NOSE = 0.2, TAIL = 0.8, GRIP = 0.3, BRAKE = 0.5;
  /** The way on from a lane: mostly straight ahead, buses always if they can. */
  const choose = (c: Car) => {
    const ways = c.at.next, on = ways.find((w) => w.straight), turns = ways.filter((w) => !w.straight && (c.len < 0.3 || ROADS[w.road].half > 0.16));
    c.to = on && (!turns.length || c.len > 0.3 || r() < 0.6) ? on : turns.length ? pick(turns) : (ways[0] ?? null); c.go = false;
  };
  const seat = (c: Car, at: Track, s: number) => { c.at = at; c.s = s; at.cars.push(c); const [x, z, dx, dz] = along(at.line, s); c.x = x - dx * c.len * 0.6; c.z = z - dz * c.len * 0.6; choose(c); };
  const last = (t: Track) => t.cars.reduce((n, c) => Math.min(n, c.s - c.len * TAIL), 9);
  // On the roundabout cars go clockwise, so how far one is behind a place is an angle.
  const round = (x: number, z: number) => Math.atan2(z - ROUNDABOUT.z, x - ROUNDABOUT.x), ring = ROUNDABOUT.r - 0.1;
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  /** How far a car on it still has to go to reach a place; less than nothing once it is past. */
  const ahead = (o: Car, x: number, z: number) => { const [a, b] = along(o.at.line, o.s); return wrap(round(x, z) - round(a, b)) * ring; };
  const leavesBefore = (way: Track, x: number, z: number) => { const [a, b] = along(way.line, 0), [p, q] = along(way.line, way.line.length), lap = (v: number) => (v + Math.PI * 4) % (Math.PI * 2); return lap(round(p, q) - round(a, b)) < lap(round(x, z) - round(a, b)) + 0.1; };
  /** Whether a car at the line may go: green, nobody crossing, no car in its way, and room on the far side. */
  const allowed = (c: Car, way: Track) => {
    const node = busy[c.at.node], here = NODES[c.at.node], foes = (o: Track, big: boolean) => (big ? o.wide : o.foes).has(way);
    if (light(c.at.node, c.at.road) !== "go" || node.feet) return false;
    if (here.round) { const [x, z] = along(c.at.line, c.at.line.length); for (const o of node.cars) if (o.car.at !== o.way.next[0]) { const d = ahead(o.car, x, z); if (d > -0.3 && d < 0.85 && !leavesBefore(o.way, x, z)) return false; } }
    let queue = 0;
    for (const o of node.cars) { if (foes(o.way, c.len > 0.3 || o.car.len > 0.3)) return false; if (o.way.next[0] === way.next[0]) queue += o.car.at === o.way.next[0] ? 0 : o.car.len + 0.08; }
    if (last(way.next[0]) < queue + c.len + 0.08) return false;
    // Turning across the oncoming lane waits for whoever is coming.
    if (!here.round && !way.straight && c.stood < 14) for (const t of tracks) if (t.lane && t.node === c.at.node && t.road === c.at.road && t !== c.at) for (const o of t.cars) if (o.to && foes(o.to, c.len > 0.3 || o.len > 0.3) && t.line.length - o.s < 0.25 + o.v * 1.6) return false;
    return true;
  };
  const drive = (dt: number) => {
    for (const c of cars) {
      if (c.out) {
        const g = pick(gates);
        if (last(g) > c.len + 0.5) { c.out = false; c.v = c.want * 0.8; seat(c, g, c.len * TAIL); }
        continue;
      }
      const { line } = c.at, left = line.length - c.s, nose = c.len * NOSE;
      let gap = 9, lead = 0, want = Math.min(c.want, c.at.limit);
      const see = (d: number, v: number) => { if (d < gap) { gap = d; lead = v; } };
      for (const o of c.at.cars) if (o !== c && (o.s > c.s || (o.s === c.s && cars.indexOf(o) < cars.indexOf(c)))) see(o.s - o.len * TAIL - c.s - nose, o.v);
      if (c.at.lane) {
        if (c.to) {
          if (!c.go && left - nose < (c.v * c.v) / (2 * BRAKE) + 0.14 && allowed(c, c.to)) { c.go = true; busy[c.at.node].cars.push({ car: c, way: c.to }); }
          if (!c.go) see(left - nose + 0.03, 0);
          want = Math.min(want, Math.sqrt(c.to.limit ** 2 + 2 * 0.4 * Math.max(0, left)));
          // Whoever has just pulled away, whichever way they turn.
          for (const w of c.at.next) for (const o of w.cars) if (w === c.to || o.s - o.len * TAIL < 0.16) see(left + o.s - o.len * TAIL - nose, o.v);
          for (const o of c.to.next[0].cars) see(left + c.to.line.length + o.s - o.len * TAIL - nose, o.v);
        }
      } else for (const o of c.at.next[0].cars) see(left + o.s - o.len * TAIL - nose, o.v);
      // Round the island everyone follows whoever is next on it.
      if (c.held >= 0 && !c.at.lane && NODES[c.held].round) for (const { car: o } of busy[c.held].cars) if (o !== c && !o.at.lane) { const [x, z] = along(o.at.line, o.s), d = ahead(c, x, z); if (d > 0.01 && d < 0.9) see(d - o.len * TAIL - nose, o.v); }
      // Keeps the distance a careful driver would: further at speed, and further still when closing in.
      const safe = 0.055 + Math.max(0, c.v * 0.42 + (c.v * (c.v - lead)) / (2 * Math.sqrt(GRIP * BRAKE)));
      const pull = GRIP * (1 - (c.v / want) ** 4 - (safe / Math.max(gap, 0.004)) ** 2);
      c.v = Math.max(0, c.v + Math.max(-1.7, pull) * dt); if (gap < 0.05 && c.v < 0.02) c.v = 0;
      c.stood = c.v < 0.02 ? c.stood + dt : 0;
      c.s += c.v * dt;
      if (c.s >= line.length) {
        const from = c.at;
        if (from.lane && !c.go) { if (from.node < 0) { from.cars.splice(from.cars.indexOf(c), 1); c.out = true; continue; } c.s = line.length - 0.001; c.v = 0; }
        else { from.cars.splice(from.cars.indexOf(c), 1); c.s -= line.length; if (from.lane) { c.held = from.node; c.at = c.to!; c.at.cars.push(c); } else { c.at = from.next[0]; c.at.cars.push(c); choose(c); } }
      }
      if (c.held >= 0 && c.at.lane && c.s > c.len * TAIL + 0.03) { const list = busy[c.held].cars; list.splice(list.findIndex((o) => o.car === c), 1); c.held = -1; }
      // The back axle is pulled along by the front one, so it can never slide sideways.
      const [x, z] = along(c.at.line, c.s), bx = x - c.x, bz = z - c.z, q = Math.hypot(bx, bz) || 1, base = c.len * 0.6;
      c.x = x - (bx / q) * base; c.z = z - (bz / q) * base;
    }
  };
  const lanes = tracks.filter((t) => t.lane), total = ROADS.reduce((n, { path }) => n + path.length, 0);
  const join = (part: string, len: number, want: number, paint: Paint) => {
    for (let tries = 0; tries < 90; tries++) {
      const t = pick(lanes), { half } = ROADS[t.road], s = len + r() * Math.max(0, t.line.length - len - 0.1);
      if (r() > (t.line.length / 5) * (half / 0.23) || (len > 0.3 && half < 0.2) || t.cars.some((o) => Math.abs(o.s - s) < 0.7) || s > t.line.length - 0.1) continue;
      const c: Car = { at: t, to: null, s, v: want * 0.6, want, part, len, paint, x: 0, z: 0, go: false, held: -1, stood: 0, out: false };
      seat(c, t, s); cars.push(c); return;
    }
  };
  for (let n = 0; n < total / 4.3; n++) join("car", 0.23, 0.5 + r() * 0.2, pick(PAINTS));
  for (let n = 0; n < 7; n++) join("bus", 0.43, 0.46, [TERRA, NAVY, rgb("#e9ab49")][n % 3]);
  for (let n = 0; n < 6; n++) join("truck", 0.39, 0.44, pick(PAINTS));
  for (let n = 0; n < 9; n++) join("cyclist", 0.13, 0.36 + r() * 0.08, pick(COATS));
  join("ambulance", 0.27, 0.72, CREAM);

  // ---- People on the footpaths and along the river. They keep left too, so they pass without bumping.
  const walkers: Walker[] = [], crowd: Walker[][] = FEET.map(() => []), LANE = 0.028;
  const spotOf = (w: Walker, b: Body): Point => { const { path } = FEET[w.foot], [x, z, dx, dz] = along(path, Math.max(0, Math.min(path.length, w.s + b.lead * w.dir))), o = (w.side + b.side) * w.dir; return [x + dz * o, z - dx * o]; };
  const stroll = (foot: number) => {
    const run = r() < 0.1, pair = !run && r() < 0.3, w: Walker = { foot, s: r() * FEET[foot].path.length, dir: r() < 0.5 ? 1 : -1, v: run ? 0.27 + r() * 0.06 : 0.1 + r() * 0.06, now: 0, side: LANE, on: -1, run, bodies: [] };
    if (FEET[foot].cross.some((c) => w.s > c.from - 0.05 && w.s < c.to + 0.05)) return;
    const body = (part: string, side: number, lead: number, size: number, paint = pick(COATS)) => { const b: Body = { x: 0, z: 0, bx: 0, bz: 0, far: r(), now: 0, part, paint, size, side, lead }; [b.x, b.z] = spotOf(w, b); const [, , dx, dz] = along(FEET[foot].path, w.s); b.bx = b.x - dx * w.dir * 0.03; b.bz = b.z - dz * w.dir * 0.03; w.bodies.push(b); };
    body("person", 0, 0, 1.06 + r() * 0.16);
    if (pair) body("person", 0.012, -0.06, 0.8 + r() * 0.4); else if (!run && r() < 0.18) body("dog", -0.012, 0.09, 1.15, CREAM);
    walkers.push(w);
  };
  FEET.forEach((f, i) => { for (let n = 0; n < f.path.length / (i < ROADS.length * 2 ? 3.4 : 1.4); n++) stroll(i); });
  const walk = (dt: number) => {
    for (const list of crowd) list.length = 0;
    for (const w of walkers) crowd[w.foot].push(w);
    for (const w of walkers) {
      const foot = FEET[w.foot], end = foot.path.length, front = Math.max(0, ...w.bodies.map((b) => b.lead));
      let pace = w.on >= 0 ? Math.max(w.v, 0.17) : w.v, goal = LANE, beside = true;
      // Someone slower in front: step round them if the other side is clear, or else fall in behind.
      for (const o of crowd[w.foot]) {
        if (o === w) continue;
        const d = (o.s - w.s) * w.dir, across = o.side * o.dir * w.dir;
        if (across < 0 && d > -0.1 && d < (o.dir === w.dir ? 0.3 : 0.8)) beside = false;
        if (d <= 0 || d > 0.32 || (d < 0.001 && o.dir === w.dir)) continue;
        if (o.dir === w.dir && across > 0 && o.now < w.v * 0.92) goal = -LANE;
        if (Math.abs(across - w.side) < 0.034 && d < 0.17) pace = Math.min(pace, d < 0.1 ? (o.dir === w.dir ? o.now * 0.9 : 0.03) : Math.max(o.dir === w.dir ? o.now : 0.05, (d - 0.1) * 2));
      }
      if (goal < 0 && (!beside || w.on >= 0)) goal = LANE;
      const kerb = (c: { from: number; to: number }) => ((w.dir > 0 ? c.from : c.to) - w.s) * w.dir - front;
      if (w.on >= 0) {
        // Across, or still held up on the kerb when the time to walk is over: the cars need not wait any longer.
        const c = foot.cross.find((q) => q.node === w.on && w.s > q.from - 0.2 && w.s < q.to + 0.2);
        if (!c || (kerb(c) > -0.04 && !walking(c.node))) { busy[w.on].feet--; w.on = -1; }
      } else for (const c of foot.cross) {
        const to = kerb(c);
        if (to < -0.045 || to > 0.18) continue;
        if (to < 0.09 && walking(c.node) && !busy[c.node].cars.length) { w.on = c.node; busy[c.node].feet++; } else { if (to < 0.09) lights[c.node].call = true; pace = Math.min(pace, Math.max(0, (to - 0.055) * 2.5)); }
      }
      w.now += (pace - w.now) * Math.min(1, dt * 7); if (pace === 0 && w.now < 0.01) w.now = 0;
      w.side += Math.max(-w.now * dt * 0.45, Math.min(w.now * dt * 0.45, goal - w.side));
      const before = w.s; w.s += w.now * w.dir * dt;
      // At a corner some turn off; where a footpath ends everyone does.
      const over = w.s <= 0 || w.s >= end;
      if (over && w.on >= 0) { busy[w.on].feet--; w.on = -1; }
      if (w.on < 0) for (const k of foot.links) if ((over && Math.abs(k.s - w.s) < 0.05) || ((before - k.s) * (w.s - k.s) < 0 && r() < 0.3 && crowd[k.to].every((o) => Math.abs(o.s - k.at) > 0.12))) {
        const room = FEET[k.to].path.length; w.foot = k.to; w.s = k.at; w.dir = k.at < 0.3 ? 1 : k.at > room - 0.3 ? -1 : r() < 0.5 ? 1 : -1; break;
      }
      if (over && FEET[w.foot] === foot) { w.s = Math.max(0, Math.min(end, w.s)); w.dir = w.s < 0.1 ? 1 : -1; }
      for (const b of w.bodies) {
        const [x, z] = spotOf(w, b), dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), step = Math.min(d, w.now * 1.5 * dt);
        b.now = dt ? step / dt : 0; if (!step) continue;
        b.x += (dx / d) * step; b.z += (dz / d) * step; b.far += step;
        const hx = b.x - b.bx, hz = b.z - b.bz, q = Math.hypot(hx, hz) || 1; b.bx = b.x - (hx / q) * 0.03; b.bz = b.z - (hz / q) * 0.03;
      }
    }
  };

  // ---- The river, the metro and the sky.
  const fleet = { boat: [0.9, 0.22, 0.08], ferry: [0.8, 0.36, 0.13], sail: [0.7, 0.18, 0.07], row: [1, 0.12, 0.07] } as const;
  const boats = ([[2, 1, 0.24, "boat"], [5, -1, 0.15, "row"], [8.5, 1, 0.17, "ferry"], [12, -1, 0.2, "ferry"], [15, 1, 0.19, "sail"], [18.5, -1, 0.22, "boat"], [21.5, 1, 0.26, "boat"], [25.5, -1, 0.18, "sail"], [28.5, 1, 0.16, "row"], [31.5, -1, 0.23, "boat"], [35, 1, 0.2, "sail"], [38.5, -1, 0.17, "ferry"]] as Array<[number, 1 | -1, number, keyof typeof fleet]>).map(([s, dir, v, kind], i) => ({ s, dir, v, now: v, kind, paint: [TERRA, NAVY, rgb("#e9ab49"), rgb("#7d9a55"), rgb("#c95f4a")][i % 5] }));
  const train = { s: 6, v: 1.2, dir: 1, wait: 0, called: false };
  const spot = (kind: string, lx: number, lz: number) => { const [, x, z, a] = PLACES.find((p) => p[0] === kind)!; return { x: x + Math.cos(a) * lx + Math.sin(a) * lz, z: z - Math.sin(a) * lx + Math.cos(a) * lz, a }; };
  const wheel = spot("fair", -0.16, -0.22), crane = spot("building-site", 0.42, -0.3), jet = spot("square", 0.34, 0.18), mug = spot("mug", -0.05, -0.15);
  const mills = [[-0.75, -0.35, 1.25], [0.1, -0.15, 1.35], [0.85, -0.4, 1.15]].map(([x, z, h]) => ({ ...spot("wind", x, z), h }));

  /** The way a long thing points when its two ends are on the line. */
  const heading = (p: Path, s: number, half: number): Point => { const [ax, az] = along(p, s - half), [bx, bz] = along(p, s + half), d = Math.hypot(bx - ax, bz - az) || 1; return [(bx - ax) / d, (bz - az) / d]; };
  const metro = (dt: number) => {
    const t = train, stop = RAIL.stop + t.dir * 0.99;
    if (t.wait > 0) { t.wait -= dt; t.v = 0; return; }
    const left = (stop - t.s) * t.dir;
    if (!t.called && left < 0.01) { t.called = true; t.wait = 4.5; return; }
    const goal = t.called ? 1.7 : Math.min(1.7, Math.sqrt(0.9 * Math.max(0, left)) + 0.03);
    t.v += Math.max(-1.2 * dt, Math.min(0.5 * dt, goal - t.v)); t.s += t.v * t.dir * dt;
    if (t.s > RAIL.path.length + 1 || t.s < -1) { t.s = t.dir > 0 ? RAIL.path.length + 1 : -1; t.dir *= -1; t.called = false; t.wait = 2; }
  };
  /** One plane: lands, taxies back, takes off again. Distances run along the runway. */
  const plane = (night: number) => {
    const [, ax, az, aa] = PLACES.find((p) => p[0] === "airport")!, t = time % 52;
    let x: number, y = 0, tilt = 0, back = 0;
    if (t < 8.4) { x = -20 + 2.2 * t; y = Math.max(0, (-1.6 - x) * 0.2); tilt = 0.06; }
    else if (t < 11.6) { const u = t - 8.4; x = -1.52 + 2.2 * u - 0.3 * u * u; }
    else if (t < 13.4) { x = 2.45; back = (t - 11.6) / 1.8; }
    else if (t < 24) { x = 2.45 - (t - 13.4) * 0.46; back = 1; }
    else if (t < 25.8) { x = -2.43; back = 1 - (t - 24) / 1.8; }
    else if (t < 28.5) x = -2.43;
    else { const u = t - 28.5; x = -2.43 + 0.33 * u * u; const up = Math.max(0, x - 1.2); y = up * up * 0.045; tilt = Math.min(0.24, up * 0.12); if (x > 14) return; }
    const c = Math.cos(aa), s = Math.sin(aa), px = ax + c * x + s * 0.38, pz = az - s * x + c * 0.38, a = aa + back * Math.PI;
    put("plane", px, y + 0.02, pz, a, 0.8, tilt); shadow(px + y * 0.84, 0.02, pz - y * 0.46, a, 0.42, 0.3, 0.1, 0.3 / (1 + y * 0.5));
    if (night > 0) shade(px + Math.cos(a) * 0.7, 0.02, pz - Math.sin(a) * 0.7, a, 0.6, 0.22, 0.4 * night * (y < 0.4 ? 1 : 0), [1, 0.86, 0.6]);
  };

  const step = (dt: number, night: number, show = true) => {
    time += dt; change(dt); drive(dt); walk(dt); metro(dt);
    for (const g of Object.values(groups)) g.count = 0;
    shades.count = 0;
    if (!show) return;
    for (const w of walkers) for (const b of w.bodies) {
      if (!inside(b.x, b.z)) continue;
      // One stride for every so far walked, so feet stay where they are put down.
      const y = (FEET[w.foot].bank ? 0 : deck(b.x, b.z)) + 0.008, turn = (b.far / (w.run ? 0.21 : 0.13)) * 6.2832, most = Math.min(1, b.now / 0.05), swing = b.part === "person" ? Math.sin(turn) * most * (w.run ? 0.95 : 0.62) : 0;
      put(b.part, b.x, y + Math.abs(Math.cos(turn)) * most * (w.run ? 0.009 : 0.004), b.z, Math.atan2(b.bz - b.z, b.x - b.bx), b.size, 0, b.paint, 0, swing); shadow(b.x, y, b.z, 0, 0.022, 0.02, 0.12, 0.3);
    }
    for (const { x, z, node, road } of SIGNALS) {
      const now = light(node, road), n = now === "stop" ? 0 : now === "amber" ? 1 : 2;
      put("pulse", x, 0.298 - n * 0.025, z + 0.02, 0, 0.0125, 0, LAMPS[n]); if (night > 0) shade(x, 0.012, z + 0.03, 0, 0.13, 0.09, 0.3 * night, LAMPS[n]);
    }
    for (const c of cars) {
      if (c.out) continue;
      const [x, z] = along(c.at.line, c.s), a = Math.atan2(c.z - z, x - c.x), fx = Math.cos(a), fz = -Math.sin(a), px = x - fx * c.len * 0.3, pz = z - fz * c.len * 0.3;
      if (!inside(px, pz)) continue;
      const y = deck(px, pz) + 0.012, size = c.part === "cyclist" ? 1.12 : 0.87;
      const tip = y > 0.02 ? Math.atan((deck(px + fx * 0.1, pz + fz * 0.1) - deck(px - fx * 0.1, pz - fz * 0.1)) / 0.2) : 0;
      put(c.part, px, y, pz, a, size, tip, c.paint); shadow(px, y, pz, a, c.len * 0.56, 0.068, c.part === "car" ? 0.1 : 0.14, 0.42);
      if (night > 0 && c.part !== "cyclist") shade(px + fx * (c.len / 2 + 0.17), y + 0.004, pz + fz * (c.len / 2 + 0.17), a, 0.23, 0.085, 0.42 * night, [1, 0.82, 0.52]);
    }
    for (const b of boats) {
      const next = Math.min(9, ...boats.filter((o) => o !== b && o.dir === b.dir).map((o) => ((o.s - b.s) * b.dir + RIVER.length) % RIVER.length));
      b.now += (Math.min(b.v, Math.max(0, (next - 1) * 0.5)) - b.now) * Math.min(1, dt * 0.8); // A rower surges with every stroke.
      b.s += b.now * b.dir * dt * (b.kind === "row" ? 1 + 0.45 * Math.sin(time * 3.4) : 1); if (b.s > RIVER.length) b.s = 0; if (b.s < 0) b.s = RIVER.length;
      const [size, long, wide] = fleet[b.kind], [x, z] = along(RIVER, b.s), [dx, dz] = heading(RIVER, b.s, 0.35), o = b.dir * 0.17, a = Math.atan2(-dz * b.dir, dx * b.dir), px = x - dz * o, pz = z + dx * o, bob = Math.sin(time * 1.7 + b.s) * 0.006;
      put(b.kind, px, WATER + bob, pz, a, size, Math.sin(time * 1.3 + b.s) * 0.02, b.paint); shadow(px, WATER, pz, a, long, wide, 0.12, 0.3);
      shade(px - Math.cos(a) * long * 1.75, WATER + 0.004, pz + Math.sin(a) * long * 1.75, a, long * 1.2, wide * 0.7, 0.2 * (1 - night * 0.6), [1, 1, 1]);
      if (b.kind === "ferry") for (let n = 0; n < 3; n++) { const q = (time * 0.45 + n / 3) % 1; put("puff", px - Math.cos(a) * (0.14 + q * 0.3), WATER + 0.38 + q * 0.3, pz + Math.sin(a) * (0.14 + q * 0.3), 0, 0.045 * Math.sin(q * 3.14)); }
    }
    // Swans paddle in slow loops near the banks.
    SWANS.forEach(([s, near, off], i) => { const [x, z, dx, dz] = along(RIVER, s), side = near ? 1 : -1, o = Math.min(off, bank(s, near) - 0.13) * side; for (let n = 0; n < 3; n++) { const t = time * (0.16 + i * 0.008) * side + n * 1.1 + i, u = Math.cos(t) * 0.2, v = Math.sin(t) * 0.075, a = Math.atan2(-(-Math.sin(t) * 0.2 * dz + Math.cos(t) * 0.075 * dx) * side, (-Math.sin(t) * 0.2 * dx - Math.cos(t) * 0.075 * dz) * side); const px = x + dx * u - dz * (o + v), pz = z + dz * u + dx * (o + v); put("swan", px, WATER + Math.sin(time * 2 + n) * 0.003, pz, a, n === 2 ? 0.7 : 1); shadow(px, WATER, pz, a, 0.04, 0.026, 0.05, 0.25); } });
    for (let n = 0; n < 4; n++) {
      const s = train.s - train.dir * n * 0.66;
      if (s < 0 || s > RAIL.path.length) continue;
      const [x, z] = along(RAIL.path, s), [dx, dz] = heading(RAIL.path, s, 0.2), end = n === 3 ? -1 : 1, a = Math.atan2(-dz * train.dir * end, dx * train.dir * end);
      put(n === 0 || n === 3 ? "metro" : "metroMid", x, RAIL.y + 0.075, z, a, 1, 0, TERRA);
      shade(x + 0.7, 0.004, z - 0.36, a, 0.36, 0.13, 0.26 * (1 - night * 0.7));
      if (n === 0 && night > 0) shade(x + dx * train.dir * 0.65, RAIL.y + 0.06, z + dz * train.dir * 0.65, Math.atan2(-dz, dx), 0.4, 0.1, 0.4 * night, [1, 0.86, 0.6]);
    }
    { const spin = time * 0.16, hub = 0.82, c = Math.cos(wheel.a), s = Math.sin(wheel.a);
      put("wheel", wheel.x, hub, wheel.z, wheel.a, 1, spin); shade(wheel.x + 0.62, 0.02, wheel.z - 0.36, wheel.a, 0.7, 0.16, 0.2 * (1 - night * 0.7));
      for (let n = 0; n < 10; n++) { const q = spin + (n / 10) * 6.2832, rx = Math.cos(q) * 0.62; put("cabin", wheel.x + c * rx, hub + Math.sin(q) * 0.62, wheel.z - s * rx, wheel.a, 1, 0, PAINTS[n % 5]); } }
    mills.forEach((m, n) => put("blades", m.x, m.h, m.z + 0.03, m.a, 1, -time * (1.1 + n * 0.12) + n));
    put("jib", crane.x, 1.56, crane.z, crane.a + Math.sin(time * 0.09) * 1.5);
    for (let n = 0; n < 14; n++) { const q = (time * 0.85 + n / 14) % 1, a = n * 2.4, out = q * 0.13; put("drop", jet.x + Math.cos(a) * out, 0.2 + q * 0.62 - q * q * 0.74, jet.z + Math.sin(a) * out, 0, 0.012 + 0.006 * Math.sin(q * 3.14)); }
    for (let n = 0; n < 4; n++) { const q = (time * 0.22 + n / 4) % 1; put("puff", mug.x + Math.sin(q * 5 + n * 2) * 0.07, 0.62 + q * 0.62, mug.z, 0, 0.075 * Math.sin(q * 3.14)); }
    PIPES.forEach((p, i) => { for (let n = 0; n < 3; n++) { const s = ((time * 0.75 + i * 0.7 + (n * p.length) / 3) % p.length), [x, z] = along(p, s); put("pulse", x, PIPE_Y, z, 0, 0.066, 0, FLOW); } });
    plane(night);
    for (const [n, paint] of [TERRA, rgb("#3f73b0")].entries()) { const x = ((time * 0.16 + n * 17 + 9) % 40) - 20, z = n ? 4.6 + Math.sin(time * 0.06) : -3.4 + Math.sin(time * 0.05) * 0.8, y = 2.5 + n * 0.4 + Math.sin(time * 0.24 + n * 2) * 0.12; put("balloon", x, y, z, time * 0.06, 1, 0, paint); shade(x + y * 0.84, 0.02, z - y * 0.46, 0, 0.34, 0.26, 0.24 * (1 - night * 0.7)); }
    { const u = (time * 0.62) % 46, turn = Math.floor(time * 0.62 / 46) % 3; for (let n = 0; n < 9; n++) { const row = Math.ceil(n / 2), x = -19 + u - row * 0.24, z = -4 + turn * 4 + (n % 2 ? 1 : -1) * row * 0.2 + Math.sin(u * 0.3) * 1.2; put("bird", x, 2.3 + Math.sin(time * 0.8 + n) * 0.05, z, -0.36 * Math.cos(u * 0.3), 1.15, 0, CREAM, Math.sin(time * 9 + n * 1.3) * 0.75); shade(x + 1.9, 0.02, z - 1, 0, 0.05, 0.035, 0.16 * (1 - night)); } }
  };
  // Let the streets fill up before anyone looks.
  for (let n = 0; n < 240; n++) step(0.08, 0, false);
  Object.assign(train, { s: 9, v: 1.5, dir: 1, wait: 0, called: false });

  return { groups, shades, step, cars, walkers, get size() { return Object.values(groups).reduce((n, g) => n + g.count, 0) * MOVER * 4; } };
}
