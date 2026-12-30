// Names the way companies really put them up, at the size of the building they belong to: a storey tall at most.
import * as T from "three";
import { ball, box, cone, disc, Kit, KIND, panel, rbox, type Geo } from "./kit";
import { CELL, MARGIN, slab, type Mark } from "./marks";
import type { Landmark } from "../../src/components/skills-city/layout";

const NAVY = "#22365c", CREAM = "#fff7e8", STONE = "#efdfc2", STEEL = "#7d8794", DARK = "#1c2438", HONEY = "#e9ab49", TALL = 1.14, EM = 380, FOOT = 110;
type Wall = { path: Array<[number, number]>; low: number; top: number; open?: boolean };
/** Where a sign can be fixed to the building itself, in the building's own directions. */
export type Mount = { roof: [number, number, number, number]; walls: Wall[]; door: [number, number]; tall: number };
/** A sign on the ground: how wide it is, what its feet cover, where its face starts and ends, and how far it is turned from the building. */
export type Sign = { w: number; feet: number[]; low: number; high: number; yaw?: number; build(): void };

const pen = new OffscreenCanvas(CELL, CELL).getContext("2d", { willReadFrequently: true })!;
const setType = (g: OffscreenCanvasRenderingContext2D, px: number) => { g.font = `700 ${px}px "DM Sans"`; g.textBaseline = "alphabetic"; };
/** Width of a line of type, in ems. */
const measure = (text: string) => { setType(pen, EM); return pen.measureText(text).width / EM + text.length * 0.035; };
const glyphs = new Map<string, Geo>();
/** One letter as a solid: an em tall, standing on its baseline. */
function glyph(c: string) {
  let geo = glyphs.get(c);
  if (!geo) {
    pen.clearRect(0, 0, CELL, CELL); setType(pen, EM); pen.textAlign = "center"; pen.fillStyle = "#000"; pen.fillText(c, CELL / 2, CELL - MARGIN - FOOT); pen.textAlign = "left";
    const d = pen.getImageData(0, 0, CELL, CELL).data;
    geo = slab(new Float32Array(CELL * CELL).map((_, i) => d[i * 4 + 3] / 255), `letter ${c}`).translate(0, -FOOT / CELL, 0).scale(CELL / EM, CELL / EM, 1);
    glyphs.set(c, geo);
  }
  return geo;
}
const lightness = (c: string) => { const { r, g, b } = new T.Color(c); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const mix = (a: string, b: string, t: number) => `#${new T.Color(a).lerp(new T.Color(b), t).getHexString()}`;
const two = (v: number) => Math.round(v * 100) / 100;
/** Brands that paint their letters one by one. */
const PAINT: Record<string, string[]> = {
  "Google Cloud": ["#4285f4", "#ea4335", "#f5b400", "#4285f4", "#34a853", "#ea4335", "#5b6270"],
  Python: ["#3a76a8", "#3a76a8", "#3a76a8", "#f0b92c"],
};

export class Signs {
  /** Printed faces, one cell for each landmark. */
  readonly art = new OffscreenCanvas(4096, 4096);
  private readonly ink = this.art.getContext("2d")!;
  constructor(private readonly kit: Kit) {}

  /** Raised letters on one line, centred, standing on y = 0. */
  private letters(text: string, em: number, colors: string[], depth: number, lit = 0, from = 0) {
    const all = measure(text);
    [...text].forEach((c, i) => {
      if (c === " ") return;
      const a = measure(text.slice(0, i)), b = measure(text.slice(0, i + 1));
      this.kit.at(((a + b - all) / 2) * em, 0, 0, 0, () => this.kit.add(glyph(c), colors[Math.min(from + i, colors.length - 1)], lit ? KIND.lamp : KIND.plain, lit), [em, em * TALL, depth]);
    });
  }
  /** A printed face, `w` by `h`, centred on the origin and facing out. */
  private face(m: Mark, w: number, h: number, glow: number, draw: (g: OffscreenCanvasRenderingContext2D, u: number) => void) {
    const u = Math.min(1000 / w, 500 / h), x = (m.index % 4) * 1024 + 8, y = Math.floor(m.index / 4) * 512 + 6, g = this.ink;
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w * u, h * u); g.clip(); draw(g, u); g.restore();
    const p = panel().getAttribute("position").array, e = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) { e[i] = (x + (p[i] + 0.5) * w * u) / 4096; e[i + 1] = (y + (0.5 - p[i + 1]) * h * u) / 4096; }
    this.kit.at(0, 0, 0, 0, () => this.kit.add(panel(), "#fff", KIND.sign, glow, e), [w, h, 1]);
  }
  private logo(g: OffscreenCanvasRenderingContext2D, m: Mark, x: number, y: number, s: number) {
    const w = m.w * CELL, h = m.h * CELL, k = s / Math.max(w, h);
    g.imageSmoothingQuality = "high"; g.drawImage(m.icon, CELL / 2 - w / 2, CELL - MARGIN - h, w, h, x + (s - w * k) / 2, y + (s - h * k) / 2, w * k, h * k);
  }
  /** Logo beside the name, for a poster or a screen. */
  private board(l: Landmark, m: Mark, em: number, back: string, ink: string, tile: boolean, foot = "") {
    const rows = l.name.length > 10 ? l.name.split(" ") : [l.name], wide = Math.max(...rows.map(measure)) * em, row = em * 1.04, pad = 0.075, s = Math.max(em * 1.3, rows.length * row * 0.86), strip = foot ? 0.035 : 0;
    const w = wide + s + pad * 2.8, h = Math.max(s, rows.length * row) + pad * 1.5 + strip;
    return { w, h: h * TALL, draw: (g: OffscreenCanvasRenderingContext2D, u: number) => {
      g.scale(1, TALL); g.fillStyle = back; g.fillRect(0, 0, w * u, h * u); if (foot) { g.fillStyle = foot; g.fillRect(0, (h - strip) * u, w * u, strip * u); }
      const y = (h - strip - s) / 2, q = tile ? s * 0.14 : 0; if (tile) { g.fillStyle = "#fffdf8"; g.beginPath(); g.roundRect(pad * u, y * u, s * u, s * u, s * 0.2 * u); g.fill(); }
      this.logo(g, m, (pad + q) * u, (y + q) * u, (s - q * 2) * u); g.fillStyle = ink; setType(g, em * u); g.letterSpacing = `${0.02 * em * u}px`; g.textAlign = "left";
      rows.forEach((t, i) => g.fillText(t, (pad * 1.8 + s) * u, ((h - strip - rows.length * row) / 2 + i * row + em * 0.86) * u));
    } };
  }

  private shops = 0;
  /** A shopkeeper's board over the window: one of sixteen, printed once each. */
  shop(w: number, cell: number) {
    const words = ["BAKERY", "CAFE", "BOOKS", "PIZZA", "FLOWERS", "TOYS", "MUSIC", "BIKES", "TEA", "MARKET", "SHOES", "GELATO", "SUSHI", "PHARMACY", "TAILOR", "ART"], back = ["#c65f42", "#2f4a7c", "#6f8f52", "#d8453a", "#8a4f7d", "#e0932f", "#3f6f8f", "#4d7a5a"];
    const n = this.shops++ % 16, x = (cell % 4) * 1024 + (n % 4) * 256, y = Math.floor(cell / 4) * 512 + (n >> 2) * 128, g = this.ink, e: number[] = [], p = panel().getAttribute("position").array;
    if (this.shops <= 16) { g.fillStyle = back[n % 8]; g.fillRect(x, y, 256, 128); g.fillStyle = "#fff6e4"; setType(g, 74); g.letterSpacing = "2px"; g.textAlign = "center"; g.save(); g.translate(x + 128, y + 90); g.scale(Math.min(1, 220 / g.measureText(words[n]).width), 1); g.fillText(words[n], 0, 0); g.restore(); }
    for (let i = 0; i < p.length; i += 3) e.push((x + 3 + (p[i] + 0.5) * 250) / 4096, (y + 4 + (0.5 - p[i + 1]) * 120) / 4096, 0);
    this.kit.at(0, 0, 0, 0, () => this.kit.add(panel(), "#fff", KIND.sign, 0.6, new Float32Array(e)), [w, w * 0.32, 1]);
  }
  /** Letters fixed along the building's own wall, following its curve. Finds the clearest stretch at the front that is long enough. */
  private wall(l: Landmark, at: Mount) {
    const { kit } = this, wide = measure(l.name), STEP = 0.02;
    const skins = at.walls.map((w) => {
      const p = w.path, n = p.length, turn = p.reduce((s, [x, z], i) => { const [u, v] = p[(i + 1) % n]; return s + x * v - u * z; }, 0) > 0 ? 1 : -1, pts: number[][] = [];
      // Even steps along the whole wall, whatever the length of its pieces.
      const legs = (w.open ? p.slice(0, -1) : p).map((a, i) => { const b = p[(i + 1) % n]; return { a, b, d: Math.hypot(b[0] - a[0], b[1] - a[1]) }; }), size = legs.reduce((s, l) => s + l.d, 0), stride = size / Math.max(1, Math.round(size / STEP));
      let next = 0, gone = 0; for (const { a, b, d } of legs) { for (; next < gone + d - 1e-6; next += stride) { const t = (next - gone) / d; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } gone += d; }
      // Left to right as seen from the front, so that letters read the right way.
      if (w.open ? p[0][0] > p[n - 1][0] : turn > 0) pts.reverse();
      const N = pts.length, get = (i: number) => (w.open ? pts[Math.max(0, Math.min(N - 1, i))] : pts[((i % N) + N) % N]);
      return { ...w, N, get, out: pts.map((_, i) => { const a = get(i - 4), b = get(i + 4), d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; }) };
    });
    const front = new Map<number, number>(); for (const s of skins) for (let i = 0; i < s.N; i++) { const [x, z] = s.get(i), k = Math.round(x / 0.04); front.set(k, Math.max(front.get(k) ?? -9, z)); }
    for (let em = 0.2; em > 0.1; em -= 0.01) {
      const run = Math.ceil((wide * em + 0.08) / STEP); let best = { score: -1e9, skin: skins[0], from: 0 };
      for (const s of skins) {
        if (em * TALL * 1.08 > s.top - s.low + 0.02) continue;
        for (let i = 0; i < (s.open ? s.N - run : s.N); i += 2) {
          let z = 0, x = 0, worst = 1, hidden = 0, bend = 0;
          for (let q = 0; q <= run; q += 2) { const k = ((i + q) % s.N + s.N) % s.N, p = s.get(k); z += p[1]; x += p[0]; worst = Math.min(worst, s.out[k][1]); if (q > 3) { const o = s.out[((i + q - 4) % s.N + s.N) % s.N]; bend = Math.max(bend, 1 - o[0] * s.out[k][0] - o[1] * s.out[k][1]); } if ((front.get(Math.round(p[0] / 0.04)) ?? -9) > p[1] + 0.09) hidden++; }
          const c = run / 2 + 1, score = z / c + worst * 0.5 - Math.abs(x / c) * 0.12 ; if (worst > 0.55 && hidden < c * 0.15 && bend < 0.09 && score > best.score) best = { score, skin: s, from: i };
        }
      }
      if (best.score < -5) continue;
      const { skin: s, from } = best, h = em * TALL * 1.08, y = s.top - h, off = 0.05, spot = (i: number) => { const k = ((i % s.N) + s.N) % s.N, [x, z] = s.get(k), [nx, nz] = s.out[k]; return { x: x + nx * off, z: z + nz * off, nx, nz }; };
      const along = (i: number) => { const f = Math.floor(i), t = i - f, a = spot(f), b = spot(f + 1), m = (u: number, v: number) => u + (v - u) * t; return { x: m(a.x, b.x), z: m(a.z, b.z), nx: m(a.nx, b.nx), nz: m(a.nz, b.nz) }; };
      // The band of the wall the letters sit on, with a thin lip along the top.
      const pos: number[] = [], nor: number[] = [], quad = (v: number[][], n: number[][]) => [0, 1, 2, 0, 2, 3].forEach((i) => { pos.push(...v[i]); nor.push(...n[i]); });
      for (let q = 0; q < run; q += 2) { const a = along(from + q), b = along(from + Math.min(run, q + 2)), na = [a.nx, 0, a.nz], nb = [b.nx, 0, b.nz], up = [0, 1, 0]; quad([[a.x, y, a.z], [b.x, y, b.z], [b.x, y + h, b.z], [a.x, y + h, a.z]], [na, nb, nb, na]); quad([[a.x, y + h, a.z], [b.x, y + h, b.z], [b.x - b.nx * off, y + h, b.z - b.nz * off], [a.x - a.nx * off, y + h, a.z - a.nz * off]], [up, up, up, up]); }
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
      kit.add(geo, mix(l.color, "#191a2b", lightness(l.color) > 0.3 ? 0.74 : 0.6));
      [...l.name].forEach((c, i) => { if (c === " ") return; const mid = (measure(l.name.slice(0, i)) + measure(l.name.slice(0, i + 1))) / 2, p = along(from + (mid * em + 0.04) / STEP); kit.at(p.x, y + em * 0.27, p.z, Math.atan2(p.nx, p.nz), () => kit.add(glyph(c), CREAM, KIND.lamp, 0.2), [em, em * TALL, 0.016]); });
      const mid = along(from + (run >> 1)); return { x: mid.x, z: mid.z, w: wide * em + 0.08, low: y, high: y + h };
    }
    console.log("no wall long enough for", l.name); return null;
  }
  /** Signs that are part of the building. Returns where the name ended up. */
  mounted(l: Landmark, at: Mount) {
    const { kit } = this, wide = measure(l.name), dark = lightness(l.color) > 0.22 ? mix(l.color, NAVY, 0.42) : l.color;
    if (l.sign === "facade") return this.wall(l, at);
    if (l.sign === "roof") {
      const [x, y, z, w] = at.roof, em = Math.min(0.25, w / wide), n = Math.max(3, Math.round((wide * em) / 0.2)), up = 0.05 + em * 0.27;
      kit.at(x, y, z, 0, () => {
        for (let i = 0; i <= n; i++) { const e = (i / n - 0.5) * (wide * em - 0.04); kit.put(box(), STEEL, e, 0, -0.03, 0, [0.012, up + em * 0.6, 0.012]); kit.at(e, 0, -0.13, 0, () => kit.put(box(), STEEL, 0, 0, 0, 0, [0.01, Math.hypot(0.1, up + em * 0.4), 0.01]), 1, Math.atan2(0.1, up + em * 0.4)); }
        kit.put(box(), STEEL, 0, up - 0.03, -0.025, 0, [wide * em, 0.014, 0.014]); kit.at(0, up, 0, 0, () => this.letters(l.name, em, [dark], 0.02, 0.4));
      });
      return { x, z, w: wide * em, low: y, high: y + up + em };
    }
    if (l.sign === "canopy") {
      const [x, z] = at.door, em = Math.min(0.2, 1.04 / wide), w = two(wide * em + 0.12), y = 0.17, tail = /[gjpqy]/.test(l.name) ? 0.21 : 0;
      kit.at(x, 0, z, 0, () => {
        kit.put(rbox(w, 0.26, 0.03, 0.03, 0.01), "#fffaf0", 0, y, 0.12); kit.put(rbox(w + 0.004, 0.264, 0.012, 0.03, 0.004), l.color, 0, y + 0.004, 0.12, 0, 1, KIND.lamp, 0.2);
        for (const e of [-0.46, -0.16, 0.16, 0.46]) kit.put(cone(0.01, 0.01, y, 8), CREAM, e * w, 0, 0.21); 
        // A lit board with the name standing off it.
        kit.put(rbox(w - 0.02, 0.014, 0.012 + em * TALL * (0.86 + tail), 0.006, 0.004), "#fffaf0", 0, y + 0.024, 0.208, 0, 1, KIND.lamp, 0.6); kit.at(0, y + 0.034 + em * (0.05 + tail), 0.216, 0, () => this.letters(l.name, em, [dark], 0.016));
      });
      return { x, z: z + 0.24, w: Math.max(w, two(Math.min(0.2, 1.2 / wide) * wide + 0.12)), low: y, high: y + 0.03 + em };
    }
    return null;
  }
  /** Signs that stand by the building, built around the middle of their foot. */
  standing(l: Landmark, m: Mark): Sign | null {
    const { kit } = this, name = l.name, dark = lightness(l.color) > 0.22 ? mix(l.color, NAVY, 0.42) : l.color;
    const spread = (w: number) => { const n = Math.ceil(w / 0.2); return Array.from({ length: n + 1 }, (_, i) => (i / n - 0.5) * w); };
    if (l.sign === "hoarding") {
      // A roadside billboard: poster in a frame, two legs, a catwalk and lamps leaning out over it.
      const deep = mix(l.color, NAVY, 0.3), b = this.board(l, m, 0.185, deep, "#fffaf0", true, HONEY), y = 0.3, w = two(b.w + 0.05), h = two(b.h + 0.05), leg = w * 0.27;
      return { w, feet: [-leg, leg], low: y, high: y + h, yaw: l.x < 0 ? 0.2 : -0.2, build: () => {
        for (const e of [-leg, leg]) { kit.put(box(), STEEL, e, 0, -0.05, 0, [0.034, y + h * 0.85, 0.034]); kit.put(rbox(0.1, 0.1, 0.026, 0.015, 0.006), STONE, e, 0, -0.05); kit.at(e, 0, -0.24, 0, () => kit.put(box(), STEEL, 0, 0, 0, 0, [0.016, Math.hypot(0.19, y + h * 0.45), 0.016]), 1, Math.atan2(0.19, y + h * 0.45)); }
        for (const s of [-1, 1]) kit.at(0, y * 0.5, -0.05, 0, () => { kit.matrix.multiply(new T.Matrix4().makeRotationZ(s * Math.atan2(y * 0.72, leg * 2))); kit.put(box(), STEEL, 0, 0, 0, 0, [Math.hypot(leg * 2, y * 0.72), 0.01, 0.01]); });
        kit.put(rbox(w, 0.045, h, 0.01, 0.008), "#fffaf0", 0, y); kit.at(0, y + h / 2, 0.024, 0, () => this.face(m, b.w, b.h, 0.42, b.draw));
        kit.put(box(), STEEL, 0, y - 0.016, 0.06, 0, [w, 0.008, 0.075]); for (const e of [-0.3, 0, 0.3]) { kit.put(box(), STEEL, e * w, y - 0.012, 0.09, 0, [0.008, 0.008, 0.07]); kit.put(ball(1), "#ffe6b4", e * w, y, 0.125, 0, [0.02, 0.011, 0.014], KIND.lamp); }
      } };
    }
    if (l.sign === "screen") {
      // An outdoor screen on a low plinth in the forecourt.
      const b = this.board(l, m, 0.175, DARK, "#fffdf6", false), y = 0.075, w = two(b.w + 0.05), h = two(b.h + 0.05);
      return { w: w + 0.1, feet: spread(w), low: 0, high: y + h, build: () => {
        kit.put(rbox(w + 0.1, 0.2, 0.05, 0.02, 0.01), STONE); kit.put(rbox(w - 0.08, 0.05, 0.05, 0.01, 0.006), STEEL, 0, 0.04, 0); kit.put(rbox(w, 0.075, h, 0.016, 0.01), "#59616f", 0, y, 0); kit.at(0, y + h / 2, 0.039, 0, () => this.face(m, b.w, b.h, 0.85, b.draw));
      } };
    }
    if (l.sign === "totem") {
      // A slim blade by the entrance: logo on top, the name beneath it, or up the side when it is long.
      const em = 0.17, wide = measure(name) * em, flat = wide < 0.34, w = 0.36, face = 0.3, h = two(flat ? 0.72 : 0.42 + wide * TALL);
      return { w: w + 0.12, feet: spread(w), low: 0, high: h, build: () => {
        kit.put(rbox(w + 0.12, 0.24, 0.035, 0.03, 0.01), STONE); kit.put(rbox(w, 0.09, h, 0.02, 0.012), dark, 0, 0.02, 0); kit.put(rbox(w + 0.012, 0.1, 0.022, 0.02, 0.006), l.color, 0, h + 0.015, 0, 0, 1, KIND.lamp, 0.2);
        kit.at(0, 0.02 + h / 2, 0.047, 0, () => this.face(m, face, h - 0.04, 0.55, (g, u) => {
          const H = h - 0.04; g.fillStyle = dark; g.fillRect(0, 0, 999, 999); g.save(); g.scale(1, TALL); g.fillStyle = "#fffdf8"; g.beginPath(); g.roundRect(0.025 * u, 0.02 * u, 0.25 * u, 0.25 * u, 0.05 * u); g.fill(); this.logo(g, m, 0.055 * u, 0.05 * u, 0.19 * u); g.restore();
          g.fillStyle = "#fffaf0"; setType(g, em * u); g.letterSpacing = `${0.03 * em * u}px`; g.textAlign = "center";
          if (flat) { g.translate((face / 2) * u, 0.46 * u); g.scale(1, TALL); g.fillText(name, 0, 0); } else { g.translate((face / 2) * u, (H + 0.29) * 0.5 * u); g.rotate(-Math.PI / 2); g.scale(TALL, 1); g.fillText(name, 0, em * 0.35 * u); }
        }));
      } };
    }
    if (l.sign === "wall") {
      // The low stone wall at the gate, letters pinned to it, the logo cut into its end.
      const rows = name.length > 12 ? name.split(" ") : [name], em = 0.185, wide = Math.max(...rows.map(measure)) * em, row = em * TALL * 0.9, s = two(Math.max(0.21, rows.length * row * 0.8)), h = two(rows.length * row + 0.09), w = two(wide + s + 0.24), x = (s + 0.06) / 2;
      return { w, feet: spread(w), low: 0, high: h, build: () => {
        kit.put(rbox(w + 0.08, 0.2, 0.03, 0.02, 0.01), "#e2d0ad"); kit.put(rbox(w, 0.1, h, 0.012, 0.01), "#fff8ea", 0, 0.01, 0); kit.put(rbox(w + 0.02, 0.12, 0.018, 0.012, 0.006), STONE, 0, h + 0.008, 0);
        kit.at(-w / 2 + 0.07 + s / 2, 0.01 + h / 2, 0.052, 0, () => this.face(m, s, s, 0.3, (g, u) => { g.fillStyle = "#fff8ea"; g.fillRect(0, 0, 999, 999); this.logo(g, m, 0, 0, s * u); }));
        let from = 0; rows.forEach((t, i) => { kit.at(x - wide / 2 + (measure(t) * em) / 2, 0.01 + h - 0.045 - (i + 1) * row + em * 0.21, 0.05, 0, () => this.letters(t, em, PAINT[name] ?? [dark], 0.014, 0, from)); from += t.length + 1; });
        for (let n = 0; n < Math.round(w / 0.1); n++) kit.put(ball(1), ["#8aa556", "#e9ab49", "#a5b765", "#d98a7a"][n % 4], -w / 2 + 0.05 + n * 0.1, 0.03, 0.1, 0, [0.034, 0.02, 0.026], KIND.leaf, n * 0.17);
        for (let n = 0; n < 3; n++) { const e = w / 2 - 0.06 - n * 0.17; kit.put(cone(0.007, 0.005, 0.62, 6), "#fffaf0", e, 0, -0.14); kit.put(box(), n === 1 ? "#fffaf0" : l.color, e + 0.062, 0.52, -0.14, 0, [0.12, 0.08, 0.006]); }
      } };
    }
    if (l.sign === "letters" || l.sign === "pontoon") {
      // Letters you could lean on: on a kerb in the lawn, or on a jetty afloat in the lake.
      const water = l.sign === "pontoon", em = 0.25, wide = measure(name) * em, w = two(wide + 0.12), y = 0.03 + em * 0.24;
      return { w, feet: spread(w), low: 0, high: y + em, build: () => {
        kit.put(rbox(w, 0.16, 0.04, 0.02, 0.008), water ? "#c99a68" : "#fffaf0"); if (water) for (let n = 1; n * 0.07 < w; n++) kit.put(box(), "#a97c50", -w / 2 + n * 0.07, 0.039, 0, 0, [0.006, 0.003, 0.155]);
        for (let n = 0; n <= Math.round(w / 0.2); n++) kit.put(box(), STEEL, -w / 2 + 0.05 + (n * (w - 0.1)) / Math.round(w / 0.2), 0.03, -0.02, 0, [0.01, em * 0.62, 0.01]);
        kit.at(0, y, 0.01, 0, () => this.letters(name, em, PAINT[name] ?? [water ? mix(l.color, NAVY, 0.8) : dark], 0.028, 0.4));
      } };
    }
    return null;
  }
}
