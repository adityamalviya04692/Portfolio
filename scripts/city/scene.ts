// Builds the whole city as one mesh: land, logo buildings, special places, then everything else fills in unevenly.
import * as T from "three";
import { ball, band, box, cone, disc, gable, Kit, KIND, panel, rbox, seeded, turn } from "./kit";
import { along, bank, BRIDGES, EDGE, LANDMARKS, PLACES, RAIL, RIVER, ROADS, ROUNDABOUT, seen, SPAN, ELEVATION } from "../../src/components/skills-city/layout";
import { JUNCTIONS, SIGNALS } from "../../src/components/skills-city/streets";
import { boat, car, lamp } from "./props";
import { downtown, green, march, Plot, PONDS, pondEdge, terrain } from "./ground";
import { garden, glazed, landmark, STOREY, STRETCH, type Light } from "./logos";
import type { Mark } from "./marks";
import { Signs } from "./signs";
import { CARS, places, tools } from "./places";
import { furniture, more, MORE, riverside } from "./more";

/** The tall ones among the places, for keeping signs out from behind them. */
const HIGH: Record<string, number> = { "water-tower": 1.05, spire: 2.3, wind: 1.35, lighthouse: 0.95, square: 1.55, temple: 1.2, hospital: 1, "building-site": 1.5, library: 0.95, "glasshouse": 0.65, stadium: 0.72, fair: 1.1, airport: 0.9 };
const RISE = Math.sin(ELEVATION), LEAN = Math.cos(ELEVATION);
const R = Math.PI / 2, CREAM = "#fbf1df", WHITE = "#fff9ee", HONEY = "#e9ab49", TERRA = "#d2794a", SAGE = "#93a86b", GLASS = "#7189a6", BLUE = "#6f8fb5";
const WALLS = ["#fbf0dd", "#f7e6ca", "#f3dcbc", "#fdf5e8", "#f2dccb", "#f6d6bb", "#e9e6d6", "#f9ead4", "#eccfb0", "#dfe3dd"], ROOFS = ["#d98d66", "#cf7d55", "#e3b272", "#b3bd8f", "#e4b597", "#c96f4b", "#8fa3b3", "#d9a184"];
export type { Light };

export function buildCity(marks: Map<string, Mark>) {
  const kit = new Kit(), lights: Light[] = [], r = seeded(2027), t = tools(kit, r), { pick, folk } = t;
  const anyX = () => (r() * 2 - 1) * EDGE.x, anyZ = () => -EDGE.back + r() * (EDGE.back + EDGE.front);
  terrain(kit);

  // ---- Logo buildings and the special places ----------------------------------
  const mounts = LANDMARKS.map((l) => landmark(kit, l, marks.get(l.file)!, lights)), printer = new Signs(kit);
  const make = places(kit, lights);
  for (const [kind, x, z, a] of PLACES) make[kind](x, z, a);
  make.elephant(ROUNDABOUT.x, ROUNDABOUT.z, 0.5);

  const reach = LANDMARKS.map((l) => { const m = marks.get(l.file)!, s = l.w / m.w, box = l.kind && l.kind !== "campus"; return { l, m, s, sy: s * STRETCH, off: box ? l.w * 0.45 : (m.h / 2) * s * STRETCH, half: l.w / 2, box }; });
  const toLogo = (n: number, x: number, z: number) => { const { l, m, s, sy } = reach[n], a = l.turn ?? 0, dx = x - l.x, dz = z - l.z, u = Math.cos(a) * dx - Math.sin(a) * dz, v = Math.sin(a) * dx + Math.cos(a) * dz; if (l.site === "lake") { const p = l.w * 0.74, q = reach[n].off * 1.48; return (Math.hypot(u / p, (v - 0.04) / q) - 1) * Math.min(p, q); } return reach[n].box ? Math.hypot(Math.max(0, Math.abs(u) - reach[n].half - 0.05), Math.max(0, Math.abs(v) - reach[n].off - 0.1)) : m.gap(u / s, ((m.h / 2) * sy - v) / sy) * s - 0.13; };
  const plot = new Plot((x, z) => {
    let d = 1e9;
    LANDMARKS.forEach((l, n) => { if (Math.abs(x - l.x) < 3.4 && Math.abs(z - l.z) < 3.4) d = Math.min(d, toLogo(n, x, z)); });
    for (const [kind, a, b, , q] of PLACES) d = Math.min(d, kind === "airport" ? Math.hypot(Math.max(0, Math.abs(x - a) - 3.0), Math.max(0, Math.abs(z - b) - 0.95)) : Math.hypot(x - a, z - b) - q);
    return d;
  });
  // ---- Names -----------------------------------------------------------------------
  /** Where something shows in the picture: left, bottom, right, top. */
  const seenAt = (x: number, z0: number, z1: number, w: number, y0: number, y1: number) => [x - w / 2, y0 * LEAN - z1 * RISE, x + w / 2, y1 * LEAN - z0 * RISE];
  const shared = (a: number[], b: number[]) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const bodies = reach.map(({ l, off, half }, n) => seenAt(l.x, l.z - off, l.z + off, half * 2, 0, mounts[n].tall));
  const sights = PLACES.map(([kind, x, z, , q]) => (kind === "airport" ? seenAt(x, z - 0.9, z + 0.9, 5.6, 0, 0.3) : seenAt(x, z - q * 0.8, z + q * 0.8, q * 2, 0, HIGH[kind] ?? 0.5)));
  const signs: Array<{ x: number; z: number; w: number; low: number; rect: number[] }> = [];
  const named = (x: number, z: number, w: number, low: number, high: number) => { signs.push({ x, z, w, low, rect: seenAt(x, z, z, w, low, high) }); lights.push({ x, y: (low + high) / 2, z: z + 0.3, r: 0.35 + w * 0.45, power: 0.42, color: "#ffe2b0" }); };
  LANDMARKS.forEach((l, n) => {
    const a = l.turn ?? 0, to = (x: number, z: number) => [l.x + Math.cos(a) * x + Math.sin(a) * z, l.z - Math.sin(a) * x + Math.cos(a) * z];
    kit.at(l.x, 0, l.z, a, () => { const on = printer.mounted(l, mounts[n]); if (on) named(...(to(on.x, on.z) as [number, number]), on.w, on.low, on.high); });
    const sign = printer.standing(l, marks.get(l.file)!);
    if (!sign) return;
    const { half, off } = reach[n], yaw = a + (sign.yaw ?? 0), beside = l.sign === "hoarding" || l.sign === "totem", foot = (x: number, z: number, f: number) => [x + Math.cos(yaw) * f, z - Math.sin(yaw) * f] as const;
    let best = { cost: 1e9, x: l.x, z: l.z + off };
    if (l.sign === "pontoon") { const [x, z] = to(0, off * 1.2 + 0.04); best = { cost: 0, x, z }; }
    else for (let dx = -half - sign.w; dx <= half + sign.w; dx += 0.06) for (let dz = -off * 0.2; dz <= off + 1.3; dz += 0.06) {
      const [x, z] = to(dx, dz);
      if (Math.abs(x) + sign.w / 2 > SPAN / 2 - 0.4 || sign.feet.some((f) => plot.room(...foot(x, z, f)) < 0.05)) continue;
      const rect = seenAt(x, z, z, sign.w, sign.low, sign.high);
      let cost = (beside ? Math.abs(Math.abs(dx) - half * 0.75) * 0.5 : Math.abs(dx) * 0.7) + Math.abs(dz - off - 0.3) * 0.6 + shared(rect, bodies[n]) * 5;
      bodies.forEach((b, k) => { if (k !== n) cost += shared(rect, b) * 9; }); sights.forEach((b) => { cost += shared(rect, b) * 6; }); signs.forEach((s) => { cost += shared(rect, s.rect) * 14; });
      if (cost < best.cost && !RAIL.path.points.some(([p, b]) => { const q = 0.8 * LEAN - b * RISE; return b > z && p > rect[0] && p < rect[2] && q > rect[1] - 0.05 && q < rect[3] + 0.1; })) best = { cost, x, z };
    }
    if (best.cost > 1.5) console.log("tight spot for", l.name, best.cost.toFixed(2));
    const { x, z } = best; kit.at(x, 0, z, yaw, () => sign.build());
    for (const f of sign.feet) plot.claim(...foot(x, z, f), 0.12);
    named(x, z, sign.w, sign.low, sign.high);
  });
  /** Keeps signs readable: nothing planted right in front of one. */
  const clear = (x: number, z: number) => signs.every((s) => Math.abs(x - s.x) > s.w / 2 + 0.08 || z < s.z - 0.08 || z > s.z + Math.max(0.16, 0.5 - s.low));
  /** Trees and bushes stay low enough not to cover a name behind them, or grow up through a canopy. */
  const under = (x: number, z: number, s: number, tall: number) => signs.reduce((k, q) => (z > q.z - (q.low < 0.2 ? 0.3 : 0) && Math.abs(x - q.x) < q.w / 2 + 0.2 * s ? Math.min(k, Math.max(0.2, (Math.max(0, z - q.z) * 0.9 + q.low - 0.06) / tall)) : k), s);
  const tree: typeof t.tree = (x, z, s = 1, y = 0, kind = -1) => t.tree(x, z, under(x, z, s, 0.58), y, kind), bush: typeof t.bush = (x, z, s = 1, y = 0, c) => t.bush(x, z, y > 0.02 ? s : under(x, z, s, 0.075), y, c);
  const worth: Array<[string, number, number, number]> = PLACES.map(([kind, x, z, , q]) => [kind, x, z, q]);
  /** How tall something may be here without hiding a logo or a sign behind it. */
  const ceiling = (x: number, z: number, w: number) => {
    let h = 9;
    reach.forEach(({ l, half, off }) => { if (Math.abs(x - l.x) < half + w / 2 + 0.12 && z > l.z) h = Math.min(h, Math.max(0.24, (z - l.z - off - 0.3) * 0.86)); });
    for (const s of signs) if (Math.abs(x - s.x) < s.w / 2 + w / 2 + 0.04 && z > s.z) h = Math.min(h, Math.max(0.1, (z - s.z - w * 0.5) * 0.9 + s.low - 0.08));
    for (const [kind, a, b, q] of worth) if (Math.abs(x - a) < q + w / 2 && z > b && kind !== "wind") h = Math.min(h, Math.max(0.26, (z - b - q * 0.55) * 0.9));
    return h;
  };

  // ---- The rest of a city: each on the nearest free plot to where it is wanted -------
  const extra = more(kit, lights);
  for (const [kind, x0, z0, a, q, h] of MORE) {
    let best = [1e9, 0, 0];
    for (let d = 0; d < 3.4 && best[0] > d; d += 0.1) for (let n = 0; n < Math.max(1, d * 50); n++) { const t = (n / Math.max(1, d * 50)) * 6.283, x = x0 + Math.cos(t) * d, z = z0 + Math.sin(t) * d; if (Math.abs(x) < SPAN / 2 - q * 0.7 && z > -EDGE.back + q + 0.6 && z < EDGE.front - q - 1 && plot.room(x, z) > q && ceiling(x, z, q * 1.4) >= h && clear(x, z)) { best = [d, x, z]; break; } }
    if (best[0] > 9) { console.log("no plot for", kind, x0, z0); continue; }
    const [, x, z] = best; extra[kind](x, z, a); plot.claim(x, z, q); worth.push([kind, x, z, q]);
  }

  // ---- Everyday buildings --------------------------------------------------------
  /** A printed cell no landmark is using. */
  const spare = marks.get(LANDMARKS.find((l) => l.sign === "facade")!.file)!.index;
  const roofBits = (w: number, d: number, y: number) => {
    const q = r();
    if (q < 0.26) for (let n = 0; n < 4; n++) bush((r() - 0.5) * (w - 0.14), (r() - 0.5) * (d - 0.14), 0.8 + r() * 0.6, y);
    else if (q < 0.46) { kit.put(rbox(0.12, 0.1, 0.07, 0.015, 0.01), WHITE, -w * 0.15, y, d * 0.08); kit.put(disc(0.032, 0.012, 12, 0.003), "#d8c7a8", -w * 0.15, y + 0.07, d * 0.08); kit.put(rbox(0.07, 0.07, 0.05, 0.01, 0.008), "#efe0c4", w * 0.2, y, -d * 0.15); }
    else if (q < 0.56) { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.put(box(), "#b98a5a", x * 0.045, y, z * 0.045, 0, [0.011, 0.08, 0.011]); kit.put(turn([[0, 0], [0.065, 0], [0.068, 0.11], [0.07, 0.11], [0, 0.165]], 14), "#c98654", 0, y + 0.07, 0); }
    else if (q < 0.76) for (let n = 0; n < 2 + (w > 0.6 ? 1 : 0); n++) kit.at(-w * 0.25 + n * 0.16, y + 0.045, 0, 0, () => kit.put(rbox(0.13, 0.16, 0.012, 0.008, 0.004), "#3a5684"), 1, 0.42);
    else if (q < 0.9 && w > 0.45) { t.parasol(-0.08, 0.04, y); folk(0.06, 0.08, y); kit.put(rbox(0.13, 0.08, 0.03, 0.02, 0.008), "#d9b083", 0.1, y, -0.06); }
  };
  const awning = (len: number, off: number, side: number, c: string) => { if (!t.sees(side)) return; kit.at(0, 0, 0, side, () => { const n = Math.max(4, Math.round(len / 0.06)); for (let s = 0; s < n; s++) kit.at(-len / 2 + (len / n) * (s + 0.5), 0.205, off + 0.045, 0, () => kit.put(box(), s % 2 ? WHITE : c, 0, 0, 0, 0, [len / n, 0.011, 0.115]), 1, 0.42); }); };
  const house = (w: number, d: number, h: number) => {
    const wall = pick(WALLS), roof = pick(ROOFS), long = w >= d, q = 0.12 + Math.min(w, d) * 0.24;
    kit.put(rbox(w, d, h, 0.02, 0.01), wall); t.windows(w, d, h);
    kit.put(gable((long ? w : d) + 0.07, (long ? d : w) + 0.09, q), roof, 0, h - 0.01, 0, long ? 0 : R);
    kit.put(box(), "#f1dfc2", w * 0.24, h, -d * 0.1, 0, [0.06, q + 0.06, 0.06]);
    kit.put(panel(), pick([TERRA, "#4d6fa3", SAGE, "#8a5a3b"]), -w * 0.18, 0.068, d / 2 + 0.006, 0, [0.062, 0.125, 1]);
  };
  const hip = (w: number, d: number, h: number) => { const wall = pick(WALLS), q = Math.min(w, d); kit.put(rbox(w, d, h, 0.02, 0.01), wall); t.windows(w, d, h); kit.at(0, h - 0.01, 0, Math.PI / 4, () => kit.put(turn([[0, 0], [0.76, 0], [0.76, 0.03], [0.12, 0.34], [0, 0.34]], 4), pick(ROOFS)), [q, 0.75, q]); };
  const block = (w: number, d: number, h: number, shop: boolean) => {
    const wall = pick(WALLS), step = h > 0.95 && r() < 0.45, low = step ? h * 0.6 : h, balcony = !step && h > 0.6 && r() < 0.45;
    kit.put(rbox(w, d, low, 0.035, 0.014), wall); t.windows(w, d, low, 0.02, shop);
    if (balcony && t.sees(0)) for (let f = 1; f * 0.2 + 0.1 < low; f++) for (let c = 0; c < Math.floor(w / 0.24); c++) { const x = -w / 2 + 0.13 + c * 0.24; kit.put(rbox(0.14, 0.05, 0.014, 0.008, 0.004), WHITE, x, 0.02 + f * 0.2, d / 2 + 0.028); kit.put(box(), pick([WHITE, HONEY, SAGE]), x, 0.034 + f * 0.2, d / 2 + 0.05, 0, [0.138, 0.042, 0.007]); }
    kit.put(rbox(w + 0.04, d + 0.04, 0.04, 0.04, 0.012), WHITE, 0, low - 0.018, 0); kit.put(rbox(w - 0.05, d - 0.05, 0.012, 0.03, 0.004), pick(["#ead9bb", "#d8ddcf", "#e8cdb4", "#dfd0b8", "#c9d1b4"]), 0, low + 0.02, 0);
    if (shop) { const c = pick([TERRA, HONEY, BLUE, SAGE, "#c98a9b"]); if (spare >= 0 && t.sees(0) && r() < 0.5) { const sw = Math.min(0.42, w * 0.8); kit.put(rbox(Math.round((w * 0.94) * 50) / 50, 0.03, 0.03, 0.008, 0.005), c, 0, 0.18, d / 2 + 0.02); kit.at(0, 0.18 + sw * 0.16, d / 2 + 0.037, 0, () => printer.shop(sw, spare)); } else awning(w * 0.92, d / 2, 0, c); if (r() < 0.5) { awning(d * 0.9, w / 2, R, c); awning(d * 0.9, w / 2, -R, c); } }
    if (!step) return roofBits(w, d, low + 0.03);
    const w2 = Math.round(w * 34) / 50, d2 = Math.round(d * 34) / 50;
    kit.at(-w * 0.1, low + 0.02, -d * 0.1, 0, () => { kit.put(rbox(w2, d2, h - low, 0.03, 0.014), wall); t.windows(w2, d2, h - low); kit.put(rbox(w2 + 0.04, d2 + 0.04, 0.036, 0.035, 0.01), WHITE, 0, h - low - 0.016, 0); roofBits(w2, d2, h - low + 0.022); });
    for (let n = 0; n < 4; n++) { bush(-w * 0.38 + n * w * 0.24, d * 0.37, 0.7, low + 0.03); bush(w * 0.38, -d * 0.34 + n * d * 0.2, 0.7, low + 0.03); }
  };
  const office = (w: number, d: number, h: number) => { const g = pick(["#8fb0cb", "#9dbbc4", "#a9b7c9", "#b9c4b4", "#c7b79c"]); glazed(kit, w, d, h, g, r() < 0.7 ? CREAM : "#e9cda6", r(), STOREY * 1.1); kit.put(rbox(w + 0.05, d + 0.05, 0.045, 0.03, 0.014), WHITE, 0, h - 0.02, 0); kit.put(rbox(w - 0.04, d - 0.04, 0.012, 0.02, 0.004), "#e6d7ba", 0, h + 0.022, 0); roofBits(w, d, h + 0.034); };
  const round = (q: number, h: number) => { const g = r() < 0.5; kit.put(disc(q, h, 32, 0.02), pick(WALLS)); for (let y = 0.17; y < h - 0.08; y += 0.2) { kit.put(band(q + 0.001, 0.011), WHITE, 0, y + 0.07, 0); for (let a = -5; a <= 5; a++) kit.at(0, y, 0, a * 0.27 - Math.atan2(kit.matrix.elements[8], kit.matrix.elements[10]), () => kit.put(panel(), GLASS, 0, 0, q + 0.003, 0, [q * 0.22, 0.1, 1], KIND.window, r())); } if (g) kit.put(turn([[0, 0], [q + 0.025, 0], [q + 0.025, 0.025], [q * 0.5, 0.16], [0, 0.21]], 32), pick(ROOFS), 0, h, 0); else { kit.put(disc(q + 0.02, 0.03, 32, 0.01), WHITE, 0, h - 0.01, 0); roofBits(q * 1.3, q * 1.3, h + 0.02); } };
  const works = (w: number, d: number, h: number) => { const wall = pick(["#e9cda6", "#dcd6c4", "#e2b593"]), n = Math.max(2, Math.round(w / 0.28)), s = w / n, saw = new T.Shape([new T.Vector2(0, 0), new T.Vector2(s, 0), new T.Vector2(s, 0.13)]), geo = new T.ExtrudeGeometry(saw, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), roof = pick(ROOFS); kit.put(rbox(w, d, h, 0.015, 0.01), wall); t.windows(w, d, h); for (let q = 0; q < n; q++) kit.at(-w / 2 + q * s, h - 0.005, 0, 0, () => kit.add(geo, roof)); };
  const church = (h: number) => { kit.put(rbox(0.34, 0.6, h, 0.015, 0.01), "#fdf5e8"); t.windows(0.34, 0.6, h); kit.put(gable(0.64, 0.42, 0.24), "#c96f4b", 0, h - 0.01, 0, R); kit.put(rbox(0.18, 0.18, h + 0.36, 0.015, 0.01), "#fdf5e8", 0, 0, 0.32); kit.put(cone(0.14, 0.006, 0.34, 4), "#c96f4b", 0, h + 0.35, 0.32, Math.PI / 4); };
  const garage = () => { kit.put(rbox(0.72, 0.5, 0.014, 0.04, 0.004), "#d8c9ae", 0, 0, 0, 0, 1, KIND.ground); kit.put(rbox(0.58, 0.3, 0.04, 0.03, 0.012), WHITE, 0, 0.24, 0.04); kit.put(rbox(0.585, 0.305, 0.018, 0.03, 0.006), TERRA, 0, 0.246, 0.04); for (const x of [-0.18, 0.18]) { kit.put(cone(0.012, 0.012, 0.24, 6), WHITE, x, 0, 0.04); kit.put(rbox(0.04, 0.06, 0.09, 0.01, 0.006), HONEY, x + 0.05, 0.01, 0.04); } t.car(-0.05, 0.05); kit.put(rbox(0.34, 0.13, 0.16, 0.01, 0.008), "#fbf0dd", 0, 0, -0.18); };

  // Buildings line the streets, some shoulder to shoulder, some set back, some missing.
  const sizeFor = (x: number, z: number) => { const c = downtown(x, z); return { c, w: c > 0.5 ? 0.5 + r() * 0.3 : 0.43 + r() * 0.29, d: c > 0.5 ? 0.48 + r() * 0.22 : 0.4 + r() * 0.18, h: c > 0.55 ? 0.8 + r() ** 1.6 * 1.3 : c > 0.26 ? 0.5 + r() * 0.6 : 0.28 + r() * 0.25 }; };
  const erect = (x: number, z: number, a: number, w: number, d: number, h0: number, c: number) => {
    const top = ceiling(x, z, w), h = Math.min(h0, top), q = r(), pitched = Math.max(0.2, h * 0.82) + 0.12 + Math.min(w, d) * 0.24 < top + 0.06;
    if (top < 0.2) return;
    w = Math.round(w * 50) / 50; d = Math.round(d * 50) / 50;
    kit.at(x, 0, z, a, () => {
      if (h < 0.5 && c < 0.55 && q < 0.74 && pitched) (q < 0.56 ? house : hip)(w, d, Math.round(Math.max(0.2, h * 0.82) * 50) / 50);
      else if (h > 0.62 && q < 0.13) round(Math.min(w, d) / 2 + 0.02, Math.round(h * 50) / 50);
      else if (h > 0.55 && q < 0.42) office(w, d, Math.round((h * 50) / 9) * 9 / 50);
      else if (h < 0.5 && w > 0.5 && q > 0.93) works(w, d, Math.round(h * 40) / 50);
      else block(w, d, Math.round(h * 50) / 50, c > 0.2 && r() < 0.6);
    });
  };
  let rare = 0;
  ROADS.forEach(({ path, half }) => {
    for (const side of [-1, 1]) for (let s = r() * 0.5; s < path.length; ) {
      const [x0, z0] = along(path, s);
      if (!seen(x0, z0)) { s += 0.5; continue; }
      const { c, w, d, h } = sizeFor(x0, z0), [x, z, dx, dz] = along(path, s + w / 2), nx = -dz * side, nz = dx * side;
      const back = half + 0.2 + (r() < 0.25 ? 0.1 + r() * 0.16 : 0.015), bx = x + nx * (back + d / 2), bz = z + nz * (back + d / 2), a = Math.atan2(-nx, -nz) + (c < 0.3 ? (r() - 0.5) * 0.16 : 0);
      if (r() < (c > 0.4 ? 0.08 : 0.2)) { s += 0.3 + r() * 0.6; continue; }
      if (rare < 5 && c < 0.45 && r() < 0.05 && plot.take(bx + nx * 0.06, bz + nz * 0.06, a, 0.72, 0.6)) { const k = rare++; kit.at(bx + nx * 0.06, 0, bz + nz * 0.06, a, () => (k % 2 ? church(0.3) : garage())); s += 0.85; continue; }
      if (!plot.take(bx, bz, a, w, d, 0.01)) { s += 0.12; continue; }
      erect(bx, bz, a, w, d, h, c);
      s += w + (r() < 0.55 ? 0.03 : 0.12 + r() * 0.45);
    }
  });
  // Behind the street fronts: scattered at odd angles, denser towards the centre.
  const heading = (x: number, z: number) => { let q = 1e9, a = 0; for (const { path } of ROADS) for (let n = 1; n < path.points.length; n += 2) { const [px, pz] = path.points[n], v = (px - x) ** 2 + (pz - z) ** 2; if (v < q) { q = v; const [ox, oz] = path.points[n - 1]; a = Math.atan2(-(pz - oz), px - ox); } } return a; };
  for (let n = 0; n < 13200; n++) {
    const core = n < 4500, x = core ? 0.8 + (r() + r() - 1) * 7.5 : anyX(), z = core ? -2.6 + (r() + r() - 1) * 5.5 : anyZ(), g = green(x, z);
    if (g > 0.55 && r() < (core ? 0.6 : 0.94)) continue;
    const { c, w: w0, d: d0, h } = sizeFor(x, z), k = n % 3 ? 1 : 0.76, w = w0 * k, d = d0 * k;
    if ((!core && r() > 0.42 + c) || plot.room(x, z) < 0.16) continue;
    const a = heading(x, z) + (r() < 0.5 ? R : 0) + (r() - 0.5) * (0.5 - c * 0.3), face = Math.cos(a) < 0 ? a + Math.PI : a;
    if (plot.take(x, z, face, w, d, core ? 0.02 : 0.05)) erect(x, z, face, w, d, h * 0.94, c);
  }

  // ---- Street life that stands still ------------------------------------------------
  const quiet = (i: number, s: number, m = 0.42) => JUNCTIONS[i].every((j) => Math.abs(j.s - s) > j.gap + m);
  const bridge = (x: number, z: number) => BRIDGES.some((b) => Math.hypot(b.x - x, b.z - z) < b.half + 0.65);
  const thing = furniture(kit, r), kerb: Array<[number, number]> = [], halt = along(RAIL.path, RAIL.stop), station = (x: number, z: number) => Math.hypot(x - halt[0], z - halt[1]) < 0.85;
  ROADS.forEach(({ path, half }, i) => {
    for (const side of [-1, 1]) {
      march(path, 0.62, side * (half + 0.055), (x, z, a, s) => {
        if (!seen(x, z) || bridge(x, z) || !quiet(i, s, 0.12) || Math.hypot(x - ROUNDABOUT.x, z - ROUNDABOUT.z) < 0.9) return;
        const n = Math.round(s / 0.62), blocked = !clear(x, z);
        if (n % 3 === (side > 0 ? 0 : 1)) { if (!blocked && !station(x, z)) { kerb.push([x, z]); kit.at(x, 0.008, z, a, () => lamp(kit)); lights.push({ x, y: 0.34, z, r: 1.0, power: 0.8, color: "#ffbd66" }); } }
        else if (r() < 0.55 && !blocked) tree(x, z, 0.52 + r() * 0.28, 0.006);
        else if (r() < 0.22) t.bench(x, z, a + (side > 0 ? 0 : Math.PI));
      }, 0.3);
      march(path, 0.62, side * (half + 0.055), (x, z, a, s) => { if (seen(x, z) && !bridge(x, z) && quiet(i, s, 0.12) && clear(x, z) && Math.hypot(x - ROUNDABOUT.x, z - ROUNDABOUT.z) > 1 && r() < 0.42) { thing(x, z, a + (side > 0 ? Math.PI : 0)); kerb.push([x, z]); } }, 0.61);
      // Parked cars, two or three in a row.
      if (half > 0.2) march(path, 0.34, side * (half - 0.03), (x, z, a, s) => { if (seen(x, z) && !bridge(x, z) && quiet(i, s, 0.5) && Math.sin(s * 1.7 + i * 2.3 + side) > 0.8 && Math.hypot(x - ROUNDABOUT.x, z - ROUNDABOUT.z) > 1.1) kit.at(x, 0.012, z, a + (side > 0 ? 0 : Math.PI), () => car(kit, pick(CARS)), 0.82); }, 0.5);
    }
    // Bus shelters and traffic lights.
    if (half > 0.2) march(path, 6.3, half + 0.055, (x0, z0, a, s) => {
      if (!seen(x0, z0) || bridge(x0, z0) || !quiet(i, s)) return;
      // Along the kerb to where nothing else stands.
      const [x, z] = [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45].map((e) => { const [u, v, dx, dz] = along(path, s + e); return [u - dz * (half + 0.055), v + dx * (half + 0.055)]; }).find(([u, v]) => kerb.every(([p, q]) => Math.hypot(p - u, q - v) > 0.25)) ?? [x0, z0];
      kit.at(x, 0.008, z, a + Math.PI, () => { kit.put(rbox(0.34, 0.085, 0.014, 0.015, 0.005), TERRA, 0, 0.2, 0); kit.put(box(), "#bcd3de", 0, 0.02, -0.035, 0, [0.32, 0.17, 0.006], KIND.window, 0.2); for (const e of [-0.15, 0.15]) kit.put(cone(0.007, 0.007, 0.2, 5), WHITE, e, 0, 0.03); for (let n = 0; n < 3; n++) folk((n - 1) * 0.08, 0.005); }); }, 2.2);
  });
  // Traffic lights: the page switches them on.
  for (const { x, z } of SIGNALS) if (seen(x, z)) kit.at(x, 0.008, z, 0, () => { kit.put(cone(0.008, 0.007, 0.25, 5), "#4b5563"); kit.put(rbox(0.035, 0.03, 0.085, 0.008, 0.005), "#39424f", 0, 0.22, 0); ["#6b3a34", "#6b5730", "#3d5a42"].forEach((c, n) => kit.put(ball(0), c, 0, 0.29 - n * 0.025, 0.016, 0, 0.0095)); });
  // Promenades along the river, with moorings.
  for (const near of [false, true]) march(RIVER, 0.42, 0, (x, z, a, s) => {
    const [, , dx, dz] = along(RIVER, s), o = (bank(s, near) + 0.21) * (near ? 1 : -1), px = x - dz * o, pz = z + dx * o;
    if (!seen(px, pz) || bridge(px, pz)) return;
    const n = Math.round(s / 0.42);
    if (n % 4 === 0) { if (Math.hypot(px - 13.97, pz - 5.84) < 0.3) return; kit.at(px, 0.006, pz, a, () => lamp(kit), 0.9); lights.push({ x: px, y: 0.32, z: pz, r: 0.95, power: 0.7, color: "#ffc678" }); }
    else if (r() < 0.6 && clear(px, pz) && Math.hypot(px - 5.35, pz - 3.75) > 0.95) tree(px, pz, near ? 0.8 + r() * 0.25 : 0.5 + r() * 0.2, 0, near && px > -4 && Math.hypot(px - 5.3, pz - 3.4) > 1.8 ? 4 : -1); else if (r() < 0.4) t.bench(px, pz, near ? Math.PI : 0); else if (r() < 0.35) folk(px, pz);
  });
  riverside(kit, r);

  // Metro station over the street.
  { const [x, z, dx, dz] = along(RAIL.path, RAIL.stop); kit.at(x, 0, z, Math.atan2(-dz, dx), () => { for (const s of [-1, 1]) { kit.put(rbox(1.5, 0.22, 0.05, 0.03), CREAM, 0, RAIL.y + 0.03, s * 0.22); for (const e of [-0.6, 0, 0.6]) { kit.put(cone(0.014, 0.012, 0.4, 6), HONEY, e, RAIL.y + 0.06, s * 0.27); kit.put(rbox(0.07, 0.07, RAIL.y, 0.02, 0.01), "#fff5e3", e, 0, s * 0.24); } } kit.put(rbox(1.55, 0.3, 0.03, 0.05, 0.01), TERRA, 0, RAIL.y + 0.44, -0.2); kit.put(rbox(1.55, 0.12, 0.024, 0.04, 0.008), "#e9a978", 0, RAIL.y + 0.41, 0.24); for (let n = 0; n < 7; n++) folk(-0.6 + n * 0.2, 0.2, RAIL.y + 0.08); 
    // Stairs down from the end of the platform.
    const top = RAIL.y + 0.05, steps = 10, run = 0.06, slope = Math.atan2(top, steps * run);
    for (let n = 0; n < steps; n++) kit.put(rbox(run + 0.012, 0.16, 0.022, 0.006, 0.004), "#fff5e3", 0.77 + n * run, top - ((n + 1) * top) / (steps + 1), 0.13);
    for (const e of [-0.085, 0.085]) for (const [y, h, c] of [[-0.05, 0.05, CREAM], [0.13, 0.012, HONEY]] as const) kit.at(0.75 + (steps * run) / 2, top / 2 + y, 0.13 + e, 0, () => { kit.matrix.multiply(new T.Matrix4().makeRotationZ(-slope)); kit.put(box(), c, 0, 0, 0, 0, [Math.hypot(top, steps * run) - 0.04, h, 0.012]); });
  }); lights.push({ x, y: RAIL.y + 0.3, z: z + 0.2, r: 1.2, power: 0.8, color: "#ffe0a8" }); }

  LANDMARKS.forEach((l) => garden(l, marks.get(l.file)!, (x, z, k) => { if (plot.room(x, z) < 0.03 || !clear(x, z) || 0.34 * k > ceiling(x, z, 0.1) * 1.2) return; plot.claim(x, z, 0.075 * k); tree(x, z, k); }));

  // ---- Green: woods in the parks, gardens and yards between the houses ---------------
  PONDS.forEach(([x, z, q], n) => { for (let k = 0; k < 12; k++) { const a = r() * 6.283, d = q * pondEdge(a, n) * (1.4 + r() * 0.35), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d * 0.9; if (plot.room(px, pz) > -0.12) (k % 4 === 0 ? () => t.bench(px, pz, -a - R) : k % 4 === 1 ? () => folk(px, pz) : () => tree(px, pz, 0.75 + r() * 0.35))(); } for (let k = 0; k < 4; k++) kit.put(ball(1), WHITE, x + (r() - 0.5) * q, 0.025, z + (r() - 0.5) * q * 0.8, 0, [0.026, 0.016, 0.017]); });
  for (let n = 0; n < 26000; n++) {
    const x = anyX(), z = anyZ(), g = green(x, z), clump = 0.5 + 0.5 * Math.sin(x * 2.3 + Math.sin(z * 1.7) * 2) * Math.sin(z * 2.6 + 1.3);
    if (r() > (g > 0.5 ? 0.24 + 0.7 * clump : 0.26)) continue;
    const s = g > 0.5 ? 0.62 + r() * 0.55 : 0.5 + r() * 0.3, q = plot.room(x, z);
    if (q < 0.055 * s + 0.02 || !clear(x, z) || 0.34 * s > ceiling(x, z, 0.1) * 1.2) continue;
    const wood = Math.sin(x * 0.62 + 1.3) * Math.sin(z * 0.71 - 0.6); plot.claim(x, z, 0.075 * s); tree(x, z, s, 0, r() < 0.55 ? (wood > 0.42 ? 3 : wood < -0.55 ? 6 : wood > 0.3 && g > 0.5 ? 5 : -1) : -1);
  }
  for (let n = 0; n < 5600; n++) {
    const x = anyX(), z = anyZ(); if (plot.room(x, z) < 0.05 || !clear(x, z)) continue;
    const q = r(); if (q < 0.4) bush(x, z, 0.6 + r() * 0.6, 0, pick(["#8aa556", "#a5b765", "#e9ab49", "#d98a7a"])); else if (q < 0.72) folk(x, z); else if (q < 0.8 && plot.room(x, z) > 0.12) { t.parasol(x, z); folk(x + 0.08, z + 0.03); } else if (q < 0.9) t.bench(x, z, r() * 6); else if (q < 0.93 && plot.room(x, z) > 0.2) { thing(x, z, (r() - 0.5) * 0.8, true); plot.claim(x, z, 0.16); } else continue;
    plot.claim(x, z, 0.05);
  }
  return { kit, lights, art: printer.art };
}
