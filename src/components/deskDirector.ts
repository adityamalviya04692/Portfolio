import { mindAnimations } from "./beat";
import type { Clip, DeskFilm } from "./deskFilm";

/*
 * Decides what happens at the hero desk. While a visitor watches he works in rounds: type, sip,
 * check the board, stretch, re-pin a sheet, take a short walk. When they scroll off he gets up and
 * goes, and when they come back he returns, smiles and sits down. The player (deskFilm.ts) joins
 * one clip to the next and lets him idle whenever nothing is due, so he is never a still picture.
 * He is on film before the loading curtain goes up.
 */
export type Mood = "work" | "away" | "back" | "fetch" | "sent";
export const MOOD_EVENT = "desk-mood";

const FOREVER = 2 ** 31 - 1;
const FADE = 240; // matches .ld-film's transition

const ROUNDS: (Clip | "stroll")[][] = [
  ["type", "sip", "type", "stretch", "pin", "hello"],
  ["type", "type", "sip", "board", "stroll"],
  ["type", "sip", "type", "board", "idle", "pin"],
  ["type", "type", "stretch", "stroll", "hello"],
];

export function directDesk(
  root: HTMLElement,
  film: DeskFilm | null,
  { onWatched, onAlone, onNext, onSettled }: {
    onWatched: (watched: boolean) => void;
    /** The illustration does without him from now on. */
    onAlone: () => void;
    /** The clip he is on his way to, about a second before he leaves the present one. */
    onNext: (clip: Clip) => void;
    /** The desk now looks the way it will stay: he is on film, or the illustration does without. */
    onSettled: () => void;
  },
) {
  // "leaving": mostly scrolled off but still partly on screen; "off": nobody can see him.
  let stage: "on" | "leaving" | "off" = "off";
  let doing: Clip | null = null;
  let away = false;
  let greeting: Mood = "back";
  let alive = true;
  let revealed = false; // the loading curtain has gone up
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
    mindAnimations(); // some small movements stop for it
    if (errand) return; // the note speaks of that
    if (clip === "leave") tell("away");
    if (clip === "back") tell(greeting);
  };

  let errand: Promise<void> | null = null; // the visitor has asked for the resume
  const errandDone = async () => {
    while (alive && errand) await errand;
  };

  const live = async (him: DeskFilm) => {
    // A clip plays to its end unless nobody can see it, or the resume comes first. False if it did.
    const act = async (clip: Clip, soon = false) => {
      await errandDone();
      await Promise.race([him.play(clip, soon), wait(FOREVER, () => is("off"))]);
      if (!errand) return true;
      await errandDone();
      return false;
    };

    const comeBack = async (mood: Mood) => {
      greeting = mood;
      const undisturbed = await act("back", mood === "back");
      if (is("off")) return;
      away = false;
      if (is("on") && undisturbed) await act("hello");
      tell("work");
    };
    const stroll = async () => {
      if (!him.can("back") || !him.can("leave")) return void (await act("idle"));
      if (!(await act("leave"))) return; // called back
      away = true;
      await wait(5000, () => !is("on") || Boolean(errand));
      if (errand) {
        await errandDone();
        away = false;
      } else if (is("on")) await comeBack("work");
    };
    const visitorLeft = async () => {
      if (!away && is("leaving")) {
        // He goes, unless they turn back before he has got up.
        const staying = () => is("on") && doing !== "leave";
        await Promise.race([him.play("leave", true), wait(FOREVER, () => is("off") || staying())]);
        if (errand) return errandDone();
        if (staying()) return;
      }
      if (him.can("back")) away = true;
      await wait(FOREVER, () => !is("leaving") || Boolean(errand));
      if (errand) {
        await errandDone();
        away = false;
        return;
      }
      if (is("off") && away) him.vacate();
      await wait(FOREVER, () => is("on"));
      if (alive && away) await comeBack("back");
    };

    await wait(FOREVER, () => revealed && is("on"));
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
  let before: "on" | "leaving" | "off" = "off"; // the stage they left
  const onTab = () => {
    window.clearTimeout(hiddenTimer);
    if (document.hidden) {
      before = stage;
      hiddenTimer = window.setTimeout(() => setStage("off"), 8000);
      return;
    }
    // Back on the page they left. It has not moved, so what was in sight of him then still is.
    if (is("off") && ratio >= 0.03) setStage(before);
    judge();
  };

  /** Without him the illustration takes over again, with its own small CSS movements. */
  const retire = () => {
    window.clearTimeout(covered);
    root.classList.remove("ld-live");
    root.classList.add("ld-alone");
    delete root.dataset.act;
    film?.destroy();
    film = null;
    onAlone();
    tell("work");
  };
  const begin = async (him: DeskFilm) => {
    him.onClip(onClip);
    him.onNext(onNext);
    let ready = false;
    him.waitsForTap.then(() => {
      if (!alive || !film || ready) return;
      root.classList.add("ld-alone"); // until that tap the illustration does without him
      onSettled();
    });
    await him.prepare();
    if (!alive) return;
    ready = true;
    root.classList.remove("ld-alone");
    covered = window.setTimeout(() => {
      root.classList.add("ld-live");
      onSettled();
    }, FADE);
    // The rest of the page loads first. If a clip fails, he makes do with the ones he has.
    wait(FOREVER, () => revealed).then(() => film?.download()).catch(() => {});
    await Promise.race([him.failed, live(him)]);
  };
  const alone = () => {
    if (!alive) return;
    retire();
    onSettled();
  };
  root.classList.remove("ld-alone");
  observer.observe(root);
  document.addEventListener("visibilitychange", onTab);
  if (film) begin(film).catch(alone);
  else alone();

  return {
    /** He idles behind the loading curtain; from here on he greets the visitor and gets to work. */
    reveal() {
      revealed = true;
      [...waiting].forEach((check) => check());
    },
    /** He fetches the resume. Resolves once he sits again; null if he cannot, for whatever reason. */
    fetchResume() {
      if (!alive || !film || !revealed || is("off") || !root.classList.contains("ld-live") || !film.can("resume")) return null;
      const mine: Promise<void> = film.fetchResume().then(() => {
        if (errand !== mine) return; // asked for another one
        errand = null;
        tell("work");
      });
      errand = mine;
      [...waiting].forEach((check) => check());
      tell("fetch");
      return mine;
    },
    stop() {
      alive = false;
      [...waiting].forEach((check) => check());
      observer.disconnect();
      document.removeEventListener("visibilitychange", onTab);
      window.clearTimeout(hiddenTimer);
      retire();
    },
  };
}
