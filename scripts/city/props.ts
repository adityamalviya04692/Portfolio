// Small things that both stand in the rendered city and move about in the live one.
import * as T from "three";
import { ball, box, cone, disc, Kit, KIND, rbox, turn } from "./kit";

const NAVY = "#24375a", CREAM = "#fbf1df", GLASS = "#5d7694";

/** Points along +x. */
export function car(kit: Kit, color: string, bus = false) {
  if (bus) {
    kit.put(rbox(0.46, 0.15, 0.15, 0.035, 0.02), color, 0, 0.03, 0);
    kit.put(rbox(0.4, 0.13, 0.02, 0.03, 0.008), CREAM, 0, 0.178, 0);
    kit.put(box(), GLASS, 0, 0.105, 0, 0, [0.4, 0.048, 0.154]);
    kit.put(box(), GLASS, 0.001, 0.105, 0, 0, [0.463, 0.048, 0.11]);
    for (const x of [-0.14, 0.14]) kit.put(box(), "#2c2f3a", x, 0, 0, 0, [0.07, 0.06, 0.152]);
  } else {
    kit.put(rbox(0.25, 0.125, 0.06, 0.035, 0.018), color, 0, 0.022, 0);
    kit.put(rbox(0.145, 0.108, 0.058, 0.03, 0.02), GLASS, -0.012, 0.074, 0);
    kit.put(rbox(0.11, 0.095, 0.014, 0.025, 0.006), color, -0.012, 0.124, 0);
    for (const x of [-0.075, 0.075]) kit.put(box(), "#2c2f3a", x, 0, 0, 0, [0.05, 0.045, 0.128]);
  }
  const nose = bus ? 0.231 : 0.126;
  for (const z of [-0.04, 0.04]) {
    kit.put(box(), "#fff3cf", nose, 0.045, z, 0, [0.006, 0.016, 0.024], KIND.lamp);
    kit.put(box(), "#d8432f", -nose, 0.045, z, 0, [0.006, 0.016, 0.024], KIND.lamp, 0.1);
  }
}
export function person(kit: Kit, coat: string, skin: string, hair: string, legs = NAVY) {
  for (const s of [-1, 1]) { kit.put(box(), legs, 0, 0, s * 0.0105, 0, [0.017, 0.052, 0.015]); kit.put(box(), "#3a2a22", 0.005, 0, s * 0.0105, 0, [0.026, 0.009, 0.0155]); kit.put(box(), coat, 0, 0.058, s * 0.0315, 0, [0.013, 0.044, 0.0085]); }
  kit.put(turn([[0, 0], [0.023, 0], [0.0255, 0.02], [0.02, 0.06], [0, 0.068]], 9), coat, 0, 0.0505, 0);
  kit.put(ball(1), skin, 0, 0.134, 0, 0, 0.021);
  kit.put(ball(1), hair, -0.004, 0.142, 0, 0, [0.021, 0.017, 0.021]);
}
export function boat(kit: Kit, hull: string, sail?: string) {
  const s = new T.Shape().moveTo(-0.2, -0.07).lineTo(0.1, -0.07).quadraticCurveTo(0.2, -0.05, 0.25, 0).quadraticCurveTo(0.2, 0.05, 0.1, 0.07).lineTo(-0.2, 0.07).closePath();
  const geo = new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }).rotateX(-Math.PI / 2);
  kit.put(geo, hull, 0, 0, 0);
  kit.put(rbox(0.3, 0.1, 0.012, 0.03, 0.004), "#f3d9ae", -0.02, 0.058, 0);
  if (sail) {
    kit.put(cone(0.008, 0.006, 0.5, 6), "#b98a5a", 0.02, 0.06, 0);
    const tri = new T.Shape().moveTo(0, 0).lineTo(-0.2, 0.02).quadraticCurveTo(-0.09, 0.2, 0, 0.4).closePath();
    const jib = new T.Shape().moveTo(0.03, 0.02).lineTo(0.17, 0.02).quadraticCurveTo(0.09, 0.14, 0.03, 0.3).closePath();
    for (const [shape, c] of [[tri, sail], [jib, CREAM]] as const) kit.put(new T.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: false }), c, 0.012, 0.1, 0);
  } else {
    kit.put(rbox(0.13, 0.085, 0.07, 0.02, 0.012), CREAM, -0.05, 0.066, 0);
    kit.put(rbox(0.15, 0.1, 0.014, 0.025, 0.006), "#e08a3c", -0.05, 0.135, 0);
    kit.put(box(), GLASS, -0.05, 0.09, 0, 0, [0.1, 0.026, 0.088]);
  }
}
export function carriage(kit: Kit, color: string, head = 0) {
  kit.put(rbox(0.62, 0.17, 0.17, 0.05, 0.03), CREAM, 0, 0, 0);
  kit.put(rbox(0.622, 0.173, 0.05, 0.05, 0.014), color, 0, 0.012, 0);
  kit.put(box(), "#40587c", 0, 0.085, 0, 0, [0.53, 0.045, 0.173], KIND.window);
  if (head) kit.put(box(), "#40587c", head * 0.305, 0.085, 0, 0, [0.012, 0.05, 0.12]);
}
/** 0 round, 1 poplar, 2 autumn, 3 pine, 4 palm, 5 cherry, 6 wide oak. */
export function blossom(kit: Kit, kind: number, s: number, rnd: number) {
  const greens = ["#7f9f4f", "#93ae5c", "#6b8d48", "#a5b765"];
  const leaf = kind === 2 ? "#e39a45" : kind === 5 ? (rnd < 0.5 ? "#eda6b0" : "#f3bcc0") : greens[Math.floor(rnd * 4)];
  if (kind === 3) {
    const pine = ["#4f7c4c", "#5f8a52", "#46704a", "#6b9459"][Math.floor(rnd * 4)]; kit.put(cone(0.014, 0.012, 0.08 * s, 6), "#8f6242");
    for (const [y, q, h] of [[0.05, 0.095, 0.15], [0.135, 0.075, 0.13], [0.215, 0.052, 0.13]]) kit.put(cone(q, 0.004, h, 9), pine, 0, y * s, 0, rnd * 6 + y * 9, s, KIND.leaf, rnd);
    return;
  }
  if (kind === 4) {
    kit.put(cone(0.014, 0.009, 0.3 * s, 6), "#b98a5a"); const c = rnd < 0.5 ? "#7f9f4f" : "#8fae58";
    for (let n = 0; n < 7; n++) { const a = rnd * 6 + n * 0.898; kit.put(ball(1), c, Math.cos(a) * 0.066 * s, (0.3 - (n % 2) * 0.014) * s, -Math.sin(a) * 0.066 * s, a, [0.078 * s, 0.013 * s, 0.022 * s], KIND.leaf, rnd); }
    kit.put(ball(1), "#d9a04a", 0, 0.288 * s, 0, 0, 0.018 * s); return;
  }
  if (kind === 6) {
    kit.put(cone(0.024, 0.016, 0.16 * s, 7), "#96683f");
    for (const [x, y, z, q] of [[0, 0.25, 0, 0.125], [0.1, 0.21, 0.02, 0.09], [-0.1, 0.215, 0.03, 0.095], [0.02, 0.2, 0.09, 0.085], [-0.03, 0.3, -0.03, 0.085]]) kit.put(ball(1), leaf, x * s, y * s, z * s, rnd * 6, [q * s, q * 0.86 * s, q * s], KIND.leaf, rnd);
    return;
  }
  if (kind === 1) {
    kit.put(cone(0.014, 0.012, 0.08 * s, 6), "#a5754a");
    kit.put(turn([[0, 0], [0.072, 0.02], [0.08, 0.07], [0.05, 0.22], [0.012, 0.34], [0, 0.35]], 12), leaf, 0, 0.05 * s, 0, 0, s, KIND.leaf, rnd);
    return;
  }
  kit.put(cone(0.017, 0.012, 0.15 * s, 6), "#a5754a");
  kit.put(ball(2), leaf, 0, 0.23 * s, 0, rnd * 6, [0.115 * s, 0.108 * s, 0.115 * s], KIND.leaf, rnd);
  kit.put(ball(1), leaf, 0.055 * s, 0.17 * s, 0.045 * s, 0, 0.068 * s, KIND.leaf, rnd);
  kit.put(ball(1), leaf, -0.06 * s, 0.185 * s, 0.03 * s, 0, 0.06 * s, KIND.leaf, rnd);
}
/** The desk lamp, grown up into a street light. */
export function lamp(kit: Kit) {
  kit.put(disc(0.03, 0.015, 10, 0.004), "#e0a03c");
  kit.put(cone(0.008, 0.007, 0.34, 6), "#e0a03c");
  kit.put(turn([[0, 0], [0.047, 0], [0.045, 0.012], [0.012, 0.05], [0, 0.05]], 12), "#eba944", 0, 0.325, 0, 0, 1, KIND.lamp, 0.2);
  kit.put(ball(1), "#fff1c9", 0, 0.327, 0, 0, [0.03, 0.014, 0.03], KIND.lamp);
}
