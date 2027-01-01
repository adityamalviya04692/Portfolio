import { useEffect, useRef } from "react";
import "./LiquidTop.css";

export default function LiquidTop({
  reduced,
  onTop,
}: {
  reduced: boolean;
  onTop: () => void;
}) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = button.current!;
    const [front, back] = el.querySelectorAll<SVGPathElement>(".surface");
    let target = 0,
      level = 0,
      energy = 0,
      last = 0,
      frame = 0,
      phase = 0;
    // Drive travel separately from hover and the site's global CSS transitions.
    // Bound each step so a busy scroll frame cannot skip the entrance.
    const travel = el.parentElement!;
    let visible = false,
      progress = 0;
    function ripple() {
      energy = 1;
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function paint(now: number) {
      const dt = Math.min(50, now - last);
      last = now;
      const still = reduced;
      const destination = visible ? 1 : 0;
      progress = still
        ? destination
        : Math.max(
            0,
            Math.min(
              1,
              progress + Math.min(dt, 34) * (visible ? 1 / 960 : -1 / 480),
            ),
          );
      // Cross the edge, glide 22px past the resting point, then settle.
      const t = Math.min(1, progress / 0.68);
      const glide = 1 - (1 - t) ** 2;
      const settle = (progress - 0.68) / 0.32;
      const x =
        progress < 0.68
          ? 84 - 106 * glide
          : -22 * (1 - settle * settle * (3 - 2 * settle));
      travel.style.transform = `translate3d(${x}px,0,0)`;
      level += (target - level) * (1 - Math.exp(-dt / 85));
      energy *= Math.exp(-dt / 370);
      if (still || Math.abs(level - target) < 0.0005) level = target;
      if (still || energy < 0.01) energy = 0;
      phase += dt * 0.009;
      const y = 44 * (1 - level);
      const scale = Math.min(1, level * 8, (1 - level) * 8);
      // Two travelling waves settle to a shallow meniscus when scrolling stops.
      function surface(direction: number) {
        let path = "";
        for (let x = 0; x <= 44; x += 2) {
          const wave =
            Math.sin(x * 0.15 + direction * phase) +
            0.32 * Math.sin(x * 0.29 - phase);
          const offset =
            direction * (0.9 * Math.sin(x * 0.143) + energy * 3.8 * wave);
          path +=
            (x ? " L" : "M") +
            x +
            " " +
            (y + scale * (offset - (direction < 0 ? 1 : 0))).toFixed(2);
        }
        return path + " V44H0Z";
      }
      front.setAttribute("d", surface(1));
      back.setAttribute("d", surface(-1));
      el.style.setProperty("--fill", level * 100 + "%");
      frame =
        progress !== destination || energy || level !== target
          ? requestAnimationFrame(paint)
          : 0;
    }
    let range = 0;
    function measure() {
      range = document.documentElement.scrollHeight - innerHeight;
      update();
    }
    function update() {
      const next = range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0;
      visible = scrollY > (visible ? 68 : 160);
      el.classList.toggle("shown", visible);
      el.disabled = !visible;
      energy = Math.min(1, energy + Math.abs(next - target) * 35);
      target = next;
      if (!frame) frame = requestAnimationFrame(paint);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    el.addEventListener("pointerenter", ripple);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      el.removeEventListener("pointerenter", ripple);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", measure);
    };
  }, [reduced]);
  return (
    <div className="liquid-top-travel">
      {/* Shown at the bottom of the page; useFooterReturn.ts fills the ring as the visitor pulls. */}
      <span className="liquid-top-cue" aria-hidden="true">Keep scrolling for the top</span>
      <svg className="liquid-top-ring" viewBox="0 0 58 58" aria-hidden="true">
        <circle cx="29" cy="29" r="27" />
        <circle cx="29" cy="29" r="27" pathLength="1" />
      </svg>
      <button
        type="button"
        ref={button}
        className="liquid-top"
        aria-label="Scroll to top"
        onClick={onTop}
      >
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <defs>
            <linearGradient id="top-water" x1="0%" y1="100%" x2="40%" y2="0%">
              <stop />
              <stop offset="100%" />
            </linearGradient>
            <path
              id="top-arrow"
              d="M22 31V13 M14 21L22 13L30 21"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <clipPath id="top-level">
              <path className="surface" />
            </clipPath>
          </defs>
          <use href="#top-arrow" stroke="currentColor" />
          <path className="surface" fill="url(#top-water)" opacity=".48" />
          <g clipPath="url(#top-level)">
            <rect width="44" height="44" fill="url(#top-water)" />
            <use href="#top-arrow" stroke="white" />
          </g>
        </svg>
      </button>
    </div>
  );
}
