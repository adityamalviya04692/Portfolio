// Turns each logo picture into solid outlines, so a building can take its exact shape.
import * as T from "three";
import { soften, type Geo } from "./kit";
import type { Landmark } from "../../src/components/skills-city/layout";

export const CELL = 512, MARGIN = 16;
export type Wing = { slab: Geo; glass: Loops; floors: number; room: Array<[number, number, number]> };
export type Mark = {
  index: number; w: number; h: number; icon: OffscreenCanvas;
  wings: Wing[];
  /** The openings in the logo, and points well inside them. */
  court?: { slab: Geo; glass: Loops; room: Array<[number, number, number]> };
  /** Grounds: the logo's outline, loosened. */
  pad: Geo; body: Geo;
  /** Distance from the logo's edge, 0 inside. */
  gap(x: number, y: number): number;
};

/** Distance (and nearest cell) from every pixel to the set where `on`. */
function distance(on: (i: number) => boolean, near?: Int32Array) {
  const n = CELL, INF = 1e9, d = new Float64Array(n * n), src = new Int32Array(n * n);
  for (let i = 0; i < n * n; i++) { d[i] = on(i) ? 0 : INF; src[i] = i; }
  const f = new Float64Array(n), s0 = new Int32Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const pass = (at: (q: number) => number) => {
    for (let q = 0; q < n; q++) { f[q] = d[at(q)]; s0[q] = src[at(q)]; }
    let m = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let s = (f[q] + q * q - f[v[m]] - v[m] * v[m]) / (2 * q - 2 * v[m]);
      while (s <= z[m]) { m--; s = (f[q] + q * q - f[v[m]] - v[m] * v[m]) / (2 * q - 2 * v[m]); }
      v[++m] = q; z[m] = s; z[m + 1] = INF;
    }
    m = 0;
    for (let q = 0; q < n; q++) { while (z[m + 1] < q) m++; d[at(q)] = (q - v[m]) ** 2 + f[v[m]]; src[at(q)] = s0[v[m]]; }
  };
  for (let x = 0; x < n; x++) pass((q) => q * n + x);
  for (let y = 0; y < n; y++) pass((q) => y * n + q);
  near?.set(src);
  return Float32Array.from(d, Math.sqrt);
}

function outlines(mask: Float32Array) {
  const n = CELL, next = new Map<number, number>(), at = new Map<number, [number, number]>();
  const val = (x: number, y: number) => mask[y * n + x];
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) {
    const A = val(x, y), B = val(x + 1, y), C = val(x + 1, y + 1), D = val(x, y + 1);
    const a = A > 0.5, b = B > 0.5, c = C > 0.5, d = D > 0.5;
    if (a === b && b === c && c === d) continue;
    const id = [2 * (y * n + x), 2 * (y * n + x + 1) + 1, 2 * ((y + 1) * n + x), 2 * (y * n + x) + 1];
    const mix = (p: number, q: number) => (0.5 - p) / (q - p);
    if (a !== b) at.set(id[0], [x + mix(A, B), y]);
    if (b !== c) at.set(id[1], [x + 1, y + mix(B, C)]);
    if (d !== c) at.set(id[2], [x + mix(D, C), y + 1]);
    if (a !== d) at.set(id[3], [x, y + mix(A, D)]);
    if (a && c && !b && !d) { next.set(id[0], id[3]); next.set(id[2], id[1]); continue; }
    if (b && d && !a && !c) { next.set(id[1], id[0]); next.set(id[3], id[2]); continue; }
    const from = a && !b ? 0 : b && !c ? 1 : c && !d ? 2 : 3, to = !a && b ? 0 : !b && c ? 1 : !c && d ? 2 : 3;
    next.set(id[from], id[to]);
  }
  const loops: Array<Array<[number, number]>> = [];
  while (next.size) {
    const start = next.keys().next().value as number, loop: Array<[number, number]> = [];
    for (let e: number | undefined = start; e !== undefined && next.has(e); ) { loop.push(at.get(e)!); const t: number = next.get(e)!; next.delete(e); e = t; }
    if (loop.length > 8) loops.push(loop);
  }
  return loops;
}
function thin(points: Array<[number, number]>, eps: number): Array<[number, number]> {
  const keep = new Uint8Array(points.length), half = points.length >> 1, stack = [[0, half], [half, points.length - 1]];
  keep[0] = keep[half] = keep[points.length - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop()!, [x0, y0] = points[a], dx = points[b][0] - x0, dy = points[b][1] - y0, l = Math.hypot(dx, dy) || 1;
    let far = 0, best = 0;
    for (let i = a + 1; i < b; i++) { const q = Math.abs((points[i][0] - x0) * dy - (points[i][1] - y0) * dx) / l; if (q > far) { far = q; best = i; } }
    if (far > eps) { keep[best] = 1; stack.push([a, best], [best, b]); }
  }
  return points.filter((_, i) => keep[i]);
}
export const area = (p: Array<[number, number]>) => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;
const inside = ([x, y]: [number, number], p: Array<[number, number]>) => p.reduce((c, [ax, ay], i) => { const [bx, by] = p[(i + 1) % p.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !c : c; }, false);

export type Loops = Array<Array<[number, number]>>;
/** Clean outlines of a mask, outer edges and holes, in logo units (x across, y up from the bottom). */
function trim(mask: Float32Array, name: string) {
  // A whisker of blur takes the pixel steps out of the curves.
  const n = CELL, soft = mask.slice();
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; soft[i] = (mask[i] * 4 + (mask[i - 1] + mask[i + 1] + mask[i - n] + mask[i + n]) * 2 + mask[i - n - 1] + mask[i - n + 1] + mask[i + n - 1] + mask[i + n + 1]) / 16; }
  const loops = outlines(soft).map((l) => thin(l, 0.4)).filter((l) => l.length > 2 && Math.abs(area(l)) > 14);
  if (!loops.length) throw new Error(`nothing to trace in ${name}`);
  const sign = Math.sign(area(loops.reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b))));
  return { loops, sign };
}
const unit = ([x, y]: [number, number]): [number, number] => [(x - CELL / 2 + 0.5) / CELL, (CELL - MARGIN - y - 0.5) / CELL];
/** A slab in the shape of the mask, one unit thick. */
export function slab(mask: Float32Array, name: string, b = 0.006, t = 0.12): Geo {
  const { loops: raw, sign } = trim(mask, name), to = (p: [number, number]) => new T.Vector2(...unit(p));
  // Corners closer together than the bevel is wide would fold over themselves.
  const loops = raw.map((l) => l.filter(([x, y], i) => { const [u, v] = l[(i + 1) % l.length]; return Math.hypot(u - x, v - y) > b * CELL; })).filter((l) => l.length > 2);
  const outer = loops.filter((l) => Math.sign(area(l)) === sign).map((l) => ({ l, shape: new T.Shape(l.map(to)) }));
  for (const hole of loops.filter((l) => Math.sign(area(l)) !== sign)) {
    const home = outer.filter((o) => inside(hole[0], o.l)).sort((p, q) => Math.abs(area(p.l)) - Math.abs(area(q.l)))[0];
    home?.shape.holes.push(new T.Path(hole.map(to)));
  }
  return soften(new T.ExtrudeGeometry(outer.map((o) => o.shape), { depth: 1 - 2 * t, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: t, bevelSegments: 2 }).translate(0, 0, t), 0.55);
}
/** Upright walls along the outline, measured along their length so windows can be spaced. */
export function walls(loops: Loops, sx: number, sy: number, h: number, floor: number, inwards = 1) {
  const pos: number[] = [], nor: number[] = [], ext: number[] = [];
  // Holes run the other way round, so one sign for all keeps every wall facing out of the building.
  const lead = area(loops.reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b))) > 0 ? inwards : -inwards;
  for (const loop of loops) {
    const p = loop.map(([x, y]) => [x * sx, y * sy]), n = p.length, flip = lead;
    const face = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [((b[1] - a[1]) / l) * flip, (-(b[0] - a[0]) / l) * flip, l]; });
    const at = (i: number, f: number) => { const a = face[(f + n) % n], o = face[(i === f ? f - 1 + n : f + 1) % n]; if (a[0] * o[0] + a[1] * o[1] < 0.75) return a; const l = Math.hypot(a[0] + o[0], a[1] + o[1]); return [(a[0] + o[0]) / l, (a[1] + o[1]) / l]; };
    let s = 0;
    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % n], na = at(i, i), nb = at((i + 1) % n === i ? i : i + 1, i), l = face[i][2];
      const quad: Array<[number[], number[], number, number]> = [[a, na, 0, s], [b, nb, 0, s + l], [b, nb, h, s + l], [a, na, 0, s], [b, nb, h, s + l], [a, na, h, s]];
      if (flip < 0) quad.reverse();
      for (const [q, m, y, t] of quad) { pos.push(q[0], y, -q[1]); nor.push(m[0], 0, -m[1]); ext.push(t, y, floor); }
      s += l;
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  return { geo, extra: new Float32Array(ext) };
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const grow = (mask: Float32Array, by: number) => { const d = distance((i) => mask[i] > 0.5); return mask.map((_, i) => clamp01(0.5 + by - d[i])); };
const shrink = (mask: Float32Array, by: number) => { const d = distance((i) => mask[i] < 0.5); return mask.map((_, i) => clamp01(0.5 + d[i] - by)); };
/** The openings a mask encloses. */
function openings(mask: Float32Array) {
  const seen = new Uint8Array(CELL * CELL), queue = [0]; seen[0] = 1;
  while (queue.length) { const i = queue.pop()!, x = i % CELL, y = (i / CELL) | 0; for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { const t = b * CELL + a; if (a >= 0 && b >= 0 && a < CELL && b < CELL && !seen[t] && mask[t] < 0.5) { seen[t] = 1; queue.push(t); } } }
  return mask.map((v, i) => (seen[i] || v >= 0.5 ? 0 : 1));
}

const SHAPES = "path,circle,rect,polygon,ellipse,line,polyline";
async function draw(svg: string, parts: number[] | null, box: DOMRect | null) {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml"), root = doc.documentElement;
  const els = [...doc.querySelectorAll(SHAPES)].filter((e) => !e.closest("defs,clipPath,mask,symbol"));
  if (parts) els.forEach((e, i) => { if (!parts.includes(i)) e.setAttribute("display", "none"); });
  const view = (root.getAttribute("viewBox") ?? `0 0 ${root.getAttribute("width")} ${root.getAttribute("height")}`).split(/[ ,]+/).map(Number);
  const b = box ?? new DOMRect(view[0], view[1], view[2], view[3]);
  const long = Math.max(b.width, b.height), pad = (long * MARGIN) / (CELL - 2 * MARGIN), side = long + 2 * pad;
  const frame = box ? [b.x - (side - b.width) / 2, b.y + b.height + pad - side, side, side] : [b.x, b.y, long, long];
  root.setAttribute("viewBox", frame.join(" ")); root.setAttribute("width", String(CELL)); root.setAttribute("height", String(CELL));
  root.setAttribute("preserveAspectRatio", "xMidYMid meet"); root.setAttribute("overflow", "hidden");
  const img = new Image();
  img.src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)], { type: "image/svg+xml" }));
  await img.decode();
  const c = new OffscreenCanvas(CELL, CELL), g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, CELL, CELL);
  return { data: g.getImageData(0, 0, CELL, CELL).data, frame };
}

export async function trace(list: Landmark[], svgs: Record<string, string>) {
  const cols = 8, rows = Math.ceil(list.length / cols), atlas = new Uint8Array(cols * CELL * rows * CELL * 4);
  const marks = new Map<string, Mark>();
  for (const [index, l] of list.entries()) {
    const svg = svgs[l.file], parts = l.parts ?? null;
    // Find the mark's own bounds, then draw it to fill the cell.
    const rough = await draw(svg, parts, null);
    let x0 = CELL, x1 = 0, y0 = CELL, y1 = 0;
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) if (rough.data[(y * CELL + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
    const u = rough.frame[2] / CELL, bounds = new DOMRect(rough.frame[0] + x0 * u, rough.frame[1] + y0 * u, (x1 - x0) * u, (y1 - y0) * u);
    const { data } = await draw(svg, parts, bounds);
    const alpha = new Float32Array(CELL * CELL).map((_, i) => data[i * 4 + 3] / 255);
    const nearest = new Int32Array(CELL * CELL);
    distance((i) => alpha[i] > 0.9, nearest);
    const depth = distance((i) => alpha[i] < 0.5);
    const ox = (index % cols) * CELL, oy = Math.floor(index / cols) * CELL;
    for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
      const i = y * CELL + x, s = nearest[i] * 4, d = ((oy + y) * cols * CELL + ox + x) * 4;
      atlas[d] = data[s]; atlas[d + 1] = data[s + 1]; atlas[d + 2] = data[s + 2]; atlas[d + 3] = Math.min(255, depth[i] * 4);
    }
    // Points inside a shape, with how much room there is around each.
    const room = (mask: Float32Array) => { const d = distance((i) => mask[i] < 0.5), out: Array<[number, number, number]> = []; for (let y = 6; y < CELL; y += 11) for (let x = 6; x < CELL; x += 11) if (d[y * CELL + x] > 9) out.push([...unit([x, y]), d[y * CELL + x] / CELL]); return out; };
    const loopsOf = (mask: Float32Array, name: string) => trim(mask, name).loops.map((l) => l.map(unit));
    if (l.cut) { const [ax, ay, bx, by] = l.cut, side = (CELL - 2 * MARGIN) / Math.max(bounds.width, bounds.height), left = CELL / 2 - (bounds.width * side) / 2, top = CELL - MARGIN - bounds.height * side; for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const u = (x - left) / (bounds.width * side), v = (y - top) / (bounds.height * side); if (u > ax && u < bx && v > ay && v < by) alpha[y * CELL + x] = 0; } }
    const wings: Wing[] = [];
    for (const [ids, floors] of l.wings ?? [[null, l.floors ?? 3] as const]) {
      const mask = ids ? await draw(svg, ids as number[], bounds).then(({ data: d }) => new Float32Array(CELL * CELL).map((_, i) => d[i * 4 + 3] / 255)) : alpha;
      const name = `${l.file} ${ids ?? ""}`, inner = shrink(mask, 5);
      wings.push({ slab: slab(mask, name), glass: loopsOf(inner.some((v) => v > 0.6) ? inner : mask, name), floors, room: room(mask) });
    }
    let court: Mark["court"], hole = alpha;
    if (l.bridge) {
      const c = new OffscreenCanvas(CELL, CELL), g = c.getContext("2d")!, side = (CELL - 2 * MARGIN) / Math.max(bounds.width, bounds.height), px = (u: number, v: number) => [CELL / 2 + (u - 0.5) * bounds.width * side, CELL - MARGIN - (1 - v) * bounds.height * side] as const;
      g.lineWidth = 9; g.beginPath(); g.moveTo(...px(l.bridge[0], l.bridge[1])); g.lineTo(...px(l.bridge[2], l.bridge[3])); g.stroke();
      const d = g.getImageData(0, 0, CELL, CELL).data; hole = alpha.map((v, i) => Math.max(v, d[i * 4 + 3] / 255));
    }
    if (l.court) { const open = openings(hole); if (open.some((v) => v > 0)) { const m = grow(open, 3); court = { slab: slab(m, `${l.file} court`), glass: loopsOf(m, `${l.file} court`), room: room(open) }; } }
    const near = distance((i) => alpha[i] > 0.5);
    const icon = new OffscreenCanvas(CELL, CELL); icon.getContext("2d")!.putImageData(new ImageData(data, CELL, CELL), 0, 0);
    const k = (CELL - 2 * MARGIN) / CELL, long = Math.max(bounds.width, bounds.height);
    marks.set(l.file, { index, w: (bounds.width / long) * k, h: (bounds.height / long) * k, icon, wings, court, body: slab(alpha, l.file), pad: slab(near.map((d) => clamp01(0.5 + 13 - d)), l.file),
      gap: (x, y) => { const px = Math.round((x + 0.5) * CELL), py = Math.round(CELL - MARGIN - y * CELL); const cx = Math.min(CELL - 1, Math.max(0, px)), cy = Math.min(CELL - 1, Math.max(0, py)); return (near[cy * CELL + cx] + Math.hypot(px - cx, py - cy)) / CELL; } });
  }
  return { marks, atlas, size: [cols * CELL, rows * CELL] as const };
}
