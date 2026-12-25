import type { Clip, DeskFilm } from "./deskFilm";

/*
 * Decides what happens at the hero desk. While a visitor watches he works in rounds: type, sip,
 * check the board, stretch, re-pin a sheet, take a short walk. When they scroll off he gets up and
 * goes, and when they come back he returns, smiles and sits down. The player (deskFilm.ts) joins
 * one clip to the next and lets him idle whenever nothing is due, so he is never a still picture.
 */
export type Mood = "work" | "away" | "back";
export const MOOD_EVENT = "desk-mood";

const FOREVER = 2 ** 31 - 1;
const FADE = 240; // matches .ld-film's transition

// In these clips his fingers write the code on the left monitor. In the others it just runs.
const TYPING: Clip[] = ["type"];
const ROUNDS: (Clip | "stroll")[][] = [
  ["type", "sip", "type", "stretch", "pin", "hello"],
  ["type", "type", "sip", "board", "stroll"],
  ["type", "sip", "type", "board", "idle", "pin"],
  ["type", "type", "stretch", "stroll", "hello"],
];

export function directDesk(
  root: HTMLElement,
  film: DeskFilm | null,
  { onWatched, onTyping }: {
    onWatched: (watched: boolean) => void;
    onTyping: (typing: boolean) => void;
  },
) {
  // "leaving": mostly scrolled off but still partly on screen; "off": nobody can see him.
  let stage: "on" | "leaving" | "off" = "off";
  let doing: Clip | null = null;
  let away = false;
  let greeting: Mood = "back";
  let alive = true;
  let covered = 0;
  let hiddenTimer = 0;
  let ratio = 0;
  let past = 0; // share of the desk already scrolled off the top
  const waiting = new Set<() => void>();

  // Read through a function: the stage changes while the script below is waiting.
  const is = (name: typeof stage) => stage === name;
  const setStage = (next: typeof stage) => {
    if (next === stage) return;
    stage = next;
    [...waiting].forEach((check) => check());
  };
  const wait = (ms: number, until: () => boolean) =>
    new Promise<void>((resolve) => {
      const finish = () => {
        window.clearTimeout(timer);
        waiting.delete(check);
        resolve();
      };
      const check = () => {
        if (!alive || until()) finish();
      };
      const timer = window.setTimeout(finish, ms);
      waiting.add(check);
      check();
    });

  const tell = (mood: Mood) => window.dispatchEvent(new CustomEvent(MOOD_EVENT, { detail: mood }));
  const onClip = (clip: Clip) => {
    doing = clip;
    root.dataset.act = clip;
    onTyping(TYPING.includes(clip));
    if (clip === "leave") tell("away");
    if (clip === "back") tell(greeting);
  };

  const live = async (him: DeskFilm) => {
    // A clip plays to its end unless nobody can see it.
    const act = (clip: Clip) => Promise.race([him.play(clip), wait(FOREVER, () => is("off"))]);

    const comeBack = async (mood: Mood) => {
      greeting = mood;
      await act("back");
      if (is("off")) return;
      away = false;
      if (is("on")) await act("hello");
      tell("work");
    };
    const stroll = async () => {
      if (!him.can("back") || !him.can("leave")) return act("idle");
      await act("leave");
      away = true;
      await wait(5000, () => !is("on"));
      if (is("on")) await comeBack("work");
    };
    const visitorLeft = async () => {
      if (!away && is("leaving")) {
        // He goes, unless they turn back before he has got up.
        const staying = () => is("on") && doing !== "leave";
        await Promise.race([him.play("leave", true), wait(FOREVER, () => is("off") || staying())]);
        if (staying()) return;
      }
      if (him.can("back")) away = true;
      await wait(FOREVER, () => !is("leaving"));
      if (is("off") && away) him.vacate();
      await wait(FOREVER, () => is("on"));
      if (alive && away) await comeBack("back");
    };

    await wait(FOREVER, () => is("on"));
    if (alive) await act("hello");
    for (let round = 0; alive; round = (round + 1) % ROUNDS.length) {
      for (const scene of ROUNDS[round]) {
        while (alive && (!is("on") || away)) await visitorLeft();
        if (!alive) return;
        await (scene === "stroll" ? stroll() : act(scene));
      }
    }
  };

  const judge = () => {
    if (ratio < 0.03) setStage("off");
    else if (is("on") && past > 0.14) setStage("leaving");
    else if (past < 0.09 && ratio > 0.45) setStage("on");
    onWatched(ratio > 0);
    if (ratio > 0) film?.wake();
    else film?.sleep();
  };
  const observer = new IntersectionObserver(
    (entries) => {
      const { intersectionRatio, boundingClientRect: box } = entries[entries.length - 1];
      ratio = intersectionRatio;
      past = box.height ? -box.top / box.height : 0;
      judge();
    },
    { threshold: Array.from({ length: 34 }, (_, i) => i * 0.03) },
  );
  // Another tab counts as leaving too, but a quick glance elsewhere does not.
  const onTab = () => {
    window.clearTimeout(hiddenTimer);
    if (document.hidden) hiddenTimer = window.setTimeout(() => setStage("off"), 8000);
    else judge();
  };

  /** Without him the illustration takes over again, with its own small CSS movements. */
  const retire = () => {
    window.clearTimeout(covered);
    root.classList.remove("ld-live");
    delete root.dataset.act;
    film?.destroy();
    film = null;
    onTyping(true);
    tell("work");
  };
  const begin = async (him: DeskFilm) => {
    him.onClip(onClip);
    await him.prepare();
    if (!alive) return;
    covered = window.setTimeout(() => root.classList.add("ld-live"), FADE);
    him.download().catch(() => {}); // he makes do with the clips he has
    await Promise.race([him.failed, live(him)]);
  };
  observer.observe(root);
  document.addEventListener("visibilitychange", onTab);
  if (film) begin(film).catch(() => alive && retire());

  return () => {
    alive = false;
    [...waiting].forEach((check) => check());
    observer.disconnect();
    document.removeEventListener("visibilitychange", onTab);
    window.clearTimeout(hiddenTimer);
    retire();
  };
}
