// Small modelling kit: soft, rounded shapes gathered into one mesh.
import * as T from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

export type Geo = T.BufferGeometry;
const made = new Map<string, Geo>();
function once(key: string, make: () => Geo) {
  let geo = made.get(key);
  if (!geo) made.set(key, (geo = make()));
  return geo;
}
const k = (...v: number[]) => v.map((n) => n.toFixed(3)).join();
export const soften = (geo: Geo, crease = 0.65) => toCreasedNormals(geo.index ? geo.toNonIndexed() : geo, crease) as Geo;

/** Rounded box, standing on y = 0. */
export const rbox = (w: number, d: number, h: number, r = 0.04, b = 0.018) =>
  once(`b${k(w, d, h, r, b)}`, () => {
    const bevel = Math.min(b, h * 0.45, w * 0.3, d * 0.3);
    const q = Math.min(r, w / 2 - 0.0005, d / 2 - 0.0005);
    const x = w / 2, y = d / 2;
    const s = new T.Shape();
    s.moveTo(-x + q, -y).lineTo(x - q, -y).absarc(x - q, -y + q, q, -Math.PI / 2, 0, false);
    s.lineTo(x, y - q).absarc(x - q, y - q, q, 0, Math.PI / 2, false);
    s.lineTo(-x + q, y).absarc(-x + q, y - q, q, Math.PI / 2, Math.PI, false);
    s.lineTo(-x, -y + q).absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5, false);
    const geo = new T.ExtrudeGeometry(s, { depth: h - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: q > 0.1 ? 8 : 3 });
    return soften(geo.translate(0, 0, bevel).rotateX(-Math.PI / 2));
  });

/** Turned shape from [radius, height] points. */
export const turn = (points: Array<[number, number]>, seg = 28) =>
  once(`t${seg}${points.map((p) => k(...p))}`, () => soften(new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), seg)));
export const disc = (r: number, h: number, seg = 40, b = 0.015) => turn([[0, 0], [r, 0], [r, h - b], [r - b, h], [0, h]], seg);
export const cone = (r0: number, r1: number, h: number, seg = 12) => turn([[0, 0], [r0, 0], [r1, h], [0, h]], seg);
export const ball = (detail = 2) =>
  once(`s${detail}`, () => {
    const geo = new T.IcosahedronGeometry(1, detail);
    geo.setAttribute("normal", geo.getAttribute("position").clone());
    return geo;
  });
export const box = () => once("unit", () => new T.BoxGeometry(1, 1, 1).toNonIndexed().translate(0, 0.5, 0));
/** Upright panel facing +z, centred. */
export const panel = () => once("panel", () => new T.PlaneGeometry(1, 1).toNonIndexed());
export const ring = (r0: number, r1: number, seg = 56) => once(`r${k(r0, r1)}`, () => new T.RingGeometry(r0, r1, seg).toNonIndexed().rotateX(-Math.PI / 2));
export const hoop = (r: number, t: number, arc = Math.PI * 2, seg = 40) => once(`h${k(r, t, arc)}`, () => new T.TorusGeometry(r, t, 8, seg, arc).toNonIndexed());
/** A hoop lying flat, for bands round a building. */
export const band = (r: number, t: number) => once(`f${k(r, t)}`, () => hoop(r, t).clone().rotateX(Math.PI / 2));
/** Pitched roof along x, standing on y = 0. */
export const gable = (w: number, d: number, h: number) =>
  once(`g${k(w, d, h)}`, () => {
    const s = new T.Shape().moveTo(-d / 2, 0).lineTo(d / 2, 0).lineTo(0, h);
    const b = 0.012;
    return soften(new T.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2 }).translate(0, 0, b - w / 2).rotateY(Math.PI / 2), 0.5);
  });

class Floats {
  data = new Float32Array(1 << 16);
  size = 0;
  room(n: number) {
    if (this.size + n > this.data.length) {
      const next = new Float32Array(Math.max(this.data.length * 2, this.size + n));
      next.set(this.data.subarray(0, this.size));
      this.data = next;
    }
  }
  get view() { return this.data.subarray(0, this.size); }
}

const tint = new T.Color();
/** What a surface is: the renderer lights each kind in its own way at night. */
export const KIND = { plain: 0, window: 1, lamp: 2, water: 3, leaf: 4, sign: 5, logo: 6, ground: 7, curtain: 8 } as const;

export class Kit {
  position = new Floats();
  normal = new Floats();
  color = new Floats();
  info = new Floats();
  extra = new Floats();
  matrix = new T.Matrix4();
  /** Colours a surface by where it lies, for ground that blends from paving to grass. */
  shade: ((x: number, z: number) => T.Color) | null = null;
  private normals = new T.Matrix3();
  private stack: T.Matrix4[] = [];

  /** Draws `make` moved to x, y, z, turned by `ry` and scaled. */
  at(x: number, y: number, z: number, ry: number, make: () => void, s: number | [number, number, number] = 1, tilt = 0) {
    this.stack.push(this.matrix.clone());
    const [sx, sy, sz] = typeof s === "number" ? [s, s, s] : s;
    this.matrix.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(tilt, ry, 0, "YXZ")), new T.Vector3(sx, sy, sz)));
    make();
    this.matrix = this.stack.pop()!;
  }
  add(geo: Geo, color: string, kind = 0, rnd = 0, extra?: ArrayLike<number>) {
    if (geo.index) geo = geo.toNonIndexed() as Geo;
    const p = geo.getAttribute("position").array, n = geo.getAttribute("normal").array;
    const count = p.length / 3, e = this.matrix.elements;
    const q = this.normals.getNormalMatrix(this.matrix).elements;
    for (const f of [this.position, this.normal, this.color, this.extra]) f.room(count * 3);
    this.info.room(count * 2);
    tint.set(color);
    const P = this.position, N = this.normal, C = this.color, I = this.info, X = this.extra;
    for (let a = 0; a < p.length; a += 3) {
      const x = p[a], y = p[a + 1], z = p[a + 2];
      P.data[P.size++] = e[0] * x + e[4] * y + e[8] * z + e[12];
      P.data[P.size++] = e[1] * x + e[5] * y + e[9] * z + e[13];
      P.data[P.size++] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const paint = this.shade ? this.shade(P.data[P.size - 3], P.data[P.size - 1]) : tint;
      const nx = q[0] * n[a] + q[3] * n[a + 1] + q[6] * n[a + 2];
      const ny = q[1] * n[a] + q[4] * n[a + 1] + q[7] * n[a + 2];
      const nz = q[2] * n[a] + q[5] * n[a + 1] + q[8] * n[a + 2];
      const l = 1 / (Math.hypot(nx, ny, nz) || 1);
      N.data[N.size++] = nx * l; N.data[N.size++] = ny * l; N.data[N.size++] = nz * l;
      C.data[C.size++] = paint.r; C.data[C.size++] = paint.g; C.data[C.size++] = paint.b;
      I.data[I.size++] = kind; I.data[I.size++] = rnd;
      for (let c = 0; c < 3; c++) X.data[X.size++] = extra ? extra[a + c] : 0;
    }
    return this;
  }
  /** Shorthands: a shape moved into place. */
  put(geo: Geo, color: string, x = 0, y = 0, z = 0, ry = 0, s: number | [number, number, number] = 1, kind = 0, rnd = 0) {
    this.at(x, y, z, ry, () => this.add(geo, color, kind, rnd), s);
    return this;
  }
  geometry() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(this.position.view, 3));
    geo.setAttribute("normal", new T.BufferAttribute(this.normal.view, 3));
    geo.setAttribute("color", new T.BufferAttribute(this.color.view, 3));
    geo.setAttribute("info", new T.BufferAttribute(this.info.view, 2));
    geo.setAttribute("extra", new T.BufferAttribute(this.extra.view, 3));
    return geo;
  }
}

export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
