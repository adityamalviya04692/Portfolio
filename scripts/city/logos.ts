// Headquarters whose own walls draw the logo: seen from the air, the building is the mark.
import * as T from "three";
import { ball, box, cone, disc, Kit, KIND, panel, rbox, seeded, turn, type Geo } from "./kit";
import type { Mount } from "./signs";
import type { Landmark } from "../../src/components/skills-city/layout";
import { blossom, person } from "./props";
import { GRASS } from "./ground";
import { area, walls, type Mark } from "./marks";

const R = Math.PI / 2, CREAM = "#fff7e8", PATH = "#fbf0da", NAVY = "#22365c", WATER = "#7fc0cd";
/** One storey, and how much plans are lengthened away from the viewer so logos keep their shape from this angle. */
export const STOREY = 0.165, STRETCH = 1.16;
export type Light = { x: number; y: number; z: number; r: number; power: number; color: string };

/** Glazed walls round a block, with floor plates; drawn on the sides the viewer can see. */
export function glazed(kit: Kit, w: number, d: number, h: number, glass: string, fin: string | null, rnd = 0, floor = STOREY) {
  for (const [a, len, off] of [[0, w, d / 2], [R, d, w / 2], [-R, d, w / 2]]) {
    const pos = [-len / 2, 0, off, len / 2, 0, off, len / 2, h, off, -len / 2, 0, off, len / 2, h, off, -len / 2, h, off];
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
    kit.at(0, 0, 0, a, () => kit.add(geo, glass, KIND.curtain, rnd, pos.map((v, i) => (i % 3 === 0 ? v + len / 2 : i % 3 === 1 ? v : floor))));
  }
  if (fin) for (let y = floor; y < h - floor * 0.5; y += floor) kit.put(rbox(w + 0.036, d + 0.036, 0.026, 0.02, 0.008), fin, 0, y - 0.013, 0);
}
/** A leaning tower: its floor plan slides sideways as it climbs. */
function leaning(kit: Kit, b0: number, b1: number, t0: number, t1: number, h: number, d: number, glass: string, fin: string, z = 0) {
  const quads: Array<[number[][], number[], number[][]]> = [
    [[[b0, 0, d / 2], [b1, 0, d / 2], [t1, h, d / 2], [t0, h, d / 2]], [0, 0, 1], [[b0, 0], [b1, 0], [t1, h], [t0, h]]],
    [[[b1, 0, d / 2], [b1, 0, -d / 2], [t1, h, -d / 2], [t1, h, d / 2]], [h, b1 - t1, 0], [[0, 0], [d, 0], [d, h], [0, h]]],
    [[[b0, 0, -d / 2], [b0, 0, d / 2], [t0, h, d / 2], [t0, h, -d / 2]], [-h, t0 - b0, 0], [[0, 0], [d, 0], [d, h], [0, h]]],
  ];
  for (const [p, n, uv] of quads) {
    const l = Math.hypot(...n), geo = new T.BufferGeometry(), o = [0, 1, 2, 0, 2, 3];
    geo.setAttribute("position", new T.Float32BufferAttribute(o.flatMap((i) => p[i]), 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(o.flatMap(() => n.map((v) => v / l)), 3));
    kit.at(0, 0, z, 0, () => kit.add(geo, glass, KIND.curtain, 0.3, o.flatMap((i) => [uv[i][0] + 3, uv[i][1], STOREY])));
  }
  for (let y = STOREY; y < h + 0.01; y += STOREY) { const t = y / h, x0 = b0 + (t0 - b0) * t, x1 = b1 + (t1 - b1) * t; kit.put(rbox(Math.round((x1 - x0 + 0.035) * 100) / 100, d + 0.035, 0.034, 0.02, 0.01), fin, (x0 + x1) / 2, y - 0.017, z); }
}

export function landmark(kit: Kit, l: Landmark, m: Mark, lights: Light[]): Mount {
  const s = l.w / m.w, sy = s * STRETCH, off = (m.h / 2) * sy, r = seeded(m.index * 71 + 5), pick = <V,>(v: V[]) => v[Math.floor(r() * v.length)];
  const uv = (geo: Geo) => { const p = geo.getAttribute("position").array, e = new Float32Array(p.length); for (let a = 0; a < p.length; a += 3) { e[a] = p[a] + 0.5; e[a + 1] = p[a + 1]; e[a + 2] = m.index; } return e; };
  /** A plate cut to a plan, lying at height y. */
  const plate = (geo: Geo, color: string, y: number, h: number, kind = 0, grow = 1, logo = false, spin = 0, rnd = 0) =>
    kit.at(0, y, 0, spin, () => kit.at(0, -m.h / 2, 0, 0, () => kit.add(geo, color, kind, rnd, logo ? uv(geo) : undefined)), [s * grow, sy * grow, h], -R);
  const place = ([x, y]: number[]) => [x * s, off - y * sy] as const;
  const folk = (x: number, z: number, y = 0.03) => kit.at(x, y, z, r() * 6, () => person(kit, pick(["#e0803c", "#2f4a7c", "#8fa65c", "#d65a45", "#f0b64f", "#5f93b0", "#c98a9b"]), pick(["#f0c49b", "#c98d62", "#8f5f3f"]), pick(["#3a2a22", "#6b4530", "#d9a25a"])));
  const tree = (x: number, z: number, y: number, k: number) => kit.at(x, y, z, 0, () => blossom(kit, r() < 0.18 ? 1 : 0, k, r()));
  const glass = `#${new T.Color("#8fb0cb").lerp(new T.Color(l.color), 0.2).getHexString()}`;
  const mount: Mount = { roof: [0, 0.6, -off + 0.12, l.w], walls: [], door: [0, off], tall: 0.6 };
  /** A wing's outside walls as the signs need them: closed outlines on the ground, and the height they rise between. */
  const skin = (w: Mark["wings"][0], low: number, top: number) => { const main = w.glass.reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b)); for (const loop of w.glass) if (Math.sign(area(loop)) === Math.sign(area(main))) mount.walls.push({ path: loop.map((q) => [...place(q)] as [number, number]), low, top }); };

  kit.at(l.x, 0, l.z, l.turn ?? 0, () => {
    // Grounds
    if (l.site === "lawn") plate(m.pad, GRASS, 0.002, 0.018, KIND.ground, 1.13);
    if (l.site === "lake") for (const [g, c, y, kind] of [[1.07, CREAM, 0.012, KIND.ground], [1, WATER, 0.018, KIND.water]] as const) kit.put(disc(1, y, 64, 0.001), c, 0, 0, 0.04, 0, [l.w * 0.68 * g, 1, off * 1.36 * g], kind);
    if (l.site !== "water" && (l.kind ?? "campus") === "campus") plate(m.pad, PATH, 0.003, l.site === "lake" ? 0.06 : 0.027, l.site === "lake" ? 0 : KIND.ground);

    const roofwork = (room: Array<[number, number, number]>, y: number, max: number) => {
      const used: Array<[number, number]> = [];
      for (const p of [...room].sort(() => r() - 0.5)) {
        if (used.length >= max) break;
        const [x, z] = place(p), q = p[2] * s;
        if (q < 0.062 || used.some(([a, b]) => Math.hypot(a - x, b - z) < 0.24)) continue;
        used.push([x, z]);
        const t = r();
        kit.at(x, y, z, pick([0, 0, R]), () => {
          if (q > 0.17 && t < 0.3) { kit.put(disc(0.1, 0.012, 24, 0.004), "#fffaf0"); for (let n = 0; n < 5; n++) kit.put(ball(1), pick(["#8aa556", "#a5b765", "#7f9f4f"]), (r() - 0.5) * 0.12, 0.025, (r() - 0.5) * 0.12, 0, 0.032, KIND.leaf, r()); }
          else if (q > 0.12 && t < 0.62) for (let n = 0; n < 2; n++) { kit.put(rbox(0.15, 0.05, 0.022, 0.01, 0.006), "#fffaf0", 0, 0, n * 0.075 - 0.037); kit.put(box(), "#cfe4ee", 0, 0.018, n * 0.075 - 0.037, 0, [0.128, 0.008, 0.034], KIND.window, 0.12 + r() * 0.3); }
          else if (t < 0.85) { kit.put(rbox(0.075, 0.06, 0.045, 0.01, 0.007), "#fff7ea"); kit.put(disc(0.02, 0.008, 10, 0.002), "#cbbb9c", 0, 0.044, 0); }
          else kit.put(cone(0.017, 0.014, 0.05, 8), "#fff7ea");
        });
      }
    };
    const wing = (w: Mark["wings"][0], y0 = 0.03) => {
      const h = w.floors * STOREY, { geo, extra } = walls(w.glass, s, sy, h, STOREY);
      kit.at(0, y0, off, 0, () => kit.add(geo, glass, KIND.curtain, r(), extra));
      for (let n = 1; n < w.floors; n++) plate(w.slab, CREAM, y0 + n * STOREY - 0.017, 0.032);
      plate(w.slab, l.color, y0 + h - 0.024, 0.03, KIND.lamp, 1, false, 0, 0.2);
      plate(w.slab, "#ffffff", y0 + h, 0.055, KIND.logo, 1, true);
      return y0 + h + 0.055;
    };

    if ((l.kind ?? "campus") === "campus") {
      const tops = m.wings.map((w) => wing(w)), edge = m.wings.map((w) => { const y = w.glass.flat().map((p) => p[1]); return [Math.min(...y), Math.max(...y)]; });
      const rear = edge.reduce((a, e, i) => (e[1] > edge[a][1] + 0.01 ? i : a), 0);
      Object.assign(mount, { roof: [0, tops[rear], place([0, edge[rear][1]])[1] + 0.1, l.w * 0.9], tall: Math.max(...tops) });
      m.wings.forEach((w, i) => skin(w, 0.11, tops[i] - 0.085));
      m.wings.forEach((w, i) => roofwork(w.room, tops[i], Math.min(7, Math.ceil(w.room.length / 9))));
      if (m.court) {
        const low = Math.min(...tops), kind = l.court!;
        if (kind === "white") plate(m.court.slab, "#fffaf0", low - 0.16, 0.05);
        else if (kind === "glass") { plate(m.court.slab, "#cfe6ea", low - 0.15, 0.04, KIND.window + 0.4, 1, false, 0, 0.12); }
        else {
          plate(m.court.slab, kind === "water" ? WATER : GRASS, 0.03, 0.02, kind === "water" ? KIND.water : KIND.ground);
          const spots = [...m.court.room].sort(() => r() - 0.5).slice(0, 16);
          for (const p of spots) { const [x, z] = place(p); if (kind === "garden" && p[2] * s > 0.05) { if (r() < 0.75) tree(x, z, 0.05, 0.55 + r() * 0.25); else folk(x, z, 0.05); } }
        }
      }
      // Entrance under a canopy, at the point of the building nearest the street.
      const near = m.wings.flatMap((w) => w.glass.flat()).filter(([x]) => Math.abs(x) < 0.2).sort((a, b) => a[1] - b[1])[0] ?? [0, 0];
      const [ex, ez] = place(near); mount.door = [ex, ez];
      const bare = l.sign === "canopy" || (l.sign === "facade" && Math.min(...tops) < 0.5);
      if (!bare) kit.put(rbox(0.36, 0.2, 0.024, 0.03, 0.008), l.color, ex, 0.03 + STOREY * 0.86, ez + 0.07);
      if (!bare) for (const e of [-0.15, 0.15]) kit.put(cone(0.009, 0.009, STOREY * 0.86, 6), CREAM, ex + e, 0.03, ez + 0.14);
      kit.put(panel(), "#ffe2ae", ex, 0.03 + STOREY * 0.42, ez + 0.012, 0, [0.2, STOREY * 0.75, 1], KIND.lamp, 0.2);
      // On a lake you arrive by a landing stage; nobody waits behind the letters of a name.
      const lake = l.site === "lake", behind = lake && off * 1.2 + 0.04 - ez < 0.6;
      if (lake) { kit.put(rbox(1.06, 0.3, 0.03, 0.02, 0.006), "#c99a68", ex, 0, ez + 0.13); for (let n = 1; n < 15; n++) kit.put(box(), "#a97c50", ex - 0.53 + n * 0.0707, 0.029, ez + 0.13, 0, [0.006, 0.003, 0.29]); }
      for (let n = 0; n < 4; n++) { const px = ex + (r() - 0.5) * 0.9, pz = ez + 0.13 + r() * 0.05; folk(px, pz, behind ? -2 : undefined); }
    }
    if (l.kind === "star") {
      // A twisting tower on a four-pointed plan.
      plate(m.pad, "#fff3df", 0.002, 0.028, KIND.ground, 1.12);
      const w = m.wings[0], floors = 7;
      for (let n = 0; n < floors; n++) {
        const k = 1 - n * 0.012, a = n * 0.03, { geo, extra } = walls(w.glass, s * k, sy * k, STOREY, STOREY), up = extra.map((v, i) => (i % 3 === 1 ? v + n * STOREY : v));
        kit.at(0, 0.03 + n * STOREY, 0, a, () => kit.at(0, 0, off * k, 0, () => kit.add(geo, "#9db6e8", KIND.curtain, 0.4, up)));
        plate(w.slab, "#ffffff", 0.03 + (n + 1) * STOREY - 0.02, 0.036, KIND.logo, k, true, a);
      }
      mount.tall = floors * STOREY;
    }
    if (l.kind === "stack") {
      // Diamond-plan slabs, one above another, with a glazed floor between: the logo in the round.
      const redis = l.file.startsWith("redis"), side = (l.w / Math.SQRT2) * (redis ? 1.02 : 1), dark = redis ? "#a82a26" : "#d8311f", top = redis ? "#d43b33" : "#f2553d", plates = redis ? 3 : 2, thick = redis ? 0.2 : 0.42, gap = redis ? 0.1 : 0.16, radius = redis ? 0.26 : 0.06;
      kit.put(rbox(side + 0.5, side + 0.5, 0.026, 0.2, 0.01), "#fff3df", 0, 0.002, 0, Math.PI / 4, 1, KIND.ground);
      let y = 0.026;
      kit.at(0, 0, 0, Math.PI / 4, () => {
        for (let n = 0; n < plates; n++) {
          kit.at(0, y, 0, 0, () => glazed(kit, side - 0.26, side - 0.26, gap, "#f3c9a4", null, 0.3, gap)); y += gap;
          const bands = redis ? 2 : 3;
          kit.put(rbox(side, side, 0.05, radius, 0.014), top, 0, y, 0);
          for (let b = 0; b < bands; b++) {
            const h = (thick - 0.05) / bands, yy = y + 0.03 + b * h;
            if (radius < 0.1) kit.at(0, yy, 0, 0, () => glazed(kit, side - 0.045, side - 0.045, h, dark, null, r(), h));
            else kit.put(rbox(side - 0.05, side - 0.05, h, radius, 0.006), dark, 0, yy, 0);
            kit.put(rbox(side, side, 0.032, radius, 0.01), b === bands - 1 ? top : redis ? "#c1352e" : "#e84530", 0, yy + h - 0.02, 0, 0, 1, b === bands - 1 ? KIND.lamp : KIND.plain, 0.29);
          }
          y += thick;
          if (n < plates - 1) kit.put(rbox(side - 0.02, side - 0.02, 0.014, radius, 0.005), top, 0, y - 0.004, 0);
        }
        kit.put(rbox(side - 0.1, side - 0.1, 0.014, radius, 0.005), redis ? "#e0483f" : "#ff6a4d", 0, y - 0.002, 0);
      });
      if (redis) {
        // Star, triangle and disc: the roof terraces.
        const star = new T.Shape(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 6.283 + R, q = i % 2 ? 0.075 : 0.17; return new T.Vector2(Math.cos(a) * q, Math.sin(a) * q); })), tri = new T.Shape([new T.Vector2(-0.16, 0.08), new T.Vector2(0.18, 0.05), new T.Vector2(0.02, -0.13)]);
        for (const [shape, x, z] of [[star, 0.1, -0.33], [tri, 0.02, 0.22]] as const) kit.at(x, y + 0.01, z, 0, () => kit.add(new T.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), "#fffaf2", KIND.plain), 1, -R);
        kit.put(disc(0.17, 0.05, 32, 0.01), "#fffaf2", -0.36, y + 0.01, -0.04, 0, [1.15, 1, 0.8]);
      } else {
        kit.at(0, y + 0.01, 0, Math.PI / 4, () => { for (const [a, b] of [[-0.42, -0.42], [0.4, -0.38], [-0.38, 0.42]]) { kit.put(rbox(0.3, 0.22, 0.03, 0.03, 0.01), "#fff7ea", a, 0, b); for (let n = 0; n < 5; n++) kit.put(ball(1), pick(["#8aa556", "#a5b765"]), a + (r() - 0.5) * 0.24, 0.045, b + (r() - 0.5) * 0.15, 0, 0.036, KIND.leaf, r()); } kit.put(disc(0.2, 0.02, 32, 0.006), "#ffd9c9", 0.32, 0, 0.32); kit.put(box(), "#e84530", 0.32, 0.019, 0.32, 0, [0.026, 0.004, 0.16]); for (const e of [-0.055, 0.055]) kit.put(box(), "#e84530", 0.32 + e, 0.019, 0.32, 0, [0.024, 0.004, 0.18]); });
      }
      mount.tall = y;
      const c = side / Math.SQRT2; for (const [a, b] of [[[0, c], [c, 0]], [[-c, 0], [0, c]]]) mount.walls.push({ path: [a, b] as Array<[number, number]>, low: y - thick + 0.03, top: y - 0.045, open: true });
    }
    if (l.kind === "azure") {
      // Two leaning towers meeting at the top, with the long low wing between them.
      const u = l.w / 88, h = 2.06, x = (v: number) => (v - 48) * u;
      kit.put(rbox(l.w + 0.4, 1.35, 0.028, 0.2, 0.01), "#fff3df", 0, 0.002, 0.02, 0, 1, KIND.ground);
      leaning(kit, x(4), x(32), x(33), x(59), h, 0.66, "#1766b4", "#0f5ba8", -0.02);
      leaning(kit, x(64), x(92), x(37.5), x(66), h + 0.05, 0.62, "#45b4ee", "#2f9be0", -0.04);
      leaning(kit, x(54), x(82), x(27), x(71), h * 0.35, 0.78, "#0f74cc", "#0b67bd", 0.03);
      kit.put(rbox((66 - 33) * u, 0.68, 0.05, 0.03, 0.014), "#3aa5e8", x(49.5), h + 0.03, -0.03, 0, 1, KIND.lamp, 0.2);
      kit.put(disc(0.17, 0.02, 28, 0.006), "#e6f5ff", x(50), h + 0.08, -0.03);
      kit.put(rbox(0.4, 0.2, 0.024, 0.03, 0.008), "#fffaf0", x(68), STOREY, 0.49); kit.put(panel(), "#ffe2ae", x(68), 0.1, 0.432, 0, [0.24, 0.14, 1], KIND.lamp, 0.2);
      for (let n = 0; n < 7; n++) folk((r() - 0.5) * 1.9, 0.52 + r() * 0.12);
      Object.assign(mount, { roof: [x(50), h + 0.08, -0.26, 0.84], tall: h });
    }
    if (l.kind === "bars") {
      const tones: Array<[number, number, number, number, string, string, string]> = [[0.42, -0.24, 1.62, 0.84, "#d9a31f", "#c58d10", "#e8b437"], [0, 0.06, 1.1, 0.78, "#eebc36", "#dda422", "#f6cb4c"], [-0.42, 0.34, 0.62, 0.7, "#f8dc80", "#eec958", "#fbe79c"]];
      kit.put(rbox(1.75, 1.75, 0.028, 0.2, 0.01), "#fff3df", 0, 0.002, 0.02, 0, 1, KIND.ground);
      for (const [x, z, h, d, g, fin, roof] of tones) kit.at(x, 0.028, z, 0, () => { glazed(kit, 0.6, d, h, g, fin, r()); kit.put(rbox(0.66, d + 0.06, 0.055, 0.05, 0.016), roof, 0, h - 0.02, 0); kit.put(rbox(0.665, d + 0.065, 0.02, 0.05, 0.006), roof, 0, h - 0.035, 0, 0, 1, KIND.lamp, 0.2); kit.put(rbox(0.2, 0.14, 0.06, 0.02, 0.01), "#fff7ea", -0.08, h + 0.03, -d * 0.18); for (let n = 0; n < 3; n++) kit.put(ball(1), "#8aa556", 0.15, h + 0.05, -0.12 + n * 0.12, 0, 0.034, KIND.leaf, r()); });
      for (let n = 0; n < 5; n++) folk((r() - 0.5) * 1.4, 0.79 + r() * 0.06);
      mount.tall = 1.6;
    }
    if (l.kind === "factory") {
      const dark = "#0d5fa8", blue = "#1277c9";
      kit.put(rbox(2.3, 1.45, 0.028, 0.16, 0.01), "#fff3df", 0, 0.002, 0.05, 0, 1, KIND.ground);
      kit.at(0.26, 0.028, 0, 0, () => {
        kit.put(rbox(1.56, 1.0, 0.56, 0.03, 0.014), blue);
        for (let n = 0; n < 3; n++) { const w = 0.52, saw = new T.Shape([new T.Vector2(0, 0), new T.Vector2(w, 0), new T.Vector2(w, 0.44)]); kit.at(-0.78 + n * w, 0.55, 0.49, 0, () => { kit.add(new T.ExtrudeGeometry(saw, { depth: 0.98, bevelEnabled: false }).translate(0, 0, -0.98), n % 2 ? blue : dark); }); kit.at(-0.78 + n * w + w / 2, 0.55 + 0.22, 0, 0, () => { kit.matrix.multiply(new T.Matrix4().makeRotationZ(Math.atan2(0.44, w))); for (const q of [-0.3, 0, 0.3]) kit.put(box(), "#bfe0f2", 0, 0.002, q, 0, [0.42, 0.012, 0.2], KIND.window, 0.2); }); }
        for (const x of [-0.5, 0, 0.5]) { kit.put(rbox(0.28, 0.03, 0.27, 0.02, 0.008), "#ffffff", x, 0.05, 0.495); kit.put(panel(), "#fff3d6", x, 0.185, 0.514, 0, [0.21, 0.2, 1], KIND.window, 0.1); }
        for (let n = 0; n < 4; n++) kit.at(0.78, 0, 0.33 - n * 0.22, R, () => kit.put(panel(), "#dbeaf3", 0, 0.13, 0.003, 0, [0.15, 0.2, 1], KIND.window, 0.3));
      });
      kit.at(-0.8, 0.028, -0.06, 0, () => {
        kit.put(turn([[0, 0], [0.31, 0], [0.31, 1.32], [0.34, 1.34], [0.34, 1.5], [0.31, 1.53], [0.26, 1.53], [0.25, 1.4], [0, 1.4]], 40), dark);
        kit.put(turn([[0.312, 0], [0.345, 0], [0.345, 0.17], [0.312, 0.17]], 40), "#f3fbff", 0, 1.34, 0); kit.put(disc(0.26, 0.02, 32, 0.004), "#50d6f2", 0, 1.44, 0, 0, 1, KIND.lamp, 0.2);
        for (let y = 0.2; y < 1.25; y += STOREY) for (let a = -4; a <= 4; a++) kit.at(0, y, 0, a * 0.33, () => kit.put(panel(), "#9cc4e4", 0, 0, 0.313, 0, [0.06, 0.09, 1], KIND.window, r()));
      });
      for (let n = 0; n < 3; n++) kit.at(0.95 - n * 0.36, 0.03, 0.66, 0, () => { kit.put(rbox(0.24, 0.1, 0.1, 0.012, 0.008), pick(["#e58a3c", "#fff3dd", "#8fa65c"]), 0, 0.03, 0); kit.put(rbox(0.07, 0.09, 0.08, 0.015, 0.01), "#fff7ea", 0.16, 0.02, 0); });
      Object.assign(mount, { walls: [{ path: [[-0.48, 0.5], [1.0, 0.5]], low: 0.375, top: 0.575, open: true }], tall: 1.1 });
    }
    if (l.kind === "whale") {
      // The whale is moored in the harbour with its containers stacked on the quay behind.
      kit.at(0, -0.21, 0, 0, () => {
        plate(m.wings[0].slab, "#1b6fb8", 0, 0.12);
        const top = wing({ ...m.wings[0], floors: 2 }, 0.1); skin(m.wings[0], -0.09, top - 0.21 - 0.085); mount.tall = 0.6;
        roofwork(m.wings[0].room, top, 6);
        const at = (px: number, py: number) => [((px - 200) / 400) * l.w, ((py - 200) / 400) * l.w * STRETCH + 0.02] as const;
        const [ex, ez] = at(95, 236); kit.put(disc(0.075, 0.02, 20, 0.006), "#ffffff", ex, top, ez); kit.put(disc(0.036, 0.012, 16, 0.004), NAVY, ex + 0.01, top + 0.018, ez + 0.01);
        const [qx, qz] = at(150, 128); kit.put(rbox(1.42, 0.98, 0.3, 0.05, 0.016), "#f3e2c4", qx, 0, qz);
        for (const [px, row] of [[52, 0], [101, 0], [150, 0], [198, 0], [247, 0], [101, 1], [150, 1], [198, 1], [198, 2]]) {
          const [x, z] = at(px, 168 - row * 47), w = 0.255, d = 0.265, h = 0.3 + row * 0.2;
          kit.at(x, 0.3, z, 0, () => { kit.put(rbox(w, d, h, 0.012, 0.01), "#2496ed"); for (let n = 0; n < 5; n++) kit.put(box(), "#1c7fce", -w / 2 + 0.035 + n * 0.046, 0.03, d / 2, 0, [0.014, h - 0.06, 0.012]); kit.put(rbox(w - 0.05, d - 0.05, 0.012, 0.01, 0.004), "#6fc0f8", 0, h - 0.002, 0); kit.put(panel(), "#cfe6f5", 0, h - 0.075, d / 2 + 0.009, 0, [w - 0.1, 0.055, 1], KIND.window, r() * 0.44); });
        }
      });
    }
  });
  lights.push({ x: l.x, y: 0.5, z: l.z, r: l.w * 0.72, power: 0.32, color: l.color });
  return mount;
}
/** Trees round the lawns, wherever `plant` finds the spot free. */
export function garden(l: Landmark, m: Mark, plant: (x: number, z: number, size: number) => void) {
  if (l.site !== "lawn") return;
  const s = l.w / m.w, sy = s * STRETCH, off = (m.h / 2) * sy, r = seeded(m.index * 53 + 9), a = l.turn ?? 0;
  for (let n = 0; n < 30; n++) {
    const q = r() * 6.283, x = Math.cos(q) * l.w * 0.62, z = Math.sin(q) * off * 1.32, g = m.gap(x / s, (off - z) / sy) * s, size = 0.62 + r() * 0.4;
    if (g > 0.17 && g < 0.42 && !(z > off * 0.7 && Math.abs(x) < 0.5)) plant(l.x + Math.cos(a) * x + Math.sin(a) * z, l.z - Math.sin(a) * x + Math.cos(a) * z, size);
  }
}
