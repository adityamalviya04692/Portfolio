// The rest of what a city has: each is dropped on the nearest free plot to where it is wanted.
import * as T from "three";
import { ball, band, box, cone, disc, gable, hoop, Kit, KIND, panel, rbox, ring, seeded, turn } from "./kit";
import { boat, car, person } from "./props";
import { glazed, type Light } from "./logos";
import { GRASS } from "./ground";
import { FOLK, tools } from "./places";
import { along, bank, BRIDGES, RIVER, SWANS } from "../../src/components/skills-city/layout";

const R = Math.PI / 2, CREAM = "#fbf1df", WHITE = "#fff9ee", STONE = "#e9d9bb", NAVY = "#2a3f66", HONEY = "#e9ab49", TERRA = "#d2794a", SAGE = "#93a86b", GLASS = "#7189a6", WATER = "#7fc0cd", BLUE = "#4d7fb0", RED = "#d65a45", LEAF = "#7f9f4f", HEDGE = "#6f9148";

/** What, where it is wanted (x, z), how it is turned, the room it needs and how tall it stands. */
export const MORE: Array<[string, number, number, number, number, number]> = [
  ["tv-tower", 10.75, 0.75, 0, 0.3, 2.3],
  ["castle", 9.3, 4.6, 0.12, 0.62, 0.8],
  ["fire-station", 3.7, 9.3, 0.1, 0.55, 0.7],
  ["petrol", -11.0, 8.6, -0.1, 0.48, 0.34],
  ["maze", -7.9, 5.1, 0.15, 0.5, 0.12],
  ["bandstand", -5.3, -2.2, 0, 0.34, 0.42],
  ["mall", 6.7, 12.2, 0.1, 0.8, 0.45],
  ["track", -8.4, 12.3, 0.05, 0.85, 0.12],
  ["golf", 1.9, 12.9, 0.1, 0.85, 0.2],
  ["zoo", -13.2, 12.3, 0, 0.8, 0.3],
  ["waterworks", 11.5, 12.7, 0.2, 0.62, 0.2],
  ["hotel", 11.0, 5.4, -0.1, 0.46, 0.95],
  ["bus-depot", -7.9, -7.2, 0.1, 0.58, 0.3],
  ["parterre", 4.5, -9.2, 0, 0.55, 0.2],
  ["football", 10.3, -8.0, 0.1, 0.52, 0.14],
  ["observatory", 16.0, 7.1, -0.2, 0.42, 0.55],
  ["police", -12.9, -3.4, 0.2, 0.42, 0.5],
  ["pagoda", 9.2, -1.5, 0.1, 0.4, 0.9],
  ["farm", -16.9, -11.2, 0.15, 0.85, 0.5],
  ["vineyard", -16.9, 6.6, 0.2, 0.62, 0.1],
  ["orchard", 16.8, -7.6, 0.1, 0.62, 0.25],
  ["tulips", 16.9, 12.4, -0.1, 0.62, 0.1],
  ["camp", 17.0, -12.0, 0.1, 0.55, 0.2],
  ["farm", 17.0, 2.0, -0.15, 0.85, 0.5],
  ["tulips", -4.0, 13.2, 0.1, 0.6, 0.1],
  ["orchard", -17.0, -3.4, 0.1, 0.62, 0.25],
  ["football", -17.0, 11.9, 0.1, 0.52, 0.14],
  ["camp", -16.9, 2.8, 0, 0.5, 0.2],
  ["boatyard", 11.4, 5.0, 0.3, 0.5, 0.3],
  ["dog-park", -1.8, 3.85, 0, 0.36, 0.12],
  ["picnic", 9.0, 7.4, 0, 0.42, 0.12],
  ["picnic", -6.6, -3.4, 0, 0.4, 0.12],
  ["picnic", 14.2, -3.6, 0, 0.42, 0.12],
  ["picnic", -12.6, 0.9, 0, 0.4, 0.12],
  ["statue", 2.6, 1.95, 0, 0.18, 0.4],
  ["statue", -7.9, 1.75, 0, 0.18, 0.4],
  ["statue", 10.9, 8.3, 0, 0.18, 0.4],
  ["helipad", 15.6, 0.2, 0.2, 0.36, 0.1],
  ["substation", 16.6, -4.4, 0, 0.45, 0.5],
];

export function more(kit: Kit, lights: Light[]): Record<string, (x: number, z: number, turn: number) => void> {
  const r = seeded(9191), t = tools(kit, r), { pick, tree, bush, folk, parasol, bench, base, windows } = t, parked = t.car;
  const glow = (x: number, y: number, z: number, q: number, power: number, color = "#ffd9a0") => { const p = new T.Vector3(x, y, z).applyMatrix4(kit.matrix); lights.push({ x: p.x, y: p.y, z: p.z, r: q, power, color }); };
  const around = (n: number, a: number, b: number, make: (x: number, z: number) => void) => { for (let i = 0; i < n; i++) { const t = (i / n) * 6.283 + r() * 0.3, q = a + r() * (b - a); make(Math.cos(t) * q, Math.sin(t) * q); } };
  const oval = (a: number, b: number, half: number, c: string, y: number) => { const s = new T.Shape().absarc(-half, 0, a, R, R * 3, false).absarc(half, 0, a, -R, R, false).closePath(); if (b) s.holes.push(new T.Path().absarc(-half, 0, b, R, R * 3, false).absarc(half, 0, b, -R, R, false).closePath()); kit.at(0, y, 0, 0, () => kit.add(new T.ShapeGeometry(s, 24).rotateX(-R), c, KIND.ground)); };
  const flat = (w: number, d: number, c: string, x: number, y: number, z: number, a = 0) => kit.put(box(), c, x, y, z, a, [w, 0.003, d], KIND.ground);
  const flag = (x: number, z: number, h: number, c: string, y = 0) => { kit.put(cone(0.007, 0.005, h, 5), WHITE, x, y, z); kit.put(box(), c, x + 0.06, y + h - 0.085, z, 0, [0.11, 0.07, 0.006]); };
  const beast = (c: string, x: number, z: number, a: number, s: number, neck = 0) => kit.at(x, 0.02, z, a, () => { for (const [p, q] of [[-0.05, -0.025], [-0.05, 0.025], [0.05, -0.025], [0.05, 0.025]]) kit.put(cone(0.012, 0.01, 0.07 + neck * 0.4, 6), c, p, 0, q); kit.put(ball(1), c, 0, 0.09 + neck * 0.4, 0, 0, [0.08, 0.045, 0.04]); if (neck) kit.at(0.06, 0.1 + neck * 0.4, 0, 0, () => { kit.matrix.multiply(new T.Matrix4().makeRotationZ(-0.3)); kit.put(cone(0.018, 0.012, neck, 6), c); kit.put(ball(1), c, 0.015, neck, 0, 0, [0.03, 0.018, 0.016]); }); else kit.put(ball(1), c, 0.09, 0.115, 0, 0, 0.032); }, s);
  const make: Record<string, () => void> = {
    "tv-tower": () => {
      kit.put(disc(0.28, 0.03, 32, 0.008), "#fff6e6"); for (let a = 0; a < 3; a++) kit.at(0, 0, 0, a * 2.094, () => kit.at(0.15, 0.02, 0, 0, () => { kit.matrix.multiply(new T.Matrix4().makeRotationZ(0.24)); kit.put(cone(0.03, 0.02, 0.6, 8), WHITE); }));
      kit.put(cone(0.06, 0.032, 1.5, 16), WHITE, 0, 0.02, 0); kit.put(turn([[0, 0], [0.05, 0], [0.17, 0.09], [0.18, 0.13], [0.15, 0.2], [0.05, 0.25], [0, 0.25]], 32), "#e9eef2", 0, 1.32, 0); kit.put(band(0.178, 0.016), "#ffdf9e", 0, 1.44, 0, 0, 1, KIND.lamp, 0.2); kit.put(band(0.15, 0.012), RED, 0, 1.53, 0);
      kit.put(cone(0.026, 0.016, 0.4, 10), WHITE, 0, 1.55, 0); for (let n = 0; n < 3; n++) kit.put(cone(0.017 - n * 0.003, 0.014 - n * 0.003, 0.12, 8), n % 2 ? WHITE : RED, 0, 1.94 + n * 0.12, 0); kit.put(ball(1), "#ff6a4a", 0, 2.31, 0, 0, 0.02, KIND.lamp); for (let n = 0; n < 4; n++) folk(-0.2 + n * 0.13, 0.22); glow(0, 0.3, 0.3, 0.8, 0.7);
    },
    castle: () => {
      kit.put(disc(0.62, 0.05, 40, 0.02), GRASS, 0, 0, 0, 0, 1, KIND.ground); kit.put(disc(0.52, 0.09, 40, 0.03), "#a3b36c", 0, 0.02, 0, 0, 1, KIND.ground);
      kit.at(0, 0.1, 0, 0, () => {
        const crown = (q: number, y: number, x: number, z: number) => { for (let n = 0; n < 8; n++) kit.put(box(), STONE, x + Math.cos(n * 0.785) * q, y, z + Math.sin(n * 0.785) * q, -n * 0.785, [0.028, 0.035, 0.035]); };
        for (const [x, z, w, d] of [[0, 0.3, 0.6, 0.06], [0, -0.3, 0.6, 0.06], [0.3, 0, 0.06, 0.6], [-0.3, 0, 0.06, 0.6]]) { kit.put(rbox(w, d, 0.2, 0.008, 0.006), STONE, x, 0, z); for (let n = -2; n <= 2; n++) kit.put(box(), STONE, x + (w > d ? n * 0.11 : 0), 0.195, z + (w > d ? 0 : n * 0.11), 0, [0.045, 0.035, 0.045]); }
        for (const [x, z] of [[-0.3, 0.3], [0.3, 0.3], [-0.3, -0.3], [0.3, -0.3]]) { kit.put(cone(0.085, 0.078, 0.33, 16), "#f0e2c6", x, 0, z); kit.put(cone(0.1, 0.004, 0.17, 16), x * z > 0 ? BLUE : TERRA, x, 0.33, z); }
        kit.put(rbox(0.26, 0.24, 0.42, 0.01, 0.008), "#f0e2c6", 0, 0, -0.06); crown(0.12, 0.42, 0, -0.06); kit.put(cone(0.055, 0.05, 0.58, 12), "#f0e2c6", 0.12, 0, -0.17); kit.put(cone(0.07, 0.004, 0.14, 12), BLUE, 0.12, 0.58, -0.17); flag(0.12, -0.17, 0.12, RED, 0.68);
        kit.put(panel(), "#7a5236", 0, 0.075, 0.333, 0, [0.1, 0.15, 1]); for (const x of [-0.05, 0.05]) kit.put(panel(), GLASS, x, 0.28, 0.062, 0, [0.03, 0.07, 1], KIND.window, 0.2);
      });
      for (let n = 0; n < 5; n++) folk(-0.2 + n * 0.1, 0.53, 0.05); around(7, 0.52, 0.58, (x, z) => { if (z < 0.3) tree(x, z, 0.6); }); glow(0, 0.4, 0.5, 0.9, 0.7);
    },
    "fire-station": () => {
      base(1.0, 0.92, "#e4d3b4"); kit.at(-0.08, 0.02, -0.2, 0, () => {
        kit.put(rbox(0.7, 0.4, 0.34, 0.02, 0.012), RED); kit.put(rbox(0.74, 0.44, 0.04, 0.02, 0.01), WHITE, 0, 0.33, 0); kit.put(rbox(0.16, 0.18, 0.68, 0.015, 0.01), RED, 0.4, 0, -0.06); kit.put(rbox(0.2, 0.22, 0.04, 0.015, 0.01), WHITE, 0.4, 0.67, -0.06); kit.put(panel(), GLASS, 0.4, 0.56, 0.035, 0, [0.08, 0.1, 1], KIND.window, 0.1);
        for (const x of [-0.22, 0, 0.22]) { kit.put(panel(), WHITE, x, 0.13, 0.203, 0, [0.185, 0.24, 1]); for (let n = 0; n < 3; n++) kit.put(panel(), "#c9d6de", x, 0.06 + n * 0.07, 0.206, 0, [0.155, 0.05, 1], KIND.window, 0.1 + n * 0.1); }
      });
      const engine = (x: number, z: number, a: number) => kit.at(x, 0.02, z, a, () => { kit.put(rbox(0.36, 0.13, 0.13, 0.02, 0.012), "#d8412f", 0, 0.03, 0); kit.put(rbox(0.09, 0.12, 0.06, 0.02, 0.01), "#d8412f", 0.13, 0.13, 0); kit.put(box(), GLASS, 0.178, 0.12, 0, 0, [0.008, 0.05, 0.1]); kit.put(box(), WHITE, 0, 0.075, 0, 0, [0.362, 0.018, 0.134]); kit.at(-0.05, 0.17, 0, 0, () => { for (const e of [-0.02, 0.02]) kit.put(box(), "#cfd6dc", 0, 0, e, 0, [0.3, 0.012, 0.008]); for (let n = 0; n < 7; n++) kit.put(box(), "#cfd6dc", -0.13 + n * 0.043, 0, 0, 0, [0.008, 0.01, 0.04]); }); kit.put(ball(1), "#4aa3ff", 0.13, 0.195, 0, 0, 0.014, KIND.lamp); for (const e of [-0.11, 0.11]) kit.put(box(), "#2c2f3a", e, 0, 0, 0, [0.06, 0.055, 0.134]); });
      engine(-0.25, 0.22, 0.35); engine(0.2, 0.26, 0.2); for (let n = 0; n < 4; n++) kit.at(-0.36 + n * 0.22, 0.02, 0.38, 0, () => person(kit, "#f0b64f", "#c98d62", "#d8412f")); glow(0, 0.35, 0.3, 0.8, 0.6);
    },
    petrol: () => {
      base(0.92, 0.78, "#d8c9ae"); for (const [x, z] of [[-0.3, -0.02], [0.18, -0.02], [-0.3, 0.2], [0.18, 0.2]]) kit.put(cone(0.014, 0.014, 0.3, 8), WHITE, x, 0.02, z); kit.put(rbox(0.66, 0.42, 0.05, 0.03, 0.012), WHITE, -0.06, 0.31, 0.09); kit.put(rbox(0.665, 0.425, 0.022, 0.03, 0.006), TERRA, -0.06, 0.322, 0.09, 0, 1, KIND.lamp, 0.2);
      for (const x of [-0.2, 0.08]) { kit.put(rbox(0.1, 0.26, 0.02, 0.02, 0.006), CREAM, x, 0.02, 0.09); for (const z of [0.02, 0.16]) kit.put(rbox(0.045, 0.05, 0.11, 0.008, 0.006), RED, x, 0.03, z); } parked(-0.06, 0.1, R); parked(0.26, 0.14, R);
      kit.at(0.06, 0.02, -0.26, 0, () => { kit.put(rbox(0.5, 0.17, 0.17, 0.02, 0.01), WHITE); windows(0.5, 0.17, 0.17, 0.02, true); }); kit.put(rbox(0.13, 0.04, 0.34, 0.015, 0.008), TERRA, 0.38, 0.02, 0.3); kit.put(panel(), "#fff3cf", 0.38, 0.28, 0.321, 0, [0.1, 0.07, 1], KIND.lamp, 0.2); glow(-0.06, 0.28, 0.1, 0.7, 0.9, "#fff0d0");
    },
    maze: () => {
      kit.put(disc(0.5, 0.012, 48, 0.004), "#f0ddb8", 0, 0, 0, 0, 1, KIND.ground); const wall = (q: number, a: number, b: number) => { const s = new T.Shape().absarc(0, 0, q + 0.018, a, b, false).absarc(0, 0, q - 0.018, b, a, true).closePath(); kit.at(0, 0.01, 0, 0, () => kit.add(new T.ExtrudeGeometry(s, { depth: 0.075, bevelEnabled: false, curveSegments: 40 }).rotateX(-R), HEDGE, KIND.leaf, 0.3)); };
      for (let n = 0; n < 6; n++) { const a = [4.9, 1.6, 3.4, 0.2, 2.5, 5.2][n]; wall(0.46 - n * 0.068, a, a + 6.283 - 0.13 / (0.46 - n * 0.068)); } for (const [q, a] of [[0.426, 0.6], [0.358, 2.7], [0.29, 4.6], [0.222, 1.3]]) kit.put(box(), HEDGE, Math.cos(a) * q, 0.01, -Math.sin(a) * q, a, [0.05, 0.075, 0.03], KIND.leaf, 0.3);
      kit.put(disc(0.05, 0.05, 16), WHITE); kit.put(ball(1), HONEY, 0, 0.09, 0, 0, 0.035); for (const [q, a] of [[0.426, 3], [0.29, 1], [0.358, 5.5], [0.1, 2]]) folk(Math.cos(a) * q, Math.sin(a) * q);
    },
    bandstand: () => {
      kit.put(disc(0.34, 0.012, 32, 0.004), "#f7ebd4", 0, 0, 0, 0, 1, KIND.ground); kit.put(disc(0.2, 0.07, 8), WHITE); for (let n = 0; n < 8; n++) kit.put(cone(0.01, 0.009, 0.22, 6), WHITE, Math.cos(n * 0.785) * 0.175, 0.07, Math.sin(n * 0.785) * 0.175); kit.put(turn([[0, 0], [0.225, 0], [0.225, 0.015], [0.09, 0.09], [0, 0.14]], 8), SAGE, 0, 0.29, 0); kit.put(ball(1), HONEY, 0, 0.44, 0, 0, 0.02);
      for (let n = 0; n < 3; n++) folk(-0.08 + n * 0.08, 0.05, 0.07); for (let n = 0; n < 5; n++) bench(Math.cos(0.5 + n * 0.53) * 0.28, Math.sin(0.5 + n * 0.53) * 0.28, 0); glow(0, 0.25, 0.1, 0.6, 0.9);
    },
    mall: () => {
      base(1.6, 1.15, "#d8c9ae", 0.05); kit.at(0, 0.02, -0.26, 0, () => { kit.put(rbox(1.36, 0.52, 0.34, 0.03, 0.014), "#f6e6ca"); windows(1.36, 0.52, 0.34, 0.02, true); kit.put(rbox(1.4, 0.56, 0.035, 0.03, 0.01), WHITE, 0, 0.33, 0); for (const x of [-0.42, 0, 0.42]) kit.at(x, 0.36, 0, R, () => { kit.put(new T.ExtrudeGeometry(new T.Shape().absarc(0, 0, 0.09, 0, Math.PI, false), { depth: 0.24, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -0.12), "#cfe6ea", 0, 0, 0, 0, 1, KIND.window + 0.4, 0.15); }); kit.put(rbox(0.36, 0.14, 0.42, 0.02, 0.012), TERRA, 0, 0, 0.25); kit.put(panel(), "#ffe7b8", 0, 0.14, 0.322, 0, [0.26, 0.2, 1], KIND.lamp, 0.2); });
      for (let row = 0; row < 2; row++) for (let n = 0; n < 9; n++) { const x = -0.68 + n * 0.17, z = 0.22 + row * 0.26; flat(0.008, 0.2, WHITE, x - 0.085, 0.0215, z); if (r() < 0.78) parked(x, z, R); } for (let n = 0; n < 8; n++) folk(-0.4 + n * 0.1, 0.07, 0.02); for (const x of [-0.72, 0.72]) tree(x, 0.02, 0.6); glow(0, 0.35, 0.15, 1, 0.8);
    },
    track: () => {
      oval(0.45, 0, 0.36, "#d5784f", 0.012); for (let n = 1; n < 5; n++) oval(0.45 - n * 0.028, 0.447 - n * 0.028, 0.36, "#f6d9bd", 0.0145); oval(0.31, 0, 0.36, "#8fb35c", 0.016); for (let n = -3; n < 4; n++) if (n % 2) flat(0.095, 0.6, "#9cbf69", n * 0.095, 0.0175, 0); flat(0.008, 0.6, WHITE, 0, 0.02, 0); kit.put(ring(0.08, 0.088, 28), WHITE, 0, 0.0215, 0, 0, 1, KIND.ground);
      kit.at(0, 0.01, -0.56, 0, () => { for (let n = 0; n < 4; n++) kit.put(box(), n % 2 ? BLUE : WHITE, 0, 0, 0.06 - n * 0.05, 0, [0.9, 0.05 + n * 0.045, 0.05]); for (let n = 0; n < 36; n++) { const q = Math.floor(r() * 4); kit.put(ball(0), pick(FOLK), (r() - 0.5) * 0.84, 0.07 + q * 0.045, 0.06 - q * 0.05, 0, 0.018); } });
      for (let n = 0; n < 6; n++) folk(-0.3 + n * 0.13, 0.4 - (n % 3) * 0.03, 0.014); for (const x of [-0.72, 0.72]) for (const z of [-0.45, 0.45]) { kit.put(cone(0.012, 0.008, 0.55, 6), CREAM, x, 0, z); kit.put(rbox(0.12, 0.03, 0.06, 0.01, 0.005), "#fff3cf", x, 0.54, z, 0, 1, KIND.lamp, 0.2); } glow(0, 0.5, 0, 1.2, 0.8, "#fff4d8");
    },
    golf: () => {
      const blob = (q: number, k: number, y: number, c: string, x = 0, z = 0, kind: number = KIND.ground) => kit.at(x, y, z, k, () => kit.add(new T.ShapeGeometry(new T.Shape(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * 6.283, s = q * (1 + 0.16 * Math.sin(a * 2 + k) + 0.1 * Math.sin(a * 3 + k * 2)); return new T.Vector2(Math.cos(a) * s * 1.2, Math.sin(a) * s * 0.85); }))).rotateX(-R), c, kind));
      blob(0.72, 0.4, 0.01, "#9dbd66"); for (const [x, z, k] of [[-0.45, -0.2, 1], [0.42, -0.24, 2], [0.1, 0.3, 3]]) { blob(0.17, k, 0.016, "#b4d27c", x, z); flag(x, z, 0.26, RED, 0.016); } for (const [x, z, k] of [[-0.18, -0.3, 1], [-0.42, 0.18, 2], [0.5, 0.12, 4], [0.14, 0.02, 5]]) blob(0.075, k, 0.018, "#f3dfb0", x, z); blob(0.12, 2.2, 0.018, WATER, -0.12, 0.05, KIND.water);
      for (const [x, z] of [[-0.3, -0.12], [0.3, -0.1], [0.22, 0.34]]) folk(x, z, 0.016); kit.at(0.02, 0.016, 0.42, 0.4, () => { kit.put(rbox(0.13, 0.08, 0.04, 0.015, 0.01), WHITE, 0, 0.02, 0); kit.put(rbox(0.1, 0.08, 0.01, 0.01, 0.004), WHITE, 0, 0.12, 0); for (const e of [-0.04, 0.04]) kit.put(box(), STONE, e, 0.05, 0, 0, [0.006, 0.075, 0.07]); }); around(12, 0.72, 0.82, (x, z) => tree(x, z, 0.65 + r() * 0.3));
    },
    zoo: () => {
      kit.put(disc(0.8, 0.012, 48, 0.004), "#efdcb6", 0, 0, 0, 0, 1, KIND.ground);
      const pen = (x: number, z: number, q: number, c: string, inside: () => void) => kit.at(x, 0.01, z, 0, () => { kit.put(disc(q, 0.01, 32, 0.003), c, 0, 0, 0, 0, 1, KIND.ground); for (let n = 0; n < q * 70; n++) { const a = (n / (q * 70)) * 6.283; kit.put(box(), "#b98a5a", Math.cos(a) * q, 0.005, Math.sin(a) * q, 0, [0.009, 0.05, 0.009]); } kit.put(band(q, 0.005), "#b98a5a", 0, 0.045, 0); inside(); });
      pen(-0.4, -0.22, 0.27, "#c9c07c", () => { beast("#e3a94f", -0.08, 0, 0.3, 0.95, 0.15); beast("#d99a45", 0.1, 0.08, 2.6, 0.85, 0.13); tree(-0.02, -0.17, 0.6); }); pen(0.32, -0.26, 0.29, "#b7c47a", () => { beast("#9aa0a8", -0.05, 0.03, 0.4, 1.4); beast("#a7adb4", 0.13, -0.08, 2.8, 1.0); kit.put(disc(0.08, 0.006, 20, 0.002), WATER, -0.12, 0.01, 0.13, 0, 1, KIND.water); });
      pen(-0.22, 0.36, 0.22, "#bfe0e6", () => { kit.put(disc(0.13, 0.01, 24, 0.003), WATER, 0.04, 0.008, 0, 0, 1, KIND.water); for (let n = 0; n < 6; n++) { kit.put(ball(1), "#2c2f3a", -0.12 + n * 0.035, 0.045, -0.06 + (n % 3) * 0.06, 0, [0.014, 0.03, 0.014]); kit.put(ball(0), WHITE, -0.12 + n * 0.035, 0.043, -0.05 + (n % 3) * 0.06, 0, [0.01, 0.02, 0.01]); } }); pen(0.34, 0.33, 0.21, GRASS, () => { for (let n = 0; n < 6; n++) { kit.put(cone(0.003, 0.003, 0.05, 4), "#e58aa0", -0.1 + n * 0.04, 0, (n % 2) * 0.09 - 0.04); kit.put(ball(1), "#f2a0b2", -0.1 + n * 0.04, 0.065, (n % 2) * 0.09 - 0.04, 0, [0.024, 0.017, 0.014]); } });
      kit.at(0.02, 0.012, 0.66, 0, () => { for (const e of [-0.16, 0.16]) kit.put(rbox(0.06, 0.06, 0.24, 0.01, 0.006), HONEY, e, 0, 0); kit.put(rbox(0.42, 0.05, 0.08, 0.02, 0.008), LEAF, 0, 0.23, 0); }); for (let n = 0; n < 14; n++) folk((r() - 0.5) * 0.24, -0.5 + n * 0.07); around(14, 0.72, 0.8, (x, z) => { if (z < 0.6) tree(x, z, 0.7 + r() * 0.3); });
    },
    waterworks: () => {
      base(1.2, 1.05, "#dcd8c6"); for (const [x, z, q] of [[-0.28, -0.24, 0.23], [0.28, -0.24, 0.23], [-0.28, 0.27, 0.23]]) { kit.put(turn([[q - 0.02, 0], [q, 0], [q, 0.09], [q - 0.02, 0.09]], 40), WHITE, x, 0.02, z); kit.put(ring(0, q - 0.02), "#7db7b9", x, 0.075, z, 0, 1, KIND.water); kit.put(rbox(q * 2, 0.03, 0.014, 0.004, 0.003), STONE, x, 0.105, z, 0.6 + x * 3); kit.put(cone(0.025, 0.025, 0.1, 12), HONEY, x, 0.03, z); }
      for (let n = 0; n < 3; n++) { kit.put(rbox(0.13, 0.36, 0.05, 0.01, 0.006), WHITE, 0.14 + n * 0.15, 0.02, 0.27); kit.put(box(), "#8cc4c0", 0.14 + n * 0.15, 0.069, 0.27, 0, [0.1, 0.003, 0.33], KIND.water); } folk(0, 0.02, 0.02); folk(0.08, 0.05, 0.02);
    },
    hotel: () => {
      base(0.96, 0.82); kit.at(-0.1, 0.02, -0.14, 0, () => { kit.put(rbox(0.52, 0.34, 0.86, 0.03, 0.014), "#f8e3cb"); windows(0.52, 0.34, 0.86, 0.12, false, 0.165); kit.put(rbox(0.56, 0.38, 0.03, 0.03, 0.01), WHITE, 0, 0.85, 0); kit.put(rbox(0.3, 0.16, 0.012, 0.03, 0.004), "#6fc3d8", -0.06, 0.875, 0.03, 0, 1, KIND.water); for (const x of [0.16, 0.22]) kit.put(rbox(0.035, 0.08, 0.015, 0.008, 0.005), HONEY, x, 0.88, 0.04); parasol(0.19, -0.1, 0.88); kit.put(rbox(0.26, 0.14, 0.025, 0.02, 0.008), TERRA, 0, 0.17, 0.22); for (const e of [-0.11, 0.11]) kit.put(cone(0.008, 0.008, 0.17, 6), WHITE, e, 0, 0.27); kit.put(panel(), "#ffe2ae", 0, 0.08, 0.173, 0, [0.16, 0.14, 1], KIND.lamp, 0.2); });
      parked(0.05, 0.22, 0, HONEY); parked(-0.28, 0.24, 0.1); for (const [x, c] of [[0.24, RED], [0.32, BLUE], [0.4, HONEY]] as const) flag(x, 0.16, 0.38, c, 0.02); folk(-0.05, 0.12, 0.02); folk(0.1, 0.13, 0.02); tree(0.36, -0.2, 0.75); glow(-0.1, 0.25, 0.25, 0.8, 0.8);
    },
    "bus-depot": () => {
      base(1.15, 0.95, "#d8c9ae", 0.05); for (let n = 0; n < 4; n++) { const z = -0.3 + n * 0.2; kit.at(-0.1, 0.02, z, 0, () => car(kit, [TERRA, NAVY, HONEY, TERRA][n], true), 0.86); } for (const x of [-0.3, 0.12]) for (const z of [-0.38, 0.38]) kit.put(cone(0.014, 0.014, 0.27, 8), WHITE, x, 0.02, z); kit.put(rbox(0.3, 0.86, 0.03, 0.03, 0.01), "#cfe0d2", -0.09, 0.28, 0);
      kit.at(0.4, 0.02, -0.08, 0, () => { kit.put(rbox(0.24, 0.5, 0.22, 0.02, 0.01), CREAM); windows(0.24, 0.5, 0.22, 0.02, true); kit.put(rbox(0.27, 0.53, 0.03, 0.02, 0.01), SAGE, 0, 0.21, 0); }); for (let n = 0; n < 7; n++) folk(0.22 + r() * 0.06, -0.25 + n * 0.09, 0.02); glow(0, 0.3, 0.2, 0.9, 0.6);
    },
    parterre: () => {
      kit.put(disc(0.55, 0.012, 48, 0.004), "#f4e2bf", 0, 0, 0, 0, 1, KIND.ground); for (let q = 0; q < 4; q++) kit.at(0, 0, 0, q * R + 0.785, () => { const s = new T.Shape().absarc(0, 0, 0.46, -0.6, 0.6, false).absarc(0, 0, 0.2, 0.42, -0.42, true).closePath(); kit.at(0, 0.012, 0, 0, () => kit.add(new T.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false, curveSegments: 16 }).rotateX(-R), HEDGE, KIND.leaf, 0.4)); for (let n = 0; n < 17; n++) { const a = (r() - 0.5) * 0.86, k = 0.25 + r() * 0.16; kit.put(ball(1), ["#e58a3c", "#f2a0b2", "#f0c05a", "#c98ad0"][q], Math.cos(a) * k, 0.058, Math.sin(a) * k, 0, 0.022, KIND.leaf, r()); } });
      kit.put(turn([[0.13, 0], [0.14, 0.05], [0.11, 0.05], [0.1, 0.025], [0, 0.025]], 32), CREAM, 0, 0.01, 0); kit.put(ring(0, 0.11), WATER, 0, 0.05, 0, 0, 1, KIND.water); kit.put(cone(0.02, 0.012, 0.13, 10), CREAM, 0, 0.02, 0); kit.put(ball(1), "#e8f6fa", 0, 0.16, 0, 0, 0.022); for (const [x, z] of [[0.5, 0], [-0.5, 0.02], [0, 0.5]]) bench(x, z, x ? -Math.sign(x) * R : Math.PI); for (let n = 0; n < 5; n++) folk((r() - 0.5) * 0.08 + (n % 2 ? 0.3 : -0.3), (r() - 0.5) * 0.05);
    },
    football: () => {
      kit.put(rbox(0.96, 0.66, 0.014, 0.03, 0.004), "#8fb35c", 0, 0, 0, 0, 1, KIND.ground); for (let n = -3; n <= 3; n += 2) flat(0.13, 0.62, "#9dbf6a", n * 0.13, 0.0135, 0); for (const e of [-1, 1]) { flat(0.88, 0.009, WHITE, 0, 0.016, e * 0.28); flat(0.009, 0.57, WHITE, e * 0.44, 0.016, 0); flat(0.009, 0.28, WHITE, e * 0.33, 0.016, 0); for (const s of [-0.14, 0.14]) flat(0.11, 0.009, WHITE, e * 0.385, 0.016, s); for (const s of [-0.055, 0.055]) kit.put(cone(0.005, 0.005, 0.07, 5), WHITE, e * 0.445, 0.014, s); kit.put(box(), WHITE, e * 0.445, 0.08, 0, 0, [0.009, 0.008, 0.115]); } flat(0.009, 0.57, WHITE, 0, 0.016, 0); kit.put(ring(0.09, 0.099, 28), WHITE, 0, 0.0185, 0, 0, 1, KIND.ground);
      for (let n = 0; n < 12; n++) kit.at((r() - 0.5) * 0.8, 0.014, (r() - 0.5) * 0.5, r() * 6, () => person(kit, n % 2 ? RED : BLUE, "#c98d62", "#3a2a22", WHITE), 0.75); for (const e of [-0.42, 0.42]) { kit.put(cone(0.01, 0.007, 0.42, 6), CREAM, e, 0, -0.32); kit.put(rbox(0.1, 0.03, 0.05, 0.01, 0.005), "#fff3cf", e, 0.41, -0.32, 0, 1, KIND.lamp, 0.2); } glow(0, 0.4, 0, 0.8, 0.8, "#fff4d8");
    },
    observatory: () => {
      kit.put(disc(0.42, 0.06, 36, 0.03), "#a3b36c", 0, 0, 0, 0, 1, KIND.ground); kit.put(disc(0.22, 0.2, 32, 0.012), WHITE, 0, 0.05, 0); for (let n = -2; n <= 2; n++) kit.at(0, 0.15, 0, n * 0.42, () => kit.put(panel(), GLASS, 0, 0, 0.222, 0, [0.07, 0.09, 1], KIND.window, 0.2)); kit.at(0, 0.24, 0, 0, () => kit.put(new T.SphereGeometry(0.215, 32, 14, 0, 6.283, 0, R), "#dfe7ea")); kit.at(0, 0.24, 0, 0.35, () => { for (let n = 0; n < 9; n++) { const a = 0.12 + n * 0.14; kit.put(box(), "#3d4a63", 0, Math.sin(a) * 0.212, Math.cos(a) * 0.212, 0, [0.055, 0.035, 0.02]); } });
      kit.at(0.28, 0.05, 0.1, 0, () => { kit.put(rbox(0.16, 0.14, 0.12, 0.01, 0.008), CREAM); kit.put(rbox(0.18, 0.16, 0.02, 0.01, 0.006), TERRA, 0, 0.115, 0); }); folk(-0.1, 0.3, 0.06); folk(0.02, 0.33, 0.06); around(7, 0.33, 0.38, (x, z) => { if (z < 0.1) tree(x, z, 0.6, 0.04); }); glow(0, 0.3, 0.3, 0.6, 0.5);
    },
    police: () => {
      base(0.84, 0.76); kit.at(0, 0.02, -0.14, 0, () => { kit.put(rbox(0.6, 0.34, 0.42, 0.02, 0.012), "#e4ebf2"); windows(0.6, 0.34, 0.42); kit.put(rbox(0.64, 0.38, 0.035, 0.02, 0.01), "#3d6296", 0, 0.41, 0); kit.put(rbox(0.6, 0.35, 0.05, 0.02, 0.006), "#3d6296", 0, 0.2, 0); kit.put(ball(1), "#4aa3ff", 0, 0.48, 0.1, 0, 0.035, KIND.lamp); });
      for (const [x, a] of [[-0.22, 0.1], [0.16, -0.05]]) kit.at(x, 0.02, 0.2, a, () => { car(kit, WHITE); kit.put(box(), "#3d6296", 0, 0.045, 0, 0, [0.2, 0.02, 0.128]); kit.put(box(), "#4aa3ff", -0.01, 0.137, 0.02, 0, [0.02, 0.016, 0.04], KIND.lamp); kit.put(box(), "#ff6a4a", -0.01, 0.137, -0.02, 0, [0.02, 0.016, 0.04], KIND.lamp); }); for (let n = 0; n < 3; n++) kit.at(-0.1 + n * 0.14, 0.02, 0.08, 0, () => person(kit, "#3d6296", "#c98d62", NAVY)); flag(0.34, 0.08, 0.42, BLUE, 0.02);
    },
    pagoda: () => {
      base(0.8, 0.78, "#f4e2bf"); let y = 0.02; for (let n = 0; n < 4; n++) { const w = 0.34 - n * 0.06; kit.put(rbox(Math.round(w * 100) / 100, Math.round(w * 100) / 100, 0.13, 0.01, 0.006), "#fff1dc", 0, y, 0); kit.put(panel(), "#ffd79a", 0, y + 0.06, w / 2 + 0.002, 0, [w * 0.5, 0.07, 1], KIND.lamp, 0.2); y += 0.12; kit.put(turn([[0, 0], [w * 1.02, 0], [w * 0.98, 0.012], [w * 0.55, 0.055], [0, 0.07]], 4), n % 2 ? "#c65f42" : RED, 0, y, 0, Math.PI / 4); y += 0.055; } kit.put(cone(0.014, 0.003, 0.2, 8), HONEY, 0, y, 0);
      for (const [x, z] of [[-0.3, 0.2], [0.3, 0.22], [-0.3, -0.24], [0.31, -0.2]]) kit.at(x, 0.02, z, 0, () => t.tree(0, 0, 0.62)); for (let n = 0; n < 4; n++) folk(-0.15 + n * 0.1, 0.3, 0.02); glow(0, 0.3, 0.3, 0.7, 0.7, "#ffb870");
    },
    farm: () => {
      kit.put(rbox(1.7, 1.2, 0.012, 0.06, 0.004), "#a9bf6a", 0, 0, 0, 0, 1, KIND.ground); for (let n = 0; n < 9; n++) kit.put(rbox(0.07, 0.96, 0.022, 0.03, 0.008), n % 3 === 0 ? "#d8b25a" : n % 3 === 1 ? "#8aa84f" : "#c79a4d", -0.74 + n * 0.095, 0.008, 0.04, 0, 1, KIND.ground);
      kit.at(0.4, 0.012, -0.24, 0, () => { kit.put(rbox(0.46, 0.32, 0.24, 0.01, 0.008), "#c4523c"); kit.put(gable(0.52, 0.42, 0.18), "#8c4a3a", 0, 0.235, 0); kit.put(panel(), WHITE, 0, 0.09, 0.163, 0, [0.16, 0.17, 1]); for (const s of [-1, 1]) kit.at(0, 0.09, 0.166, 0, () => { kit.matrix.multiply(new T.Matrix4().makeRotationZ(s * 0.8)); kit.put(box(), "#c4523c", 0, -0.004, 0, 0, [0.2, 0.012, 0.004]); }); }); kit.put(cone(0.075, 0.075, 0.38, 20), "#dfe5e6", 0.74, 0.012, -0.26); kit.at(0.74, 0.39, -0.26, 0, () => kit.put(new T.SphereGeometry(0.076, 20, 8, 0, 6.283, 0, R), "#b9c4c8"));
      kit.at(-0.3, 0.03, 0.1, R, () => { kit.put(rbox(0.13, 0.07, 0.06, 0.012, 0.008), LEAF, 0.02, 0.03, 0); kit.put(rbox(0.07, 0.075, 0.07, 0.012, 0.008), LEAF, -0.05, 0.05, 0); for (const e of [-0.05, 0.05]) { kit.at(-0.06, 0.04, e, 0, () => kit.put(disc(0.042, 0.02, 14, 0.004), "#2c2f3a"), 1, R); } }); for (const [x, z] of [[0.3, 0.2], [0.42, 0.28], [0.56, 0.18]]) kit.at(x, 0.012, z, x * 9, () => kit.at(0, 0.04, 0, 0, () => kit.put(cone(0.04, 0.04, 0.07, 14), "#e3bb5c"), 1, R)); for (let n = 0; n < 5; n++) beast(n % 2 ? "#8c5a3e" : WHITE, 0.34 + (n % 3) * 0.17, 0.4 + (n % 2) * 0.1, n * 1.7, 0.62); folk(0.2, -0.02);
    },
    vineyard: () => { kit.put(rbox(1.2, 0.98, 0.012, 0.05, 0.004), "#d9c08a", 0, 0, 0, 0, 1, KIND.ground); for (let n = 0; n < 8; n++) for (let q = 0; q < 14; q++) kit.put(ball(1), q % 4 === 3 ? "#8a6a9c" : LEAF, -0.52 + q * 0.08, 0.045, -0.41 + n * 0.117, q, [0.045, 0.035, 0.024], KIND.leaf, r()); folk(0.1, -0.35); folk(-0.3, 0.12); kit.at(0.45, 0.01, 0.41, 0, () => { for (const e of [0, 0.07]) kit.at(e, 0.03, 0, 0, () => kit.put(cone(0.025, 0.025, 0.05, 12), "#a9713f"), 1, R); }); },
    orchard: () => { kit.put(rbox(1.2, 0.98, 0.012, 0.05, 0.004), "#b3c574", 0, 0, 0, 0, 1, KIND.ground); for (let a = 0; a < 6; a++) for (let b = 0; b < 5; b++) { const x = -0.48 + a * 0.19, z = -0.38 + b * 0.19; kit.put(cone(0.011, 0.009, 0.07, 6), "#a5754a", x, 0.01, z); kit.put(ball(2), b % 2 ? "#7f9f4f" : "#8fab58", x, 0.115, z, a, 0.068, KIND.leaf, r()); for (let n = 0; n < 5; n++) { const q = r() * 6.28; kit.put(ball(0), a < 3 ? RED : "#f0932f", x + Math.cos(q) * 0.055, 0.1 + r() * 0.06, z + Math.abs(Math.sin(q)) * 0.055, 0, 0.012); } } folk(0.01, 0.1); folk(0.3, -0.1); },
    tulips: () => { kit.put(rbox(1.2, 0.96, 0.012, 0.05, 0.004), "#a9bf6a", 0, 0, 0, 0, 1, KIND.ground); const rows = ["#e0503f", "#f2b632", "#f28fa8", "#fff3e2", "#9a6bbd", "#f07f3a", "#e0503f", "#f2b632"]; rows.forEach((c, n) => { for (let q = 0; q < 26; q++) kit.put(ball(0), c, -0.54 + q * 0.043, 0.032, -0.4 + n * 0.115 + (r() - 0.5) * 0.02, q, [0.022, 0.024, 0.026], KIND.leaf, r()); }); folk(0, -0.34); folk(0.35, 0.02); kit.at(-0.46, 0.012, 0.44, 0, () => bench(0, 0)); },
    camp: () => {
      kit.put(disc(0.5, 0.012, 40, 0.004), GRASS, 0, 0, 0, 0, 1, KIND.ground); for (const [x, z, a, c] of [[-0.26, -0.14, 0.4, HONEY], [0.05, -0.26, 0, TERRA], [0.3, -0.06, -0.5, BLUE], [-0.3, 0.2, 0.9, SAGE]] as const) kit.at(x, 0.01, z, a + R, () => { kit.put(gable(0.26, 0.2, 0.15), c); kit.put(panel(), "#5b4636", 0.132, 0.045, 0, R, [0.07, 0.09, 1]); });
      kit.put(disc(0.05, 0.02, 12, 0.004), "#8d8577", 0.02, 0.01, 0.1); kit.put(cone(0.024, 0.002, 0.07, 6), "#ff9a3c", 0.02, 0.025, 0.1, 0, 1, KIND.lamp); for (let n = 0; n < 5; n++) folk(0.02 + Math.cos(n * 1.25) * 0.11, 0.1 + Math.sin(n * 1.25) * 0.1); kit.at(0.24, 0.012, 0.28, 0.3, () => { kit.put(rbox(0.3, 0.13, 0.13, 0.03, 0.015), CREAM, 0, 0.03, 0); kit.put(box(), TERRA, 0, 0.06, 0, 0, [0.302, 0.025, 0.132]); kit.put(box(), GLASS, -0.02, 0.105, 0, 0, [0.18, 0.035, 0.132]); }); around(9, 0.42, 0.48, (x, z) => { if (z < 0.25) tree(x, z, 0.8); }); glow(0.02, 0.15, 0.12, 0.5, 1.2, "#ff9a4a");
    },
    boatyard: () => {
      base(0.95, 0.8, "#e6d3ad"); kit.at(-0.16, 0.02, -0.16, 0, () => { kit.put(rbox(0.42, 0.3, 0.2, 0.01, 0.008), "#7f9fb8"); kit.put(gable(0.48, 0.36, 0.13), WHITE, 0, 0.2, 0); kit.put(panel(), "#42566f", 0, 0.08, 0.152, 0, [0.24, 0.16, 1]); }); for (const [x, z, a, c, s] of [[0.28, -0.14, 1.2, TERRA, HONEY], [0.3, 0.2, 0.2, NAVY, RED], [-0.12, 0.24, -0.1, SAGE, BLUE]] as const) kit.at(x, 0.055, z, a, () => boat(kit, c, s), 0.7); folk(0.08, 0.1, 0.02); folk(-0.3, 0.12, 0.02);
    },
    "dog-park": () => { kit.put(disc(0.36, 0.012, 32, 0.004), "#a9c26c", 0, 0, 0, 0, 1, KIND.ground); for (let n = 0; n < 26; n++) { const a = (n / 26) * 6.283; kit.put(box(), WHITE, Math.cos(a) * 0.34, 0.01, Math.sin(a) * 0.34, -a, [0.008, 0.055, 0.02]); } kit.put(band(0.34, 0.005), WHITE, 0, 0.05, 0); for (let n = 0; n < 6; n++) beast(pick(["#b9814f", "#f3e6cf", "#4a3b32", "#d9a25a"]), (r() - 0.5) * 0.4, (r() - 0.5) * 0.4, r() * 6, 0.42); for (let n = 0; n < 3; n++) folk((r() - 0.5) * 0.4, (r() - 0.5) * 0.4); kit.put(hoop(0.045, 0.007, 6.283, 20), RED, 0.12, 0.08, -0.05, 0.5); kit.at(-0.12, 0.01, 0.08, 0.3, () => kit.put(gable(0.16, 0.1, 0.06), HONEY)); },
    picnic: () => { for (let n = 0; n < 4; n++) { const a = n * 1.57 + r(), q = 0.12 + r() * 0.16, x = Math.cos(a) * q, z = Math.sin(a) * q, c = [RED, BLUE, HONEY, SAGE][n]; kit.at(x, 0.004, z, a, () => { kit.put(rbox(0.17, 0.13, 0.008, 0.01, 0.003), WHITE, 0, 0, 0, 0, 1, KIND.ground); for (const e of [-0.055, 0, 0.055]) flat(0.028, 0.128, c, e, 0.0075, 0); kit.put(rbox(0.04, 0.03, 0.025, 0.006, 0.004), "#b98a5a", 0.03, 0.01, 0); }); folk(x - 0.05, z - 0.03); folk(x + 0.07, z + 0.02); } around(8, 0.36, 0.42, (x, z) => { if (z < 0.2) tree(x, z, 0.75 + r() * 0.3); else bush(x, z); }); },
    statue: () => { kit.put(disc(0.17, 0.02, 28, 0.005), "#fff6e6"); kit.put(rbox(0.12, 0.12, 0.14, 0.01, 0.008), CREAM, 0, 0.015, 0); kit.at(0, 0.15, 0, 0.3, () => person(kit, "#a98b52", "#b7985c", "#a98b52", "#93784a"), 1.55); for (let n = 0; n < 8; n++) bush(Math.cos(n * 0.785) * 0.135, Math.sin(n * 0.785) * 0.135, 0.4, 0.012, n % 2 ? "#e58a3c" : LEAF); },
    helipad: () => { kit.put(disc(0.34, 0.02, 40, 0.006), "#c9bda6", 0, 0, 0, 0, 1, KIND.ground); kit.put(ring(0.27, 0.29), HONEY, 0, 0.0215, 0, 0, 1, KIND.ground); for (const e of [-0.06, 0.06]) flat(0.025, 0.17, WHITE, e, 0.0205, 0); flat(0.12, 0.025, WHITE, 0, 0.0205, 0); kit.at(0.02, 0.03, 0, 0.5, () => { kit.put(ball(2), RED, 0.04, 0.09, 0, 0, [0.1, 0.06, 0.055]); kit.put(ball(1), GLASS, 0.1, 0.095, 0, 0, [0.05, 0.042, 0.044]); kit.put(box(), RED, -0.13, 0.095, 0, 0, [0.2, 0.02, 0.016]); kit.put(box(), WHITE, -0.22, 0.09, 0, 0, [0.03, 0.07, 0.008]); for (const a of [0.4, 0.4 + R]) kit.put(box(), "#4b5563", 0.03, 0.165, 0, a, [0.42, 0.005, 0.018]); for (const e of [-0.045, 0.045]) kit.put(box(), "#4b5563", 0.03, 0.01, e, 0, [0.17, 0.008, 0.008]); }); for (let n = 0; n < 8; n++) kit.put(ball(0), "#ffe9b0", Math.cos(n * 0.785) * 0.315, 0.025, Math.sin(n * 0.785) * 0.315, 0, 0.012, KIND.lamp); },
    substation: () => {
      base(0.88, 0.76, "#d3cbb8"); for (const x of [-0.24, 0, 0.24]) kit.at(x, 0.02, 0.08, 0, () => { kit.put(rbox(0.13, 0.18, 0.13, 0.01, 0.008), "#9fb0a8"); for (const z of [-0.05, 0, 0.05]) { kit.put(cone(0.013, 0.007, 0.08, 8), "#c98a5a", 0, 0.13, z); } });
      for (const x of [-0.3, 0.3]) kit.at(x, 0.02, -0.22, 0, () => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.at(a * 0.05, 0, b * 0.05, 0, () => { kit.matrix.multiply(new T.Matrix4().makeRotationZ(a * 0.07)).multiply(new T.Matrix4().makeRotationX(-b * 0.07)); kit.put(box(), "#8b97a5", 0, 0, 0, 0, [0.01, 0.62, 0.01]); }); for (const y of [0.36, 0.48]) kit.put(box(), "#8b97a5", 0, y, 0, 0, [0.3 - (y - 0.36), 0.012, 0.012]); }); for (const y of [0.35, 0.47]) for (const z of [-0.23, -0.21]) kit.put(box(), "#4b5563", 0, y, z, 0, [0.6, 0.004, 0.004]); for (let n = 0; n < 12; n++) kit.put(box(), HONEY, -0.4 + n * 0.073, 0.02, 0.34, 0, [0.008, 0.07, 0.008]);
    },
  };
  return Object.fromEntries(Object.entries(make).map(([k, f]) => [k, (x: number, z: number, a: number) => kit.at(x, 0, z, a, f)]));
}

/** Small things on the footpaths, facing the street. */
export function furniture(kit: Kit, r: () => number) {
  const kinds: Array<() => void> = [
    () => { kit.put(cone(0.026, 0.026, 0.1, 12), RED); kit.put(ball(1), RED, 0, 0.1, 0, 0, [0.028, 0.016, 0.028]); kit.put(box(), "#3a2a22", 0, 0.075, 0.025, 0, [0.028, 0.006, 0.006]); },
    () => { kit.put(rbox(0.075, 0.075, 0.2, 0.008, 0.006), RED); kit.put(panel(), "#bfe0ea", 0, 0.1, 0.0385, 0, [0.05, 0.13, 1], KIND.window, 0.1); kit.put(rbox(0.085, 0.085, 0.02, 0.01, 0.006), RED, 0, 0.195, 0); },
    () => { for (const [x, c] of [[-0.045, "#5f93b0"], [0, "#8fa65c"], [0.045, HONEY]] as const) { kit.put(rbox(0.036, 0.036, 0.06, 0.006, 0.005), c, x); kit.put(rbox(0.04, 0.04, 0.012, 0.006, 0.004), WHITE, x, 0.058, 0); } },
    () => { for (let n = 0; n < 4; n++) { kit.at(-0.075 + n * 0.05, 0.028, 0, R + 0.2, () => { for (const e of [-0.035, 0.035]) kit.put(hoop(0.024, 0.004, 6.283, 14), "#3a3f4a", e); kit.put(box(), [RED, BLUE, HONEY, LEAF][n], 0, 0.018, 0, 0, [0.075, 0.007, 0.006]); kit.put(box(), "#3a3f4a", 0.03, 0.02, 0, 0, [0.006, 0.04, 0.006]); }); } },
    () => { kit.put(rbox(0.17, 0.12, 0.14, 0.01, 0.008), [SAGE, BLUE, TERRA][Math.floor(r() * 3)]); kit.put(panel(), "#ffe2ae", 0, 0.085, 0.063, 0, [0.12, 0.06, 1], KIND.lamp, 0.2); kit.put(rbox(0.21, 0.17, 0.02, 0.01, 0.006), WHITE, 0, 0.14, 0.01); kit.at(0.13, 0, 0.05, 0.5, () => person(kit, "#e0803c", "#c98d62", "#3a2a22")); },
    () => { kit.put(rbox(0.16, 0.05, 0.045, 0.008, 0.006), CREAM); for (let n = 0; n < 5; n++) kit.put(ball(1), ["#e58a3c", LEAF, "#f2a0b2"][n % 3], -0.06 + n * 0.03, 0.055, 0, 0, 0.022, KIND.leaf, r()); },
    () => { kit.at(0, 0, 0, 0, () => { kit.put(rbox(0.24, 0.11, 0.12, 0.02, 0.012), [HONEY, "#f2a0b2", SAGE][Math.floor(r() * 3)], 0, 0.03, 0); kit.put(panel(), "#ffe2ae", 0.02, 0.105, 0.057, 0, [0.13, 0.055, 1], KIND.lamp, 0.2); kit.put(box(), WHITE, 0.02, 0.14, 0.085, 0, [0.15, 0.008, 0.06]); for (const e of [-0.075, 0.075]) kit.put(box(), "#2c2f3a", e, 0, 0, 0, [0.045, 0.045, 0.112]); }); for (const e of [-0.04, 0.06]) kit.at(e, 0, 0.13, r() * 6, () => person(kit, FOLK[Math.floor(r() * FOLK.length)], "#c98d62", "#3a2a22")); },
    () => { kit.put(cone(0.012, 0.01, 0.24, 8), NAVY); kit.at(0, 0.27, 0, 0, () => kit.at(0, 0, -0.01, 0, () => kit.put(disc(0.042, 0.022, 20, 0.004), "#fff3cf", 0, 0, 0, 0, 1, KIND.lamp, 0.2), 1, R)); kit.put(box(), NAVY, 0, 0.268, 0.014, 0, [0.005, 0.028, 0.003]); kit.put(box(), NAVY, 0.009, 0.266, 0.014, 0, [0.02, 0.005, 0.003]); },
  ];
  /** Which one, by weight. Kiosks and food vans need room, so they stay off the footpaths. */
  return (x: number, z: number, a: number, wide = false) => { const q = r(), n = wide ? (q < 0.5 ? 4 : 6) : q < 0.12 ? 0 : q < 0.2 ? 1 : q < 0.4 ? 2 : q < 0.62 ? 3 : q < 0.9 ? 5 : 7; kit.at(x, 0.01, z, a, kinds[n]); };
}

/** What lies along both banks, clear of the two lanes the boats use. */
export function riverside(kit: Kit, r: () => number) {
  const pick = <V,>(v: V[]) => v[Math.floor(r() * v.length)], WET = -0.2, PLANK = "#d9b98a", HULLS = [TERRA, HONEY, "#5f93b0", WHITE, "#c95f4a", SAGE];
  const skin = ["#f0c49b", "#c98d62", "#8f5f3f"];
  const rowing = () => { kit.put(rbox(0.19, 0.075, 0.035, 0.035, 0.01), pick(HULLS)); kit.put(rbox(0.15, 0.05, 0.004, 0.022, 0.002), "#8a6540", 0, 0.034, 0); for (const x of [-0.035, 0.035]) kit.put(box(), PLANK, x, 0.035, 0, 0, [0.016, 0.006, 0.062]); };
  /** Things as [how much room they need from the boats' lanes, length along the bank, what to build; z points away from the bank]. */
  const moored: Record<string, [number, number, () => void]> = {
    houseboat: [0.2, 0.62, () => kit.at(0, 0, 0.1, 0, () => { const c = pick(["#c65f42", "#3f6f8f", "#6f8f52", "#e0932f"]); kit.put(rbox(0.46, 0.15, 0.05, 0.04, 0.012), c); kit.put(rbox(0.3, 0.11, 0.085, 0.012, 0.008), "#fff6e4", -0.03, 0.048, 0); for (let n = 0; n < 3; n++) for (const e of [0, Math.PI]) kit.put(panel(), GLASS, -0.13 + n * 0.095, 0.095, e ? -0.0565 : 0.0565, e, [0.055, 0.04, 1], KIND.window, 0.5); kit.put(rbox(0.33, 0.135, 0.014, 0.014, 0.006), c, -0.03, 0.132, 0); for (let n = 0; n < 4; n++) kit.put(ball(1), pick(["#e58a3c", LEAF, "#f2a0b2"]), -0.12 + n * 0.055, 0.153, 0.01, 0, 0.02, KIND.leaf, r()); kit.put(cone(0.01, 0.01, 0.05, 6), "#5b4a40", 0.09, 0.145, -0.02); kit.put(box(), PLANK, 0.17, 0.05, -0.1, 0, [0.04, 0.008, 0.1]); })],
    yacht: [0.17, 0.56, () => kit.at(0, 0, 0.09, r() < 0.5 ? 0 : Math.PI, () => boat(kit, pick(HULLS), WHITE), 0.78)],
    launch: [0.17, 0.5, () => kit.at(0, 0, 0.09, r() < 0.5 ? 0 : Math.PI, () => boat(kit, pick(HULLS)), 0.78)],
    jetty: [0.2, 0.5, () => { kit.put(box(), PLANK, 0, 0.1, 0.09, 0, [0.055, 0.014, 0.2]); for (const z of [0.03, 0.17]) for (const x of [-0.024, 0.024]) kit.put(cone(0.006, 0.006, 0.12, 6), "#a5794a", x, 0, z); for (const e of [-1, 1]) kit.at(e * 0.13, 0, 0.09, (r() - 0.5) * 0.3, rowing); }],
    lilies: [0.08, 0.3, () => { for (let n = 0; n < 8; n++) { const x = (r() - 0.5) * 0.24, z = 0.03 + r() * 0.1; kit.put(disc(0.018 + r() * 0.016, 0.006, 12, 0.002), pick(["#7f9f4f", "#93ae5c", "#6b8d48"]), x, 0.012, z); if (r() < 0.35) kit.put(ball(1), pick(["#f4b6c6", "#fff3e0"]), x, 0.026, z, 0, [0.012, 0.01, 0.012]); } }],
    reeds: [0.02, 0.24, () => { for (let n = 0; n < 9; n++) { const h = 0.12 + r() * 0.1; kit.put(cone(0.006, 0.002, h, 5), pick(["#8aa556", "#a5b765", "#7f9f4f"]), (r() - 0.5) * 0.16, 0, r() * 0.04); if (n % 3 === 0) kit.put(rbox(0.011, 0.011, 0.034, 0.005, 0.002), "#8a5a34", (r() - 0.5) * 0.14, h * 0.85, r() * 0.03); } }],
    angler: [0.02, 0.4, () => { kit.at(0, 0.21, -0.05, -R, () => person(kit, pick(FOLK), pick(skin), "#6b4530"), 1.12); kit.at(0.012, 0.3, -0.03, 0, () => kit.put(box(), "#8a5a34", 0, 0, 0.07, 0, [0.005, 0.005, 0.16]), 1, -0.35); kit.put(rbox(0.05, 0.035, 0.03, 0.006, 0.004), "#5f93b0", 0.07, 0.21, -0.05); }],
  };
  for (const near of [true, false]) for (let s = 0.9; s < RIVER.length - 0.4; ) {
    const h = bank(s, near), room = h - 0.29, [x, z] = along(RIVER, s), side = near ? 1 : -1, q = r();
    const shut = BRIDGES.some((b) => Math.hypot(b.x - x, b.z - z) < b.half + 0.1) || SWANS.some(([a, n]) => n === near && Math.abs(a - s) < 0.4) || h > 0.95 || Math.abs(bank(s + 0.3, near) - h) > 0.2 || Math.abs(bank(s - 0.3, near) - h) > 0.2;
    if (shut) { s += 0.12; continue; }
    const kind = q < 0.13 ? "houseboat" : q < 0.25 ? "yacht" : q < 0.36 ? "launch" : q < 0.5 ? "jetty" : q < 0.7 ? "lilies" : q < 0.88 ? "reeds" : "angler", [need, long, build] = moored[kind];
    if (room < need) { s += 0.06; continue; }
    // Everything is built with the bank behind it.
    const m = s + long / 2, [mx, mz, ex, ez] = along(RIVER, m), o = (Math.min(h, bank(m, near)) - 0.012) * side;
    kit.at(mx - ez * o, WET, mz + ex * o, Math.atan2(-ez, ex) + (near ? Math.PI : 0), build);
    s += long + 0.03 + r() * 0.12;
  }
  // Buoys between the lanes and the moorings, where the river is wide.
  for (let s = 1.5; s < RIVER.length; s += 1.45) for (const side of [-1, 1]) { const [x, z, dx, dz] = along(RIVER, s), o = side * 0.3; if (bank(s, side > 0) < 0.6 || BRIDGES.some((b) => Math.hypot(b.x - x, b.z - z) < b.half + 0.1)) continue; kit.at(x - dz * o, WET + 0.008, z + dx * o, 0, () => { kit.put(cone(0.02, 0.008, 0.05, 10), side > 0 ? "#d8453a" : "#4d9a5a"); kit.put(ball(1), "#fff1c9", 0, 0.056, 0, 0, 0.009, KIND.lamp, 0.2); }); }
  // A small marina beside the whale.
  kit.at(3.62, WET, 2.02, 0.12, () => {
    kit.put(rbox(0.075, 1.0, 0.075, 0.01, 0.008), PLANK);
    for (let n = 0; n < 4; n++) for (const e of [-1, 1]) { const z = -0.38 + n * 0.25; kit.put(rbox(0.2, 0.026, 0.066, 0.006, 0.004), PLANK, e * 0.13, 0, z + 0.115); if (n * 2 + e !== 4) kit.at(e * 0.235, 0, z, e > 0 ? 0 : Math.PI, () => (n % 2 ? boat(kit, HULLS[(n * 2 + e + 6) % 6]) : boat(kit, HULLS[(n * 2 + e + 6) % 6], WHITE)), 0.68); }
    for (const z of [-0.45, 0, 0.45]) kit.put(ball(1), "#ffe9b8", 0, 0.095, z, 0, 0.016, KIND.lamp);
  });
  for (const [x, z, a, c] of [[6.75, 3.05, 0.5, 1], [7.15, 3.75, -0.7, 0]] as const) kit.at(x, WET, z, a, () => boat(kit, HULLS[c], c ? WHITE : "#f3c98a"), 0.85);
}
