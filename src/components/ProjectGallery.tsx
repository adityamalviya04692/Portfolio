import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { useMotionPreference } from "./MotionSystem";
import type { ProjectDetails } from "./ProjectVideoDialog";
import "./ProjectGallery.css";

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
const pad = (value: number) => String(value).padStart(2, "0");

type Props = {
  projects: ProjectDetails[];
  onExplore: (id: string, trigger: HTMLElement) => void;
};

type PhysicsMode = "idle" | "dragging" | "coasting" | "snapping";

const FRICTION = 3.1;
const FAST_VELOCITY_THRESHOLD = 0.85; // cards / sec
const COAST_HANDOFF_SPEED = 1.25; // cards / sec
const SPRING_STIFFNESS = 175;
const SPRING_DAMPING = 24.5;
const DRAG_CLICK_SLOP_PX = 7;

function wrapDelta(delta: number, count: number): number {
  if (count <= 0) return 0;
  let d = ((delta % count) + count) % count;
  if (d >= count / 2) d -= count;
  return d;
}

function modIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

function ProjectLogo({ id }: { id: string }) {
  switch (id) {
    case "shelfreplay":
      return (
        <svg width="40" height="40" viewBox="0 0 44 40" fill="currentColor" aria-hidden="true">
          <path d="M0 0h44l-9 9H0zM0 40l9-10h35v10z" />
          <path className="mark-replay-a" d="M0 15h28l-9 9H0z" />
          <path className="mark-replay-b" d="M35 15h9v9H26z" />
        </svg>
      );

    case "nextshelf":
      // Actual NextShelf mark: two products on a shelf with a gap between them
      return (
        <svg width="44" height="36" viewBox="6 10 52 44" fill="none" aria-hidden="true">
          <path fill="currentColor" d="M10 12h12v30H10zM42 12h12v30H42zM6 46h52v7H6z" />
          <path stroke="currentColor" strokeWidth="3" strokeDasharray="5 4" d="M27 14h10v26H27z" />
          <path className="shelf-gap" fill="#12915a" d="M26 12h12v30H26z" />
        </svg>
      );

    case "offby":
      // Actual OffBy "b": a 1 and an o. They come apart, then click together.
      return (
        <svg width="24" height="30" viewBox="11 2 50 60" fill="none" aria-hidden="true">
          <clipPath id="offby-o"><path d="M33.5 0h60v64h-60z" /></clipPath>
          <path className="mark-one" fill="currentColor" d="M19 3h12v58H19V15.5l-7 3.5V7.5Z" />
          <g clipPath="url(#offby-o)">
            <circle className="mark-o" cx="41" cy="43" r="13.25" stroke="var(--rc-mark-accent, currentColor)" strokeWidth="10.5" />
          </g>
        </svg>
      );

    case "secondguess":
      // Actual SecondGuess biscuit with a bite taken out
      return (
        <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <mask id="secondguess-bite">
            <path fill="#fff" d="M0 0h36v36H0z" />
            <circle className="mark-bite" cx="28.5" cy="7.5" r="7.5" fill="#000" />
          </mask>
          <g mask="url(#secondguess-bite)">
            <circle cx="18" cy="18" r="13.4" fill="currentColor" />
            <circle cx="18" cy="18" r="14" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeDasharray=".1 5.4" />
            <circle cx="18" cy="18" r="10" stroke="var(--rc-mark-accent, currentColor)" strokeWidth="1.5" />
            <path d="M13.5 14.5h.01M22 21.5h.01M14 22h.01M18 18h.01M21 13.5h.01" stroke="var(--rc-mark-accent, currentColor)" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>
      );

    case "behaviorlab":
      // Actual Behavior Lab "b↗" mark (transparent, no backdrop)
      return (
        <svg width="42" height="36" viewBox="0 0 42 36" fill="none" aria-hidden="true">
          <path
            d="M6 5V28M6 20.5C6 16.4 9.1 13.5 13 13.5C16.9 13.5 19.8 16.5 19.8 20.8C19.8 25.1 16.9 28 13 28C9.1 28 6 25.1 6 20.5Z"
            stroke="currentColor"
            strokeWidth="3.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="mark-arrow"
            d="M23.5 27L35.5 8M35.5 8H26.2M35.5 8V17.3"
            stroke="currentColor"
            strokeWidth="3.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "reporeel":
      // Actual RepoReel clapper-reel mark with transparent play cutout
      return (
        <svg width="38" height="38" viewBox="0 0 38 38" fill="none" aria-hidden="true">
          <path
            className="mark-clapper"
            d="M8.5 4.5H17.2L19.6 10H6.5C6.5 6.8 7.2 4.5 8.5 4.5ZM21.2 4.5H29.5C30.8 4.5 31.5 6.8 31.5 10H23.6L21.2 4.5Z"
            fill="currentColor"
          />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M11 12.5H27C31.4 12.5 34.5 15.6 34.5 20V26.5C34.5 30.9 31.4 34 27 34H11C6.6 34 3.5 30.9 3.5 26.5V20C3.5 15.6 6.6 12.5 11 12.5ZM15.5 17.8V28.7L25.4 23.25L15.5 17.8Z"
            fill="currentColor"
          />
        </svg>
      );

    case "datalens":
      // Actual DataLens magnifying glass with inner plus mark
      return (
        <svg className="mark-lens" width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <circle
            cx="15.5"
            cy="15.5"
            r="10.5"
            stroke="currentColor"
            strokeWidth="3.2"
          />
          <path
            className="mark-plus"
            d="M15.5 10.8V20.2M10.8 15.5H20.2"
            stroke="var(--rc-mark-accent, currentColor)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M23.5 23.5L31.5 31.5"
            stroke="currentColor"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case "orchestra":
      // Exact Orchestra mark from Project-Orchestra/orchestra.svg (transparent, no backdrop)
      return (
        <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <g fill="currentColor">
            {[90, 112.5, 135, 157.5, 180, 202.5, 225, 247.5, 270, 292.5, 315, 337.5, 0, 22.5].map((turn, i) => (
              <path
                key={turn}
                className="mark-player"
                style={{ animationDelay: `${120 + i * 35}ms` }}
                d="M15.5 3.7 Q18 3 20 3 L22 12 Q20.5 12.5 19 12.5Z"
                transform={`rotate(${turn} 20 20)`}
              />
            ))}
          </g>
          <circle className="mark-baton" cx="30.7" cy="12.3" r="4.25" fill="var(--rc-mark-accent, #ffad29)" />
        </svg>
      );

    case "pipescope":
      // Exact PipeScope mark from Project-PipeScope/pipe-mark.svg (transparent, no backdrop)
      return (
        <svg width="36" height="36" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <path fill="currentColor" d="M9 40V8h17a14 14 0 1 1 0 28h-5v-6h5a8 8 0 1 0 0-16H15v20z" />
          <path className="mark-flow" fill="currentColor" d="M18 28V17h8a5 5 0 1 1 0 10h-8z" />
        </svg>
      );

    case "flowforge":
      // Exact FlowForge slanted FF mark from Project-FlowForge/flowforge.svg (transparent, no backdrop)
      return (
        <svg width="36" height="36" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <g transform="translate(1.15 1.6) scale(.9)">
            <path className="mark-forge-a" fill="currentColor" d="M2 26 7 6H19L16 11H11L10.25 14H16L13 19H9L7.25 26Z" />
            <path className="mark-forge-b" fill="var(--rc-mark-accent, currentColor)" d="M14 26 17 14 21.8 6H31L28 11H23L22.25 14H28L25 19H21L19.25 26Z" />
          </g>
        </svg>
      );

    case "queryroom":
      // Actual Queryroom SQL prompt ">_" mark
      return (
        <svg width="38" height="34" viewBox="0 0 38 34" fill="none" aria-hidden="true">
          <path
            className="mark-prompt"
            d="M6 8L17.5 17L6 26"
            stroke="currentColor"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="mark-cursor"
            d="M19.5 26H32"
            stroke="currentColor"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case "corpus":
      // Actual Corpus open-C circular arc with orbital dots
      return (
        <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path
            className="mark-orbit"
            d="M27.8 11.4A11.8 11.8 0 1 0 27.8 24.6"
            stroke="currentColor"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <circle cx="20.5" cy="15.5" r="2.3" fill="var(--rc-mark-accent, currentColor)" />
          <circle cx="28.5" cy="18" r="2.6" fill="var(--rc-mark-accent, currentColor)" />
        </svg>
      );

    default:
      return null;
  }
}

/* Plays a card's logo once (ProjectGallery.css). A logo that is already moving finishes first. */
function playLogo(card: HTMLElement | null, arriving = false) {
  const mark = card?.querySelector(".radial-card-mark");
  if (!card || !mark || mark.getAnimations({ subtree: true }).length) return;
  card.dataset.play = "";
  const moves = mark.getAnimations({ subtree: true });
  if (!arriving) {
    // The card is already in the middle, so there is no need to wait for it.
    for (const move of moves) move.currentTime = 120;
    // The NextShelf gap is empty while its card is at the side, so it only needs a move of its own here.
    mark.querySelector(".shelf-gap")?.animate(
      [{}, { transform: "translateY(-9px)", opacity: 0, offset: 0.3, easing: "cubic-bezier(0.34, 1.56, 0.5, 1)" }, {}], 800);
  }
  Promise.allSettled(moves.map((move) => move.finished)).then(() => { delete card.dataset.play; });
}

export default function ProjectGallery({ projects, onExplore }: Props) {
  const { reduced } = useMotionPreference();
  const count = projects.length;

  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<SVGGElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  // Layout geometry ref updated by ResizeObserver
  const geomRef = useRef({
    stageW: 1200,
    cardW: 400,
    cardH: 540,
    radius: 1700,
    arcSpacing: 520,
    stepRad: 0.305,
    ringTopY: 250,
  });

  // Physics state stored in ref for zero-re-render 60/120fps animation
  const physRef = useRef({
    mode: "idle" as PhysicsMode,
    progress: 0,
    velocity: 0,
    snapTarget: 0,
    activeIdx: 0,
    middleIdx: -1, // the card whose logo has its turn now
    playedIdx: -1, // the last logo played in this turn of the orbit
    pointerId: -1,
    dragStartX: 0,
    dragStartY: 0,
    dragStartProgress: 0,
    hasMoved: false,
    samples: [] as Array<{ t: number; p: number }>,
    wheelTimer: 0,
  });

  const [orbitSvg, setOrbitSvg] = useState({ radius: 1700, cy: 1950 });
  const wakeRef = useRef(() => {});
  const hiddenRef = useRef({ index: -1, amount: 0, target: 0, keepHidden: false });

  const applyVisuals = useCallback(
    (progress: number) => {
      const { radius, stepRad } = geomRef.current;
      const stepDeg = (stepRad * 180) / Math.PI;
      const hidden = hiddenRef.current;

      // Rotate the faint circular tick track in sync with orbital progress
      if (ringRef.current) {
        const ringAngle = -progress * stepDeg;
        ringRef.current.setAttribute(
          "transform",
          `rotate(${ringAngle.toFixed(3)} 0 ${geomRef.current.ringTopY + radius})`,
        );
      }

      // Position each card along the shared circular arc
      for (let i = 0; i < count; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        if (i === hidden.index && hidden.keepHidden) {
          el.style.visibility = "hidden";
          el.style.pointerEvents = "none";
          continue;
        }
        const rawRel = wrapDelta(i - progress, count);
        let rel = rawRel;
        if (hidden.index >= 0 && hidden.amount > 0.001) {
          const hiddenRel = wrapDelta(hidden.index - progress, count);
          const side = rawRel - hiddenRel;
          if (side > 0) rel -= 0.5 * hidden.amount;
          else if (side < 0) rel += 0.5 * hidden.amount;
        }
        const absRel = Math.abs(rel);

        if (absRel > 2.75) {
          el.style.visibility = "hidden";
          el.style.pointerEvents = "none";
          continue;
        }

        const theta = rel * stepRad;
        const x = radius * Math.sin(theta);
        const y = radius * (1 - Math.cos(theta));
        const deg = (theta * 180) / Math.PI;
        const scale = Math.max(0.86, 1 - Math.min(absRel, 2.5) * 0.042);
        const opacity = absRel > 1.85 ? Math.max(0, 1 - (absRel - 1.85) / 0.85) : 1;
        // The cards never lie on each other, so their order only has to be right: each change of it costs a new set of layers.
        const zIndex = 30 - Math.round(absRel * 2);

        el.style.visibility = "visible";
        el.style.pointerEvents = absRel <= 1.8 ? "auto" : "none";
        el.style.zIndex = String(zIndex);
        el.style.opacity = opacity.toFixed(3);
        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${deg.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
        const active = absRel < 0.35 ? "true" : "false";
        if (el.dataset.active !== active) el.dataset.active = active;
        const p = physRef.current;
        if (absRel >= 0.35) {
          if (p.middleIdx === i) p.middleIdx = -1;
        } else if (p.middleIdx !== i) {
          p.middleIdx = i;
          p.playedIdx = i;
          if (!reduced && stageRef.current?.hasAttribute("data-seen")) playLogo(el, true);
        }
      }

      const nearest = modIndex(Math.round(progress), count);
      if (nearest !== physRef.current.activeIdx) {
        physRef.current.activeIdx = nearest;
        setActiveIndex(nearest);
      }
    },
    [count, reduced],
  );

  // Measure responsive geometry so arc curvature fits any viewport
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const measure = () => {
      const rect = stage.getBoundingClientRect();
      const stageW = Math.max(320, rect.width);
      const firstCard = cardRefs.current[0];
      const cardW = firstCard ? firstCard.offsetWidth : Math.min(330, stageW * 0.24);
      const cardH = firstCard ? firstCard.offsetHeight : 415;

      const isCompact = stageW < 900;
      const gap = isCompact
        ? Math.max(20, stageW * 0.05)
        : Math.max(46, Math.min(108, stageW * 0.075));
      const arcSpacing = cardW + gap;
      const radius = isCompact
        ? Math.max(760, stageW * 1.38)
        : Math.max(1080, Math.min(1720, stageW * 1.18));
      const stepRad = arcSpacing / radius;
      const ringTopY = Math.round(10 + cardH * 0.44);

      geomRef.current = {
        stageW,
        cardW,
        cardH,
        radius,
        arcSpacing,
        stepRad,
        ringTopY,
      };
      setOrbitSvg({ radius, cy: ringTopY + radius });
      applyVisuals(physRef.current.progress);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [applyVisuals, count]);

  // Main animation & physics loop
  useEffect(() => {
    let rafId = 0;
    let near = false;
    let lastTime = performance.now();
    const moving = () =>
      physRef.current.mode === "coasting" || physRef.current.mode === "snapping" ||
      Math.abs(hiddenRef.current.target - hiddenRef.current.amount) > 0.001;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const p = physRef.current;

      if (p.mode === "coasting") {
        p.velocity *= Math.exp(-FRICTION * dt);
        p.progress += p.velocity * dt;

        if (Math.abs(p.velocity) <= COAST_HANDOFF_SPEED) {
          p.snapTarget = Math.round(p.progress + p.velocity * 0.14);
          p.mode = "snapping";
        }
        applyVisuals(p.progress);
      } else if (p.mode === "snapping") {
        if (reduced) {
          p.progress = p.snapTarget;
          p.velocity = 0;
          p.mode = "idle";
        } else {
          // Sub-stepped damped spring preserves incoming velocity cleanly
          const maxStep = 1 / 240;
          let remaining = dt;
          while (remaining > 0) {
            const step = Math.min(remaining, maxStep);
            const force = (p.snapTarget - p.progress) * SPRING_STIFFNESS;
            const accel = force - p.velocity * SPRING_DAMPING;
            p.velocity += accel * step;
            p.progress += p.velocity * step;
            remaining -= step;
          }

          if (Math.abs(p.snapTarget - p.progress) < 0.0005 && Math.abs(p.velocity) < 0.002) {
            p.progress = p.snapTarget;
            p.velocity = 0;
            p.mode = "idle";
          }
        }
        applyVisuals(p.progress);
        // A turn that came back to the same card plays its logo too.
        if (!reduced && p.playedIdx !== p.activeIdx && Math.abs(p.snapTarget - p.progress) < 0.03) {
          p.playedIdx = p.activeIdx;
          playLogo(cardRefs.current[p.activeIdx]);
        }
      }

      // Smoothly close/reopen the vacant card slot when the Explore dialog flips open/closed
      const hidden = hiddenRef.current;
      if (Math.abs(hidden.target - hidden.amount) > 0.001) {
        hidden.amount = reduced
          ? hidden.target
          : hidden.amount + (hidden.target - hidden.amount) * (1 - Math.exp(-9.5 * dt));
        if (Math.abs(hidden.target - hidden.amount) <= 0.002) {
          hidden.amount = hidden.target;
          if (hidden.target === 0 && !hidden.keepHidden) hidden.index = -1;
        }
        applyVisuals(p.progress);
      }

      rafId = moving() ? requestAnimationFrame(tick) : 0;
    };
    // The deck rests while it is out of sight, and while its cards are where they belong.
    const wake = () => {
      if (rafId || !near || !moving()) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };
    wakeRef.current = wake;

    applyVisuals(physRef.current.progress);
    const sight = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      cancelAnimationFrame(rafId);
      rafId = 0;
      wake();
    }, { rootMargin: "200px 0px" });
    if (stageRef.current) sight.observe(stageRef.current);
    return () => {
      sight.disconnect();
      cancelAnimationFrame(rafId);
    };
  }, [applyVisuals, reduced]);

  // Dynamic scroll-velocity orbit: spins only while entering or leaving #projects,
  // then coasts via exponential friction and snaps cleanly once settled in the section.
  useEffect(() => {
    if (reduced) return;
    const stage = stageRef.current;
    if (!stage) return;
    const section = stage.closest("#projects") ?? stage;

    let lastY = window.scrollY;
    let lastTime = performance.now();
    // Measuring a part that is out of sight would make the browser lay it out just for that.
    let near = false;
    const sight = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; }, { rootMargin: "25% 0px" });
    sight.observe(section);

    const onScroll = () => {
      const now = performance.now();
      const y = window.scrollY;
      const deltaY = y - lastY;
      const dt = Math.max(0.008, Math.min(0.12, (now - lastTime) / 1000));
      lastY = y;
      lastTime = now;

      const p = physRef.current;
      if (!near || p.mode === "dragging") return;
      if (Math.abs(deltaY) < 1.5 || Math.abs(deltaY) > 700) return;

      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 850;
      const isEntering = rect.top > vh * 0.14 && rect.top < vh * 1.15;
      const isLeaving = rect.bottom > 0 && rect.top < -vh * 0.18;
      if (!isEntering && !isLeaving) return;

      const scrollVelPx = deltaY / dt;
      const impulse = Math.max(-4.8, Math.min(4.8, (scrollVelPx / 1600) * 1.35));
      p.velocity = Math.max(-5.5, Math.min(5.5, p.velocity * 0.5 + impulse));
      p.playedIdx = -1;
      p.mode = "coasting";
      wakeRef.current();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      sight.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduced]);

  // The middle logo waits until the deck can be seen, so its move is not missed.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const sight = new IntersectionObserver((entries) => {
      const seen = entries[entries.length - 1].isIntersecting;
      stage.toggleAttribute("data-seen", seen);
      if (seen && !reduced) playLogo(cardRefs.current[physRef.current.activeIdx], true);
    }, { threshold: 0.5 });
    sight.observe(stage);
    return () => sight.disconnect();
  }, [reduced]);

  // Listen for project dialog open/close to close and reopen the flipped card's slot
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onCompact = (event: Event) => {
      const detail = (event as CustomEvent<{ compact: boolean; keepHidden?: boolean; projectId: string; reduced?: boolean }>).detail;
      if (!detail) return;
      const idx = projects.findIndex((item) => item.id === detail.projectId);
      const hidden = hiddenRef.current;
      if (detail.compact && idx >= 0) {
        hidden.index = idx;
        hidden.target = 1;
        hidden.keepHidden = true;
        if (detail.reduced) hidden.amount = 1;
      } else {
        hidden.target = 0;
        hidden.keepHidden = Boolean(detail.keepHidden);
        if (detail.reduced || !hidden.keepHidden) {
          if (detail.reduced) hidden.amount = 0;
          if (!hidden.keepHidden && hidden.amount <= 0.002) hidden.index = -1;
        }
      }
      applyVisuals(physRef.current.progress);
      wakeRef.current();
    };
    stage.addEventListener("radial-deck-compact", onCompact);
    return () => stage.removeEventListener("radial-deck-compact", onCompact);
  }, [applyVisuals, projects]);

  const snapToDelta = useCallback(
    (delta: number) => {
      const p = physRef.current;
      const base = p.mode === "snapping" ? p.snapTarget : Math.round(p.progress);
      p.snapTarget = base + delta;
      p.playedIdx = -1;
      if (reduced) {
        p.progress = p.snapTarget;
        p.velocity = 0;
        p.mode = "idle";
        applyVisuals(p.progress);
      } else {
        p.mode = "snapping";
        wakeRef.current();
      }
    },
    [applyVisuals, reduced],
  );

  const goToProjectIndex = useCallback(
    (targetIdx: number) => {
      const p = physRef.current;
      const currentNearest = Math.round(p.progress);
      const diff = wrapDelta(targetIdx - currentNearest, count);
      snapToDelta(diff);
    },
    [count, snapToDelta],
  );

  // Pointer drag handlers (1:1 direct manipulation + velocity capture)
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    if ((event.target as Element).closest("button.radial-discover-btn")) return;

    const p = physRef.current;
    p.pointerId = event.pointerId;
    p.mode = "dragging";
    p.velocity = 0;
    p.dragStartX = event.clientX;
    p.dragStartY = event.clientY;
    p.dragStartProgress = p.progress;
    p.hasMoved = false;
    p.samples = [{ t: performance.now(), p: p.progress }];

    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDraggingUI(true);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const p = physRef.current;
    if (p.mode !== "dragging" || p.pointerId !== event.pointerId) return;

    const dx = event.clientX - p.dragStartX;
    const dy = event.clientY - p.dragStartY;

    if (!p.hasMoved) {
      if (Math.hypot(dx, dy) < DRAG_CLICK_SLOP_PX) return;
      // On touch, if user clearly scrolled vertically, release drag back to page scroll
      if (event.pointerType === "touch" && Math.abs(dy) > Math.abs(dx) * 1.25) {
        p.mode = "snapping";
        p.snapTarget = Math.round(p.progress);
        p.pointerId = -1;
        setIsDraggingUI(false);
        wakeRef.current();
        return;
      }
      p.hasMoved = true;
      p.playedIdx = -1;
    }

    const dragUnitPx = Math.max(240, geomRef.current.arcSpacing * 0.92);
    p.progress = p.dragStartProgress - dx / dragUnitPx;

    const now = performance.now();
    p.samples.push({ t: now, p: p.progress });
    while (p.samples.length > 2 && now - p.samples[0].t > 95) {
      p.samples.shift();
    }

    applyVisuals(p.progress);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const p = physRef.current;
    if (p.mode !== "dragging" || p.pointerId !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    p.pointerId = -1;
    setIsDraggingUI(false);

    if (!p.hasMoved) {
      p.mode = "idle";
      return;
    }

    // Calculate smoothed release velocity (cards / sec) from rolling pointer history
    const now = performance.now();
    const recent = p.samples.filter((s) => now - s.t <= 95);
    let velocity = 0;
    if (recent.length >= 2) {
      const first = recent[0];
      const last = recent[recent.length - 1];
      const dtSec = (last.t - first.t) / 1000;
      if (dtSec > 0.006) {
        velocity = (last.p - first.p) / dtSec;
      }
    }
    velocity = Math.max(-18, Math.min(18, velocity));

    if (reduced) {
      const moved = p.progress - p.dragStartProgress;
      const step = Math.abs(moved) > 0.16 ? Math.sign(moved) : 0;
      p.snapTarget = Math.round(p.dragStartProgress) + step;
      p.progress = p.snapTarget;
      p.velocity = 0;
      p.mode = "idle";
      applyVisuals(p.progress);
      return;
    }

    if (Math.abs(velocity) >= FAST_VELOCITY_THRESHOLD) {
      // Fast drag -> inertia momentum coasting across multiple cards
      p.velocity = velocity;
      p.mode = "coasting";
    } else {
      // Slow drag -> magnetic snap to nearest adjacent card
      const moved = p.progress - p.dragStartProgress;
      let target = Math.round(p.progress);
      if (Math.abs(moved) > 0.16 && Math.abs(moved) < 0.5) {
        target = Math.round(p.dragStartProgress) + Math.sign(moved);
      }
      p.velocity = velocity;
      p.snapTarget = target;
      p.mode = "snapping";
    }
    wakeRef.current();
  };

  // Horizontal trackpad / shift-wheel support without hijacking vertical page scroll
  const onWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 3) {
      return;
    }
    const p = physRef.current;
    const dragUnitPx = Math.max(260, geomRef.current.arcSpacing);
    p.playedIdx = -1;
    p.progress += event.deltaX / dragUnitPx;
    p.velocity = 0;
    p.mode = "idle";
    applyVisuals(p.progress);

    window.clearTimeout(p.wheelTimer);
    p.wheelTimer = window.setTimeout(() => {
      p.snapTarget = Math.round(p.progress);
      p.mode = "snapping";
      wakeRef.current();
    }, 110);
  };

  useEffect(() => {
    return () => window.clearTimeout(physRef.current.wheelTimer);
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      snapToDelta(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      snapToDelta(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goToProjectIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goToProjectIndex(count - 1);
    }
  };

  const handleCardSurfaceClick = (
    index: number,
    project: ProjectDetails,
    event: React.MouseEvent<HTMLElement>,
  ) => {
    // Ignore click if pointer actually dragged
    if (physRef.current.hasMoved) {
      physRef.current.hasMoved = false;
      return;
    }
    if ((event.target as Element).closest("button.radial-discover-btn")) return;

    const rel = wrapDelta(index - physRef.current.progress, count);
    if (Math.abs(rel) > 0.35) {
      snapToDelta(Math.round(rel));
    } else {
      onExplore(project.id, event.currentTarget);
    }
  };

  return (
    <div className="radial-carousel-root" role="region" aria-label="Personal projects radial carousel">
      <div
        ref={stageRef}
        className={`radial-carousel-stage${isDraggingUI ? " is-dragging" : ""}`}
        tabIndex={0}
        aria-roledescription="carousel"
        aria-label="Draggable project showcase. Drag horizontally or use left and right arrow keys."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
      >
        {/* Faint circular tick-mark orbital path rotating in sync with cards */}
        <div className="radial-orbit-track" aria-hidden="true">
          <svg className="radial-orbit-svg" width="2" height="2" viewBox="0 0 2 2">
            <g ref={ringRef} className="radial-orbit-ring">
              <circle
                className="radial-orbit-ticks"
                cx="0"
                cy={orbitSvg.cy}
                r={orbitSvg.radius}
              />
              <circle
                className="radial-orbit-hairline"
                cx="0"
                cy={orbitSvg.cy}
                r={orbitSvg.radius - 16}
              />
            </g>
          </svg>
        </div>

        {/* Orbital cards */}
        <div className="radial-cards-layer">
          {projects.map((project, index) => {
            const categoryPrimary = project.category.split("·")[0].trim();
            const previewSrc = asset(project.image ?? `assets/projects/${project.id}.webp`);
            const isActive = index === activeIndex;

            return (
              <article
                key={project.id}
                id={`project-${project.id}`}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                className={`radial-card radial-theme-${project.id}`}
                data-active={isActive ? "true" : "false"}
                onPointerEnter={(event) => {
                  if (isActive && !reduced && event.pointerType === "mouse") playLogo(event.currentTarget);
                }}
                aria-label={`${index + 1} of ${count}: ${project.title}`}
              >
                <div
                  className="radial-card-surface"
                  onClick={(event) => handleCardSurfaceClick(index, project, event)}
                >
                  <div className="radial-card-pills">
                    <span>{pad(index + 1)} / {pad(count)}</span>
                    <span>{categoryPrimary}</span>
                    {index === 0 && <span className="radial-pill-latest">LATEST</span>}
                  </div>

                  <div className="radial-card-mark">
                    <ProjectLogo id={project.id} />
                  </div>

                  <h3 className="radial-card-title">{project.title}</h3>
                  <p className="radial-card-desc">
                    {project.cardSummary ?? project.subtitle}
                  </p>

                  <div className="radial-card-media">
                    <img
                      src={previewSrc}
                      alt={project.imageAlt ?? `${project.title} preview`}
                      loading="eager"
                      decoding="async"
                      draggable={false}
                    />
                  </div>

                  <button
                    type="button"
                    className="radial-discover-btn"
                    onClick={(event) => {
                      event.stopPropagation();
                      onExplore(project.id, event.currentTarget);
                    }}
                    aria-label={`Explore ${project.title} project`}
                    aria-haspopup="dialog"
                  >
                    Explore project <ArrowRight size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {pad(activeIndex + 1)} of {pad(count)}: {projects[activeIndex]?.title}
      </p>
    </div>
  );
}
