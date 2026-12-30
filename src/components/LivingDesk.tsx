import { useId, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { useIntroState, useMotionPreference } from "./MotionSystem";
import { completePrewarmTask, updatePrewarmTask } from "./PrewarmManager";
import { directDesk, MOOD_EVENT, type Mood } from "./deskDirector";
import { ACT, createDeskFilm, FILM_BOX, type DeskFilm, type Nudge } from "./deskFilm";
import { createDeskScreens, SCREEN_BOX } from "./deskScreens";
import { createDeskThrow, type DeskThrow } from "./deskThrow";
import scene from "../data/livingDesk.json";

/*
 * Brings the hero workspace illustration to life without redrawing it.
 * Moving parts are cut-outs of the same PNG (identical texture). Beneath them a
 * transparent "plate" (workspace-aditya-plate.webp) holds the background they hide, so a
 * part can tilt, hop or slide without revealing a second copy of itself. Idle motion is
 * CSS; hovering a hotspot plays a one-shot reaction with the Web Animations API.
 * Hair and leaves are cut with pixel-traced masks (public/assets/living/*.png) so no
 * stray strand or leaf tip is left behind when they move. The pinned sheets are small pictures
 * that carry their own shadow, and hang from their pins.
 * Coordinates are pixels in the 1536×1024 source image (src/data/livingDesk.json).
 *
 * On top of that he acts: the player (deskFilm.ts) draws him and his chair, and the director
 * (deskDirector.ts) decides what he does. Everything in .ld-room is behind him: the desk without
 * him, the monitors (deskScreens.ts), the lamp, the window's moonlight and the night itself.
 */

const W = 1536;
const H = 1024;
const pct = (x: number, y: number) => `${((x / W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`;
const poly = (pts: number[][]) => `polygon(${pts.map(([x, y]) => pct(x, y)).join(", ")})`;
const points = (pts: number[][]) => pts.map((p) => p.join(",")).join(" ");
const move = (x: number, y: number) => `translate(${((x / W) * 100).toFixed(3)}%, ${((y / H) * 100).toFixed(3)}%)`;

type Frames = Keyframe[];
const turn = (degs: number[]): Frames => degs.map((d) => ({ transform: `rotate(${d}deg)` }));
const rustle = (a: number) => turn([0, a, -0.8 * a, 0.55 * a, -0.3 * a, 0.12 * a, 0]);
/** A sheet flicked on its pin: a pendulum that loses its swing to the air and the cork. */
const pendulum = (degs: number): Frames =>
  Array.from({ length: 41 }, (_, i) => {
    const t = (i / 40) * 2.6;
    return { transform: `rotate(${(degs * Math.exp(-1.7 * t) * Math.sin(8.4 * t)).toFixed(3)}deg)` };
  });
const hop = (h: number, tilt: number): Frames => [
  { transform: "none" },
  { transform: `${move(0, -h)} rotate(${tilt}deg)`, offset: 0.3 },
  { transform: "none", offset: 0.55 },
  { transform: `${move(0, -h * 0.35)} rotate(${-tilt / 2}deg)`, offset: 0.75 },
  { transform: "none" },
];
const slideOut: Frames = [
  { transform: "none" },
  { transform: move(-6, 1.5), offset: 0.35 },
  { transform: move(-6, 1.5), offset: 0.65 },
  { transform: "none" },
];

// One-shot reactions per part id: keyframes and duration (ms).
const reactions: Record<string, [Frames, number]> = {
  pothos: [rustle(3.5), 1200],
  plant: [rustle(3), 1300],
  "note-1": [pendulum(-7), 2600],
  "note-2": [pendulum(9), 2600],
  "note-3": [pendulum(-6), 2600],
  elephant: [hop(9, -4), 700],
  sheep: [hop(8, 5), 700],
  frame: [turn([0, -4, 3, -1.5, 0.5, 0]), 900],
  "shelf-books": [turn([0, 3, -2, 1, 0]), 600],
  "desk-books": [turn([0, -2.5, 2, -1, 0]), 600],
  pencils: [turn([0, 6, -5, 3, -2, 1, 0]), 700],
  mug: [turn([0, -5, 4, -2.5, 1, 0]), 800],
  mouse: [
    [
      { transform: "none" },
      { transform: `${move(3, -1)} rotate(4deg)` },
      { transform: `${move(-2, 1)} rotate(-3deg)` },
      { transform: `${move(2, 0)} rotate(2deg)` },
      { transform: "none" },
    ],
    600,
  ],
  "drawer-1": [slideOut, 1300],
  "drawer-2": [slideOut, 1300],
  "drawer-3": [slideOut, 1300],
  foot: [turn([0, -7, 0, -7, 0, -7, 0, -7, 0]), 1300],
  head: [
    [
      { transform: "none" },
      { transform: `${move(0, 2.2)} rotate(0.8deg)`, offset: 0.3 },
      { transform: "none", offset: 0.55 },
      { transform: `${move(0, 1.4)} rotate(0.5deg)`, offset: 0.78 },
      { transform: "none" },
    ],
    1000,
  ],
};

const idleClass: Record<string, string> = {
  breeze: "ld-breeze",
  breathe: "ld-torso",
  head: "ld-head",
  type: "ld-hand",
  tap: "ld-tap",
  bob: "ld-bob",
  wiggle: "ld-wiggle",
};

// Data paths through the pipeline diagram on the right monitor, into the cloud.
const pipes = [
  "M985 342 L1016 346 Q1026 348 1026 358 L1026 380 Q1026 389 1034 390 L1042 391",
  "M985 342 L997 344 Q1004 345 1004 352 L1004 376 Q1004 383 1011 383 L1022 385 Q1028 388 1034 390 L1042 391",
  "M980 408 L997 409 Q1002 408 1002 400 L1002 392 Q1002 384 1010 383 L1022 385 Q1028 388 1034 390 L1042 391",
  "M980 410 L1016 416 Q1024 416 1026 408 L1026 396 Q1027 390 1034 390 L1042 391",
];
// Night-only dressing, in source-image pixels.
// Moonlight from an unseen window: a 2×2 pane grid thrown onto the back wall, its
// horizontals following the wall's perspective (same slope as the shelf).
const panes = [0, 1].flatMap((i) =>
  [0, 1].map((j) => {
    const x = 175 + i * 92;
    const y = 58 + j * 108 + i * 92 * 0.12;
    return [[x, y], [x + 82, y + 9.8], [x + 82, y + 107.8], [x, y + 98]];
  }),
);
// Fairy lights swagged over the shelf and the corkboard (two quadratic curves).
const swags: number[][][] = [
  [[596, 10], [822, 74], [1040, 38]],
  [[1040, 38], [1182, 122], [1306, 92]],
];
const quad = ([a, c, b]: number[][], t: number) =>
  [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * (1 - t) * t * c[k] + t * t * b[k]);
const bulbColors = ["#ffd27a", "#ff9e6e", "#9fe3ff", "#c9a7ff", "#ffe9a8"];
const bulbs = swags.flatMap((sw, s) => {
  const n = s === 0 ? 15 : 8;
  return Array.from({ length: n }, (_, i) => quad(sw, (i + 0.5) / n));
});
// Dust drifting through the lamp's beam.
const motes = [
  [438, 352, 0], [462, 392, 1.6], [489, 340, 3.1], [452, 420, 0.8],
  [505, 405, 2.3], [425, 385, 3.9], [478, 372, 4.6],
];

const screenLeft = [[688, 223], [887, 250], [886, 415], [683, 378]];
const screenRight = [[905, 267], [1105, 312], [1104, 477], [901, 425]];

// His own parts: the player moves these. And what he has in his hand in a clip: that is drawn there.
const his = new Set(["head", "hand", "foot"]);
const held: Record<string, string[]> = { mug: ["sip"], "note-1": ["pin", "resume"] };
const boxStyle = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }): CSSProperties => ({
  left: `${(x / W) * 100}%`,
  top: `${(y / H) * 100}%`,
  width: `${(w / W) * 100}%`,
  height: `${(h / H) * 100}%`,
});
// The desk and wall behind him, and his chair as he leaves it.
const ROOM_BOX = { x: 338, y: 182, w: 711, h: 762 };
// The pinned resume, which is a button; and the round button printed on it, in its picture.
const RESUME_BOX = { x: 1064, y: 160, w: 74, h: 104 };
const PATIENCE = 12000; // ms after which the visitor gets the file, wherever he is with the sheet
// Eyelids painted from the illustration's own skin tones.
const eyelids = boxStyle({ x: 524, y: 276, w: 82, h: 34 });

const notes: Record<Mood, string> = {
  work: "PIPELINES RUNNING. IDEAS FLOWING.",
  away: "BACK IN A MINUTE.",
  back: "OH, YOU'RE BACK!",
  fetch: "ONE RESUME, COMING UP.",
  sent: "RESUME SENT. CHECK YOUR DOWNLOADS.",
};

/** The little label under the desk; it follows what he is doing. */
export function DeskNote() {
  const [mood, setMood] = useState<Mood>("work");
  useEffect(() => {
    const onMood = (e: Event) => setMood((e as CustomEvent<Mood>).detail);
    window.addEventListener(MOOD_EVENT, onMood);
    return () => window.removeEventListener(MOOD_EVENT, onMood);
  }, []);
  return (
    <div className="scene-note">
      <span className="status-dot" /> <span key={mood} className="scene-note-text">{notes[mood]}</span>
    </div>
  );
}

export function rustlePinnedSheet(sheet: HTMLElement) {
  if (sheet.getAnimations().some(animation => animation.playState === "running")) return;
  const [frames, duration] = reactions["note-1"];
  sheet.animate(frames, { duration, easing: "ease-in-out", composite: "add" });
}

export default function LivingDesk({ src, alt, resume }: { src: string; alt: string; resume: string }) {
  const { reduced } = useMotionPreference();
  const { introPhase } = useIntroState();
  const uid = useId();
  const root = useRef<HTMLDivElement>(null);
  const busy = useRef(new Set<string>());
  const filmCanvas = useRef<HTMLCanvasElement>(null);
  const screenCanvas = useRef<HTMLCanvasElement>(null);
  const screens = useRef<ReturnType<typeof createDeskScreens>>(null);
  const him = useRef<DeskFilm | null>(null);
  const director = useRef<ReturnType<typeof directDesk> | null>(null);
  const lit = useRef(() => ({ dusk: 0, lamp: 0 }));
  // The resume: "coming" from the click until it is thrown, "sent" until a new sheet hangs there.
  const [errand, setErrand] = useState<"" | "coming" | "sent">("");
  const sheet = useRef<DeskThrow | null>(null);
  const beat = useRef<(moment: number, pace: number) => void>(() => {});
  const plate = src.replace(/\.webp$/, "-plate.webp");
  const living = (file: string) => src.replace(/[^/]+\.webp$/, `living/${file}`);
  const maskUrl = (id: string) => living(`${id}.png`);
  const spriteUrl = (id: string) => living(`${id}.webp`);

  // Swap in the moving parts only once the plate and every traced mask have loaded;
  // if any fails, the untouched illustration stays on screen instead of a gap.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const urls = [
      plate,
      living("room.webp"),
      ...scene.parts.flatMap((p) => ("auto" in p ? maskUrl(p.id) : "box" in p ? spriteUrl(p.id) : [])),
    ];
    Promise.all(
      urls.map((url) => {
        const img = new Image();
        img.decoding = "async";
        img.src = url;
        return img.decode().catch(() => {});
      }),
    ).then(() => {
      if (!alive) return;
      setReady(true);
      updatePrewarmTask("desk", 0.4);
    });
    return () => {
      alive = false;
    };
  }, [plate]); // eslint-disable-line react-hooks/exhaustive-deps

  // Once the parts are in place the desk comes to life, still behind the loading curtain. The curtain
  // waits for that, so he is already moving when it goes up.
  const awake = ready && !reduced;
  // Phones take the graphics memory back now and then; he returns as soon as it does.
  const [take, setTake] = useState(0);
  useEffect(() => {
    const canvas = filmCanvas.current;
    const again = () => setTake((n) => n + 1);
    canvas?.addEventListener("webglcontextrestored", again);
    return () => canvas?.removeEventListener("webglcontextrestored", again);
  }, []);
  useEffect(() => {
    const desk = root.current;
    if (!awake || !desk || !filmCanvas.current || !screenCanvas.current) return;
    const monitors = createDeskScreens(screenCanvas.current);
    const drawn = desk.querySelector<SVGSVGElement>("svg.ld-overlay"); // the illustrated pipeline
    if (monitors) {
      desk.classList.add("ld-onscreen");
      drawn?.pauseAnimations(); // it no longer shows
    }
    screens.current = monitors;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const [night, nightLight] = [".ld-night", ".ld-night-light"].map((sel) => getComputedStyle(desk.querySelector(sel)!));
    // With data saver on, the illustration keeps its own small movements instead.
    // Small screens get the clips at two thirds of the size, which is all they can show.
    const sharpness = (desk.offsetWidth * window.devicePixelRatio) / W;
    // Read only while the light is changing: asking for a style on every picture holds the page up.
    let light = { dusk: 0, lamp: 0 }, theme: string | undefined, until = performance.now() + 3000;
    lit.current = () => {
      const now = performance.now();
      if (theme !== document.documentElement.dataset.theme) {
        theme = document.documentElement.dataset.theme;
        until = now + 3000;
      }
      if (now < until) light = { dusk: Number(night.opacity), lamp: Number(nightLight.opacity) };
      return light;
    };
    const film = saveData ? null : createDeskFilm(filmCanvas.current, {
      urlOf: (clip) => living(`film/${sharpness < 0.85 ? "small/" : ""}${clip}.mp4`),
      waysUrl: living("film/ways.webp"),
      light: lit.current,
    });
    film?.onBeat((moment, pace) => beat.current(moment, pace));
    film?.onPicture((clip, moment) => monitors?.watch(clip, moment));
    him.current = film;
    sheet.current = film && createDeskThrow(desk, { sheetUrl: living("sheet.webp"), light: lit.current });
    const directing = directDesk(desk, film, {
      onWatched: (watched) => (watched ? monitors?.start() : monitors?.stop()),
      onAlone: () => monitors?.leave(),
      onNext: (clip) => monitors?.expect(clip),
      onSettled: () => completePrewarmTask("desk"),
    });
    director.current = directing;

    // Without the player the illustration at least blinks.
    let timer = 0;
    const blink = () => {
      const again = Math.random() < 0.2 ? 260 : 2200 + Math.random() * 3600;
      timer = window.setTimeout(blink, again);
      if (desk.dataset.act) return;
      const lid = (sel: string, from: number, to: number) =>
        desk.querySelector(sel)?.animate(
          [{ opacity: 0 }, { opacity: 1, offset: from }, { opacity: 1, offset: to }, { opacity: 0 }],
          { duration: 210, easing: "steps(1, end)" },
        );
      lid(".ld-lid-half", 0.02, 0.98);
      lid(".ld-lid-shut", 0.25, 0.7);
    };
    timer = window.setTimeout(blink, 1400);

    return () => {
      window.clearTimeout(timer);
      directing.stop();
      monitors?.remove();
      screens.current = null;
      him.current = null;
      director.current = null;
      sheet.current?.remove();
      desk.classList.remove("ld-onscreen");
      drawn?.unpauseAnimations();
    };
  }, [awake, src, take]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (awake && introPhase === "complete") director.current?.reveal();
  }, [awake, introPhase, src, take]);

  // When night falls, the desk lamp flickers on.
  useEffect(() => {
    const onTheme = (e: Event) => {
      if ((e as CustomEvent).detail !== "dark") return;
      root.current?.querySelectorAll(".ld-night-light").forEach((el) =>
        el.animate(
          [
            { opacity: 0 },
            { opacity: 0, offset: 0.35 },
            { opacity: 0.9, offset: 0.42 },
            { opacity: 0.15, offset: 0.5 },
            { opacity: 1, offset: 0.6 },
            { opacity: 0.55, offset: 0.66 },
            { opacity: 1 },
          ],
          { duration: 1500 },
        ),
      );
    };
    window.addEventListener("portfolio-theme", onTheme);
    return () => window.removeEventListener("portfolio-theme", onTheme);
  }, []);

  const $ = <T extends Element = Element>(sel: string) => [...(root.current?.querySelectorAll<T>(sel) ?? [])];

  // Run an effect once; ignore re-entry while it is still playing.
  const once = (key: string, ms: number, run: () => void) => {
    if (busy.current.has(key)) return;
    busy.current.add(key);
    run();
    window.setTimeout(() => busy.current.delete(key), ms);
  };

  // Temporarily speed up the CSS idle loops on the given elements.
  const hurry = (sel: string, rate: number, ms: number) => {
    const anims = $(sel).flatMap((el) => el.getAnimations());
    anims.forEach((a) => (a.playbackRate = rate));
    window.setTimeout(() => anims.forEach((a) => (a.playbackRate = 1)), ms);
  };

  const flash = (sel: string, peak = 0.14) =>
    $(sel).forEach((el) =>
      el.animate([{ opacity: 0 }, { opacity: peak }, { opacity: 0 }], { duration: 700, easing: "ease-out" }),
    );

  const effects: Record<string, () => void> = {
    code: () =>
      once("code", 2400, () => {
        flash(".ld-flash-left");
        hurry(".ld-hand", 3, 2400);
        him.current?.nudge("hand");
      }),
    data: () =>
      once("data", 2600, () => {
        flash(".ld-flash-right");
        hurry(".ld-pulse", 3, 2600);
        screens.current?.switchView();
      }),
    lamp: () =>
      once("lamp", 1100, () => {
        // Bulb goes dark twice, then comes back a touch brighter.
        $(".ld-lamp-off").forEach((el) =>
          el.animate(
            [
              { opacity: 0 },
              { opacity: 1, offset: 0.12 },
              { opacity: 0, offset: 0.3 },
              { opacity: 1, offset: 0.45 },
              { opacity: 0, offset: 0.62 },
              { opacity: 0 },
            ],
            { duration: 1000 },
          ),
        );
        $(".ld-lamp").forEach((el) =>
          el.animate(
            [
              { opacity: 0.45 },
              { opacity: 0, offset: 0.12 },
              { opacity: 0.6, offset: 0.3 },
              { opacity: 0, offset: 0.45 },
              { opacity: 0.85, offset: 0.62 },
              { opacity: 0.45 },
            ],
            { duration: 1000 },
          ),
        );
      }),
    webcam: () =>
      once("webcam", 1600, () =>
        $(".ld-led").forEach((el) =>
          el.animate(
            [
              { fill: "#ff5b4f", opacity: 1 },
              { fill: "#ff5b4f", opacity: 0.2 },
              { fill: "#ff5b4f", opacity: 1 },
              { fill: "#ff5b4f", opacity: 0.2 },
              { fill: "#ff5b4f", opacity: 1 },
            ],
            { duration: 1500 },
          ),
        ),
      ),
    steam: () =>
      once("steam", 3000, () => {
        hurry(".ld-steam", 2.2, 3000);
        $(".ld-steam-puff").forEach((el) =>
          el.animate([{ transform: "scale(1)" }, { transform: "scale(1.35, 1.25)" }, { transform: "scale(1)" }], {
            duration: 3000,
            easing: "ease-in-out",
          }),
        );
      }),
  };

  const react = (id: string) => {
    if (effects[id]) return effects[id]();
    const act = root.current?.dataset.act;
    if (act && his.has(id)) return him.current?.nudge(id as Nudge);
    const r = reactions[id];
    if (!r || (act && held[id]?.includes(act)) || (errand && id === "note-1")) return;
    // A pendulum already carries its own timing.
    const easing = id.startsWith("note-") ? "linear" : "ease-in-out";
    once(id, r[1], () =>
      $<HTMLElement>(`[data-part="${id}"]`).forEach((el) => el.animate(r[0], { duration: r[1], easing })),
    );
  };

  /** The sheet hangs still by the time he reaches for it, and starts to stir again only afterwards. */
  const calm = () => {
    const [part] = $<HTMLElement>('[data-part="note-1"]');
    const cut = part?.querySelector<HTMLElement>(".ld-cut");
    if (!part || !cut) return () => {};
    const [swing, breeze] = [getComputedStyle(part).transform, getComputedStyle(cut).rotate];
    const breath = cut.getAnimations().find((a) => "animationName" in a);
    part.getAnimations().forEach((a) => a.cancel());
    const how = { duration: 320, easing: "cubic-bezier(.3,1.6,.6,1)" };
    if (swing !== "none") part.animate([{ transform: swing }, { transform: "none" }], how);
    const settle = cut.animate([{ rotate: breeze }, { rotate: "0deg" }], { ...how, fill: "forwards" });
    breath?.pause();
    return () => {
      if (breath) breath.currentTime = 0;
      settle.cancel();
      breath?.play();
    };
  };
  const hint = (mood: Mood) => window.dispatchEvent(new CustomEvent(MOOD_EVENT, { detail: mood }));

  /** The visitor gets the file as he throws the sheet up to the browser's download button. */
  function askForResume(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // the browser's business
    if (errand) return event.preventDefault(); // he is on it
    const url = event.currentTarget.href;
    const desk = root.current;
    const fetching = director.current?.fetchResume();
    if (!desk || !fetching) {
      // Nobody there to do it: just the file, at once.
      react("note-1");
      hint("sent");
      window.setTimeout(() => hint("work"), 5000);
      return;
    }
    event.preventDefault();
    setErrand("coming");
    fetch(url).then((file) => file.blob()).catch(() => {}); // so that it is there when it is wanted
    const stir = calm();
    const pageLeft = event.screenX ? Math.max(0, event.screenX - event.clientX - window.screenX) : 0;
    const paper = sheet.current!; // it is there whenever the film is
    paper.comeOut(pageLeft);

    let given = false;
    const give = () => {
      window.clearTimeout(patience);
      if (given) return;
      given = true;
      const file = document.createElement("a");
      file.href = url;
      file.download = "";
      document.body.append(file);
      file.click();
      file.remove();
      hint("sent");
    };
    const patience = window.setTimeout(give, PATIENCE);
    // He stands still while nobody can see him, but the visitor should not wait for that.
    const gone = new IntersectionObserver(([seen]) => !seen.isIntersecting && give());
    gone.observe(desk);
    let thrown = false;
    beat.current = (moment, pace) => {
      if (!thrown && moment >= ACT.free - 0.01) {
        thrown = true;
        setErrand("sent");
        paper.launch(Math.max(0, moment - ACT.free) / pace).then(give);
      }
      if (moment >= ACT.pinned) over();
    };
    const over = () => {
      beat.current = () => {};
      gone.disconnect();
      setErrand("");
    };
    fetching.then(() => {
      stir();
      if (thrown) return;
      // Cut short: the film gave up, or nobody was looking any more.
      paper.rest();
      give();
      over();
    });
  }

  const link = (
    <a
      className="ld-resume"
      href={resume}
      download
      aria-label="Download my resume (PDF)"
      style={boxStyle(RESUME_BOX)}
      onClick={(event) => askForResume(event)}
      onPointerEnter={(event) => event.pointerType === "mouse" && !reduced && react("note-1")}
    >
      <span className="ld-resume-tip" aria-hidden="true">
        <span className="ld-resume-long">Download my </span>resume <i>↓</i>
      </span>
    </a>
  );

  // Without motion: the still illustration, in the same light as the moving room.
  if (reduced) {
    return (
      <div className="living-desk">
        <div className="ld-room">
          <img src={src} alt={alt} loading="eager" />
          <div className="ld-night" aria-hidden="true" />
          <div className="ld-night-light" aria-hidden="true" />
        </div>
        {link}
      </div>
    );
  }

  return (
    <div className={`living-desk${ready ? " ld-ready" : ""}`} ref={root} data-errand={errand || undefined}>
      <div className="ld-room" role="img" aria-label={alt}>
      <img src={src} alt="" aria-hidden="true" loading="eager" />
      <img className="ld-plate" src={plate} alt="" aria-hidden="true" />
      <div
        className="ld-behind"
        aria-hidden="true"
        style={{ ...boxStyle(ROOM_BOX), backgroundImage: `url(${living("room.webp")})` }}
      />

      {scene.parts.map((p) => {
        const idle = "idle" in p && p.idle ? idleClass[p.idle] : "";
        const vars =
          "amp" in p ? ({ "--amp": p.amp, animationDelay: `${p.delay}s` } as CSSProperties) : undefined;
        // Hair and leaves use a pixel-traced alpha mask, a pinned sheet its own picture, everything
        // else its polygon.
        const traced = `url(${maskUrl(p.id)})`;
        const [x, y, w, h] = p.box ?? [0, 0, W, H];
        const cut: CSSProperties = p.box
          ? { ...boxStyle({ x, y, w, h }), backgroundImage: `url(${spriteUrl(p.id)})` }
          : "auto" in p
            ? { maskImage: traced, WebkitMaskImage: traced, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" }
            : { clipPath: poly(p.shape) };
        return (
          <div key={p.id} className="ld-part" data-part={p.id} style={{ transformOrigin: pct(p.origin[0], p.origin[1]) }}>
            <div
              className={`ld-cut ${idle}`}
              style={{
                backgroundImage: `url(${src})`,
                ...cut,
                transformOrigin: `${((p.origin[0] - x) / w) * 100}% ${((p.origin[1] - y) / h) * 100}%`,
                ...vars,
              }}
            >
              {p.id === "note-1" && <i className="ld-ask" />}
              {p.id === "head" &&
                ["half", "shut"].map((lid) => (
                  <i
                    key={lid}
                    className={`ld-lid ld-lid-${lid}`}
                    style={{ ...eyelids, backgroundImage: `url(${living(`blink-${lid}.webp`)})` }}
                  />
                ))}
            </div>
          </div>
        );
      })}

      <canvas
        className="ld-screens"
        ref={screenCanvas}
        aria-hidden="true"
        style={boxStyle(SCREEN_BOX)}
      />
      <svg className="ld-overlay" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs>
          <radialGradient id={uid + "-ld-cool"}>
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#9fe3ff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g className="ld-pipeline">
        {/* Until the monitors are drawn live: packets flow through the illustrated pipeline (zero per-frame SVG blur) */}
        <ellipse className="ld-pulse" cx="958" cy="324" rx="22" ry="30" fill={`url(#${uid}-ld-cool)`} />
        <ellipse className="ld-pulse ld-pulse-b" cx="957" cy="394" rx="22" ry="30" fill={`url(#${uid}-ld-cool)`} />
        <ellipse className="ld-pulse ld-pulse-c" cx="1062" cy="392" rx="30" ry="24" fill={`url(#${uid}-ld-cool)`} />
        {pipes.flatMap((d, i) =>
          [0, 1].map((k) => {
            const begin = `${-(i * 0.65 + k * 1.3)}s`;
            return (
              <circle key={`${i}-${k}`} r="2.8" fill="#dffaff" stroke="rgba(125, 211, 252, 0.55)" strokeWidth="1.6" opacity="0">
                <animateMotion dur="2.6s" repeatCount="indefinite" begin={begin} path={d} />
                <animate
                  attributeName="opacity"
                  values="0;1;1;0"
                  keyTimes="0;0.12;0.85;1"
                  dur="2.6s"
                  repeatCount="indefinite"
                  begin={begin}
                />
              </circle>
            );
          }),
        )}
        </g>
        {/* Webcam status light */}
        <circle className="ld-led" cx="993" cy="272" r="1.7" fill="#62e59c" />
      </svg>

      {/* Night: the room dims to blue except where the lamp and screens light it. */}
      <div className="ld-night" aria-hidden="true" />
      <div className="ld-night-light" aria-hidden="true" />

      <svg className="ld-overlay" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        <defs>
          <filter id={uid + "-ld-soft"} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.6" />
          </filter>
          <filter id={uid + "-ld-glow"} x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="1.6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id={uid + "-ld-warm"}>
            <stop offset="0" stopColor="#fff1c4" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ffc85a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={uid + "-ld-bulb-off"}>
            <stop offset="0" stopColor="#e4ddcf" />
            <stop offset="0.7" stopColor="#e2c891" />
            <stop offset="1" stopColor="#e7b45c" stopOpacity="0" />
          </radialGradient>
          <filter id={uid + "-ld-bloom"} x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
          <linearGradient id={uid + "-ld-moon"} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#dfe8ff" stopOpacity="0.75" />
            <stop offset="1" stopColor="#9fb6ff" stopOpacity="0.25" />
          </linearGradient>
        </defs>

        {/* Desk lamp: breathing light, and a dimmed bulb used when it blinks */}
        <ellipse className="ld-lamp-off" cx="455" cy="301" rx="21" ry="10" fill={`url(#${uid}-ld-bulb-off)`} opacity="0" />
        <circle className="ld-lamp" cx="455" cy="302" r="58" fill={`url(#${uid}-ld-warm)`} />

        <polygon className="ld-flash ld-flash-left" points={points(screenLeft)} />

        <polygon className="ld-flash ld-flash-right" points={points(screenRight)} />

        {/* Night-only: moonlight on the wall, string lights, dust in the lamp light */}
        <g className="ld-nightonly">
          <g className="ld-moonlight">
            {panes.map((pane, i) => (
              <polygon key={i} points={points(pane)} fill={`url(#${uid}-ld-moon)`} />
            ))}
          </g>
          {swags.map(([a, c, b], i) => (
            <path
              key={i}
              d={`M${a[0]} ${a[1]} Q${c[0]} ${c[1]} ${b[0]} ${b[1]}`}
              fill="none"
              stroke="#262a3d"
              strokeWidth="1.3"
              opacity="0.85"
            />
          ))}
          {bulbs.map(([x, y], i) => (
            <g key={i} className="ld-bulb" style={{ animationDelay: `${-((i * 0.73) % 3.2)}s` }}>
              <circle cx={x} cy={y + 4} r="8" fill={bulbColors[i % bulbColors.length]} opacity="0.22" />
              <rect x={x - 1.6} y={y - 0.5} width="3.2" height="2.6" rx="0.8" fill="#2b2f42" />
              <ellipse cx={x} cy={y + 4.6} rx="2.6" ry="3.4" fill={bulbColors[i % bulbColors.length]} />
            </g>
          ))}
          {motes.map(([x, y, d], i) => (
            <circle key={i} className="ld-mote" cx={x} cy={y} r="1.6" fill="#ffe2ae" style={{ animationDelay: `${-d}s` }} />
          ))}
        </g>

      </svg>
      </div>

      {/* Him, in front of the whole room. */}
      <canvas className="ld-film" ref={filmCanvas} style={boxStyle(FILM_BOX)} aria-hidden="true" />

      <svg className="ld-overlay" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {/* Warm air rising from the coffee (zero per-frame SVG blur) */}
        <g transform="translate(982 517)">
          <g className="ld-steam-air">
          <g className="ld-steam-puff">
            {[0, 1, 2].map((i) => (
              <path
                key={i}
                className="ld-steam"
                style={{ animationDelay: `${-i * 1.4}s` }}
                d={i % 2 ? "M0 0 C 7 -10, -7 -20, 0 -30 S 7 -50, 0 -60" : "M0 0 C -7 -10, 7 -20, 0 -30 S -7 -50, 0 -60"}
                fill="none"
                stroke="rgba(255, 250, 241, 0.58)"
                strokeWidth="7"
                strokeLinecap="round"
              />
            ))}
          </g>
          </g>
        </g>
      </svg>

      {/* Invisible hover targets, drawn big-to-small so small things (webcam, mug, hand) win. */}
      <svg className="ld-hits" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {scene.hotspots.map((h) => (
          <polygon
            key={h.id}
            points={points(h.shape)}
            onPointerEnter={() => h.do.forEach(react)}
            onPointerDown={() => h.do.forEach(react)}
          />
        ))}
      </svg>
      {link}
      <p className="sr-only" role="status">
        {errand === "coming" ? "Fetching the resume." : errand === "sent" ? "The resume is on its way to your downloads." : ""}
      </p>
    </div>
  );
}
