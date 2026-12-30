// Lights the city the way the desk is lit and hands the pictures back to render.mjs.
import * as T from "three";
import { ELEVATION, LANDMARKS, SPAN } from "../../src/components/skills-city/layout";
import { trace } from "./marks";
import { movers } from "./movers";
import { buildCity } from "./scene";

declare global { interface Window { save(name: string, png: string): Promise<void>; svgs: Record<string, string>; job: { width: number; samples: number; sun: number; view: [number, number, number, number] } } }

const VERT = `
precision highp float;
in vec3 position, normal, color, extra; in vec2 info;
uniform mat4 view, light;
out vec3 vPos, vNormal, vColor, vExtra; flat out vec2 vInfo; out vec4 vLight;
void main() {
  vPos = position; vNormal = normal; vColor = color; vExtra = extra; vInfo = info;
  vLight = light * vec4(position, 1.0);
  gl_Position = view * vec4(position, 1.0);
}`;
const FRAG = `
precision highp float; precision highp int; precision highp sampler2DShadow; precision highp sampler2D;
in vec3 vPos, vNormal, vColor, vExtra; flat in vec2 vInfo; in vec4 vLight;
uniform sampler2DShadow shadow; uniform sampler2D atlas, signs, lamps;
uniform vec3 sunDir, dayLight, nightLight, eye; uniform float once, local, shine; uniform int lampCount, mode; uniform vec2 atlasCells;
layout(location = 0) out vec4 day; layout(location = 1) out vec4 night; layout(location = 2) out vec4 glow;
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.7, 289.3))) * 43758.5453); }
void main() {
  int kind = int(vInfo.x + 0.01); vec3 n = normalize(vNormal), base = vColor, emit = vec3(0.0); float gloss = 0.0, rnd = vInfo.y, code = 0.0;
  if (kind == 1) { gloss = 0.5; code = 1.0; base = mix(base, vec3(0.50, 0.62, 0.72), 0.25 + 0.2 * n.y); if (rnd < 0.46) emit = mix(vec3(1.0, 0.45, 0.13), vec3(1.0, 0.62, 0.27), fract(rnd * 17.0)) * (0.42 + 0.36 * fract(rnd * 31.0)) * (vInfo.x > 1.2 ? 0.22 : 1.0); else base *= 0.6; }
  if (kind == 2) { emit = rnd > 0.55 ? base * 0.42 : rnd > 0.35 ? base * 0.35 + vec3(0.60, 0.54, 0.44) : base * (rnd > 0.05 && rnd < 0.3 ? 0.8 : 1.25); }
  if (kind == 3) { gloss = 0.35; code = 0.5; }
  if (kind == 5) { base = lin(textureGrad(signs, vExtra.xy, dFdx(vExtra.xy), dFdy(vExtra.xy)).rgb); emit = base * rnd; }
  if (kind == 6) {
    float idx = floor(vExtra.z + 0.01); vec2 cell = vec2(mod(idx, atlasCells.x), floor(idx / atlasCells.x)), uv = clamp(vec2(vExtra.x, 1.0 - vExtra.y - ${(16 / 512).toFixed(5)}), 0.004, 0.996);
    base = lin(textureGrad(atlas, (cell + uv) / atlasCells, dFdx(vExtra.xy) / atlasCells * vec2(1.0, -1.0), dFdy(vExtra.xy) / atlasCells * vec2(1.0, -1.0)).rgb);
    gloss = 0.3; emit = base * 0.15;
  }
  // Glazed walls: storeys, mullions and rooms, some of them lit.
  if (kind == 8) {
    float storey = vExtra.z; vec2 q = vec2(vExtra.x / 0.078, vExtra.y / storey), id = floor(q), f = fract(q), w = fwidth(q); rnd = hash(id + floor(rnd * 97.0));
    float pane = smoothstep(0.10 - w.x, 0.10 + w.x, f.x) * smoothstep(0.16 - w.y, 0.16 + w.y, f.y) * (1.0 - smoothstep(0.90 - w.y, 0.90 + w.y, f.y));
    vec3 room = mix(vColor * (0.62 + 0.5 * hash(id + 3.7)), vec3(0.55, 0.68, 0.78), 0.18 + 0.2 * f.y);
    base = mix(mix(vColor, vec3(0.95, 0.88, 0.76), 0.55), room, pane); gloss = 0.75 * pane; code = pane > 0.5 ? 1.0 : 0.0;
    if (rnd < 0.46) emit = mix(vec3(1.0, 0.44, 0.12), vec3(1.0, 0.62, 0.27), hash(id + 9.1)) * (0.28 + 0.34 * hash(id + 5.3)) * pane;
  }
  if (mode == 1) { bool flat_ = vPos.y < 0.085 && n.y > 0.85; float h = flat_ || (kind == 7 && vPos.y < 0.085) || kind == 3 ? 0.0 : clamp(vPos.y / 2.6, 1.0 / 255.0, 1.0); if (kind == 4) code = 0.25; if ((kind == 1 || (kind == 8 && code > 0.5)) && rnd >= 0.46) code = 0.75; day = vec4(h, code, fract(rnd * 7.13), 1.0); night = day; glow = day; return; }
  vec3 s = vLight.xyz * 0.5 + 0.5; float facing = dot(n, sunDir);
  float seen = facing > 0.0 ? texture(shadow, vec3(s.xy, s.z - 0.00035 - 0.0009 * (1.0 - facing))) : 0.0;
  vec3 h = normalize(sunDir + eye); float spec = gloss * shine * pow(max(dot(n, h), 0.0), 34.0) * seen;
  float amount = max(facing, 0.0) * seen;
  // Light coming back up off the warm ground.
  vec3 bounce = vec3(1.0, 0.84, 0.66) * (0.5 - 0.5 * n.y) * 0.36 + vec3(kind == 6 ? 0.24 : 0.09);
  day = vec4(base * (dayLight * amount + bounce * once * 0.9) + dayLight * spec, once);
  vec3 lampLight = vec3(0.0);
  if (local > 0.0) for (int i = 0; i < lampCount; i++) {
    vec4 a = texelFetch(lamps, ivec2(i, 0), 0), b = texelFetch(lamps, ivec2(i, 1), 0); vec3 d = a.xyz - vPos; float q = dot(d, d) / (a.w * a.w);
    if (q < 1.0) lampLight += b.rgb * (1.0 - q) * (1.0 - q) * (0.25 + 0.75 * max(dot(n, normalize(d)), 0.0));
  }
  night = vec4(base * (nightLight * amount + vec3(0.010, 0.018, 0.054) * once * 1.2) + nightLight * spec * 0.7 + base * lampLight * local, once);
  glow = vec4(emit * once, once);
}`;
const DEPTH = `precision highp float; void main() {}`;

async function main() {
  const { width, samples, sun, view } = window.job, height = width / 2;
  await document.fonts.load('800 92px "DM Sans"');
  const traced = await trace(LANDMARKS, window.svgs);
  const { kit, lights, art } = buildCity(traced.marks);
  const geo = kit.geometry();
  console.log("triangles", geo.getAttribute("position").count / 3, "lights", lights.length);

  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "high-performance" })!;
  gl.getExtension("EXT_color_buffer_float"); gl.getExtension("EXT_float_blend");
  const program = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, `#version 300 es\n${src}`); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? ""); gl.attachShader(p, s); }
    ["position", "normal", "color", "info", "extra"].forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "");
    return { p, u: (n: string) => gl.getUniformLocation(p, n) };
  };
  const lit = program(VERT, FRAG), flat = program(`precision highp float; in vec3 position; uniform mat4 view; void main() { gl_Position = view * vec4(position, 1.0); }`, DEPTH);
  const same = program(VERT, DEPTH);
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  ["position", "normal", "color", "info", "extra"].forEach((n, i) => { const a = geo.getAttribute(n) as T.BufferAttribute; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a.array as Float32Array, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, a.itemSize, gl.FLOAT, false, 0, 0); });
  const count = geo.getAttribute("position").count;
  const texture = (unit: number, set: () => void, filter: number) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); set(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  texture(1, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ...traced.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, traced.atlas); gl.generateMipmap(gl.TEXTURE_2D); }, gl.LINEAR_MIPMAP_LINEAR);
  texture(2, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art as unknown as TexImageSource); gl.generateMipmap(gl.TEXTURE_2D); }, gl.LINEAR_MIPMAP_LINEAR);
  const table = new Float32Array(lights.length * 8);
  lights.forEach((l, i) => { const c = new T.Color(l.color); table.set([l.x, l.y, l.z, l.r], i * 4); table.set([c.r * l.power, c.g * l.power, c.b * l.power, 0], (lights.length + i) * 4); });
  texture(3, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, lights.length, 2, 0, gl.RGBA, gl.FLOAT, table), gl.NEAREST);
  const SHADOW = 8192, shadowTex = texture(0, () => gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT32F, SHADOW, SHADOW), gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const shadowFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0); gl.drawBuffers([gl.NONE]);

  const TW = width / 2, TH = height, fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  for (let i = 0; i < 3; i++) { const t = texture(4 + i, () => gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, TW, TH), gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); }
  const zb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, zb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, TW, TH); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, zb);
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("framebuffer");

  const E = ELEVATION, eye = new T.Vector3(0, Math.sin(E), Math.cos(E));
  const rad = 24, focus = new T.Vector3(0, 0, 0);
  const lightMatrix = (d: T.Vector3) => { const c = new T.OrthographicCamera(-rad, rad, rad, -rad, 1, 120); c.position.copy(focus).addScaledVector(d, 60); if (Math.abs(d.y) > 0.98) c.up.set(1, 0, 0); c.lookAt(focus); c.updateMatrixWorld(); return new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); };
  const HW = SPAN / 2, up = new T.Vector3(0, Math.cos(E), -Math.sin(E)), right = new T.Vector3(1, 0, 0);
  const cam = (tile: number, jx: number, jy: number) => {
    // view = [centre a, centre b, half width] in picture units; whole picture by default.
    const hw = HW * view[2], hh = hw / 2, w = hw, cx = view[0] * HW + (tile - 0.5) * hw, cy = view[1] * HW;
    const c = new T.OrthographicCamera(-w / 2 + (jx * w) / TW, w / 2 + (jx * w) / TW, hh + (jy * 2 * hh) / TH, -hh + (jy * 2 * hh) / TH, 1, 200);
    const o = new T.Vector3().addScaledVector(right, cx).addScaledVector(up, cy);
    c.position.copy(o).addScaledVector(eye, 90); c.up.copy(up); c.lookAt(o); c.updateMatrixWorld();
    return new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  };
  // Sun over the left shoulder, plus the whole sky.
  const dirs: Array<{ d: T.Vector3; day: number[]; night: number[] }> = [], S0 = new T.Vector3(-0.62, 0.74, 0.34).normalize();
  const golden = Math.PI * (3 - Math.sqrt(5)), tx = new T.Vector3(0, 0, 1).cross(S0).normalize(), ty = S0.clone().cross(tx);
  for (let i = 0; i < sun; i++) { const r = Math.sqrt((i + 0.5) / sun) * 0.075, a = i * golden; dirs.push({ d: S0.clone().addScaledVector(tx, r * Math.cos(a)).addScaledVector(ty, r * Math.sin(a)).normalize(), day: [1.30, 1.17, 0.97].map((v) => v / sun), night: [0.046, 0.080, 0.205].map((v) => v / sun) }); }
  for (let i = 0; i < samples; i++) { const y = (i + 0.5) / samples, r = Math.sqrt(1 - y * y), a = i * golden, d = new T.Vector3(r * Math.cos(a), y, r * Math.sin(a)); const warm = 1 - y; dirs.push({ d, day: [0.96 + 0.06 * warm, 0.97, 1.02 - 0.14 * warm].map((v) => (v * 1.02 * 2) / samples), night: [0.021, 0.036, 0.108].map((v) => (v * 2) / samples) }); }

  const out = { day: new OffscreenCanvas(width, height), night: new OffscreenCanvas(width, height), glow: new OffscreenCanvas(width, height), map: new OffscreenCanvas(width, height) };
  const read = (n: number) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.readBuffer(gl.COLOR_ATTACHMENT0 + n); const d = new Float32Array(TW * TH * 4); gl.readPixels(0, 0, TW, TH, gl.RGBA, gl.FLOAT, d); return d; };
  const curve = (v: number) => { const k = 0.72; const x = v <= k ? v : k + (1 - k) * Math.tanh((v - k) / (1 - k)); return 255 * Math.pow(Math.max(0, x), 1 / 2.2); };
  const paint = (c: OffscreenCanvas, d: Float32Array, x: number, f: (r: number, g: number, b: number, o: Uint8ClampedArray, i: number) => void) => { const img = new ImageData(TW, TH); for (let y = 0; y < TH; y++) for (let q = 0; q < TW; q++) { const s = ((TH - 1 - y) * TW + q) * 4, o = (y * TW + q) * 4; f(d[s], d[s + 1], d[s + 2], img.data, o); img.data[o + 3] = 255; } c.getContext("2d")!.putImageData(img, x, 0); };
  gl.enable(gl.DEPTH_TEST);
  for (let tile = 0; tile < 2; tile++) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const [i, { d, day, night }] of dirs.entries()) {
      const L = lightMatrix(d);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo); gl.viewport(0, 0, SHADOW, SHADOW); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(flat.p); gl.uniformMatrix4fv(flat.u("view"), false, L.elements); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.drawArrays(gl.TRIANGLES, 0, count); gl.disable(gl.POLYGON_OFFSET_FILL);
      const V = cam(tile, ((i * 0.7548776662) % 1) - 0.5, ((i * 0.5698402909) % 1) - 0.5);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, TW, TH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false);
      gl.useProgram(same.p); gl.uniformMatrix4fv(same.u("view"), false, V.elements); gl.uniformMatrix4fv(same.u("light"), false, L.elements); gl.drawArrays(gl.TRIANGLES, 0, count);
      gl.colorMask(true, true, true, true); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(lit.p); const u = lit.u, isSun = i < sun, withLamps = i % Math.ceil(dirs.length / 12) === 0;
      gl.uniformMatrix4fv(u("view"), false, V.elements); gl.uniformMatrix4fv(u("light"), false, L.elements);
      gl.uniform3f(u("sunDir"), d.x, d.y, d.z); gl.uniform3f(u("dayLight"), day[0], day[1], day[2]); gl.uniform3f(u("nightLight"), night[0], night[1], night[2]); gl.uniform3f(u("eye"), eye.x, eye.y, eye.z);
      gl.uniform1f(u("once"), 1 / dirs.length); gl.uniform1f(u("local"), withLamps ? 1 / Math.ceil(dirs.length / Math.ceil(dirs.length / 12)) : 0); gl.uniform1f(u("shine"), isSun ? 0.32 : 0.9); gl.uniform1i(u("mode"), 0);
      gl.uniform1i(u("shadow"), 0); gl.uniform1i(u("atlas"), 1); gl.uniform1i(u("signs"), 2); gl.uniform1i(u("lamps"), 3); gl.uniform1i(u("lampCount"), lights.length); gl.uniform2f(u("atlasCells"), 8, traced.size[1] / 512);
      gl.drawArrays(gl.TRIANGLES, 0, count); gl.depthMask(true);
      if (i % 24 === 0) { gl.finish(); await new Promise((r) => setTimeout(r)); }
    }
    const x = tile * TW;
    const grade = (r: number, g: number, b: number, o: Uint8ClampedArray, i: number, gain: number, sat: number) => { r *= gain; g *= gain; b *= gain; const l = 0.2126 * r + 0.7152 * g + 0.0722 * b; o[i] = curve(l + (r - l) * sat); o[i + 1] = curve(l + (g - l) * sat); o[i + 2] = curve(l + (b - l) * sat); };
    paint(out.day, read(0), x, (r, g, b, o, i) => grade(r, g, b, o, i, 0.53, 1.12));
    paint(out.night, read(1), x, (r, g, b, o, i) => grade(r, g, b, o, i, 0.95, 1.05));
    paint(out.glow, read(2), x, (r, g, b, o, i) => { o[i] = 255 * Math.pow(Math.min(1, r / 1.6), 1 / 2.2); o[i + 1] = 255 * Math.pow(Math.min(1, g / 1.6), 1 / 2.2); o[i + 2] = 255 * Math.pow(Math.min(1, b / 1.6), 1 / 2.2); });
    // Heights and materials, for what moves on the live page.
    gl.disable(gl.BLEND); gl.depthFunc(gl.LESS); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1i(lit.u("mode"), 1); gl.uniformMatrix4fv(lit.u("view"), false, cam(tile, 0, 0).elements); gl.drawArrays(gl.TRIANGLES, 0, count);
    paint(out.map, read(0), x, (r, g, b, o, i) => { o[i] = Math.round(r * 255); o[i + 1] = Math.round(g * 255); o[i + 2] = Math.round(b * 255); });
  }
  const save = (name: string, buf: Uint8Array) => { let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000)); return window.save(name, btoa(s)); };
  await save("city-movers.bin", movers());
  for (const [name, c] of Object.entries(out)) await save(`${name}.png`, new Uint8Array(await (await c.convertToBlob({ type: "image/png" })).arrayBuffer()));
}
(window as unknown as { finished: Promise<string> }).finished = main().then(() => "ok", (e) => `failed: ${e.stack ?? e}`);
