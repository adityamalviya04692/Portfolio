/*
 * Draws him: every clip is an MP4 that stacks the picture (top half) on its transparency matte
 * (bottom half), composited here on one transparent canvas.
 *
 * - The picture holds his plain colours, carried a little past his outline so that compression
 *   finds no hard edge there. Laid over the empty room it gives back the original footage.
 * - Every clip starts and ends in one of two poses: "seat" (facing the visitor) or "desk" (hands on
 *   the keyboard). The next clip is decoded ahead of time and starts just before the current one
 *   ends, so his movement carries on across the join. With nothing to do he idles, or types on.
 * - The canvas has the screen's own resolution. It reaches past the left edge of the illustration,
 *   so he can cross the whole page.
 * - Phones load no picture until a clip is played, so there every clip is started early and held on
 *   its first picture. Those that refuse to play anything by themselves (an iPhone in Low Power
 *   Mode) are asked again at the visitor's first tap.
 * - At night the shader lights him the way index.css lights the room (.ld-night and
 *   .ld-night-light), so the window, lamp and moonlight can stay on the wall behind him.
 */

type Pose = "seat" | "desk" | "out";
// The poses each clip leads from and to, in download order, which follows the order he needs them in.
const CLIPS = {
  idle: ["seat", "seat"],
  hello: ["seat", "seat"],
  turn: ["seat", "desk"],
  type: ["desk", "desk"],
  sip: ["desk", "desk"],
  unturn: ["desk", "seat"],
  back: ["out", "seat"],
  leave: ["seat", "out"],
  stretch: ["seat", "seat"],
  pin: ["seat", "seat"],
  board: ["seat", "seat"],
} satisfies Record<string, [Pose, Pose]>;
export type Clip = keyof typeof CLIPS;
export type Nudge = "head" | "hand" | "foot";

const JOIN = 0.25; // seconds for which two clips overlap
const joinOf = (clip: Clip) => (clip === "leave" ? 0.1 : JOIN); // he turns to go at once: no old face over the new
const LEAD = 1.2; // seconds before the end of a clip at which the next one is chosen and decoded
const EARLY_LEAD = 2.6; // the same where a clip only loads once it is played, which takes longer
const SHARPEST = 1.6; // canvas pixels per illustration pixel; the clips hold no more detail than this

// Positions are pixels of the 1536 x 1024 illustration: x, y, width, height.
type Box = [number, number, number, number];
export const FILM_BOX = { x: -886, y: 0, w: 2033, h: 1024 };
const SEATED: Box = [346.667, 36, 800, 900];
const WALKING: Box = [-885.97, 0, 2003.13, 1126.76];
const isWalk = (clip: Clip) => clip === "leave" || clip === "back";

// Where the edge of him that faces the desk is, and when: [x, seconds].
const WALK_IN: [number, number][] = [
  [-886, 0], [-727, 0.1], [-653, 0.6], [-448, 0.85], [-385, 1.35], [-213, 1.6], [-74, 2.1], [44, 2.7], [264, 3.1], [419, 3.6],
];
const WALK_OUT: [number, number][] = [
  [419, 3.19], [380, 3.49], [212, 3.79], [117, 4.19], [12, 4.39], [-119, 4.59], [-174, 4.99], [-266, 5.19],
  [-351, 5.69], [-415, 5.79], [-482, 5.89], [-607, 6.09], [-661, 6.49], [-763, 6.69], [-859, 6.89], [-886, 7.09],
];

const VERTEX = `attribute vec2 p; varying vec2 v;
void main() { v = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`;

// "s" is a position in the illustration in pixels, "p" the same from 0 to 1, "q" one in a clip's frame.
const FRAGMENT = `precision highp float;
varying vec2 v;
uniform sampler2D film0, film1;
uniform vec4 box0, box1;  // where each film's frame lies
uniform float mixed;      // 0 shows film0, 1 shows film1
uniform vec3 nudge;       // how far his head, hand and foot are pushed down
uniform float dusk, lamp, edge;

// The picture and its matte share one frame: stay a full pixel clear of the line between them.
float matte(sampler2D film, vec2 q) {
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 0.;
  return clamp((texture2D(film, vec2(q.x, .5 + clamp(q.y, .002, .9995) * .5)).g - .012) / .976, 0., 1.);
}
vec4 layer(sampler2D film, vec4 box, vec2 s) {
  vec2 q = (s - box.xy) / box.zw;
  float a = matte(film, q);
  return vec4(texture2D(film, vec2(q.x, min(q.y * .5, .4995))).rgb * a, a);
}
vec4 him(vec2 s) {
  if (mixed <= 0.) return layer(film0, box0, s);
  if (mixed >= 1.) return layer(film1, box1, s);
  return mix(layer(film0, box0, s), layer(film1, box1, s), mixed);
}

float far(vec2 p, vec2 at, vec2 size) { return length((p - at) / size); }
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
}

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
    a *= mix(1., mix(f.x * f.y, 1., away), dusk);
  }
  // The shadow under his feet thins out before the picture ends; his shoes stay solid.
  a *= mix(1. - smoothstep(992., 1024., s.y), 1., smoothstep(.2, .6, a));
  a *= mix(1., smoothstep(0., .05, v.x), edge);
  gl_FragColor = vec4(min(c, 1.) * a, a);
}`;

const UNIFORMS = ["film0", "film1", "box0", "box1", "mixed", "nudge", "dusk", "lamp", "edge"] as const;

type Options = {
  urlOf: (clip: Clip) => string;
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
  /** A new picture has been decoded since the last one was drawn. */
  fresh: boolean;
  /** Playback has been asked for and not been answered yet. */
  asked: boolean;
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

export function createDeskFilm(canvas: HTMLCanvasElement, { urlOf, light }: Options) {
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, powerPreference: "low-power" });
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
  for (const unit of [0, 1]) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  }
  gl.uniform1i(at.film0, 0);
  gl.uniform1i(at.film1, 1);

  const files = new Map<Clip, string>(); // downloaded clips, as blob URLs
  const abort = new AbortController();
  let fail: (error: Error) => void = () => {};
  const failed = new Promise<never>((_, reject) => (fail = reject));
  failed.catch(() => {}); // the director listens too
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
  let pose: Pose = "seat"; // how the clip he is in leaves him
  let joined = 1; // 0 to 1: how far "on" has taken over from "off"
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
  const thread = (clip: Clip, unit: 0 | 1) => {
    const video = idle.shift()!;
    const reel: Reel = { clip, video, unit, end: Infinity, ready: false, fresh: true, asked: false, gone: false };
    // Nobody sees him beyond the edge of the page, so each walk starts or ends right there.
    const start = clip === "back" ? lookup(WALK_IN, pageEdge()) : 0;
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
        if (video.currentTime - start < 0.03) return void window.setTimeout(hold, 15);
        video.pause();
        measure();
        reel.ready = true;
      };
      run(reel, hold);
    };
    video.onerror = () => {
      if (video.hasAttribute("src")) fail(new Error(`${clip} clip cannot be decoded`));
    };
    const step = () => {
      if (reel.gone) return;
      reel.fresh = true;
      if ("requestVideoFrameCallback" in video) video.requestVideoFrameCallback(step);
    };
    step();
    video.src = files.get(clip)!;
    if (early) coax();
    else
      window.setTimeout(() => {
        if (!reel.gone && !reel.ready && video.readyState < 2) coax();
      }, 400);
    return reel;
  };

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
  const cutTo = (reel: Reel) => {
    off = on;
    on = reel;
    next = null;
    joined = off ? 0 : 1;
    pose = CLIPS[reel.clip][1];
    if (wish?.clip === reel.clip) {
      done = wish.done;
      wish = null;
    }
    if (frame) run(reel);
    tell(reel.clip);
  };
  const direct = () => {
    if (off) return;
    if (!on) {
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
      if (next?.ready && (left < joinOf(next.clip) || hurry)) cutTo(next);
    }
  };

  const size = () => {
    const box = canvas.getBoundingClientRect();
    const width = Math.round(Math.min(box.width * window.devicePixelRatio, FILM_BOX.w * SHARPEST));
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
    const wide = isWalk(on.clip) || Boolean(off && isWalk(off.clip));
    if (!wide) {
      const scale = canvas.width / FILM_BOX.w;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.floor((SEATED[0] - FILM_BOX.x) * scale), 0, Math.ceil(SEATED[2] * scale) + 1, canvas.height);
    }
    for (const reel of [on, off]) {
      if (reel) gl.uniform4f(reel.unit ? at.box1 : at.box0, ...(isWalk(reel.clip) ? WALKING : SEATED));
    }
    const eased = joined * joined * (3 - 2 * joined);
    gl.uniform1f(at.mixed, on.unit ? eased : 1 - eased);
    const { head, hand, foot } = springs;
    const seated = wide || on.clip === "pin" ? 0 : 1; // on his feet, they are somewhere else
    gl.uniform3f(at.nudge, head.y * seated, hand.y * seated, foot.y * seated);
    gl.uniform1f(at.dusk, dusk);
    gl.uniform1f(at.lamp, lamp);
    // Only on pages wider than the walk does its own left edge show; there he fades in.
    gl.uniform1f(at.edge, wide && canvas.getBoundingClientRect().left > 0 ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    if (gl.isContextLost()) return;
    const seconds = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    direct();
    // A phone may pause him by itself, while another app is in front for example.
    if (on && on.video.paused && !on.video.ended && !on.asked) run(on);
    if (swing(seconds)) stale = true;
    if (off) {
      joined = Math.min(1, joined + seconds / joinOf(on!.clip));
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
      stale = true;
    }
    const { dusk, lamp } = light();
    if (!stale && lit === `${dusk} ${lamp}`) return;
    lit = `${dusk} ${lamp}`;
    stale = false;
    draw(dusk, lamp);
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
    /** Loads his first clip, and resolves once he is in it. */
    async prepare() {
      await download("idle");
      if (abort.signal.aborted) return;
      const reel = thread("idle", 0);
      while (!reel.ready && !abort.signal.aborted) {
        await Promise.race([failed, new Promise((resolve) => window.setTimeout(resolve, 30))]);
      }
      if (!abort.signal.aborted) cutTo(reel);
    },
    /** Fetches the other clips, one after another. */
    async download() {
      for (const clip of Object.keys(CLIPS) as Clip[]) if (!files.has(clip)) await download(clip);
    },
    can: (clip: Clip) => files.has(clip),
    onClip(listener: (clip: Clip) => void) {
      tell = listener;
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
      done = wish = null;
      pose = "out";
      stale = true;
      standBy();
    },
    nudge(part: Nudge) {
      springs[part].v += { head: 95, hand: -110, foot: -130 }[part];
    },
    /** Stops everything while nobody can see him. */
    sleep() {
      cancelAnimationFrame(frame);
      frame = 0;
      for (const reel of [on, off]) reel?.video.pause();
    },
    wake() {
      if (frame) return;
      size();
      for (const reel of [on, off]) if (reel && !reel.video.ended) run(reel);
      frame = requestAnimationFrame(tick);
    },
    destroy() {
      abort.abort();
      cancelAnimationFrame(frame);
      resized.disconnect();
      TAPS.forEach((tap) => document.removeEventListener(tap, onTap, { capture: true }));
      canvas.removeEventListener("webglcontextlost", onLost);
      [on, off, next].forEach(release);
      on = off = next = null;
      done?.();
      wish?.done();
      files.forEach((url) => URL.revokeObjectURL(url));
    },
  };
}
