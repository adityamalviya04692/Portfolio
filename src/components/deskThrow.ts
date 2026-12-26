import { NIGHT } from "./deskFilm";

/*
 * The resume on its way from his hand to the browser's download button. In the "resume" clip his hand
 * is empty from one picture to the next; in that same picture this takes over, with the same paper in
 * the same place, turn and speed, on a canvas over the whole page. It flies on in the direction of his
 * arm, turns over once, and leaves through the top of the window right below the button.
 */

// How the sheet leaves his hand, in the illustration's pixels and radians: its middle, turn and size.
const FROM = { x: 830.8, y: -70.6, turn: 1.64, size: 1.46 };
const SHEET = { w: 130, h: 170, midX: 70.7, midY: 71.5 }; // sheet.webp, a third of its size
const SECONDS = 0.9;
const SHUTTER = 0.02; // seconds: as blurred as he was filmed
const BLUR = 6; // pictures that make up that blur
const GRID = [14, 18];

const VERTEX = `
attribute vec2 a;
uniform vec2 at, view, hand; // the middle of the sheet, the window, and where he let go, in CSS pixels
uniform vec4 desk;         // left, top, width and height of the illustration
uniform float size, turn, bend, lean, shade;
varying vec2 uv, spot;
varying float light;
void main() {
  uv = a;
  vec2 q = a * vec2(${SHEET.w}., ${SHEET.h}.);
  float v = clamp((q.y - 34.) / 88., 0., 1.25);
  float lift = min(abs(bend) / 15., 1.4);
  q.x += bend * pow(v, 1.55);
  q.y -= 3.2 * lift * v * v * clamp(1. - (q.x - 34.) / 74., 0., 1.);
  q -= vec2(${SHEET.midX}, ${SHEET.midY});
  float deep = -q.y * sin(lean) - lift * 14. * v * v;
  q.y *= cos(lean);
  q *= 420. / (420. + deep);
  float c = cos(turn), s = sin(turn);
  vec2 p = at + size * vec2(c * q.x - s * q.y, s * q.x + c * q.y) + shade * size * vec2(11., 15.);
  spot = (p - at + hand - desk.xy) / desk.zw; // it keeps the light it had in his hand, until it is close
  light = 1. - .16 * bend / 15. * v - .12 * sin(lean);
  gl_Position = vec4(p.x / view.x * 2. - 1., 1. - p.y / view.y * 2., 0., 1.);
}`;

const FRAGMENT = `precision highp float;
uniform sampler2D sheet;
uniform vec3 page;         // the colour of the page, which shines through the illustration by day
uniform float dusk, lamp, shade, near, dim;
varying vec2 uv, spot;
varying float light;
${NIGHT}
void main() {
  if (shade > 0.) {
    vec2 q = (uv * vec2(${SHEET.w}., ${SHEET.h}.) - vec2(70.7, 71.5)) / vec2(34., 48.);
    vec2 d = smoothstep(vec2(1.45), vec2(.55), abs(q));
    gl_FragColor = vec4(0., 0., 0., d.x * d.y * dim);
    return;
  }
  vec4 c = texture2D(sheet, uv);
  if (c.a < .004) discard;
  vec3 k = c.rgb / c.a;
  k = mix(night(k, spot), k * mix(vec3(1.), vec3(.80, .82, .95), dusk), near);
  k *= mix(page, vec3(1.), max(dusk, near * .6)) * light;
  gl_FragColor = vec4(clamp(k, 0., 1.) * c.a, c.a) * dim;
}`;

const smooth = (t: number, from: number, to: number) => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
};
/** The first colour behind the desk that is not see-through. */
const pageColour = (from: HTMLElement) => {
  for (let el: HTMLElement | null = from; el; el = el.parentElement) {
    const [r, g, b, a = 1] = (getComputedStyle(el).backgroundColor.match(/[\d.]+/g) ?? []).map(Number);
    if (a > 0.9 && r !== undefined) return [r / 255, g / 255, b / 255];
  }
  return [1, 1, 1];
};
/** Browsers do not tell where their download button is, but each keeps it at the same distance from its right edge. */
const fromRight = () => {
  const agent = navigator.userAgent;
  if (/Firefox/.test(agent)) return 110;
  return /Chrome|Chromium/.test(agent) ? 92 : 140;
};

export type DeskThrow = ReturnType<typeof createDeskThrow>;

/**
 * Gets everything ready behind the loading curtain: the browser takes a tenth of a second for it, and a click may
 * come while he is in mid-stride.
 */
export function createDeskThrow(
  desk: HTMLElement,
  { sheetUrl, light }: { sheetUrl: string; light: () => { dusk: number; lamp: number } },
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1; // it takes the size of the window only while it is needed
  canvas.className = "ld-throw";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  let ready = false;
  let frame = 0;
  let land = () => {};
  let pageLeft = 0;
  const picture = new Image();
  const view = { w: 0, h: 0 };
  /** Off the page again, until the next time. */
  const rest = () => {
    cancelAnimationFrame(frame);
    canvas.remove();
    canvas.width = canvas.height = 1;
    view.w = 0;
    land();
  };
  const remove = () => {
    rest();
    picture.onload = null;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  };
  if (!gl) return { comeOut: () => {}, launch: () => Promise.resolve(), rest, remove };

  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const places = Object.fromEntries(
    ["at", "view", "hand", "desk", "size", "turn", "bend", "lean", "shade", "page", "dusk", "lamp", "near", "dim"].map((name) => [name, at(name)]),
  );
  const corners: number[] = [];
  const [cols, rows] = GRID;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) corners.push((x + i) / cols, (y + j) / rows);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);

  const size = () => {
    const [w, h] = [document.documentElement.clientWidth, window.innerHeight];
    if (w === view.w && h === view.h) return;
    Object.assign(view, { w, h });
    const sharp = Math.min(2, window.devicePixelRatio);
    canvas.width = Math.round(w * sharp);
    canvas.height = Math.round(h * sharp);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  picture.onload = () => {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    ready = true;
  };
  picture.src = sheetUrl;

  return {
    /** He is on his way to the sheet. "left" is how far the page's left edge is from the browser window's, if known. */
    comeOut(left: number) {
      pageLeft = left;
      document.body.append(canvas);
      size();
    },
    /** Takes over the sheet, let go of `late` seconds ago. Resolves as it leaves the window at the top. */
    launch(late: number) {
      const box = desk.getBoundingClientRect();
      const k = box.width / 1536;
      const start = { x: box.left + FROM.x * k, y: box.top + FROM.y * k };
      if (!ready || gl.isContextLost() || start.y < -70 * k || start.y > view.h || start.x > view.w) {
        rest();
        return Promise.resolve();
      }
      const page = pageColour(desk);
      const phone = view.w < 768;
      const small = phone ? 0.42 : 0.52; // CSS pixels per pixel of the sheet, as it arrives
      const target = {
        x: phone ? view.w - 34 : Math.min(view.w - 26, Math.max(view.w * 0.6, (window.outerWidth || view.w) - fromRight() - pageLeft)),
        y: -58 * small,
      };
      const born = performance.now() - late * 1000;
      const landed = new Promise<void>((resolve) => (land = resolve));

      const pose = (t: number) => {
        const u = Math.min(1, Math.max(0, t / SECONDS));
        const far = 0.35 * u + 0.65 * (1 - (1 - u) ** 3); // the air slows it down
        const over = 1 - (1 - Math.min(1, t / 0.6)) ** 3;
        return {
          x: start.x + (target.x - start.x) * far,
          y: start.y + (target.y - start.y) * far,
          size: FROM.size * k + (small - FROM.size * k) * far,
          turn: FROM.turn + (2 * Math.PI - FROM.turn) * over,
          bend: 11 * Math.sin(t * 12) * smooth(t, 0, 0.16) * (1 - 0.6 * u),
          lean: 0.6 * smooth(t, 0.35, SECONDS),
        };
      };
      const put = (t: number) => {
        const p = pose(t);
        gl.uniform2f(places.at, p.x, p.y);
        for (const name of ["size", "turn", "bend", "lean"] as const) gl.uniform1f(places[name], p[name]);
        gl.drawArrays(gl.TRIANGLES, 0, cols * rows * 6);
      };
      const draw = (now: number) => {
        size();
        const t = Math.max(0, (now - born) / 1000);
        const { dusk, lamp } = light();
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(places.view, view.w, view.h);
        gl.uniform2f(places.hand, start.x, start.y);
        gl.uniform4f(places.desk, box.left, box.top, box.width, (box.width * 1024) / 1536);
        gl.uniform3f(places.page, page[0], page[1], page[2]);
        gl.uniform1f(places.dusk, dusk);
        gl.uniform1f(places.lamp, lamp);
        gl.uniform1f(places.near, smooth(t, 0.04, 0.4));
        // The sheet is the average of a few moments; its shadow on the wall behind goes under it.
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.uniform1f(places.shade, 0);
        gl.uniform1f(places.dim, 1 / BLUR);
        for (let i = 0; i < BLUR; i++) put(t + ((i + 0.5) / BLUR - 0.5) * SHUTTER);
        const dim = 0.2 * (1 - smooth(t, 0, 0.22));
        if (dim) {
          gl.blendFunc(gl.ONE_MINUS_DST_ALPHA, gl.ONE);
          gl.uniform1f(places.shade, 1 + 2.5 * smooth(t, 0, 0.22));
          gl.uniform1f(places.dim, dim);
          put(t);
        }
        if (t < SECONDS) return void (frame = requestAnimationFrame(draw));
        rest();
      };
      draw(performance.now()); // at once: the clip has shown his empty hand in this very picture
      return landed;
    },
    rest,
    remove,
  };
}
