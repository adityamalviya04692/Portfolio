import { mix, runSplash, splashPainter } from "./splashPainter";
import SplashWorker from "./footerSplash.worker?worker&inline";
import { hush } from "./beat";

// Use the live SVG outlines and positions so the first frame follows the spinning footer.
const list = ({ a, b, c, d, e, f }: DOMMatrix) => [a, b, c, d, e, f];

function center(el: Element) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

let waiting: Worker | null = null;
let alone = !("transferControlToOffscreen" in HTMLCanvasElement.prototype);
/** Starts the worker for the next time as the bottom of the page is reached, so that nobody waits for it. */
export function readySplash() {
  if (waiting || alone) return waiting;
  try {
    waiting = new SplashWorker();
    waiting.onerror = () => { waiting = null; alone = true; };
  } catch {
    alone = true;
  }
  return waiting;
}

export function footerSplash(
  footer: HTMLElement,
  swap: () => void,
  done: () => void,
  begun: () => void,
) {
  const canvas = document.createElement("canvas");
  const ring = footer.querySelector(".footer-ring-wheel");
  if (!ring) return null;
  const logos = Array.from(ring.querySelectorAll(".footer-ring-logo"));
  if (!logos.length) return null;
  const glyph = Array.from(logos[0].querySelectorAll("path"), (p) => ({
    d: p.getAttribute("d")!,
    matrix: p.transform.baseVal.numberOfItems ? list(p.transform.baseVal.getItem(0).matrix) : null,
  }));
  const w = innerWidth,
    h = innerHeight,
    ratio = Math.min(1.75, devicePixelRatio);
  const base = getComputedStyle(footer)
    .getPropertyValue("--section-blue")
    .trim();
  const dark = document.documentElement.dataset.theme === "dark";
  // The projected bounding box changes as the tilted square rotates.
  // Sort by the actual rotation instead, so the cut always falls behind the footer.
  const rotation = new DOMMatrixReadOnly(getComputedStyle(ring).transform);
  const spin = Math.atan2(rotation.b, rotation.a) - Math.PI / 15;
  // Unwrap the arc in angular order, keeping the left shoulder of the orbit in focus.
  const marks = logos
    .map((g, i) => {
      const first = center(g.querySelector(".footer-ring-initial")!);
      const dot = center(
        g.querySelector("path:last-of-type.footer-ring-accent")!,
      );
      const x = mix(first.x, dot.x, 0.43),
        y = mix(first.y, dot.y, 0.43);
      const angle = Math.atan2(dot.y - first.y, dot.x - first.x);
      const size = Math.hypot(dot.x - first.x, dot.y - first.y) * 1.42;
      const angleOnWheel = spin + (i * Math.PI * 2) / logos.length;
      const order = Math.atan2(Math.sin(angleOnWheel), Math.cos(angleOnWheel));
      return {
        x,
        y,
        angle,
        size,
        order,
      };
    })
    .sort((a, b) => a.order - b.order);
  const focus = Math.floor(marks.length / 2) - 1;
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  canvas.className = "footer-splash";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const scene = { w, h, ratio, base, dark, focus, marks, glyph };
  // The page has the landing section to wake up under the water, so the water is drawn by somebody else.
  const place = (ready: () => void) => {
    hush(1100);
    swap();
    // Two pictures later the landing section has been drawn.
    requestAnimationFrame(() => requestAnimationFrame(ready));
  };
  const worker = readySplash();
  if (worker) {
    waiting = null;
    const offscreen = canvas.transferControlToOffscreen();
    // Should it fail, the page goes to the top all the same.
    const giveUp = () => { alone = true; swap(); done(); };
    const patience = window.setTimeout(giveUp, 2500);
    worker.onerror = giveUp;
    worker.onmessage = ({ data }) => {
      window.clearTimeout(patience);
      if (data === "begun") begun();
      else if (data === "covered") place(() => worker.postMessage("placed"));
      else done();
    };
    worker.postMessage({ canvas: offscreen, scene }, [offscreen]);
    return () => {
      window.clearTimeout(patience);
      worker.terminate();
      canvas.remove();
    };
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return null;
  }
  const run = runSplash(splashPainter(ctx, scene), { begun, covered: () => place(run.placed), done });
  return () => {
    run.stop();
    canvas.remove();
  };
}
