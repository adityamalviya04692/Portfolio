// The living city: one rendered picture with everything that moves drawn on top of it.
// The picture comes with a height map, so movers pass behind buildings and under bridges.
import { ELEVATION, SPAN } from "./layout";
import { createLife, MOVER, SHADE } from "./life";

const COMMON = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec4 view; uniform float time, night, iris, reach; uniform sampler2D map;
const float S = ${Math.sin(ELEVATION).toFixed(5)}, C = ${Math.cos(ELEVATION).toFixed(5)};
vec2 pic(vec2 p) { return vec2(p.x / ${SPAN.toFixed(1)} + 0.5, 0.5 - p.y / ${(SPAN / 2).toFixed(1)}); }
// How much colour has reached this spot, and how close it is to the travelling edge.
vec2 wave(vec2 g) {
  float a = atan(g.y, g.x), r = length(g) - sin(3.0 * a + time) * 0.35 - sin(5.0 * a - 0.8 * time + 1.57) * 0.18;
  if (iris >= 0.995) return vec2(1.0, 0.0);
  float cycle = fract(time * 0.13), rest = 1.0 - smoothstep(0.0, 0.05, iris);
  float outer = (1.0 - pow(1.0 - cycle, 1.45)) * (reach + 6.0), fade = min(1.0, cycle * 4.5) * min(1.0, (1.0 - cycle) * 4.0) * rest;
  float k = fade * smoothstep(outer, outer - 0.5, r) * smoothstep(outer - 6.6, outer - 5.0, r);
  float edge = fade * exp(-pow((r - outer) / 0.22, 2.0));
  float open = iris * reach, near = 1.0 - clamp((iris - 0.84) / 0.16, 0.0, 1.0);
  k = max(k, smoothstep(open + 0.08, open - 0.12, r) * (1.0 - rest));
  return vec2(k, max(edge, near * (1.0 - rest) * exp(-pow((r - open) / 0.22, 2.0))));
}
// The same city as an unpainted clay model.
vec3 clay(vec3 c) {
  float v = mix(dot(c, vec3(0.3, 0.55, 0.15)), max(c.r, max(c.g, c.b)), 0.7);
  return mix(mix(vec3(0.60, 0.575, 0.55), vec3(0.985, 0.972, 0.945), smoothstep(0.16, 0.98, v)), mix(vec3(0.075, 0.09, 0.16), vec3(0.62, 0.66, 0.78), smoothstep(0.05, 1.0, v)), night);
}
vec3 reveal(vec3 c, vec2 g) {
  vec2 w = wave(g);
  return mix(clay(c), c, w.x) + w.y * mix(vec3(0.24, 0.13, 0.03), vec3(0.17, 0.17, 0.22), night);
}`;

const GROUND_VERT = `${COMMON}
out vec2 p; void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0; p = view.zw + q * view.xy; gl_Position = vec4(q, 0.999, 1.0); }`;
const GROUND_FRAG = `${COMMON}
in vec2 p; out vec4 o; uniform sampler2D day, dark;
float hash(vec2 q) { return fract(sin(dot(q, vec2(41.7, 289.3))) * 43758.5453); }
float noise(vec2 q) { vec2 i = floor(q), f = q - i; f *= f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y); }
void main() {
  vec4 m = texture(map, pic(p)); vec2 g = vec2(p.x, -p.y / S), uv = pic(p);
  if (abs(m.g - 0.25) < 0.06) uv.x += sin(time * 1.3 + g.x * 2.1 + g.y * 1.4) * 0.00032;
  vec3 c = night <= 0.0 ? texture(day, uv).rgb : night >= 1.0 ? texture(dark, uv).rgb : mix(texture(day, uv).rgb, texture(dark, uv).rgb, night);
  if (abs(m.g - 0.5) < 0.06) {
    float a = noise(vec2(p.x * 3.2 + time * 0.22, p.y * 11.0)), b = noise(vec2(p.x * 4.1 - time * 0.3, p.y * 15.0 + 7.0 + time * 0.12));
    c += smoothstep(0.42, 0.62, a * b) * mix(vec3(0.13, 0.12, 0.10), vec3(0.09, 0.11, 0.16), night) + (a - 0.5) * 0.03;
  }
  // People switch lights on and off.
  if (night > 0.0 && m.g > 0.7) {
    float q = fract(m.b * 7.3 + time * 0.011);
    if (m.g > 0.9) { if (q < 0.15) c = mix(c, c * vec3(0.44, 0.50, 0.74), night); }
    else if (q < 0.12) c = mix(c, vec3(1.0, 0.76, 0.44), 0.85 * night);
  }
  // Clouds drift over by day.
  float cloud = noise(g * 0.17 + time * vec2(0.035, 0.012)) * 0.66 + noise(g * 0.41 + time * vec2(0.05, 0.02)) * 0.34;
  c *= 1.0 - 0.10 * smoothstep(0.56, 0.82, cloud) * (1.0 - night);
  o = vec4(reveal(c, g), 1.0);
}`;

const MOVER_VERT = `${COMMON}
layout(location = 0) in vec4 aPos; layout(location = 1) in vec3 aNormal; layout(location = 2) in vec4 aColor;
layout(location = 3) in vec4 iPlace; layout(location = 4) in vec4 iPose; layout(location = 5) in vec3 iPaint;
out vec3 world, normal, color; out float lamp;
void main() {
  vec3 q = aPos.xyz / 8000.0 * iPose.x, n = aNormal; lamp = aPos.w / 1000.0;
  q.y += abs(q.z) * iPose.z;
  // A walker's legs swing from the hip and the arms the other way.
  if (iPose.w != 0.0) { vec3 b = aPos.xyz / 8000.0; q.x += iPose.w * iPose.x * sign(b.z) * (b.y < 0.05 ? 0.05 - b.y : abs(b.z) > 0.0265 && b.y < 0.104 ? b.y - 0.104 : 0.0); }
  float s = sin(iPose.y), c = cos(iPose.y); q.xy = vec2(q.x * c - q.y * s, q.x * s + q.y * c); n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c);
  s = sin(iPlace.w); c = cos(iPlace.w); q.xz = vec2(q.x * c + q.z * s, q.z * c - q.x * s); n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
  world = q + iPlace.xyz; normal = n; color = pow(aColor.a > 0.5 ? iPaint : aColor.rgb, vec3(2.2));
  vec2 p = vec2(world.x, world.y * C - world.z * S);
  gl_Position = vec4((p - view.zw) / view.xy, -(world.z * C + world.y * S) / 40.0, 1.0);
}`;
const MOVER_FRAG = `${COMMON}
in vec3 world, normal, color; in float lamp; out vec4 o;
vec3 curve(vec3 v) { vec3 q = 0.72 + 0.28 * tanh((v - 0.72) / 0.28); return pow(mix(v, q, step(0.72, v)), vec3(1.0 / 2.2)); }
void main() {
  vec2 p = vec2(world.x, world.y * C - world.z * S); float h = texture(map, pic(p)).r * 2.6;
  if (h > 0.0 && world.y < h - 0.03) discard;
  vec3 n = normalize(normal); float sun = max(dot(n, normalize(vec3(-0.62, 0.74, 0.34))), 0.0), sky = 0.5 + 0.5 * n.y;
  vec3 day = color * (vec3(1.30, 1.17, 0.97) * sun + vec3(1.0, 0.99, 0.97) * sky + vec3(1.0, 0.84, 0.66) * (1.0 - sky) * 0.32 + 0.08);
  vec3 dim = color * (vec3(0.046, 0.080, 0.205) * sun + vec3(0.03, 0.05, 0.16) * sky + vec3(0.40, 0.235, 0.115) * (0.35 + 0.65 * sky));
  if (lamp > 0.5) {
    float blink = lamp > 1.55 ? step(0.5, fract(time * 1.7 + (lamp > 1.7 ? 0.5 : 0.0))) : 1.0;
    day = color * mix(1.0, 0.5 + blink, step(1.55, lamp)); dim = color * (0.25 + 1.15 * blink);
  }
  o = vec4(reveal(mix(curve(day), curve(dim), night), world.xz), 1.0);
}`;

const SHADE_VERT = `${COMMON}
layout(location = 0) in vec4 iPlace; layout(location = 1) in vec2 iSize; layout(location = 2) in vec4 iTint;
out vec2 q, p; out vec4 tint; out float y;
void main() {
  q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; vec2 e = q * iSize; float s = sin(iPlace.w), c = cos(iPlace.w);
  vec3 w = iPlace.xyz + vec3(e.x * c + e.y * s, 0.0, e.y * c - e.x * s); y = w.y; tint = iTint; p = vec2(w.x, w.y * C - w.z * S);
  gl_Position = vec4((p - view.zw) / view.xy, 0.0, 1.0);
}`;
const SHADE_FRAG = `${COMMON}
in vec2 q, p; in vec4 tint; in float y; out vec4 o;
void main() { float h = texture(map, pic(p)).r * 2.6; if (h > 0.0 && y < h - 0.03) discard; o = tint * smoothstep(1.0, 0.25, length(q)); }`;

async function picture(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return createImageBitmap(await response.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
}

/** The next moment the page has nothing better to do. */
const spare = () => new Promise<void>((go) => { if ("requestIdleCallback" in window) requestIdleCallback(() => go(), { timeout: 400 }); else setTimeout(go, 24); });

export type City = {
  /** easy: nobody is scrolling, so it is drawn at a slower pace on purpose. */
  draw(now: number, state: { dark: boolean; iris: number; mouseX: number; mouseY: number; easy?: boolean }): void;
  /** Fetches the picture for a theme ahead of its first use. */
  load(dark: boolean): Promise<void>;
  dispose(): void;
};

export async function createCity(canvas: HTMLCanvasElement, base: string, dark: boolean, signal: AbortSignal, onStep: (done: number) => void): Promise<City> {
  let steps = 0;
  const step = <V,>(v: V) => { onStep(++steps / 4); return v; };
  const [first, heights, models] = await Promise.all([
    picture(`${base}city-${dark ? "dark" : "light"}.webp`, signal).then(step),
    picture(`${base}city-map.webp`, signal).then(step),
    fetch(`${base}city-movers.bin`, { signal }).then((r) => { if (!r.ok) throw new Error(`city-movers.bin: ${r.status}`); return r.arrayBuffer(); }).then(step),
  ]);
  // Without a graphics chip the processor would have to draw all this and the page would stutter: then the still picture is better.
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: true })!;
  if (!gl) throw new Error("WebGL 2 is not available");

  const program = (vert: string, frag: string) => {
    const p = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)).join("\n") || gl.getProgramInfoLog(p) || "link");
    const at = Object.fromEntries(["view", "time", "night", "iris", "reach", "map", "day", "dark"].map((n) => [n, gl.getUniformLocation(p, n)]));
    gl.useProgram(p); gl.uniform1i(at.map, 0); gl.uniform1i(at.day, 1); gl.uniform1i(at.dark, 2);
    return { p, at };
  };
  const ground = program(GROUND_VERT, GROUND_FRAG), movers = program(MOVER_VERT, MOVER_FRAG), shades = program(SHADE_VERT, SHADE_FRAG);

  const textures: WebGLTexture[] = [];
  const upload = async (unit: number, image: ImageBitmap, smooth: boolean, gently = false) => {
    const t = gl.createTexture()!, hold = () => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
    textures.push(t); hold();
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (gently) {
      // A strip at a time between frames: in one go this holds up a slow machine for half a second.
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, image.width, image.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (let y = 0; y < image.height; y += 128) {
        const strip = await createImageBitmap(image, 0, y, image.width, Math.min(128, image.height - y), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
        await spare();
        if (signal.aborted || gl.isContextLost()) return;
        hold(); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, strip); strip.close();
      }
      await spare(); hold();
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    image.close();
    if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
  };
  void upload(0, heights, false); void upload(dark ? 2 : 1, first, true);
  const pictures: Partial<Record<"light" | "dark", Promise<void>>> = { [dark ? "dark" : "light"]: Promise.resolve() };
  const ready = { light: !dark, dark };
  const load = (want: boolean) => {
    const name = want ? "dark" : "light";
    return (pictures[name] ??= picture(`${base}city-${name}.webp`, signal).then((image) => upload(want ? 2 : 1, image, true, true)).then(() => { ready[name] = true; }).catch((error) => { delete pictures[name]; if (!signal.aborted) throw error; }));
  };

  // Models: a small header, packed corners, then triangles.
  const size = new DataView(models).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(models, 4, size))) as { count: number; parts: Record<string, [number, number]> };
  const corners = new Uint8Array(models, 4 + size, head.count * 16), triangles = new Uint8Array(models, 4 + size + head.count * 16);
  const buffer = (target: number, data?: ArrayBufferView<ArrayBuffer>) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); if (data) gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
  const shapes = gl.createVertexArray(), life = createLife(Object.keys(head.parts));
  gl.bindVertexArray(shapes);
  buffer(gl.ARRAY_BUFFER, corners);
  gl.vertexAttribPointer(0, 4, gl.SHORT, false, 16, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 16, 8); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 16, 12);
  buffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
  const poses = buffer(gl.ARRAY_BUFFER);
  for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(i); if (i > 2) gl.vertexAttribDivisor(i, 1); }
  const flats = gl.createVertexArray(); gl.bindVertexArray(flats);
  const spots = buffer(gl.ARRAY_BUFFER);
  [4, 2, 4].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, SHADE * 4, [0, 16, 24][i]); gl.vertexAttribDivisor(i, 1); });
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  step(0);

  let W = canvas.clientWidth, H = canvas.clientHeight;
  const fit = new ResizeObserver(() => { W = canvas.clientWidth; H = canvas.clientHeight; });
  fit.observe(canvas);

  let night = dark ? 1 : 0, last = 0, slow = 0, sharp = 1.5;
  return {
    load,
    dispose() { fit.disconnect(); for (const t of textures) gl.deleteTexture(t); },
    draw(now, { dark: wantDark, iris, mouseX, mouseY, easy }) {
      if (!W || !H || gl.isContextLost()) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      // A machine that cannot keep up gets a softer picture instead of a stutter.
      if (!easy && last && now - last < 200) { slow = slow * 0.96 + (now - last) * 0.04; if (slow > 27 && sharp > 1) { sharp = 1; slow = 0; } }
      last = now;
      const dpr = Math.min(sharp, window.devicePixelRatio || 1), w = Math.round(W * dpr), h = Math.round(H * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (!ready[wantDark ? "dark" : "light"]) load(wantDark).catch(() => {});
      const goal = wantDark ? (ready.dark ? 1 : 0) : ready.light ? 0 : 1;
      night += Math.sign(goal - night) * Math.min(Math.abs(goal - night), dt * 2.6);

      const unit = Math.max(W / (SPAN - 1), H / (SPAN / 2 - 0.6)) * (1 + iris * 0.065), hw = W / 2 / unit, hh = H / 2 / unit;
      const hold = (v: number, room: number) => Math.max(-room, Math.min(room, v));
      const view = [hw, hh, hold((mouseX * 14) / unit, SPAN / 2 - hw), hold((-mouseY * 10) / unit, SPAN / 4 - hh)] as const;
      life.step(dt, night);

      gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT);
      const use = ({ p, at }: typeof ground) => { gl.useProgram(p); gl.uniform4f(at.view, ...view); gl.uniform1f(at.time, (now / 1000) % 3600); gl.uniform1f(at.night, night); gl.uniform1f(at.iris, iris); gl.uniform1f(at.reach, Math.hypot(hw, hh / Math.sin(ELEVATION)) + 1); };
      gl.disable(gl.DEPTH_TEST);
      use(ground); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3);
      use(shades); gl.enable(gl.BLEND); gl.bindVertexArray(flats); gl.bindBuffer(gl.ARRAY_BUFFER, spots); gl.bufferData(gl.ARRAY_BUFFER, life.shades.data, gl.DYNAMIC_DRAW, 0, life.shades.count * SHADE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, life.shades.count);
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      use(movers); gl.bindVertexArray(shapes); gl.bindBuffer(gl.ARRAY_BUFFER, poses);
      gl.bufferData(gl.ARRAY_BUFFER, life.size, gl.DYNAMIC_DRAW);
      let from = 0;
      for (const [name, [start, count]] of Object.entries(head.parts)) {
        const group = life.groups[name];
        if (!group.count) continue;
        gl.bufferSubData(gl.ARRAY_BUFFER, from, group.data, 0, group.count * MOVER);
        [4, 4, 3].forEach((n, i) => gl.vertexAttribPointer(3 + i, n, gl.FLOAT, false, MOVER * 4, from + i * 16));
        gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, start * 2, group.count);
        from += group.count * MOVER * 4;
      }
      gl.bindVertexArray(null);
    },
  };
}
