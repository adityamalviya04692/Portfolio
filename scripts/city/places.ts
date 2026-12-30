// The one-off places that make it a city: each is built round its own centre, facing +z.
import * as T from "three";
import { ball, band, box, cone, disc, gable, hoop, Kit, KIND, panel, rbox, ring, seeded, turn } from "./kit";
import { blossom, car, person } from "./props";
import { glazed, type Light } from "./logos";
import { GRASS } from "./ground";

const R = Math.PI / 2, CREAM = "#fbf1df", WHITE = "#fff9ee", PATH = "#fbf0da", NAVY = "#2a3f66", HONEY = "#e9ab49", TERRA = "#d2794a", SAGE = "#93a86b", GLASS = "#7189a6", WATER = "#7fc0cd", BLUE = "#4d7fb0";
export const FOLK = ["#e0803c", "#2f4a7c", "#8fa65c", "#d65a45", "#f0b64f", "#5f93b0", "#c98a9b"], CARS = ["#e0803c", "#fff3dd", "#4d6fa3", "#8fa65c", "#d65a45", "#f0b64f", "#6d7a8c"];

export function tools(kit: Kit, r: () => number) {
  const pick = <V,>(v: V[]) => v[Math.floor(r() * v.length) % v.length];
  const sees = (side: number) => { const e = kit.matrix.elements; return e[2] * Math.sin(side) + e[10] * Math.cos(side) > 0.04; };
  const t = {
    pick, sees,
    tree: (x: number, z: number, s = 1, y = 0, kind = -1) => kit.at(x, y, z, 0, () => { const q = r(); blossom(kit, kind >= 0 ? kind : q < 0.14 ? 1 : q < 0.27 ? 3 : q < 0.34 ? 5 : q < 0.44 ? 6 : q > 0.94 ? 2 : 0, s * 1.15, r()); }),
    bush: (x: number, z: number, s = 1, y = 0, c = "#8aa556") => kit.put(ball(1), c, x, y + 0.025 * s, z, x * 9, [0.055 * s, 0.048 * s, 0.055 * s], KIND.leaf, r()),
    folk: (x: number, z: number, y = 0.012) => kit.at(x, y, z, r() * 6, () => person(kit, pick(FOLK), pick(["#f0c49b", "#c98d62", "#8f5f3f"]), pick(["#3a2a22", "#6b4530", "#d9a25a"])), 1.12),
    parasol: (x: number, z: number, y = 0, c = pick([TERRA, HONEY, WHITE, SAGE])) => { kit.put(cone(0.006, 0.006, 0.17, 5), CREAM, x, y, z); kit.put(turn([[0, 0], [0.1, 0], [0.05, 0.03], [0, 0.05]], 8), c, x, y + 0.14, z); kit.put(disc(0.035, 0.05, 10, 0.006), WHITE, x, y, z); },
    bench: (x: number, z: number, a = 0) => kit.at(x, 0.01, z, a, () => { kit.put(box(), "#b98a5a", 0, 0.035, 0, 0, [0.15, 0.012, 0.045]); kit.put(box(), "#b98a5a", 0, 0.045, -0.022, 0, [0.15, 0.035, 0.008]); }),
    car: (x: number, z: number, a = 0, c = pick(CARS)) => kit.at(x, 0.01, z, a, () => car(kit, c)),
    base: (w: number, d: number, c = PATH, q = 0.12) => kit.put(rbox(w, d, 0.022, q, 0.008), c, 0, 0, 0, 0, 1, KIND.ground),
    /** Framed windows on every wall that can be seen. */
    windows: (w: number, d: number, h: number, y0 = 0.02, shop = false, storey = 0.2) => {
      const pane = panel();
      for (const [side, len, off] of [[0, w, d / 2], [R, d, w / 2], [-R, d, w / 2], [2 * R, w, d / 2]] as const) {
        if (!sees(side)) continue;
        const cols = Math.max(1, Math.floor((len - 0.06) / 0.165)), step = (len - 0.06) / cols;
        kit.at(0, 0, 0, side, () => {
          for (let c = 0; c < cols; c++) {
            const x = -len / 2 + 0.03 + step * (c + 0.5);
            if (shop) { kit.put(pane, WHITE, x, 0.105, off + 0.002, 0, [step * 0.9, 0.14, 1]); kit.put(pane, "#8fb0c4", x, 0.105, off + 0.004, 0, [step * 0.78, 0.115, 1], KIND.window, 0.05 + r() * 0.35); }
            for (let f = shop ? 1 : 0; ; f++) {
              const y = y0 + storey * (f + 0.52); if (y > h - 0.07) break;
              kit.put(pane, WHITE, x, y, off + 0.002, 0, [0.092, 0.124, 1]); kit.put(pane, GLASS, x, y, off + 0.004, 0, [0.068, 0.1, 1], KIND.window, r());
              kit.put(box(), WHITE, x, y - 0.074, off + 0.007, 0, [0.104, 0.013, 0.02]);
            }
          }
        });
      }
    },
  };
  return t;
}
export type Tools = ReturnType<typeof tools>;

/** Nose along +x. */
export function airliner(kit: Kit, c: string) {
    kit.at(0, 0.1, 0, 0, () => { kit.matrix.multiply(new T.Matrix4().makeRotationZ(-R)); kit.put(turn([[0, 0], [0.03, 0.02], [0.062, 0.12], [0.066, 0.2], [0.066, 0.72], [0.045, 0.85], [0.015, 0.97], [0, 0.98]], 16), WHITE, 0, -0.5, 0); });
    const wing = new T.Shape([new T.Vector2(0.08, 0), new T.Vector2(-0.1, 0), new T.Vector2(-0.24, 0.46), new T.Vector2(-0.16, 0.46)]), tail = new T.Shape([new T.Vector2(-0.36, 0), new T.Vector2(-0.48, 0), new T.Vector2(-0.53, 0.18), new T.Vector2(-0.47, 0.18)]);
    for (const s of [1, -1]) { kit.at(0, 0.09, 0, 0, () => kit.add(new T.ExtrudeGeometry(wing, { depth: 0.014, bevelEnabled: false }).rotateX(R * s), WHITE)); kit.at(0, 0.12, 0, 0, () => kit.add(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-0.38, 0), new T.Vector2(-0.46, 0), new T.Vector2(-0.5, 0.16), new T.Vector2(-0.46, 0.16)]), { depth: 0.01, bevelEnabled: false }).rotateX(R * s), WHITE)); }
    kit.at(0, 0.12, 0, 0, () => kit.add(new T.ExtrudeGeometry(tail, { depth: 0.014, bevelEnabled: false }), c)); kit.put(box(), c, -0.05, 0.075, 0, 0, [0.6, 0.016, 0.134]);
  }

export function places(kit: Kit, lights: Light[]): Record<string, (x: number, z: number, turn: number) => void> {
  const r = seeded(4242), { pick, tree, bush, folk, parasol, bench, car: parked, base, windows } = tools(kit, r);
  const glow = (x: number, y: number, z: number, q: number, power: number, color = "#ffd9a0") => { const p = new T.Vector3(x, y, z).applyMatrix4(kit.matrix); lights.push({ x: p.x, y: p.y, z: p.z, r: q, power, color }); };
  const around = (n: number, a: number, b: number, make: (x: number, z: number) => void) => { for (let i = 0; i < n; i++) { const t = (i / n) * 6.283 + r() * 0.3, q = a + r() * (b - a); make(Math.cos(t) * q, Math.sin(t) * q); } };
  const make: Record<string, () => void> = {
    stadium: () => {
      kit.put(disc(1.2, 0.02, 64, 0.006), PATH, 0, 0, 0, 0, 1, KIND.ground);
      kit.at(0, 0.012, 0, 0, () => {
        kit.put(turn([[0.5, 0], [1.0, 0], [1.06, 0.4], [1.05, 0.46], [0.98, 0.46], [0.62, 0.08], [0.5, 0.05]], 72), "#fff3df");
        for (let q = 0; q < 6; q++) kit.put(band(0.65 + q * 0.06, 0.021), [BLUE, WHITE, TERRA, WHITE, HONEY, BLUE][q], 0, 0.105 + q * 0.063, 0);
        kit.put(turn([[0.9, 0], [1.09, -0.015], [1.1, 0], [0.92, 0.03], [0.9, 0]], 72), "#f7f2e6", 0, 0.56, 0);
        for (let a = 0; a < 24; a++) kit.at(0, 0, 0, (a / 24) * 6.283, () => { kit.put(rbox(0.045, 0.05, 0.56, 0.012, 0.01), "#f3dfbf", 0, 0, 1.055); kit.put(panel(), GLASS, 0.135, 0.17, 1.03, 0.13, [0.14, 0.18, 1], KIND.window, 0.2); });
        kit.put(ring(0, 0.6), "#86ad58", 0, 0.055, 0, 0, 1, KIND.ground);
        for (let n = -3; n <= 3; n++) kit.put(box(), "#93b964", n * 0.16, 0.0535, 0, 0, [0.08, 0.003, Math.sqrt(0.33 - (n * 0.16) ** 2) * 2], KIND.ground);
        kit.put(ring(0.13, 0.142, 32), "#fffaf0", 0, 0.059, 0, 0, 1, KIND.ground); kit.put(box(), "#fffaf0", 0, 0.056, 0, 0, [0.012, 0.003, 0.7], KIND.ground);
        for (const s of [-1, 1]) { kit.put(box(), "#fffaf0", s * 0.43, 0.056, 0, 0, [0.012, 0.003, 0.7], KIND.ground); kit.put(box(), "#fffaf0", s * 0.33, 0.056, 0, 0, [0.01, 0.003, 0.3], KIND.ground); kit.put(box(), "#ffffff", s * 0.44, 0.056, 0, 0, [0.012, 0.05, 0.1]); }
        for (const s of [-1, 1]) kit.put(box(), "#fffaf0", 0, 0.056, s * 0.35, 0, [0.87, 0.003, 0.012], KIND.ground);
        for (let n = 0; n < 520; n++) { const a = r() * 6.283, q = 0.65 + Math.floor(r() * 5.4) * 0.06; kit.put(ball(0), pick([...FOLK, WHITE]), Math.cos(a) * q, 0.14 + ((q - 0.65) / 0.06) * 0.063, Math.sin(a) * q, 0, 0.019); }
        for (let n = 0; n < 14; n++) kit.at((r() - 0.5) * 0.7, 0.055, (r() - 0.5) * 0.5, 0, () => person(kit, n % 2 ? TERRA : "#2f4a7c", "#c98d62", "#3a2a22", WHITE), 0.6);
        for (const a of [0.78, 2.35, 3.93, 5.5]) kit.at(Math.cos(a) * 1.06, 0.5, Math.sin(a) * 1.06, Math.atan2(-Math.cos(a), -Math.sin(a)), () => { kit.put(cone(0.014, 0.01, 0.22, 6), CREAM); kit.put(rbox(0.2, 0.03, 0.1, 0.01, 0.006), CREAM, 0, 0.2, 0); for (let c = 0; c < 6; c++) kit.put(ball(1), "#fff3cf", -0.06 + (c % 3) * 0.06, 0.23 + (c > 2 ? 0.045 : 0), 0.02, 0, 0.017, KIND.lamp); });
      });
      around(12, 1.13, 1.18, (x, z) => folk(x, z)); glow(0, 0.75, 0, 1.4, 1.3, "#fff4d8");
    },
    elephant: () => {
      kit.put(turn([[0.26, 0], [0.27, 0.075], [0.23, 0.075], [0.22, 0.03], [0, 0.03]], 40), CREAM, 0, 0.02, 0); kit.put(ring(0, 0.23), WATER, 0, 0.075, 0, 0, 1, KIND.water);
      kit.at(0, 0.05, 0, 0, () => {
        const c = "#dd9450", dark = "#c97f3f"; kit.put(disc(0.2, 0.05, 28), CREAM);
        for (const [a, b] of [[-0.09, -0.06], [-0.09, 0.06], [0.07, -0.06], [0.07, 0.06]]) kit.put(cone(0.045, 0.04, 0.16, 10), c, a, 0.05, b);
        kit.put(ball(3), c, -0.01, 0.27, 0, 0, [0.18, 0.135, 0.13]); kit.put(ball(3), c, 0.17, 0.33, 0, 0, [0.105, 0.105, 0.1]);
        for (const s of [-1, 1]) { kit.put(ball(2), dark, 0.14, 0.33, s * 0.12, s * 0.4, [0.075, 0.1, 0.022]); kit.put(ball(1), "#33261e", 0.245, 0.36, s * 0.055, 0, 0.011); kit.put(cone(0.014, 0.004, 0.09, 8), WHITE, 0.23, 0.25, s * 0.045); }
        for (let n = 0; n < 24; n++) { const a = -1.9 + (n / 23) * 3.3; kit.put(ball(1), c, 0.31 + Math.cos(a) * 0.075, 0.3 + Math.sin(a) * 0.09, 0, 0, 0.038 - n * 0.0008); }
      }, 0.85);
      glow(0, 0.5, 0, 1.1, 0.8);
    },
    library: () => {
      base(1.35, 1.2);
      const books: Array<[string, number, number, number, number]> = [["#6f8f52", 1.12, 0.84, 0.25, 0.05], [HONEY, 1.0, 0.8, 0.2, -0.12], ["#2f4a7c", 1.04, 0.74, 0.24, 0.1], [TERRA, 0.84, 0.68, 0.18, -0.08]]; let y = 0.02;
      for (const [c, w, d, h, a] of books) { kit.at(0, y, -0.08, a, () => { kit.put(rbox(w, d, 0.04, 0.04, 0.014), c); kit.put(rbox(w, d, 0.04, 0.04, 0.014), c, 0, h - 0.04, 0); kit.put(rbox(0.05, d, h, 0.024, 0.012), c, -w / 2 + 0.025, 0, 0); kit.put(rbox(w - 0.08, d - 0.07, h - 0.05, 0.02, 0.008), "#fff6e2", 0.01, 0.025, 0); for (let n = 0; n < 7; n++) kit.put(panel(), GLASS, -w / 2 + 0.15 + n * ((w - 0.24) / 6.3), h / 2, d / 2 - 0.031, 0, [0.075, h * 0.42, 1], KIND.window, n * 0.12); }); y += h; }
      kit.at(0.05, y, -0.05, 0.4, () => { kit.put(rbox(0.4, 0.28, 0.026, 0.02, 0.01), CREAM); kit.put(rbox(0.36, 0.24, 0.012, 0.02, 0.004), WHITE, 0, 0.024, 0); });
      for (let n = 0; n < 5; n++) folk(-0.5 + n * 0.22, 0.45 + r() * 0.1); tree(0.62, 0.42, 0.8); tree(-0.62, 0.4, 0.75);
    },
    mug: () => {
      kit.put(disc(0.66, 0.02, 48, 0.006), PATH, 0, 0, 0, 0, 1, KIND.ground);
      kit.at(-0.05, 0.01, -0.15, 0, () => {
        kit.put(turn([[0, 0], [0.31, 0], [0.35, 0.04], [0.37, 0.62], [0.358, 0.64], [0.338, 0.63], [0.33, 0.56], [0, 0.56]], 48), WHITE); kit.put(ring(0, 0.332), "#8a5a3b", 0, 0.572, 0); kit.put(ring(0, 0.15), "#d9ac7c", 0.05, 0.575, 0.03);
        kit.put(turn([[0.354, 0], [0.364, 0], [0.369, 0.1], [0.36, 0.1]], 48), TERRA, 0, 0.42, 0); kit.put(hoop(0.16, 0.04), WHITE, 0.42, 0.33, 0);
        for (let a = -3; a <= 3; a++) kit.at(0, 0.17, 0, a * 0.36, () => { kit.put(panel(), "#fffdf6", 0, 0, 0.362, 0, [0.13, 0.2, 1]); kit.put(panel(), GLASS, 0, 0, 0.365, 0, [0.1, 0.17, 1], KIND.window, 0.1); });
      });
      for (const [a, b] of [[-0.42, 0.3], [-0.14, 0.42], [0.16, 0.44], [0.42, 0.28]]) { parasol(a, b); folk(a + 0.07, b + 0.05); folk(a - 0.07, b + 0.02); } glow(0, 0.3, 0.4, 0.9, 0.7);
    },
    fair: () => {
      kit.put(disc(0.8, 0.015, 48, 0.005), GRASS, 0, 0, 0, 0, 1, KIND.ground);
      for (const e of [-0.09, 0.09]) for (const s of [-1, 1]) kit.at(-0.16 + s * 0.3, 0.01, -0.22 + e, 0, () => { kit.matrix.multiply(new T.Matrix4().makeRotationZ(s * 0.36)); kit.put(cone(0.026, 0.018, 0.86, 8), CREAM); });
      kit.put(rbox(0.7, 0.3, 0.05, 0.04, 0.012), CREAM, -0.16, 0, -0.22);
      kit.at(0.46, 0.01, 0.24, 0, () => { kit.put(disc(0.25, 0.04, 28), CREAM); for (let a = 0; a < 8; a++) { kit.put(cone(0.009, 0.009, 0.22, 5), HONEY, Math.cos(a * 0.785) * 0.2, 0.03, Math.sin(a * 0.785) * 0.2); kit.put(ball(1), pick([TERRA, BLUE, HONEY, WHITE]), Math.cos(a * 0.785 + 0.39) * 0.17, 0.11, Math.sin(a * 0.785 + 0.39) * 0.17, 0, [0.034, 0.042, 0.034]); } kit.put(turn([[0, 0], [0.28, 0], [0.28, 0.02], [0.09, 0.11], [0, 0.17]], 16), TERRA, 0, 0.25, 0); kit.put(ball(1), HONEY, 0, 0.43, 0, 0, 0.026); });
      for (const [a, b, c] of [[-0.55, 0.36, HONEY], [-0.25, 0.48, BLUE], [0.08, 0.5, TERRA]] as const) kit.at(a, 0.01, b, 0, () => { kit.put(rbox(0.2, 0.16, 0.13, 0.02, 0.01), WHITE); kit.put(cone(0.16, 0.01, 0.11, 4), c, 0, 0.13, 0, Math.PI / 4); });
      for (let n = 0; n < 12; n++) folk((r() - 0.5) * 1.2, 0.1 + r() * 0.55); glow(0, 0.6, 0.2, 1.2, 1, "#ffb870");
    },
    square: () => {
      kit.put(disc(0.86, 0.02, 56, 0.006), "#fff6e6", 0, 0, 0, 0, 1, KIND.ground); for (const q of [0.4, 0.62, 0.8]) kit.put(ring(q, q + 0.02), "#e8cfa6", 0, 0.0215, 0, 0, 1, KIND.ground);
      kit.at(-0.28, 0.02, -0.34, 0, () => {
        kit.put(rbox(0.4, 0.4, 0.1, 0.04), CREAM); kit.put(rbox(0.28, 0.28, 1.12, 0.03), "#fbead0", 0, 0.08, 0); windows(0.28, 0.28, 0.9, 0.1); kit.put(rbox(0.36, 0.36, 0.045, 0.04), WHITE, 0, 1.18, 0); kit.put(turn([[0, 0], [0.26, 0], [0.04, 0.3], [0, 0.34]], 4), TERRA, 0, 1.22, 0, Math.PI / 4);
        for (const a of [0, R, -R]) kit.at(0, 1.05, 0, a, () => { kit.at(0, 0, 0.142, 0, () => kit.put(disc(0.105, 0.01, 28, 0.004), "#fffdf6", 0, 0, 0, 0, 1, KIND.lamp, 0.2), 1, R); kit.put(box(), NAVY, 0, 0, 0.155, 0, [0.012, 0.072, 0.006]); kit.put(box(), NAVY, 0.022, -0.005, 0.155, 0, [0.048, 0.012, 0.006]); });
      });
      kit.put(turn([[0.24, 0], [0.25, 0.06], [0.21, 0.06], [0.2, 0.03], [0, 0.03]], 36), CREAM, 0.34, 0.02, 0.18); kit.put(ring(0, 0.21), WATER, 0.34, 0.066, 0.18, 0, 1, KIND.water); kit.put(cone(0.03, 0.02, 0.16, 12), CREAM, 0.34, 0.03, 0.18); kit.put(disc(0.08, 0.02, 20, 0.006), CREAM, 0.34, 0.18, 0.18);
      around(18, 0.35, 0.78, (x, z) => { if (Math.hypot(x - 0.34, z - 0.18) > 0.3 && Math.hypot(x + 0.28, z + 0.34) > 0.3) folk(x, z, 0.02); }); around(7, 0.8, 0.82, (x, z) => tree(x, z, 0.7)); bench(-0.1, 0.62); bench(-0.5, 0.4, 0.6); glow(0, 0.5, 0.2, 1.2, 0.8);
    },
    glasshouse: () => {
      kit.put(disc(0.92, 0.012, 48, 0.004), GRASS, 0, 0, 0, 0, 1, KIND.ground);
      const vault = (q: number, len: number) => new T.ExtrudeGeometry(new T.Shape().absarc(0, 0, q, 0, Math.PI, false), { depth: len, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -len / 2);
      kit.at(0, 0.01, -0.12, R, () => { kit.put(rbox(0.78, 1.22, 0.1, 0.05, 0.014), CREAM); kit.put(vault(0.34, 1.12), "#d5e9dc", 0, 0.1, 0, 0, 1, KIND.window + 0.4, 0.15); for (let n = 0; n < 8; n++) kit.put(hoop(0.345, 0.011, Math.PI, 24), "#fffaf0", 0, 0.1, -0.56 + n * 0.16); for (let a = 1; a < 6; a++) kit.put(box(), "#fffaf0", Math.cos(a * 0.523) * 0.345, 0.095 + Math.sin(a * 0.523) * 0.345, 0, 0, [0.012, 0.012, 1.12]); kit.put(ball(3), "#d5e9dc", 0, 0.32, 0, 0, [0.32, 0.29, 0.32], KIND.window + 0.4, 0.1); kit.put(ball(1), HONEY, 0, 0.62, 0, 0, 0.03); });
      for (let n = 0; n < 24; n++) bush(-0.6 + (n % 8) * 0.17, 0.42 + Math.floor(n / 8) * 0.12, 0.75, 0.01, pick(["#e58a3c", "#f0c05a", "#d9705a", "#c98aa5", "#8aa556"])); around(9, 0.8, 0.9, (x, z) => tree(x, z, 0.8 + r() * 0.3)); for (let n = 0; n < 4; n++) folk((r() - 0.5) * 1.1, 0.34);
    },
    wind: () => { for (let a = 0; a < 5; a++) for (let b = 0; b < 2; b++) kit.at(-0.7 + a * 0.36, 0.05, 0.1 + b * 0.32, 0, () => kit.put(rbox(0.31, 0.22, 0.014, 0.01, 0.005), "#34558c"), 1, 0.45); for (const [a, b, h] of [[-0.75, -0.35, 1.25], [0.1, -0.15, 1.35], [0.85, -0.4, 1.15]]) kit.put(cone(0.035, 0.018, h, 12), "#fffaf0", a, 0, b); around(8, 0.9, 1.1, (x, z) => tree(x, z, 0.9)); },
    airport: () => {
      kit.put(rbox(6.0, 0.62, 0.016, 0.06, 0.005), "#b7aa97", 0, 0, 0.38, 0, 1, KIND.ground); for (let n = 0; n < 15; n++) kit.put(box(), "#fffaf0", -2.55 + n * 0.36, 0.0165, 0.38, 0, [0.18, 0.003, 0.025], KIND.ground);
      for (const e of [-1, 1]) for (let n = 0; n < 6; n++) kit.put(box(), "#fffaf0", e * 2.82, 0.0165, 0.16 + n * 0.088, 0, [0.2, 0.003, 0.045], KIND.ground);
      for (let n = 0; n < 16; n++) for (const s of [0.04, 0.72]) kit.put(ball(1), "#ffe9b0", -2.9 + n * 0.387, 0.02, s, 0, 0.015, KIND.lamp);
      kit.put(rbox(3.6, 0.75, 0.014, 0.08, 0.005), "#d9cbb2", 0.2, 0, -0.34, 0, 1, KIND.ground);
      kit.at(0.2, 0.012, -0.78, 0, () => { glazed(kit, 1.9, 0.42, 0.3, "#8fb0cb", CREAM, 0.2, 0.15); const s = new T.Shape().moveTo(-0.32, 0).quadraticCurveTo(0, 0.2, 0.32, 0).lineTo(0.32, 0.03).quadraticCurveTo(0, 0.23, -0.32, 0.03); kit.at(0, 0.3, 0, R, () => kit.add(new T.ExtrudeGeometry(s, { depth: 2.05, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -1.025), WHITE)); });
      kit.at(-1.25, 0.012, -0.72, 0, () => { kit.put(cone(0.09, 0.075, 0.72, 16), WHITE); kit.put(turn([[0, 0], [0.08, 0], [0.16, 0.07], [0.17, 0.16], [0, 0.16]], 20), GLASS, 0, 0.7, 0, 0, 1, KIND.window, 0.1); kit.put(disc(0.18, 0.03, 20, 0.008), TERRA, 0, 0.86, 0); kit.put(cone(0.008, 0.004, 0.2, 5), WHITE, 0, 0.88, 0); });
      kit.at(-0.5, 0.012, -0.2, 1.35, () => airliner(kit, TERRA), 0.72); kit.at(0.35, 0.012, -0.22, 1.7, () => airliner(kit, BLUE), 0.72); kit.at(1.2, 0.012, -0.2, 1.5, () => airliner(kit, HONEY), 0.72);
      for (let n = 0; n < 7; n++) parked(1.75 + (n % 4) * 0.2, -0.85 + Math.floor(n / 4) * 0.3, R); glow(0.2, 0.5, -0.3, 1.5, 0.6);
    },
    port: () => {
      base(1.6, 1.3, "#eadabd"); for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) { const n = 1 + Math.floor(r() * 2.6); for (let h = 0; h < n; h++) kit.put(rbox(0.32, 0.14, 0.14, 0.012, 0.008), pick(["#e58a3c", "#3f79b5", "#8fa65c", "#d65a45", "#f0b64f", "#fff3dd"]), -0.5 + a * 0.36, 0.02 + h * 0.142, -0.3 + b * 0.2); }
      kit.at(0.45, 0.02, -0.25, 0, () => { for (const e of [-0.16, 0.16]) for (const f of [-0.15, 0.15]) kit.put(box(), HONEY, e, 0, f, 0, [0.03, 0.72, 0.03]); kit.put(rbox(0.07, 1.1, 0.055, 0.015, 0.01), HONEY, 0, 0.72, -0.2); kit.put(rbox(0.13, 0.13, 0.1, 0.02, 0.01), WHITE, 0, 0.62, 0.05); kit.put(box(), NAVY, 0, 0.42, -0.55, 0, [0.007, 0.32, 0.007]); kit.put(rbox(0.12, 0.26, 0.1, 0.01, 0.006), "#d65a45", 0, 0.34, -0.55); });
      parked(0.4, 0.35, 0.2, HONEY); folk(0.2, 0.5); folk(0.62, 0.42);
    },
    hospital: () => {
      base(1.35, 1.2); for (const x of [-0.42, 0.42]) kit.at(x, 0.02, -0.1, 0, () => { kit.put(rbox(0.36, 0.86, 0.72, 0.03, 0.014), "#fffdf8"); windows(0.36, 0.86, 0.72); kit.put(rbox(0.39, 0.89, 0.04, 0.03, 0.012), "#e8eef0", 0, 0.71, 0); });
      kit.at(0, 0.02, -0.15, 0, () => { kit.put(rbox(0.56, 0.42, 0.92, 0.03, 0.014), "#fffdf8"); windows(0.5, 0.42, 0.62); kit.put(rbox(0.58, 0.45, 0.04, 0.03, 0.012), "#e8eef0", 0, 0.91, 0); for (const [w, h] of [[0.07, 0.2], [0.2, 0.07]]) kit.put(box(), "#e0483c", 0, 0.77 - h / 2, 0.217, 0, [w, h, 0.014], KIND.lamp, 0.2); kit.put(disc(0.17, 0.014, 28, 0.004), "#d9705a", 0, 0.95, 0); kit.put(box(), WHITE, -0.05, 0.963, 0, 0, [0.022, 0.004, 0.16]); kit.put(box(), WHITE, 0.05, 0.963, 0, 0, [0.022, 0.004, 0.16]); kit.put(box(), WHITE, 0, 0.963, 0, 0, [0.09, 0.004, 0.022]); });
      kit.at(-0.1, 0.02, 0.45, 0, () => { car(kit, WHITE, true); kit.put(box(), "#e0483c", 0, 0.1, 0.078, 0, [0.08, 0.03, 0.004]); }, 0.75); for (let n = 0; n < 5; n++) folk((r() - 0.5) * 1.1, 0.42 + r() * 0.12); tree(0.6, 0.48, 0.7); glow(0, 0.4, 0.5, 1, 0.5, "#fff0dc");
    },
    school: () => {
      base(1.25, 1.15, GRASS); kit.at(-0.12, 0.02, -0.3, 0, () => { kit.put(rbox(0.9, 0.34, 0.42, 0.02, 0.012), "#f3cfa4"); windows(0.9, 0.34, 0.42); kit.put(gable(0.96, 0.44, 0.2), TERRA, 0, 0.41, 0); kit.put(rbox(0.18, 0.2, 0.62, 0.02, 0.012), "#f3cfa4", 0, 0, 0.14); kit.put(cone(0.16, 0.01, 0.2, 4), TERRA, 0, 0.61, 0.14, Math.PI / 4); });
      kit.at(0.45, 0.02, -0.02, R, () => { kit.put(rbox(0.6, 0.3, 0.38, 0.02, 0.012), "#f3cfa4"); windows(0.6, 0.3, 0.38); kit.put(gable(0.66, 0.4, 0.17), TERRA, 0, 0.37, 0); });
      const track = (a: number, b: number, c: string, y: number) => { const s = new T.Shape().absarc(-0.17, 0, a, R, R * 3, false).absarc(0.17, 0, a, -R, R, false).closePath(); if (b) s.holes.push(new T.Path().absarc(-0.17, 0, b, R, R * 3, false).absarc(0.17, 0, b, -R, R, false).closePath()); kit.at(-0.2, y, 0.3, 0, () => kit.add(new T.ShapeGeometry(s, 20).rotateX(-R), c, KIND.ground)); };
      track(0.2, 0.12, "#d98a62", 0.023); track(0.12, 0, "#9dbb69", 0.024); for (let n = 0; n < 8; n++) folk(-0.2 + (r() - 0.5) * 0.7, 0.3 + (r() - 0.5) * 0.3, 0.024);
      kit.put(cone(0.006, 0.005, 0.5, 5), WHITE, 0.2, 0, 0.45); kit.put(box(), HONEY, 0.27, 0.42, 0.45, 0, [0.13, 0.075, 0.006]);
    },
    museum: () => {
      base(1.1, 0.95); for (let n = 0; n < 4; n++) kit.put(rbox(1.0 - n * 0.05, 0.8 - n * 0.06, 0.035, 0.015, 0.006), "#fff6e6", 0, 0.02 + n * 0.033, 0); kit.put(rbox(0.74, 0.44, 0.42, 0.01, 0.006), "#f6e3c3", 0, 0.15, -0.05);
      for (let n = 0; n < 7; n++) kit.put(cone(0.032, 0.026, 0.42, 12), WHITE, -0.36 + n * 0.12, 0.15, 0.25); for (const x of [-0.41, 0.41]) for (let n = 0; n < 4; n++) kit.put(cone(0.032, 0.026, 0.42, 12), WHITE, x, 0.15, 0.13 - n * 0.14);
      kit.put(rbox(0.94, 0.68, 0.05, 0.01, 0.006), WHITE, 0, 0.57, -0.02); kit.at(0, 0.62, -0.02, R, () => kit.put(gable(0.7, 0.96, 0.16), "#e9cfa2")); for (let n = 0; n < 5; n++) folk(-0.35 + n * 0.17, 0.43); glow(0, 0.3, 0.45, 0.9, 0.7);
    },
    "building-site": () => {
      base(1.2, 1.1, "#d9b98c", 0.04); kit.put(rbox(0.72, 0.62, 0.05, 0.02, 0.01), "#d5cab6", -0.12, 0.01, -0.1);
      for (let f = 0; f < 4; f++) { for (const x of [-0.42, -0.12, 0.18]) for (const z of [-0.36, -0.1, 0.16]) kit.put(box(), f > 2 ? "#cc6a45" : "#e6d8bd", x, 0.05 + f * 0.2, z, 0, [0.032, 0.2, 0.032]); if (f < 3) kit.put(rbox(0.7, 0.62, 0.03, 0.01, 0.006), "#efe3cc", -0.12, 0.23 + f * 0.2, -0.1); else for (const z of [-0.36, -0.1, 0.16]) kit.put(box(), "#cc6a45", -0.12, 0.83, z, 0, [0.63, 0.026, 0.026]); }
      kit.at(0.42, 0.01, -0.3, 0, () => { kit.put(rbox(0.2, 0.2, 0.06, 0.02, 0.01), "#cfc4ae"); for (const a of [-0.04, 0.04]) for (const b of [-0.04, 0.04]) kit.put(box(), HONEY, a, 0.05, b, 0, [0.014, 1.5, 0.014]); for (let y = 0.1; y < 1.5; y += 0.1) for (const b of [-0.04, 0.04]) kit.put(box(), HONEY, 0, y, b, 0, [0.09, 0.009, 0.009]); });
      for (let n = 0; n < 9; n++) kit.put(cone(0.02, 0.004, 0.06, 8), "#e8712f", -0.5 + n * 0.125, 0.02, 0.5); kit.at(0.35, 0.02, 0.28, 2.6, () => { kit.put(rbox(0.22, 0.13, 0.05, 0.03, 0.012), "#3c3d42"); kit.put(rbox(0.15, 0.12, 0.09, 0.02, 0.01), HONEY, -0.02, 0.05, 0); kit.put(box(), HONEY, 0.12, 0.1, 0, 0, [0.14, 0.03, 0.03]); kit.put(rbox(0.06, 0.08, 0.05, 0.01, 0.01), "#3c3d42", 0.2, 0.04, 0); });
      for (let n = 0; n < 5; n++) kit.at((r() - 0.5) * 0.9, 0.02, 0.32 + r() * 0.12, 0, () => { person(kit, "#ef8a2e", "#c98d62", "#f6c945"); }); glow(0, 0.4, 0.4, 0.8, 0.5);
    },
    spire: () => {
      base(0.86, 0.86); let y = 0.02; for (const [w, h] of [[0.6, 0.62], [0.48, 0.52], [0.36, 0.42], [0.24, 0.24]]) { kit.at(0, y, 0, 0, () => { glazed(kit, w, w, h, "#90b4cf", CREAM, r()); kit.put(rbox(w + 0.05, w + 0.05, 0.04, 0.02, 0.012), WHITE, 0, h - 0.03, 0); }); y += h; } kit.put(cone(0.05, 0.004, 0.42, 8), HONEY, 0, y, 0); kit.put(ball(1), "#ff6a4a", 0, y + 0.42, 0, 0, 0.018, KIND.lamp); glow(0, 0.3, 0.5, 0.8, 0.6);
    },
    "water-tower": () => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.put(cone(0.016, 0.014, 0.62, 6), WHITE, a * 0.12, 0, b * 0.12); kit.put(turn([[0, 0], [0.2, 0.05], [0.22, 0.12], [0.22, 0.32], [0.05, 0.46], [0, 0.47]], 28), "#d98a5c", 0, 0.58, 0); kit.put(band(0.222, 0.012), WHITE, 0, 0.78, 0); },
    amphitheatre: () => {
      const half = (a: number, b: number) => { const s = new T.Shape().absarc(0, 0, b, Math.PI, 2 * Math.PI, false).absarc(0, 0, a, 2 * Math.PI, Math.PI, true).closePath(); return s; };
      for (let n = 0; n < 5; n++) kit.at(0, 0, 0, 0, () => kit.add(new T.ExtrudeGeometry(half(0.2 + n * 0.06, 0.27 + n * 0.06), { depth: 0.03 + n * 0.035, bevelEnabled: false, curveSegments: 24 }).rotateX(-R), n % 2 ? "#f3dfbd" : WHITE));
      kit.put(rbox(0.5, 0.2, 0.05, 0.02, 0.01), "#c99a68", 0, 0, -0.18); kit.put(rbox(0.5, 0.03, 0.32, 0.01, 0.008), NAVY, 0, 0.05, -0.27); kit.put(panel(), "#a9dcec", 0, 0.21, -0.251, 0, [0.45, 0.26, 1], KIND.lamp, 0.2);
      for (let n = 0; n < 30; n++) { const a = Math.PI * (0.06 + 0.88 * r()), k = Math.floor(r() * 5), q = 0.235 + k * 0.06; kit.at(Math.cos(a) * q, 0.03 + k * 0.035, Math.sin(a) * q, 0, () => person(kit, pick(FOLK), "#c98d62", "#3a2a22"), 0.75); } glow(0, 0.3, 0, 0.7, 0.5, "#a9dcec");
    },
    courts: () => {
      for (const [x, z, c, line] of [[-0.27, -0.24, "#6f9fc0", "#8fb562"], [0.29, -0.24, "#d98a62", "#8fb562"], [0, 0.32, "#cf7f55", "#e2a36f"]] as const) kit.at(x, 0, z, 0, () => { const w = z > 0 ? 0.86 : 0.5, d = z > 0 ? 0.48 : 0.56; kit.put(rbox(w, d, 0.014, 0.01, 0.004), line, 0, 0, 0, 0, 1, KIND.ground); kit.put(box(), c, 0, 0.012, 0, 0, [w * 0.74, 0.004, d * 0.76], KIND.ground); for (const e of [-1, 1]) { kit.put(box(), WHITE, e * w * 0.37, 0.013, 0, 0, [0.01, 0.005, d * 0.76], KIND.ground); kit.put(box(), WHITE, 0, 0.013, e * d * 0.38, 0, [w * 0.74, 0.005, 0.01], KIND.ground); } if (z < 0) kit.put(box(), WHITE, 0, 0.014, 0, 0, [w * 0.8, 0.055, 0.008]); else { kit.put(ring(0.07, 0.08, 24), WHITE, 0, 0.0185, 0, 0, 1, KIND.ground); for (const e of [-1, 1]) { kit.put(cone(0.008, 0.008, 0.2, 5), NAVY, e * 0.38, 0, 0); kit.put(box(), WHITE, e * 0.365, 0.17, 0, 0, [0.008, 0.07, 0.1]); } } for (const e of [-1, 1]) folk(e * 0.08, e * d * 0.22, 0.016); });
      glow(0, 0.5, 0, 1, 0.6, "#fff4d8");
    },
    playground: () => {
      kit.put(disc(0.46, 0.016, 32, 0.005), "#efcf9a", 0, 0, 0, 0, 1, KIND.ground); kit.at(-0.15, 0.01, -0.1, 0, () => { kit.put(rbox(0.14, 0.14, 0.2, 0.02, 0.01), HONEY); kit.put(cone(0.13, 0.01, 0.12, 4), TERRA, 0, 0.26, 0, Math.PI / 4); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.put(cone(0.008, 0.008, 0.28, 5), WHITE, a * 0.06, 0, b * 0.06); });
      kit.at(0.04, 0.015, -0.1, 0, () => { kit.matrix.multiply(new T.Matrix4().makeRotationZ(-0.62)); kit.put(box(), BLUE, 0, 0.08, 0, 0, [0.26, 0.014, 0.08]); });
      kit.at(0.2, 0.01, 0.12, 0.3, () => { kit.put(box(), TERRA, 0, 0.22, 0, 0, [0.3, 0.014, 0.014]); for (const e of [-0.15, 0.15]) for (const f of [-0.05, 0.05]) kit.put(cone(0.008, 0.008, 0.23, 5), TERRA, e, 0, f); for (const e of [-0.06, 0.06]) kit.put(box(), NAVY, e, 0.07, 0, 0, [0.05, 0.008, 0.03]); }); for (let n = 0; n < 7; n++) kit.at((r() - 0.5) * 0.65, 0.015, (r() - 0.5) * 0.65, 0, () => person(kit, pick(FOLK), "#f0c49b", "#6b4530"), 0.72);
    },
    pool: () => {
      base(1.05, 0.8, "#fff6e6"); kit.put(rbox(0.66, 0.34, 0.012, 0.05, 0.004), WHITE, -0.08, 0.02, -0.08); kit.put(rbox(0.6, 0.28, 0.006, 0.04, 0.002), "#6fc3d8", -0.08, 0.03, -0.08, 0, 1, KIND.water); for (let n = 1; n < 4; n++) kit.put(box(), "#fff", -0.08, 0.034, -0.22 + n * 0.07, 0, [0.58, 0.003, 0.007], KIND.ground);
      kit.put(disc(0.1, 0.008, 24, 0.003), "#6fc3d8", 0.38, 0.026, -0.1, 0, 1, KIND.water); for (let n = 0; n < 5; n++) { kit.put(rbox(0.05, 0.11, 0.02, 0.01, 0.006), pick([HONEY, WHITE, TERRA]), -0.38 + n * 0.17, 0.02, 0.21); if (n % 2) parasol(-0.3 + n * 0.17, 0.27, 0.02); } for (let n = 0; n < 6; n++) folk((r() - 0.5) * 0.9, 0.13 + r() * 0.05, 0.02);
    },
    market: () => {
      base(1.1, 0.9); for (let n = 0; n < 9; n++) kit.at(-0.36 + (n % 3) * 0.35, 0.02, -0.25 + Math.floor(n / 3) * 0.27, 0, () => { const c = pick([TERRA, HONEY, BLUE, SAGE]); kit.put(rbox(0.2, 0.1, 0.06, 0.01, 0.006), "#c99a68"); for (let q = 0; q < 6; q++) kit.put(ball(0), pick(["#e58a3c", "#d65a45", "#8fa65c", "#f0c05a"]), -0.07 + (q % 3) * 0.07, 0.07, (q > 2 ? 0.02 : -0.02), 0, 0.022); for (let q = 0; q < 5; q++) kit.at(-0.1 + q * 0.05, 0.17, 0, 0, () => kit.put(box(), q % 2 ? WHITE : c, 0, 0, 0, 0, [0.05, 0.012, 0.15]), 1, 0.2); for (const e of [-0.11, 0.11]) kit.put(cone(0.006, 0.006, 0.18, 5), WHITE, e, 0, 0.05); });
      for (let n = 0; n < 12; n++) folk((r() - 0.5) * 0.95, [-0.12, 0.15, 0.4][n % 3] + (r() - 0.5) * 0.04, 0.02); glow(0, 0.35, 0.1, 0.9, 0.9, "#ffc27a");
    },
    allotments: () => { for (let a = 0; a < 5; a++) { kit.put(rbox(0.16, 0.62, 0.02, 0.02, 0.006), "#b98d63", -0.38 + a * 0.19, 0, 0, 0, 1, KIND.ground); for (let b = 0; b < 7; b++) bush(-0.38 + a * 0.19, -0.26 + b * 0.087, 0.62, 0.015, ["#7f9f4f", "#e58a3c", "#a5b765", "#d9705a", "#f0c05a"][a]); } kit.at(0.55, 0, -0.18, 0, () => { kit.put(rbox(0.18, 0.18, 0.17, 0.01, 0.008), "#c99a68"); kit.put(gable(0.22, 0.24, 0.1), SAGE, 0, 0.165, 0); }); folk(0.5, 0.15); },
    temple: () => {
      base(1.05, 1.0, "#fff3dd"); for (let n = 0; n < 3; n++) kit.put(rbox(0.9 - n * 0.1, 0.82 - n * 0.1, 0.05, 0.015, 0.008), n % 2 ? "#f4d9ac" : "#fff1d8", 0, 0.02 + n * 0.045, 0);
      kit.at(0, 0.15, -0.12, 0, () => { kit.put(rbox(0.4, 0.4, 0.28, 0.02, 0.012), "#f8dfb4"); for (let n = 0; n < 9; n++) { const w = 0.4 * Math.cos(n * 0.155) + 0.02; kit.put(rbox(Math.round(w * 50) / 50, Math.round(w * 50) / 50, 0.075, 0.04, 0.014), n % 2 ? "#e9a765" : "#f3bf80", 0, 0.27 + n * 0.07, 0); } kit.put(disc(0.07, 0.05, 16, 0.02), "#e9a765", 0, 0.9, 0); kit.put(turn([[0, 0], [0.035, 0.01], [0.045, 0.05], [0.012, 0.1], [0, 0.14]], 12), HONEY, 0, 0.94, 0); kit.put(cone(0.005, 0.005, 0.24, 5), WHITE, 0.03, 0.94, 0); kit.put(box(), "#e8712f", 0.085, 1.1, 0, 0, [0.1, 0.06, 0.005]); });
      kit.at(0, 0.15, 0.2, 0, () => { for (const x of [-0.17, 0.17]) for (const z of [-0.08, 0.1]) kit.put(cone(0.025, 0.02, 0.24, 10), WHITE, x, 0, z); kit.put(rbox(0.44, 0.3, 0.04, 0.02, 0.01), "#f3bf80", 0, 0.24, 0); kit.put(turn([[0, 0], [0.17, 0], [0.12, 0.09], [0, 0.13]], 20), "#e9a765", 0, 0.28, 0); });
      for (let n = 0; n < 7; n++) folk((r() - 0.5) * 0.85, 0.42 + r() * 0.04, 0.02); tree(-0.45, -0.38, 0.8); tree(0.45, -0.36, 0.75); glow(0, 0.5, 0.35, 0.9, 0.9);
    },
    lighthouse: () => { kit.put(disc(0.2, 0.06, 24), "#e6d5b4"); kit.put(turn([[0, 0], [0.12, 0], [0.075, 0.66], [0, 0.66]], 24), WHITE, 0, 0.05, 0); for (let n = 0; n < 3; n++) { const q = 0.112 - n * 0.0155; kit.put(turn([[q + 0.002, 0], [q + 0.004, 0], [q - 0.004, 0.11], [q - 0.007, 0.11]], 24), "#d65a45", 0, 0.1 + n * 0.21, 0); } kit.put(disc(0.1, 0.02, 20, 0.005), NAVY, 0, 0.71, 0); kit.put(cone(0.055, 0.055, 0.1, 16), "#fff1c0", 0, 0.73, 0, 0, 1, KIND.lamp); kit.put(cone(0.085, 0.01, 0.08, 16), "#d65a45", 0, 0.83, 0); glow(0, 0.8, 0.1, 1.2, 0.8, "#fff1c0"); },
    parking: () => { base(1.1, 0.86, "#d3c2a5", 0.05); for (const z of [-0.24, 0.24]) for (let n = 0; n < 6; n++) { kit.put(box(), WHITE, -0.5 + n * 0.17, 0.0215, z, 0, [0.008, 0.003, 0.28], KIND.ground); if (n < 6 && r() < 0.82) parked(-0.415 + n * 0.17, z, R, undefined); } kit.put(box(), "#4d7fb0", 0.52, 0, 0.36, 0, [0.012, 0.3, 0.012]); kit.put(rbox(0.11, 0.02, 0.12, 0.01, 0.005), "#3f79b5", 0.52, 0.24, 0.36); },
    cinema: () => { base(0.82, 0.8); kit.at(0, 0.02, -0.1, 0, () => { kit.put(rbox(0.66, 0.46, 0.5, 0.03, 0.014), "#cf7a55"); kit.put(turn([[0, 0], [0.24, 0], [0.24, 0.02], [0, 0.1]], 28), "#e8b06a", 0, 0.49, 0); kit.put(rbox(0.52, 0.12, 0.07, 0.02, 0.01), HONEY, 0, 0.2, 0.26); kit.put(panel(), "#fff3cf", 0, 0.237, 0.322, 0, [0.46, 0.046, 1], KIND.lamp, 0.2); kit.put(rbox(0.07, 0.07, 0.46, 0.015, 0.01), "#2f4a7c", 0, 0.27, 0.24); for (let n = 0; n < 4; n++) kit.put(ball(1), "#ffe39a", 0, 0.34 + n * 0.1, 0.285, 0, 0.022, KIND.lamp); kit.put(panel(), GLASS, 0, 0.1, 0.232, 0, [0.4, 0.15, 1], KIND.window, 0.1); }); for (let n = 0; n < 6; n++) folk(-0.25 + n * 0.1, 0.32); glow(0, 0.25, 0.35, 0.8, 0.9); },
    skate: () => { kit.put(rbox(0.82, 0.6, 0.02, 0.1, 0.008), "#dccdb4", 0, 0, 0, 0, 1, KIND.ground); const q = new T.Shape().moveTo(0, 0).lineTo(0.2, 0).lineTo(0.2, 0.16).lineTo(0.17, 0.16).quadraticCurveTo(0.14, 0.02, 0, 0); for (const s of [0, 1]) kit.at(s ? -0.16 : 0.16, 0.02, 0, s * Math.PI, () => kit.add(new T.ExtrudeGeometry(q, { depth: 0.4, bevelEnabled: false }).translate(0, 0, -0.2), "#e9a978")); kit.put(rbox(0.16, 0.08, 0.04, 0.01, 0.006), BLUE, 0, 0.02, 0.18); for (let n = 0; n < 4; n++) folk(-0.1 + n * 0.09, (r() - 0.5) * 0.35, 0.02); },
  };
  return Object.fromEntries(Object.entries(make).map(([k, f]) => [k, (x: number, z: number, a: number) => kit.at(x, 0, z, a, f)]));
}
