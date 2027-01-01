import Lenis from "lenis";

/*
 * A touchpad, a finger and the keyboard already scroll smoothly, and the browser does that by itself, beside
 * everything the page is busy with. Only the steps of a notched mouse wheel are glided over by Lenis, and only
 * while the page keeps up. A listener that may cancel a scroll makes the browser wait for the page every time,
 * so Lenis listens only when it has something to do: for such a wheel, or to hold the page still.
 */
const OPTIONS = { passive: false } as const;
const HANDS_OFF = 900; // ms after a touchpad was used

/** A wheel moves in whole notches of 120, or of 12 on a Mac; a touchpad reports exactly three times its pixels. */
export const isTouchpad = (event: WheelEvent) => {
  const turned = (event as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 0;
  return !event.deltaMode && (turned === -3 * event.deltaY || turned % 12 !== 0);
};

export class PageScroll extends Lenis {
  private listening = false;
  private held = false;
  private notched = false;
  private touchpad = -Infinity;
  private weak = false; // this machine cannot glide and draw the page at the same time
  private late = 0;
  private before = 0;

  constructor() {
    super({
      lerp: 0.11,
      autoRaf: true,
      respectReducedMotion: false,
      eventsTarget: document.createElement("i"), // see listen()
      // A scroll the browser has already begun stays the browser's.
      virtualScroll: ({ event }) => event.cancelable || event.type !== "wheel",
    });
    window.addEventListener("wheel", this.look, { passive: true, capture: true });
    window.addEventListener("touchstart", this.yield, { passive: true });
    this.on("scroll", this.judge);
  }

  private look = (event: WheelEvent) => {
    if (event.ctrlKey || !event.deltaY) return;
    const smooth = isTouchpad(event);
    if (smooth) this.touchpad = event.timeStamp;
    this.notched = !smooth && !this.weak && event.timeStamp - this.touchpad > HANDS_OFF;
    if (!this.notched) this.yield();
    this.listen();
  };

  /** The visitor takes over from a glide. */
  private yield = () => {
    if (this.isScrolling === "smooth" && !this.isStopped) this.reset();
  };

  /** A glide that keeps coming late is worse than none. */
  private judge = () => {
    const now = performance.now();
    const gap = now - this.before;
    this.before = now;
    if (this.isScrolling !== "smooth" || gap > 200) return;
    this.late = this.late * 0.95 + (gap > 28 ? 0.05 : 0);
    if (this.late < 0.45) return;
    this.weak = true;
    this.notched = false;
    this.listen();
  };

  private listen() {
    const wanted = this.held || this.notched;
    if (wanted === this.listening) return;
    this.listening = wanted;
    const { onWheel, onTouchStart, onTouchMove, onTouchEnd } = this["virtualScroll"];
    const change = wanted ? "addEventListener" : "removeEventListener";
    window[change]("wheel", onWheel as EventListener, OPTIONS);
    window[change]("touchstart", onTouchStart as EventListener, OPTIONS);
    window[change]("touchmove", onTouchMove as EventListener, OPTIONS);
    window[change]("touchend", onTouchEnd as EventListener, OPTIONS);
  }

  stop() {
    super.stop();
    this.held = true;
    this.listen();
  }
  start() {
    super.start();
    this.held = false;
    this.listen();
  }
  destroy() {
    this.held = this.notched = false;
    this.listen();
    window.removeEventListener("wheel", this.look, { capture: true });
    window.removeEventListener("touchstart", this.yield);
    super.destroy();
  }
}
