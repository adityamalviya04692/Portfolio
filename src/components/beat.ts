/*
 * One slow clock for everything that moves by itself while nobody does anything: steam, leaves, the live
 * monitors, the wave in the play button. A picture of the page costs the same whether one thing in it moved
 * or ten, so they all move in the same pictures, 30 a second, and the browser rests in between. When the
 * film of the hero desk is running, its own pictures are the clock. With nobody listening nothing runs.
 */
type Step = (now: number) => void;

const EVERY = 1000 / 30;
const steps = new Set<Step>();
const solos = new Map<Step, (alone: boolean) => void>();
let solo: Step | null = null; // the only one left, and it can go on without the page
let scrolled = 0;
let timer = 0;
let frame = 0;
let last = 0;
let quiet = 0;

/**
 * While the page itself is moved (scrolled, switched, a card pulled) every picture belongs to that movement:
 * a leaf that stands still for that moment is not seen, a picture that comes late is.
 */
export const hush = (ms: number) => {
  quiet = Math.max(quiet, performance.now() + ms);
};
export const hushed = () => performance.now() < quiet;
window.addEventListener("scroll", () => hush(140), { passive: true, capture: true });

const run = (now: number, next = EVERY) => {
  window.clearTimeout(timer);
  cancelAnimationFrame(frame);
  timer = frame = 0;
  if (hushed()) return plan(quiet - performance.now() + EVERY);
  last = now;
  steps.forEach((step) => step(now));
  plan(next);
};
/** The timer ends a little early: the browser's next picture is what sets the time. */
const plan = (wait = EVERY) => {
  if (timer || frame || solo || !steps.size || document.hidden) return;
  timer = window.setTimeout(() => {
    timer = 0;
    frame = requestAnimationFrame((now) => run(now));
  }, wait - 8);
};
document.addEventListener("visibilitychange", () => plan());

let calm = 0;
/** Handing over takes a moment, so it waits until the page has been quiet for a while; taking back is at once. */
const settle = () => {
  window.clearTimeout(calm);
  const [only] = steps;
  const next = steps.size === 1 && solos.has(only) ? only : null;
  if (next === solo) return;
  if (solo) {
    const was = solo;
    solo = null;
    solos.get(was)!(false);
  }
  if (next) calm = window.setTimeout(() => {
    if (window.scrollY !== scrolled) return settle();
    solo = next;
    solos.get(next)!(true);
  }, 700);
  scrolled = window.scrollY;
};

/**
 * Calls back on every beat, until the returned function is called. A step that can move without the page gives
 * `alone`: it is told when nobody else needs the beat, which then stops, and again when somebody does.
 */
export function onBeat(step: Step, alone?: (yes: boolean) => void) {
  steps.add(step);
  if (alone) solos.set(step, alone);
  settle();
  plan();
  return () => {
    steps.delete(step);
    settle();
    solos.delete(step);
    plan();
  };
}

/** The film has drawn a new picture: everything else moves in that same one. */
export const strike = (now: number) => {
  if (steps.size && !solo && now - last > 20 && !hushed()) run(now, 90);
};

/*
 * Endless CSS animations follow the same clock, and only those in sight move. Left to themselves they have the
 * whole window drawn anew 60 times a second, some of them even from far off screen.
 * Only Chromium needs this: Safari hands them over to the system, where they cost next to nothing.
 */
type Held = { target: Element; pseudo: string | null; still: boolean; slow: boolean };
/** Still when the style sheet says so, and while the part it belongs to is hidden, as the night lights are by day. */
const obey = (state: Held) => {
  const home = state.target.parentElement;
  state.still =
    getComputedStyle(state.target, state.pseudo).animationPlayState === "paused" ||
    home?.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) === false;
};
const LEAVE = /marquee|loader/; // too fast for a slow clock
const SLOW = /night-sky/; // a pixel or two a second, and the whole window is painted for it
const held = new Map<CSSAnimation, Held>();
const inSight = new Set<Element>();
let sight: IntersectionObserver | undefined;
let stop: (() => void) | null = null;
let before = 0;
let drifted = 0;

const step = (now: number) => {
  const dt = Math.min(100, now - before);
  before = now;
  drifted += dt;
  const drift = drifted >= 250 && drifted;
  if (drift) drifted = 0;
  // All looked at first, all moved afterwards: asking about one right after moving another has the styles worked out again.
  const due: [CSSAnimation, number][] = [];
  held.forEach(({ target, still, slow }, animation) => {
    if (still || !inSight.has(target) || (slow && !drift) || animation.playState !== "paused") return;
    due.push([animation, Number(animation.currentTime ?? 0) + (slow ? Number(drift) : dt) * animation.playbackRate]);
  });
  for (const [animation, time] of due) animation.currentTime = time;
};
/** Obeying asks for the styles, which are not worked out yet while a part of the page comes back: that waits until the page stands still. */
let owed = 0;
const obeySoon = () => {
  if (owed) return;
  const later = () => {
    owed = hushed() ? window.setTimeout(later, quiet - performance.now() + 20) : 0;
    if (!owed) held.forEach((state) => { if (inSight.has(state.target)) obey(state); });
  };
  owed = window.setTimeout(later);
};
const sync = () => {
  if (inSight.size && !stop) {
    before = performance.now();
    stop = onBeat(step);
  } else if (!inSight.size && stop) {
    stop();
    stop = null;
  }
};

/** Takes over what has begun since, lets go of what has ended, and obeys the style sheet's own pauses. */
export function mindAnimations() {
  if (!sight || document.hidden || hushed()) return;
  for (const animation of document.getAnimations()) {
    if (!(animation instanceof CSSAnimation) || animation.playState !== "running" || LEAVE.test(animation.animationName)) continue;
    const effect = animation.effect as KeyframeEffect;
    if (!effect.target || effect.getComputedTiming().iterations !== Infinity) continue;
    animation.pause();
    held.set(animation, { target: effect.target, pseudo: effect.pseudoElement, still: false, slow: SLOW.test(animation.animationName) });
    sight.observe(effect.target);
  }
  held.forEach((state, animation) => {
    if (animation.playState !== "idle") {
      if (inSight.has(state.target)) obey(state);
      return;
    }
    held.delete(animation);
    if ([...held.values()].some(({ target }) => target === state.target)) return;
    sight!.unobserve(state.target);
    inSight.delete(state.target);
  });
  sync();
}

export function calmAnimations() {
  if (sight || !/Chrome\//.test(navigator.userAgent) || !document.getAnimations) return;
  sight = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) inSight[isIntersecting ? "add" : "delete"](target);
    obeySoon();
    sync();
  }, { rootMargin: "40px" });
  window.setInterval(mindAnimations, 1000);
  document.addEventListener("visibilitychange", mindAnimations);
}
