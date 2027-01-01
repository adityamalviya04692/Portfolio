/*
 * Draws him: every clip is an MP4 that stacks the picture (top half) on its transparency matte
 * (bottom half), composited here on one transparent canvas.
 *
 * - The picture holds his plain colours, carried a little past his outline so that compression
 *   finds no hard edge there. Laid over the empty room it gives back the original footage.
 * - Every clip starts and ends in one of two poses: "seat" (facing the visitor) or "desk" (hands on
 *   the keyboard). The next clip is decoded ahead of time and starts just before the current one
 *   ends, so his movement carries on across the join. With nothing to do he idles, or types on.
 * - The clips hold 60 pictures a second, one for each that a common screen shows. They were filmed at 24, which
 *   such a screen can only show for two and three of its pictures in turn; what lies between was calculated.
 *   While the page itself is moved, and on a computer that cannot keep up, he makes do with every second one.
 * - The canvas has the screen's own resolution. It reaches past the left edge of the illustration,
 *   so he can cross the whole page.
 * - Phones load no picture until a clip is played, so there every clip is started early and held on
 *   its first picture. Those that refuse to play anything by themselves (an iPhone in Low Power
 *   Mode) are asked again at the visitor's first tap.
 * - At night the shader lights him the way index.css lights the room (.ld-night and
 *   .ld-night-light), so the window, lamp and moonlight can stay on the wall behind him.
 */

import map from "../data/deskWays.json";
import { hushed, strike } from "./beat";

type Pose = "seat" | "desk" | "out" | "board"; // "board": on his feet, about to reach for the resume
// The poses each clip leads from and to, in download order, which follows the order he needs them in.
const CLIPS = {
  idle: ["seat", "seat"],
  hello: ["seat", "seat"],
  turn: ["seat", "desk"],
  type: ["desk", "desk"],
  unturn: ["desk", "seat"],
  resume: ["seat", "seat"], // only when a visitor asks for it; so are the five below
  reach: ["desk", "board"], // up from the keyboard
  sip: ["desk", "desk"],
  back: ["out", "seat"],
  leave: ["seat", "out"],
  rise: ["out", "board"], // from getting up to leave
  arrive: ["out", "board"], // from walking in
  lower: ["out", "board"], // from sitting down again
  about: ["out", "board"], // he turns round on his way out; plays wherever he is by then
  stretch: ["seat", "seat"],
  pin: ["seat", "seat"],
  board: ["seat", "seat"],
} satisfies Record<string, [Pose, Pose]>;
export type Clip = keyof typeof CLIPS;
export type Nudge = "head" | "hand" | "foot";

const RATE = 60; // pictures a second in the clips
const JOIN = 0.25; // seconds for which two clips overlap
const joinOf = (clip: Clip) => (clip === "leave" ? 0.1 : JOIN); // he turns to go at once: no old face over the new
const LEAD = 1.2; // seconds before the end of a clip at which the next one is chosen and decoded
const EARLY_LEAD = 2.6; // the same where a clip only loads once it is played, which takes longer
const SHARPEST = 1.6; // canvas pixels per illustration pixel; the clips hold no more detail than this

// Positions are pixels of the 1536 x 1024 illustration: x, y, width, height.
type Box = [number, number, number, number];
export const FILM_BOX = { x: -886, y: -90, w: 2126, h: 1114 }; // reaches above the picture, as his arm does when he throws
const SEATED: Box = [346.667, 36, 800, 900];
const WALKING: Box = [-885.97, 0, 2003.13, 1126.76];
const STANDING: Box = [274.08, -90, 848.98, 1102.04];
const BOXES: Partial<Record<Clip, Box>> = {
  leave: WALKING, back: WALKING, about: WALKING, rise: STANDING, arrive: STANDING, lower: STANDING,
  reach: [398.15, -90, 725.93, 1000], resume: [306.667, -89, 933.333, 1025],
};
const boxOf = (clip: Clip) => BOXES[clip] ?? SEATED;

/*
 * The resume. A click may come at any moment, so he does not wait for the end of a clip then: he
 * quickens his pace and leaves it through the next "way", a moment at which he looks almost the same
 * in another clip, and goes straight to the board from there. What little differs is bridged by moving
 * each picture towards the other (ways.webp holds that movement) while one takes over from the other.
 * deskWays.json: [from, at, to, start, picture, reach, whether it stays open once the clip is over],
 * in seconds and illustration pixels; and where he may be anywhere on the page, [the left edge of what
 * the picture covers, how far aside the next clip is played, how far this one has got by then, and how
 * fast he moves in this one and in the next, across and down, in pixels per second of film].
 */
type Way = { from: Clip; at: number; to: Clip; start: number; tile: number; reach: number; late: boolean; area: Box; aside: number; got: number;
  /** The moments of both clips that were matched, and how fast he moves there. */
  meet: [number, number]; speed: number[] };
const WAY_JOIN = 0.2;
const PACE = { hurry: 1.7, walk: 1.5, reach: 1.4, act: 1.15, home: 1.35 };
// Typing hands are too quick for that: there the change takes half the time, around the same moment. And on
// his feet he moves so much that it takes the same few pictures at any pace.
const calm = (way: Way) => way.area !== SEATED;
const joinOn = (way: Way) => (way.from === "type" ? 0.1 : calm(way) ? 0.14 : WAY_JOIN);
type Listed = [Clip, number, Clip, number, number, number, number, (number | null)?, number?, (number | null)?, number[]?];
const WAYS = (map.ways as unknown as Listed[]).map(([from, at, to, start, tile, reach, late, left, aside = 0, got, speed = [0, 0, 0, 0]]): Way => {
  const area: Box = left == null ? SEATED : [left, -90, 1000, 1125];
  const way = { from, at, to, start, tile, reach, late: Boolean(late), area, aside, got: got ?? 0, speed, meet: [at + (late ? 0 : 4 / 24), start + 3 / 24] as [number, number] };
  const later = (WAY_JOIN * PACE.hurry - joinOn(way) * (calm(way) ? 1 : PACE.hurry)) / 2;
  // Measured in Chrome: like this the pictures of both clips are at the matched moments together.
  const begin = start + later - (calm(way) ? 1 / 48 : 0);
  return { ...way, at: at + (late ? 0 : later + (calm(way) ? Math.max(0, -begin) + 1 / 48 : 0)), start: Math.max(0, begin) };
});
// While he is still up he must not sit down first, only to rise again, even if that were a little quicker.
const sits = (way: Way) => ["back", "pin", "resume"].includes(way.from) && (way.to === "unturn" || (way.to === "resume" && way.start < 2));
/** Where he is on the page as he comes in beside his chair: that stands still while he is moved. */
const AT_CHAIR = [330, 590];
const REST = 0.3; // seconds of film he stays in a clip before the way out of it opens
/** Moments of the "resume" clip, in seconds: a hand on the old sheet, his empty hand, the new one pinned. */
export const ACT = { grab: 69 / 24, free: 117 / 24, pinned: 228 / 24 };

// Where the edge of him that faces the desk is, and when: [x, seconds].
const WALK_IN: [number, number][] = [
  [-949, 0], [-790, 0.1], [-716, 0.6], [-511, 0.85], [-453, 1.35], [-275, 1.6], [-106, 2.1], [31, 2.7], [257, 3.1], [419, 3.6],
];
const WALK_OUT: [number, number][] = [
  [419, 3.19], [380, 3.49], [212, 3.79], [117, 4.19], [12, 4.39], [-119, 4.59], [-174, 4.99], [-266, 5.19],
  [-351, 5.69], [-415, 5.79], [-482, 5.89], [-607, 6.09], [-661, 6.49], [-763, 6.69], [-859, 6.89], [-886, 7.09],
];

// The foot he stands on has to stay where it is on the floor. Filmed, it slips: a little on his way back, and after he
// has turned round he walks on the spot. So the page moves those clips along with his steps: [seconds, to the right].
const STEPS: Partial<Record<Clip, [number, number][]>> = {
  back: [[1.04, -64], [1.33, -68], [1.46, -68], [1.58, -62], [1.96, -36], [2.17, -29], [2.46, -17], [2.67, -13], [2.96, -10], [3.33, -1], [3.5, 0]],
  about: [
    [2.46, 0], [2.51, 1], [2.56, 4], [2.62, 13], [2.71, 25], [2.86, 49],
    [3.01, 76], [3.13, 99], [3.34, 145], [3.54, 199], [3.67, 237], [3.96, 334], [4.08, 374], [4.25, 419], [4.33, 435],
  ],
};
// On his way back the desk and its chair already stand in the room. The clip still holds traces of them, wheels and all,
// and they would come along with his steps. So until he is there it is shown only just past him: [seconds, up to where].
const SHOWN: [number, number][] = [[2.1, 90], [2.3, 130], [2.8, 150], [2.9, 260], [3, 340], [3.35, 370], [3.6, 1160]];
const shownOf = (reel: { clip: Clip; drawn: number }) =>
  reel.clip === "back" && reel.drawn < 3.6 ? (lookup(SHOWN, reel.drawn) - WALKING[0]) / WALKING[2] : 2;
const stepped = (reel: { clip: Clip; drawn: number }) => {
  const steps = STEPS[reel.clip];
  return steps ? lookup(steps, reel.drawn) : 0;
};

const VERTEX = `attribute vec2 p; varying vec2 v;
void main() { v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

// "s" is a position in the illustration in pixels, "p" the same from 0 to 1, "q" one in a clip's frame.
/** Lights a colour the way the room is lit at that place at night; needs the uniforms dusk and lamp. */
export const NIGHT = `float far(vec2 p, vec2 at, vec2 size) { return length((p - at) / size); }
vec4 over(vec4 top, vec4 under) { return top + under * (1. - top.a); }
vec4 tint(vec3 c, float a) { a = clamp(a, 0., 1.); return vec4(c * a, a); }

// How far out of the lamplit room he is: 0 at the desk, 1 beyond its left edge.
float outside(vec2 p) { return 1. - smoothstep(.07, .27, p.x); }

// The gradients of .ld-night (multiplied) and .ld-night-light (screened), bottom layer first.
vec3 night(vec3 c, vec2 p) {
  float t = far(p, vec2(.52, .54), vec2(.64, .66));
  vec4 m = vec4(t < .45 ? mix(vec3(.561, .604, .827), vec3(.451, .498, .753), t / .45)
    : t < .78 ? mix(vec3(.451, .498, .753), vec3(.227, .271, .518), (t - .45) / .33)
    : mix(vec3(.227, .271, .518), vec3(.078, .102, .235), min((t - .78) / .22, 1.)), 1.);
  m = over(tint(vec3(.753, .792, .949), 1. - far(p, vec2(.18), vec2(.22, .30))), m);
  t = far(p, vec2(.57, .44), vec2(.32));
  m = over(t < .45 ? vec4(mix(vec3(.859, .89, .984), vec3(.714, .765, .925), t / .45), 1.)
    : tint(vec3(.714, .765, .925), (1. - t) / .55), m);
  t = far(p, vec2(.33, .46), vec2(.23, .34));
  m = over(t < .4 ? vec4(mix(vec3(1., .953, .863), vec3(.91, .839, .741), t / .4), 1.)
    : tint(vec3(.91, .839, .741), (1. - t) / .6), m);
  m = over(tint(vec3(1.), (1. - far(p, vec2(.653, .364), vec2(.075, .095))) / .36), m);
  m = over(tint(vec3(1.), (1. - far(p, vec2(.512, .312), vec2(.075, .095))) / .36), m);
  // Beyond the lamplight he walks in the dark, with only the moon on him.
  c *= mix(vec3(1.), mix(m.rgb, vec3(.39, .45, .69), outside(p)), dusk);

  vec4 l = tint(vec3(.561, .706, 1.), .2 - .25 * far(p, vec2(.653, .364), vec2(.07, .08)));
  l = over(tint(vec3(.561, .706, 1.), .2 - .25 * far(p, vec2(.512, .312), vec2(.07, .08))), l);
  l = over(tint(vec3(.251, .839, 1.), .149 * (1. - far(p, vec2(.6, .5), vec2(.14, .09)) / .75)), l);
  l = over(tint(vec3(.353, .635, 1.), .278 * (1. - far(p, vec2(.57, .42), vec2(.24, .18)) / .72)), l);
  l = over(tint(vec3(1., .722, .416), .4 * (1. - far(p, vec2(.31, .44), vec2(.19, .28)) / .72)), l);
  return c + l.rgb * lamp * (1. - c);
}`;

const FRAGMENT = `precision highp float;
varying vec2 v;
uniform sampler2D film0, film1;
uniform vec4 box0, box1;  // where each film's frame lies
uniform vec2 till;        // how much of its width is shown, from the left
uniform float mixed;      // 0 shows film0, 1 shows film1
uniform vec3 nudge;       // how far his head, hand and foot are pushed down
uniform float dusk, lamp, edge;
uniform sampler2D ways;   // how each point of him moves from one picture to the other
uniform vec4 way;         // where that lies: corner and size of the first of four tiles
uniform float reach;      // the longest such movement in pixels; 0 without any
uniform vec4 area;        // the part of the illustration those tiles cover
uniform float later;      // 1 if film1 is the clip he is on his way to
uniform vec4 slip;        // how far he still has to be moved in film0 and in film1 to be in one place
uniform vec2 strip;       // from where to where on the page that is him, and not the chair or the desk
uniform float tall;       // 1 while he is up for the resume: his head and arm rise above the lit wall

// The picture and its matte share one frame: stay a full pixel clear of the line between them.
float matte(sampler2D film, vec2 q) {
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 0.;
  return clamp((texture2D(film, vec2(q.x, .5 + clamp(q.y, .002, .9995) * .5)).g - .012) / .976, 0., 1.);
}
vec4 layer(sampler2D film, vec4 box, float till, vec2 s) {
  vec2 q = (s - box.xy) / box.zw;
  float a = matte(film, q) * smoothstep(0., .02, till - q.x);
  return vec4(texture2D(film, vec2(q.x, min(q.y * .5, .4995))).rgb * a, a);
}
vec2 shift(vec2 s, float tile) {
  vec2 q = clamp((s - area.xy) / area.zw, .0045, .9955);
  return (vec2(texture2D(ways, way.xy + vec2(q.x + tile, q.y) * way.zw).g,
    texture2D(ways, way.xy + vec2(q.x + tile + 1., q.y) * way.zw).g) * 255. - 128.) / 127. * reach;
}
vec4 him(vec2 s) {
  if (mixed <= 0.) return layer(film0, box0, till.x, s);
  if (mixed >= 1.) return layer(film1, box1, till.y, s);
  if (reach <= 0.) return mix(layer(film0, box0, till.x, s), layer(film1, box1, till.y, s), mixed);
  float w = mix(1. - mixed, mixed, later);
  vec2 was = s + shift(s, 2.) * w;
  vec2 is = s + shift(s, 0.) * (1. - w);
  vec4 off = slip * smoothstep(strip.x - 70., strip.x, s.x) * (1. - smoothstep(strip.y, strip.y + 70., s.x));
  return mix(layer(film0, box0, till.x, mix(is, was, later) - off.xy), layer(film1, box1, till.y, mix(was, is, later) - off.zw), mixed);
}

${NIGHT}
void main() {
  vec2 s = v * vec2(${FILM_BOX.w}., ${FILM_BOX.h}.) + vec2(${FILM_BOX.x}., ${FILM_BOX.y}.);
  vec2 at = s;
  at.y -= nudge.x * (1. - smoothstep(70., 150., length(s - vec2(566., 262.))));
  at.y -= nudge.y * (1. - smoothstep(.3, 1., length((s - vec2(786., 468.)) / vec2(74., 46.))));
  at.y -= nudge.z * (1. - smoothstep(.3, 1., length((s - vec2(892., 850.)) / vec2(84., 60.))));
  vec4 h = him(at);
  if (h.a <= 0.) { gl_FragColor = vec4(0.); return; }
  vec3 c = h.rgb / h.a;
  float a = h.a;

  if (dusk > 0.) {
    vec2 p = s / vec2(1536., 1024.);
    float away = outside(p);
    c = night(c, p);
    // Out there light wraps round him softly instead of tracing his edge: the moon from the upper
    // right, where it hangs on the page, and low on his back what still reaches him from the lamp.
    if (away > 0.) {
      vec2 lit = vec2(0.);
      for (int i = 1; i <= 5; i++) {
        float r = float(i) * 9.;
        lit += vec2(a - him(at + r * vec2(.6, -.8)).a, a - him(at + r * vec2(1., .05)).a) * (1.2 - .2 * float(i));
      }
      lit = clamp(lit / 3., 0., 1.);
      float near = smoothstep(-.42, .2, p.x);
      c *= 1. + away * dusk * (lit.x * vec3(.5, .6, .78) + lit.y * near * vec3(1.9, 1.15, .5));
      float pale = max(h.r, max(h.g, h.b)) / a;
      c *= 1. - away * dusk * .34 * smoothstep(.5, .95, pale); // white shoes and shirt do not glow in the dark
      // Nor does the bright wall that shows through his curls.
      float gap = smoothstep(.2, .38, min(h.r, min(h.g, h.b)) / a) * smoothstep(.74, .86, h.b / max(h.r, .01)) * (1. - smoothstep(92., 108., s.y));
      c *= 1. - away * dusk * .7 * gap;
      // The wall he was filmed against still shines through his softest edges: not at night.
      a *= mix(1., smoothstep(.3, .92, a), away * dusk * smoothstep(.12, .3, pale));
    }
    // At the desk he fades with the edges of the room (its CSS mask); walking, he leaves them behind.
    vec2 f = clamp(min(p / vec2(.1, .12), (1. - p) / vec2(.1, .16)), 0., 1.);
    f.y = mix(f.y, 1., tall * smoothstep(.6, .95, a) * step(p.y, .5));
    a *= mix(1., mix(f.x * f.y, 1., away), dusk);
  }
  // The shadow under his feet thins out before the picture ends; his shoes stay solid.
  a *= mix(1. - smoothstep(992., 1024., s.y), 1., smoothstep(.2, .6, a));
  a *= mix(1., smoothstep(0., .05, v.x), edge);
  gl_FragColor = vec4(min(c, 1.) * a, a);
}`;

const UNIFORMS = ["film0", "film1", "box0", "box1", "till", "mixed", "nudge", "dusk", "lamp", "edge", "ways", "way", "reach", "later", "area", "tall", "slip", "strip"] as const;

type Options = {
  urlOf: (clip: Clip) => string;
  /** The picture that goes with deskWays.json. */
  waysUrl: string;
  /** How far night has fallen, and how bright its lamplight is: both 0 to 1. */
  light: () => { dusk: number; lamp: number };
};
type Reel = {
  clip: Clip;
  video: HTMLVideoElement;
  /** The texture it draws to; two clips on screen at once never share one. */
  unit: 0 | 1;
  end: number;
  ready: boolean;
  /** Where in the clip it was asked to begin, and when that was. */
  from?: number;
  since: number;
  /** A new picture has been decoded since the last one was drawn. */
  fresh: boolean;
  /** The moment of the clip that picture shows, and the one on screen. */
  shown: number;
  drawn: number;
  /** Playback has been asked for and not been answered yet. */
  asked: boolean;
  /** To be called as it starts: Chrome lets a clip that has waited for a second doze off, and then
   * shows nothing new for its first quarter of a second, unless it is asked for the next picture. */
  wake: () => void;
  /** How far to the right of where it was filmed it plays, in illustration pixels. */
  aside: number;
  /** Finished with: its player may already be showing another clip. */
  gone: boolean;
};
type Wish = { clip: Clip; soon: boolean; done: () => void };

/** Reads a table of [x, y] that runs one way in x, in straight lines between its points. */
const lookup = (table: [number, number][], x: number) => {
  const up = table[0][0] < table[1][0];
  const found = table.findIndex(([at]) => (up ? at >= x : at <= x));
  const i = found < 0 ? table.length - 1 : Math.max(1, found);
  const [[x0, y0], [x1, y1]] = [table[i - 1], table[i]];
  return y0 + (y1 - y0) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
};

export type DeskFilm = NonNullable<ReturnType<typeof createDeskFilm>>;

export function createDeskFilm(canvas: HTMLCanvasElement, { urlOf, waysUrl, light }: Options) {
  // Not on a computer without a graphics chip: there the still desk scrolls smoothly and a film would not.
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;

  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const at = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<
    (typeof UNIFORMS)[number],
    WebGLUniformLocation | null
  >;
  for (const unit of [0, 1, 2]) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }
  gl.uniform1i(at.film0, 0);
  gl.uniform1i(at.film1, 1);
  gl.uniform1i(at.ways, 2);
  // As a bitmap it is decoded in the background; as an image the page would stand still for it.
  fetch(waysUrl)
    .then((file) => file.blob())
    .then((file) => createImageBitmap(file, { colorSpaceConversion: "none", premultiplyAlpha: "none" }))
    .then((picture) => {
      if (!gl.isContextLost()) {
        gl.activeTexture(gl.TEXTURE2);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      }
      picture.close();
    })
    .catch(() => {});

  const files = new Map<Clip, string>(); // downloaded clips, as blob URLs
  const abort = new AbortController();
  let fail: (error: Error) => void = () => {};
  const failed = new Promise<never>((_, reject) => (fail = reject));
  failed.catch(() => {}); // the director listens too
  let refuse = () => {};
  const waitsForTap = new Promise<void>((resolve) => (refuse = resolve));
  const onLost = (event: Event) => {
    event.preventDefault(); // or the browser never gives it back; LivingDesk starts him again then
    fail(new Error("the graphics context was lost"));
  };
  canvas.addEventListener("webglcontextlost", onLost);

  let on: Reel | null = null; // the clip he is in
  let off: Reel | null = null; // the one before it, for as long as they overlap
  let next: Reel | null = null; // decoded and waiting
  let wish: Wish | null = null; // what the director wants after this
  let done: (() => void) | null = null; // tells the director that this clip is nearly over
  let tell: (clip: Clip) => void = () => {};
  let foretell: (clip: Clip) => void = () => {};
  let foretold: Wish | null = null;
  let pose: Pose = "seat"; // how the clip he is in leaves him
  let joined = 1; // 0 to 1: how far "on" has taken over from "off"
  let span = JOIN; // seconds that takes
  let errand: (() => void) | null = null; // he is wanted for the resume; call it when that is done
  let way: Way | null = null; // the way he will take out of this clip
  let bridge: Way | null = null; // the one he is on just now
  let pace = 1;
  let brisk = false; // the visitor is back, and he walks a little faster until he is at his chair
  let drift: [number, number][] | null = null; // [moment, aside]: what is left of the difference he walks off in "about"
  let tall = 0;
  let beat: (moment: number, pace: number) => void = () => {};
  let watch: (clip: Clip, moment: number) => void = () => {};
  let awake = false;
  let dozing = 0;
  let frame = 0;
  let last = 0;
  let stale = true; // something other than the film changed
  let lit = "";

  // He answers a push with a small, damped spring: a nod, a tap.
  const springs = { head: { y: 0, v: 0 }, hand: { y: 0, v: 0 }, foot: { y: 0, v: 0 } };
  const swing = (seconds: number) => {
    let moving = false;
    for (const spring of Object.values(springs)) {
      spring.v += (-260 * spring.y - 11 * spring.v) * seconds;
      spring.y += spring.v * seconds;
      if (Math.abs(spring.y) + Math.abs(spring.v) / 16 > 0.05) moving = true;
      else spring.y = spring.v = 0;
    }
    return moving;
  };

  /** The left edge of the page, in the illustration's pixels. */
  const pageEdge = () => {
    const box = canvas.getBoundingClientRect();
    return box.width ? FILM_BOX.x + (Math.max(0, -box.left) / box.width) * FILM_BOX.w : FILM_BOX.x;
  };

  // At most two clips play at once and a third is being decoded. The players are kept, because a
  // phone's permission to play belongs to the player, not to the clip.
  const idle = Array.from({ length: 3 }, () => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    return video;
  });
  // 30 pictures a second at an even pace look smoother than 45 at an uneven one. Every now and then he tries again.
  let half = false;
  let [met, missed, trial] = [0, 0, 1];
  const keepUp = (skipped: number) => {
    if (hushed() || skipped > 20) return; // the page is being moved, or he has just been woken
    met++;
    missed += skipped;
    if (met < RATE * (half ? 15 * trial : 2)) return;
    if (half) trial *= 2;
    half = !half && missed > met / 4;
    met = missed = 0;
  };
  let early = false; // this browser loads no picture before a clip is played
  let refused: Reel[] = []; // waiting for the visitor's first tap

  const release = (reel: Reel | null) => {
    if (!reel || reel.gone) return;
    reel.gone = true;
    reel.video.onloadeddata = reel.video.onseeked = reel.video.onerror = null;
    reel.video.pause();
    reel.video.removeAttribute("src");
    reel.video.load();
    idle.push(reel.video);
  };
  const run = (reel: Reel, started = () => {}) => {
    reel.asked = true;
    reel.wake();
    reel.video.play().then(
      () => {
        reel.asked = false;
        if (!reel.gone) started();
      },
      (error: Error) => {
        reel.asked = false;
        if (reel.gone || error.name === "AbortError") return; // paused again before it had started
        if (error.name !== "NotAllowedError") return fail(error);
        reel.asked = true;
        refused.push(reel);
        retry.set(reel, started);
        refuse();
      },
    );
  };
  const retry = new Map<Reel, () => void>();
  const onTap = () => {
    if (!refused.length) return;
    const reels = refused;
    refused = [];
    // One tap gives every player its permission, including those with nothing to play yet.
    for (const video of idle) {
      video.play().catch(() => {});
      video.pause();
    }
    for (const reel of reels) {
      const started = retry.get(reel);
      retry.delete(reel);
      if (!reel.gone) run(reel, started);
    }
  };
  const TAPS = ["touchend", "click", "keydown"] as const;
  TAPS.forEach((tap) => document.addEventListener(tap, onTap, { capture: true, passive: true }));
  const thread = (clip: Clip, unit: 0 | 1, from?: number) => {
    const video = idle.shift()!;
    const reel: Reel = { clip, video, unit, end: Infinity, ready: false, from, since: performance.now(), fresh: true, shown: 0, drawn: 0, asked: false, aside: 0, gone: false, wake: () => {} };
    // Nobody sees him beyond the edge of the page, so each walk starts or ends right there.
    const start = from ?? (clip === "back" ? lookup(WALK_IN, pageEdge()) : 0);
    const measure = () => {
      reel.end = clip === "leave" ? Math.min(video.duration, lookup(WALK_OUT, pageEdge())) : video.duration;
    };
    video.onloadeddata = () => {
      measure();
      if (start < 0.02) return void (reel.ready = true);
      video.onseeked = () => (reel.ready = true);
      video.currentTime = start;
    };
    const coax = () => {
      early = true;
      video.onloadeddata = null;
      if (start) video.currentTime = start;
      // Safari loses a pause that comes before the clip is really moving: it runs on unseen, and he
      // would skip ahead at the join.
      const hold = () => {
        if (reel.gone) return;
        const moved = video.currentTime - start;
        // Its clock may run before there is a picture, and drawing it then would stop the page until there is one.
        const blind = "requestVideoFrameCallback" in video && !reel.shown && moved < 0.3;
        if (moved < 0.03 || blind) return void window.setTimeout(hold, 15);
        video.pause();
        measure();
        reel.ready = true;
      };
      run(reel, hold);
    };
    video.onerror = () => {
      if (video.hasAttribute("src")) fail(new Error(`${clip} clip cannot be decoded`));
    };
    let looking = 0;
    let count = 0;
    const step = (_now?: number, picture?: { mediaTime: number; presentedFrames: number }) => {
      if (reel.gone) return;
      reel.fresh = true;
      if (picture) {
        reel.shown = picture.mediaTime;
        if (reel === on) keepUp(picture.presentedFrames - count - 1);
        count = picture.presentedFrames;
        const moved = reel.shown - reel.drawn;
        if (reel !== next && !(moved > 0 && moved < 1.5 / RATE && (half || hushed()))) rouse();
      }
      if ("requestVideoFrameCallback" in video) looking = video.requestVideoFrameCallback(step);
    };
    step();
    reel.wake = () => {
      if (!("requestVideoFrameCallback" in video)) return;
      video.cancelVideoFrameCallback(looking);
      looking = video.requestVideoFrameCallback(step);
    };
    video.src = files.get(clip)!;
    if (early) coax();
    else
      window.setTimeout(() => {
        if (!document.hidden && !reel.gone && !reel.ready && video.readyState < 2) coax();
      }, 400);
    return reel;
  };

  /**
   * A tab in the background plays nothing. A clip begun there is refused, and later the browser may run it on unseen
   * without him ever being ready for it. So whatever is not ready when somebody looks again is begun anew.
   */
  const renew = (reel: Reel) => {
    if (reel.ready || refused.includes(reel)) return reel;
    release(reel);
    return thread(reel.clip, reel.unit, reel.from);
  };
  const onSight = () => {
    if (document.hidden) return;
    if (next) next = renew(next);
    for (const reel of [on, off]) if (reel && !refused.includes(reel)) reel.asked = false; // tick starts it again
  };
  document.addEventListener("visibilitychange", onSight);
  let patience = 2000; // ms; a clip that takes longer is begun anew too, with more time for it

  /** What follows this clip: the director's wish, the way there, or something to pass the time. */
  const following = (): Clip | null => {
    if (pose === "out") return wish?.clip === "back" && files.has("back") ? "back" : null;
    const pastime = pose === "seat" ? "idle" : "type";
    if (!wish || !files.has(wish.clip)) return pastime;
    if (CLIPS[wish.clip][0] === pose) return wish.clip;
    const way = pose === "seat" ? "turn" : "unturn";
    return files.has(way) ? way : pastime;
  };
  const line = () => {
    const clip = following();
    if (next?.clip === clip) return;
    release(next);
    next = clip && thread(clip, on?.unit === 0 ? 1 : 0);
  };
  /** While he is out, his way back is kept ready, so the visitor never waits at an empty chair. */
  const standBy = () => {
    if (!next && files.has("back")) next = thread("back", 0);
  };
  const cutTo = (reel: Reel, by: Way | null = null) => {
    off = on;
    on = reel;
    next = null;
    way = null;
    drift = null;
    reel.aside = by?.aside ?? 0;
    bridge = by && by.tile >= 0 ? by : null;
    span = by ? joinOn(by) / (calm(by) ? pace : 1) : joinOf(reel.clip);
    joined = off ? 0 : 1;
    pose = CLIPS[reel.clip][1];
    brisk = reel.clip === "back" && Boolean(wish?.soon);
    if (wish?.clip === reel.clip) {
      done = wish.done;
      wish = null;
    }
    if (reel.clip === "resume" && errand) {
      done = errand;
      errand = null;
    }
    reel.video.playbackRate = pace;
    if (frame) run(reel);
    tell(reel.clip);
  };

  /** The ways out of a clip, which he plays so far aside, from one moment on. */
  const waysOut = (clip: Clip, from: number, aside: number) =>
    WAYS.filter(
      (w) =>
        w.from === clip && (w.late || w.at >= from) && files.has(w.to) &&
        // Turning round, he walks off a small difference on the way; and he only does it where he can be seen.
        (clip !== "about" || Math.abs(w.got - aside) < (w.late ? 120 : 60)) &&
        (w.to !== "about" || lookup(WALK_OUT.map(([x, seconds]) => [seconds, x]), w.at) > pageEdge() + 150),
    );
  /** Seconds from the end of a way until he has his hand on the sheet. */
  const worth = (taken: Way): number =>
    taken.to === "resume"
      ? (ACT.grab - taken.start) / PACE.reach
      : Math.min(...waysOut(taken.to, taken.start + REST, taken.aside).map((w) => Math.max(0, w.at - taken.start) / PACE.hurry + worth(w)));
  /** The quickest way out of the clip he is in that can still be made ready in time. */
  const pick = (reel: Reel): Way | null => {
    const now = reel.video.currentTime;
    const open = now + (early ? 0.7 : 0.35);
    if (reel.clip === "pin" && open < 76 / 24) {
      // Both clips are the same footage up to here, and then he just holds the sheet for a while.
      const start = open < 63 / 24 ? open : 63 / 24 + (open - 63 / 24) / 2.9;
      return { from: "pin", at: open, to: "resume", start, tile: -1, reach: 0, late: false, area: SEATED, aside: 0, got: 0, meet: [0, 0], speed: [0, 0, 0, 0] };
    }
    let best: Way | null = null;
    let least = Infinity;
    for (const w of waysOut(reel.clip, open, reel.aside)) {
      const wait = Math.max(0, w.at - now) / PACE.hurry + worth(w) + (sits(w) ? 3 : 0);
      if (wait < least) [best, least] = [w, wait];
    }
    return best;
  };
  /** On his way to the sheet: from clip to clip by the quickest ways. False if this clip has none left. */
  const fetchSheet = (reel: Reel) => {
    const now = reel.video.currentTime;
    if (!way) {
      if (reel.video.readyState < 1) return true;
      way = pick(reel);
      if (!way) return false;
      release(next);
      next = thread(way.to, reel.unit ? 0 : 1, way.start);
      drift = reel.clip === "about" ? [[Math.max(now, STEPS.about![0][0]), reel.aside], [way.at, way.got]] : null;
    }
    if (!next || off || now < way.at - 0.02) return true;
    if (next.ready) cutTo(next, way);
    else if (!way.late && now > way.at + 0.09) way = null; // not ready in time: by another one, then
    return true;
  };
  /** He quickens his pace for the resume, and settles down again after it. */
  const hasten = (seconds: number) => {
    if (!on) return;
    let to = 1;
    if (errand) {
      const left = way ? way.at - on.video.currentTime : 9;
      // One steady pace to the board; striding across the page he needs less of it. Only before he turns round does
      // he slow down, as anyone would.
      to = on.clip === "back" ? PACE.walk : on.clip !== "leave" || way?.to === "rise" ? PACE.hurry : Math.max(1, Math.min(PACE.walk, 0.4 + left));
      // Not so fast that the next clip cannot be ready by then.
      if (way && !next?.ready) to = Math.min(to, Math.max(0.5, left / (early ? 0.7 : 0.25)));
    }
    else if (brisk && on.video.currentTime < 3.6) to = PACE.home;
    else if (on.clip === "resume") to = on.video.currentTime < ACT.grab ? PACE.reach : PACE.act;
    pace += Math.max(-1.5 * seconds, Math.min(2.5 * seconds, to - pace));
    for (const reel of [on, off]) if (reel && Math.abs(reel.video.playbackRate - pace) > 0.015) reel.video.playbackRate = pace;
  };
  const direct = () => {
    if (errand && on && fetchSheet(on)) return;
    if (off) return;
    if (!on) {
      if (errand && next?.clip !== "back" && files.has("back")) {
        release(next);
        next = thread("back", 0);
      }
      if (errand && next?.ready) return cutTo(next);
      if (wish) line();
      if (wish && next?.ready) cutTo(next);
      return;
    }
    const left = on.video.ended ? 0 : on.end - on.video.currentTime;
    const lead = early ? EARLY_LEAD : LEAD;
    if (left < lead) {
      done?.();
      done = null;
    }
    // He can stop typing at any moment: his hands hardly leave the pose the next clip starts in.
    const hurry = Boolean(wish?.soon && on.clip === "type");
    if (pose === "out") {
      if (left > 0) return;
      release(on);
      on = null;
      stale = true;
      standBy();
    } else if (left < lead - 0.1 || hurry) {
      line();
      // If the clip is still on its way from the server he passes the time first, and it is too early to speak of it.
      if (wish && wish !== foretold && left < LEAD && [wish.clip, "turn", "unturn"].includes(next?.clip ?? "")) foretell((foretold = wish).clip);
      if (next?.ready && (left < joinOf(next.clip) || hurry)) cutTo(next);
    }
  };

  const size = () => {
    // Its own width, whatever the card it is on is doing.
    const width = Math.round(Math.min(canvas.clientWidth * window.devicePixelRatio, FILM_BOX.w * SHARPEST));
    const height = Math.round((width / FILM_BOX.w) * FILM_BOX.h);
    if (!width || (canvas.width === width && canvas.height === height)) return;
    canvas.width = width;
    canvas.height = height;
    stale = true;
  };
  const resized = new ResizeObserver(size);
  resized.observe(canvas);

  const draw = (dusk: number, lamp: number) => {
    gl.disable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!on) return;
    const reels = off ? [on, off] : [on];
    const wide = reels.some((reel) => boxOf(reel.clip) === WALKING);
    if (!wide) {
      const scale = canvas.width / FILM_BOX.w;
      const left = Math.min(...reels.map((reel) => boxOf(reel.clip)[0]));
      const right = Math.max(...reels.map((reel) => boxOf(reel.clip)[0] + boxOf(reel.clip)[2]));
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.floor((left - FILM_BOX.x) * scale), 0, Math.ceil((right - left) * scale) + 1, canvas.height);
    }
    const eased = joined * joined * (3 - 2 * joined);
    // He may stride in one of two clips and slow down in the other, and neither is exactly at the matched
    // moment: both are moved to where he is in between, so that he stands in one place in both.
    const { speed, meet } = bridge ?? { speed: [0, 0, 0, 0], meet: [0, 0] };
    const gone = [0, 1].map((k) => [speed[k] * ((off?.drawn ?? 0) - meet[0]), speed[k + 2] * (reels[0].drawn - meet[1])]);
    const slip = [0, 0, 0, 0];
    for (const reel of reels) {
      const [x, y, w, h] = boxOf(reel.clip);
      if (off) gone.forEach(([was, is], k) => (slip[reel.unit * 2 + k] = was + (is - was) * eased - (reel === on ? is : was)));
      gl.uniform4f(reel.unit ? at.box1 : at.box0, x + reel.aside + stepped(reel), y, w, h);
    }
    gl.uniform4fv(at.slip, slip);
    gl.uniform2fv(at.strip, bridge?.to === "arrive" ? AT_CHAIR : [-1e4, 1e4]);
    const [first, second] = [0, 1].map((unit) => reels.find((reel) => reel.unit === unit));
    gl.uniform2f(at.till, first ? shownOf(first) : 2, second ? shownOf(second) : 2);
    gl.uniform1f(at.mixed, on.unit ? eased : 1 - eased);
    gl.uniform1f(at.reach, off && bridge ? bridge.reach : 0);
    if (off && bridge) {
      const [w, h] = [1 / (map.cols * 4), 1 / map.rows];
      gl.uniform4f(at.way, (bridge.tile % map.cols) * 4 * w, Math.floor(bridge.tile / map.cols) * h, w, h);
      gl.uniform4f(at.area, ...bridge.area);
      gl.uniform1f(at.later, on.unit);
    }
    const { head, hand, foot } = springs;
    const seated = on.clip === "pin" || reels.some((reel) => boxOf(reel.clip) !== SEATED) ? 0 : 1; // on his feet, they are somewhere else
    gl.uniform3f(at.nudge, head.y * seated, hand.y * seated, foot.y * seated);
    gl.uniform1f(at.dusk, dusk);
    gl.uniform1f(at.lamp, lamp);
    gl.uniform1f(at.tall, tall);
    // Only on pages wider than the walk does its own left edge show; there he fades in.
    gl.uniform1f(at.edge, wide && canvas.getBoundingClientRect().left > 0 ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // Between two pictures of him there is nothing to draw, so the browser rests: the next picture wakes him, or the
  // timer if none comes. Only while something moves in between, or a join is close, does every frame count.
  const rouse = () => {
    if (!awake) return;
    window.clearTimeout(dozing);
    dozing = 0;
    frame ||= requestAnimationFrame(tick);
  };
  const joining = () => {
    if (!on || off || on.video.ended) return Boolean(off);
    const at = on.video.currentTime;
    return on.end - at < 0.8 || Boolean(way && way.at - at < 0.3) || Boolean(wish?.soon);
  };
  const tick = (now: number) => {
    frame = 0;
    if (!gl.isContextLost()) {
      const was = lit;
      const swinging = show(now);
      if (swinging || lit !== was || joining() || !("requestVideoFrameCallback" in HTMLVideoElement.prototype)) return rouse();
    }
    dozing = window.setTimeout(rouse, 60);
  };
  /** Draws him if there is anything new to see, and tells whether something is moving between his pictures. */
  const show = (now: number) => {
    const seconds = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    if (next?.ready) patience = 2000;
    else if (next && now - next.since > patience) {
      next = renew(next);
      patience *= 2;
    }
    direct();
    hasten(seconds);
    // A phone may pause him by itself, while another app is in front for example.
    if (on && on.video.paused && !on.video.ended && !on.asked) run(on);
    const swinging = swing(seconds);
    if (swinging) stale = true;
    tall = Math.max(0, Math.min(1, tall + (errand || on?.clip === "resume" ? 3 : -3) * seconds));
    if (off) {
      joined = Math.min(1, joined + seconds / span);
      stale = true;
      if (joined === 1) {
        release(off);
        off = null;
      }
    }
    for (const reel of [off, on]) {
      if (!reel?.fresh || reel.video.readyState < 2) continue;
      gl.activeTexture(gl.TEXTURE0 + reel.unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, reel.video);
      reel.fresh = !("requestVideoFrameCallback" in reel.video);
      reel.drawn = reel.shown || reel.video.currentTime;
      if (drift && reel === on) reel.aside = lookup(drift, reel.drawn);
      stale = true;
    }
    const { dusk, lamp } = light();
    if (!stale && lit === `${dusk} ${lamp}`) return swinging;
    lit = `${dusk} ${lamp}`;
    stale = false;
    draw(dusk, lamp);
    if (on) watch(on.clip, on.drawn);
    if (on?.clip === "resume" && !errand) beat(on.drawn, pace); // not while he is still busy with an earlier one
    strike(now);
    return swinging;
  };

  const download = async (clip: Clip) => {
    const response = await fetch(urlOf(clip), { signal: abort.signal });
    if (!response.ok) throw new Error(`${clip} clip: ${response.status}`);
    // Whole files, so playback never stalls part-way through a step.
    const blob = await response.blob();
    if (!abort.signal.aborted) files.set(clip, URL.createObjectURL(blob));
  };

  return {
    /** Rejects when he can no longer be drawn at all. */
    failed,
    /** Resolves if the browser lets no film start before the visitor's first tap. */
    waitsForTap,
    /** Loads his first clip, and resolves once he is in it. */
    async prepare() {
      await download("idle");
      if (abort.signal.aborted) return;
      let reel = thread("idle", 0);
      while (!reel.ready && !abort.signal.aborted) {
        const unseen = document.hidden;
        await Promise.race([failed, new Promise((resolve) => window.setTimeout(resolve, 30))]);
        if (unseen && !document.hidden) reel = renew(reel);
      }
      if (!abort.signal.aborted) cutTo(reel);
    },
    /** Fetches the other clips, one after another. */
    async download() {
      for (const clip of Object.keys(CLIPS) as Clip[]) if (!files.has(clip)) await download(clip);
    },
    /** He gets up and fetches the resume, whatever he is doing. Resolves when he sits again. */
    fetchResume() {
      done?.();
      wish?.done();
      done = wish = null;
      if (next) release(next);
      next = way = null;
      return new Promise<void>((resolve) => (errand = resolve));
    },
    /** Told of every picture of him, as it is drawn: which clip, and which moment of it. */
    onPicture(listener: typeof watch) {
      watch = listener;
    },
    /** Told of every picture of him with the resume, as it is drawn: which moment, and how fast. */
    onBeat(listener: typeof beat) {
      beat = listener;
    },
    can: (clip: Clip) => files.has(clip),
    onClip(listener: (clip: Clip) => void) {
      tell = listener;
    },
    /** Told of the clip he is on his way to, about a second before he leaves the present one for it. */
    onNext(listener: (clip: Clip) => void) {
      foretell = listener;
    },
    /**
     * Asks for a clip after the present one, by way of "turn" or "unturn" if he sits the other way.
     * Resolves when it is nearly over, in time to ask for another, or when another replaces it.
     * Until it has been downloaded he passes the time.
     */
    play(clip: Clip, soon = false) {
      wish?.done();
      return new Promise<void>((resolve) => (wish = { clip, soon, done: resolve }));
    },
    /** The room without him, at once. Only for when nobody is looking. */
    vacate() {
      [on, off, next].forEach(release);
      on = off = next = null;
      done?.();
      wish?.done();
      errand?.();
      done = wish = errand = way = null;
      pace = 1;
      pose = "out";
      stale = true;
      standBy();
    },
    nudge(part: Nudge) {
      springs[part].v += { head: 95, hand: -110, foot: -130 }[part];
      rouse();
    },
    /** Stops everything while nobody can see him. */
    sleep() {
      awake = false;
      window.clearTimeout(dozing);
      cancelAnimationFrame(frame);
      frame = 0;
      for (const reel of [on, off]) reel?.video.pause();
    },
    wake() {
      if (awake) return;
      awake = true;
      for (const reel of [on, off]) if (reel && !reel.video.ended) run(reel);
      rouse();
    },
    destroy() {
      abort.abort();
      awake = false;
      window.clearTimeout(dozing);
      cancelAnimationFrame(frame);
      resized.disconnect();
      TAPS.forEach((tap) => document.removeEventListener(tap, onTap, { capture: true }));
      document.removeEventListener("visibilitychange", onSight);
      canvas.removeEventListener("webglcontextlost", onLost);
      [on, off, next].forEach(release);
      on = off = next = null;
      done?.();
      wish?.done();
      errand?.();
      files.forEach((url) => URL.revokeObjectURL(url));
    },
  };
}
