// Everything that moves on the live page, packed small: shapes only, the page does the moving.
import * as T from "three";
import { ball, box, cone, disc, hoop, Kit, KIND, panel, rbox, turn } from "./kit";
import { boat, car, carriage, person } from "./props";
import { airliner } from "./places";

const R = Math.PI / 2, PAINT = "#ffffff", CREAM = "#fbf1df", HONEY = "#e9ab49", TERRA = "#d2794a", NAVY = "#24375a", GLASS = "#5d7694";

export function movers() {
  const list: Record<string, (kit: Kit) => void> = {
    car: (k) => car(k, PAINT),
    bus: (k) => car(k, PAINT, true),
    truck: (k) => { k.put(rbox(0.3, 0.145, 0.17, 0.012, 0.01), PAINT, -0.06, 0.035, 0); k.put(rbox(0.1, 0.135, 0.12, 0.025, 0.016), CREAM, 0.15, 0.03, 0); k.put(box(), GLASS, 0.17, 0.095, 0, 0, [0.064, 0.04, 0.138]); for (const x of [-0.14, 0.13]) k.put(box(), "#2c2f3a", x, 0, 0, 0, [0.06, 0.055, 0.148]); for (const z of [-0.045, 0.045]) { k.put(box(), "#fff3cf", 0.201, 0.05, z, 0, [0.006, 0.016, 0.024], KIND.lamp); k.put(box(), "#d8432f", -0.212, 0.05, z, 0, [0.006, 0.016, 0.024], KIND.lamp, 0.1); } },
    ambulance: (k) => { k.put(rbox(0.29, 0.135, 0.14, 0.03, 0.018), "#fffdf8", 0, 0.025, 0); k.put(box(), "#e0483c", -0.02, 0.075, 0, 0, [0.2, 0.022, 0.1375]); k.put(box(), GLASS, 0.09, 0.1, 0, 0, [0.09, 0.04, 0.138]); for (const x of [-0.09, 0.09]) k.put(box(), "#2c2f3a", x, 0, 0, 0, [0.055, 0.05, 0.138]); k.put(box(), "#ff4a3a", 0.03, 0.163, -0.03, 0, [0.03, 0.022, 0.045], KIND.lamp, 0.6); k.put(box(), "#4a8cff", 0.03, 0.163, 0.03, 0, [0.03, 0.022, 0.045], KIND.lamp, 0.8); },
    person: (k) => person(k, PAINT, "#d9a273", "#4a3226"),
    cyclist: (k) => { for (const x of [-0.055, 0.055]) k.at(x, 0.036, 0, 0, () => k.put(hoop(0.032, 0.006, 6.283, 14), "#39424f")); k.put(box(), HONEY, 0, 0.05, 0, 0, [0.1, 0.01, 0.01]); k.put(box(), HONEY, 0.045, 0.05, 0, 0, [0.009, 0.05, 0.009]); k.at(-0.01, 0.04, 0, 0, () => person(k, PAINT, "#c98d62", "#e9ab49")); },
    dog: (k) => { k.put(ball(1), "#b98a5a", 0, 0.032, 0, 0, [0.032, 0.016, 0.014]); k.put(ball(1), "#b98a5a", 0.034, 0.045, 0, 0, 0.014); for (const x of [-0.018, 0.018]) k.put(box(), "#a5754a", x, 0, 0, 0, [0.007, 0.026, 0.02]); },
    boat: (k) => boat(k, PAINT),
    sail: (k) => boat(k, PAINT, "#fffaf0"),
    row: (k) => { k.put(rbox(0.21, 0.08, 0.036, 0.038, 0.01), PAINT); k.put(rbox(0.17, 0.054, 0.004, 0.024, 0.002), "#8a6540", 0, 0.035, 0); k.at(-0.01, 0.012, 0, 0, () => person(k, "#d8453a", "#c98d62", "#4a3226")); for (const e of [-1, 1]) k.at(0, 0.045, 0, e * 0.25, () => { k.put(box(), "#b98a5a", 0, 0, e * 0.09, 0, [0.007, 0.006, 0.15]); k.put(box(), "#fffaf0", 0, -0.004, e * 0.165, 0, [0.02, 0.006, 0.036]); }); },
    swan: (k) => { k.put(ball(1), "#fffdf8", 0, 0.02, 0, 0, [0.038, 0.021, 0.024]); k.put(ball(1), "#fffdf8", -0.033, 0.032, 0, 0, [0.014, 0.01, 0.012]); k.put(cone(0.009, 0.007, 0.052, 7), "#fffdf8", 0.03, 0.02, 0); k.put(ball(1), "#fffdf8", 0.034, 0.075, 0, 0, [0.013, 0.011, 0.01]); k.put(box(), "#e8892f", 0.05, 0.07, 0, 0, [0.014, 0.007, 0.008]); },
    ferry: (k) => { k.at(0, 0, 0, 0, () => boat(k, PAINT), [1.9, 1.3, 1.7]); k.put(rbox(0.36, 0.14, 0.05, 0.02, 0.01), CREAM, -0.08, 0.25, 0); k.put(cone(0.03, 0.028, 0.1, 10), TERRA, -0.16, 0.29, 0); },
    metro: (k) => carriage(k, PAINT, 1),
    metroMid: (k) => carriage(k, PAINT, 0),
    wheel: (k) => { for (const z of [-0.045, 0.045]) { k.at(0, 0, z, 0, () => { k.put(hoop(0.62, 0.013, 6.283, 40), CREAM); k.put(hoop(0.4, 0.008, 6.283, 32), HONEY); }); for (let n = 0; n < 10; n++) k.at(0, 0, z, 0, () => { k.matrix.multiply(new T.Matrix4().makeRotationZ((n / 10) * 6.283)); k.put(box(), CREAM, 0, 0, 0, 0, [0.011, 0.62, 0.011]); k.put(ball(1), "#ffe2a0", 0, 0.62, 0, 0, 0.02, KIND.lamp); }); } k.at(0, 0, -0.07, 0, () => k.put(disc(0.05, 0.14, 16, 0.01), HONEY), 1, R); },
    cabin: (k) => { k.put(rbox(0.1, 0.09, 0.075, 0.03, 0.02), PAINT, 0, -0.12, 0); k.put(turn([[0, 0], [0.066, 0], [0.03, 0.035], [0, 0.04]], 12), CREAM, 0, -0.04, 0); k.put(box(), "#7189a6", 0, -0.09, 0, 0, [0.104, 0.03, 0.094]); },
    blades: (k) => { for (let n = 0; n < 3; n++) { const s = new T.Shape().moveTo(-0.012, 0).quadraticCurveTo(-0.045, 0.14, -0.006, 0.52).lineTo(0.006, 0.52).quadraticCurveTo(0.018, 0.2, 0.014, 0).closePath(); k.at(0, 0, 0, 0, () => { k.matrix.multiply(new T.Matrix4().makeRotationZ((n / 3) * 6.283)); k.add(new T.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 6 }), "#fffaf0"); }); } k.put(ball(2), CREAM, 0, 0, 0.005, 0, [0.032, 0.032, 0.05]); },
    jib: (k) => { for (const z of [-0.035, 0.035]) k.put(box(), HONEY, 0.32, 0, z, 0, [1.25, 0.018, 0.012]); k.put(box(), HONEY, 0.32, 0.06, 0, 0, [1.1, 0.014, 0.014]); for (let x = -0.25; x < 0.92; x += 0.1) k.put(box(), HONEY, x, 0.005, 0, 0.7, [0.09, 0.05, 0.009]); k.put(rbox(0.13, 0.11, 0.1, 0.01, 0.008), "#8a8f98", -0.26, -0.08, 0); k.put(rbox(0.08, 0.08, 0.1, 0.015, 0.01), CREAM, 0.03, -0.1, 0.06); k.put(box(), NAVY, 0.68, -0.46, 0, 0, [0.006, 0.46, 0.006]); k.put(rbox(0.16, 0.06, 0.04, 0.008, 0.006), "#cc6a45", 0.68, -0.5, 0); },
    plane: (k) => airliner(k, TERRA),
    balloon: (k) => { k.put(turn([[0, 0], [0.07, 0.02], [0.2, 0.2], [0.27, 0.4], [0.24, 0.58], [0.13, 0.69], [0, 0.72]], 20), PAINT, 0, 0.16, 0); for (let n = 0; n < 5; n++) k.at(0, 0.16, 0, (n / 5) * 6.283, () => k.put(turn([[0.071, 0.02], [0.203, 0.2], [0.273, 0.4], [0.243, 0.58], [0.131, 0.692]], 20), CREAM, 0, 0, 0, 0, [1, 1, 0.12])); k.put(rbox(0.09, 0.09, 0.07, 0.015, 0.01), "#b98a5a"); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.put(box(), "#8a5a3b", x * 0.038, 0.06, z * 0.038, 0, [0.005, 0.13, 0.005]); k.put(ball(1), "#ffb347", 0, 0.12, 0, 0, 0.02, KIND.lamp); },
    bird: (k) => { const w = new T.Shape([new T.Vector2(0.02, 0), new T.Vector2(-0.02, 0), new T.Vector2(-0.035, 0.1), new T.Vector2(-0.02, 0.1)]); for (const s of [1, -1]) k.add(new T.ExtrudeGeometry(w, { depth: 0.004, bevelEnabled: false }).rotateX(R * s * 0.8), "#fffdf6"); k.put(ball(1), "#fffdf6", 0, 0, 0, 0, [0.036, 0.011, 0.011]); },
    drop: (k) => k.put(ball(1), "#d6f1f6", 0, 0, 0),
    puff: (k) => k.put(ball(2), "#fffaf0", 0, 0, 0),
    pulse: (k) => k.put(ball(2), PAINT, 0, 0, 0, 0, 1, KIND.lamp),
  };
  void panel;
  const verts: number[] = [], index: number[] = [], parts: Record<string, [number, number]> = {};
  for (const [name, make] of Object.entries(list)) {
    const kit = new Kit(); make(kit);
    const P = kit.position.view, N = kit.normal.view, C = kit.color.view, I = kit.info.view, seen = new Map<string, number>(), from = index.length;
    for (let i = 0; i < P.length / 3; i++) {
      const c = [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]], paint = c.every((v) => v > 0.999) ? 1 : 0;
      const v = [...[0, 1, 2].map((q) => Math.round(P[i * 3 + q] * 8000)), Math.round((I[i * 2] === KIND.lamp ? 1 + I[i * 2 + 1] : 0) * 1000), ...[0, 1, 2].map((q) => Math.round(N[i * 3 + q] * 127)), ...c.map((q) => Math.round(Math.pow(q, 1 / 2.2) * 255)), paint];
      const key = v.join(); let id = seen.get(key);
      if (id === undefined) { seen.set(key, (id = verts.length / 11)); verts.push(...v); }
      index.push(id);
    }
    parts[name] = [from, index.length - from];
  }
  const count = verts.length / 11, head = new TextEncoder().encode(JSON.stringify({ count, parts })), pad = (4 - (head.length % 4)) % 4;
  const out = new ArrayBuffer(4 + head.length + pad + count * 16 + index.length * 2), view = new DataView(out);
  view.setUint32(0, head.length + pad, true); new Uint8Array(out, 4).set(head); for (let i = 0; i < pad; i++) view.setUint8(4 + head.length + i, 32);
  let o = 4 + head.length + pad;
  for (let i = 0; i < count; i++) { const v = verts.slice(i * 11, i * 11 + 11); for (let q = 0; q < 4; q++) view.setInt16(o + q * 2, v[q], true); for (let q = 0; q < 3; q++) view.setInt8(o + 8 + q, v[4 + q]); for (let q = 0; q < 3; q++) view.setUint8(o + 12 + q, v[7 + q]); view.setUint8(o + 15, v[10] * 255); o += 16; }
  if (count > 65535) throw new Error("too many corners"); for (const i of index) { view.setUint16(o, i, true); o += 2; }
  return new Uint8Array(out);
}
