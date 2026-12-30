import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import "./FreelanceMonitorStage.css";

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;

const SLIDES = [
  { src: "monitor/screen-1.webp", label: "Hero Storefront" },
  { src: "monitor/screen-2.webp", label: "Wellness Packs" },
  { src: "monitor/screen-3.webp", label: "Superfood Story" },
];

export interface MonitorStageTelemetry {
  phase: string;
  scale: string;
  progress: number;
  direction: "down" | "up";
}

interface FreelanceMonitorStageProps {
  reduced?: boolean;
  onTelemetry?: (t: MonitorStageTelemetry) => void;
  stageRef?: React.RefObject<HTMLDivElement>;
  header?: React.ReactNode;
}

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => t * t * (3 - 2 * t);
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export default function FreelanceMonitorStage({
  reduced = false,
  onTelemetry,
  stageRef,
  header,
}: FreelanceMonitorStageProps) {
  const internalRef = useRef<HTMLDivElement>(null);
  const sceneRef = stageRef ?? internalRef;
  const stickyRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const leavesCanvasRef = useRef<HTMLCanvasElement>(null);
  const deskBooksRef = useRef<HTMLImageElement>(null);
  const monitorRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);

  const [{ current: activeSlide, previous }, setSlides] = useState({ current: 0, previous: 0 });
  const [pressedKey, setPressedKey] = useState(0);
  const [isDark, setIsDark] = useState(
    () => typeof document !== "undefined" && document.documentElement.dataset.theme === "dark",
  );
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  const lastInteractRef = useRef(0);
  const visibleRef = useRef(false);
  const keyTimer = useRef(0);
  const stepSlide = useCallback((direction: number) => {
    setSlides(({ current }) => ({
      previous: current,
      current: (current + direction + SLIDES.length) % SLIDES.length,
    }));
  }, []);
  const switchSlide = useCallback((direction: number) => {
    lastInteractRef.current = Date.now();
    stepSlide(direction);
    setPressedKey(direction);
    window.clearTimeout(keyTimer.current);
    keyTimer.current = window.setTimeout(() => setPressedKey(0), 180);
  }, [stepSlide]);
  const onTelemetryRef = useRef(onTelemetry);
  onTelemetryRef.current = onTelemetry;

  // Watch portfolio theme toggle (<html data-theme="dark" | "light">)
  useEffect(() => {
    const syncTheme = () => setIsDark(document.documentElement.dataset.theme === "dark");
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => obs.disconnect();
  }, []);

  // Realistic flowing leaves behind the 3 glass window panes (clipped strictly behind the
  // static vertical mullions at 14.5%..17.5% and 82.8%..86.0% and above the desk at 78.8%)
  useEffect(() => {
    const canvas = leavesCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const deskY = H * 0.788;

    const dayPalettes = [
      { lit: "#82aa4e", mid: "#588337", shade: "#345622", vein: "rgba(220, 240, 178, 0.45)" },
      { lit: "#96b85c", mid: "#68923e", shade: "#3f6528", vein: "rgba(232, 246, 194, 0.42)" },
      { lit: "#6f9946", mid: "#47702f", shade: "#2a471c", vein: "rgba(205, 230, 168, 0.38)" },
      { lit: "#b1c268", mid: "#7e9644", shade: "#4e6229", vein: "rgba(242, 248, 204, 0.44)" },
    ];
    const nightPalettes = [
      { lit: "#2f4e3c", mid: "#1c3329", shade: "#0d1b17", vein: "rgba(238, 168, 108, 0.24)" },
      { lit: "#28433a", mid: "#172b26", shade: "#0b1615", vein: "rgba(182, 208, 240, 0.20)" },
      { lit: "#3a4938", mid: "#223026", shade: "#101915", vein: "rgba(242, 164, 96, 0.28)" },
    ];

    const leaves = Array.from({ length: 24 }, (_, i) => {
      const depth = 0.55 + ((i * 37) % 100) / 100 * 0.7; // 0.55 (far) .. 1.25 (near)
      return {
        x0: ((i * 197) % 100) * 0.01 * W,
        y0: ((i * 131) % 72) * 0.01 * H,
        vx: (24 + (i % 6) * 9) * depth,
        vy: (10 + (i % 5) * 4.5) * depth,
        len: (10 + (i % 4) * 3.8) * depth,
        wid: (4.4 + (i % 4) * 1.5) * depth,
        rot0: (i * 1.1) % (Math.PI * 2),
        rotSpeed: (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 4) * 0.22),
        pitchSpeed: 1.2 + (i % 5) * 0.35,
        swayAmp: (18 + (i % 5) * 8) * depth,
        swayFreq: 0.55 + (i % 4) * 0.2,
        phase: i * 1.37,
        depth,
        paletteIdx: i,
      };
    });

    // Pre-render each leaf palette (day/night x sunlit/shaded) once to an offscreen sprite
    // so the 60fps loop uses zero per-frame gradient allocations or shadowBlur passes.
    const createLeafSprite = (
      pal: { lit: string; mid: string; shade: string; vein: string },
      facingSun: boolean,
      dark: boolean,
    ) => {
      const sprite = document.createElement("canvas");
      const baseLen = 20;
      const baseWid = 9;
      sprite.width = 64;
      sprite.height = 36;
      const sctx = sprite.getContext("2d");
      if (!sctx) return sprite;
      sctx.translate(34, 18);
      sctx.shadowColor = dark ? "rgba(4, 10, 22, 0.42)" : "rgba(22, 46, 26, 0.24)";
      sctx.shadowBlur = 3;
      sctx.shadowOffsetY = 2;

      const grad = sctx.createLinearGradient(-baseLen, -baseWid, baseLen, baseWid);
      grad.addColorStop(0, facingSun ? pal.lit : pal.mid);
      if (facingSun) grad.addColorStop(0.55, pal.mid);
      grad.addColorStop(1, pal.shade);
      sctx.fillStyle = grad;
      sctx.beginPath();
      sctx.moveTo(-baseLen, 0);
      sctx.bezierCurveTo(-baseLen * 0.35, -baseWid * 1.28, baseLen * 0.45, -baseWid * 1.05, baseLen, 0);
      sctx.bezierCurveTo(baseLen * 0.45, baseWid * 1.05, -baseLen * 0.35, baseWid * 1.28, -baseLen, 0);
      sctx.closePath();
      sctx.fill();

      sctx.shadowColor = "transparent";
      sctx.shadowBlur = 0;

      if (facingSun) {
        const spec = sctx.createLinearGradient(-baseLen * 0.6, -baseWid, baseLen * 0.4, 0);
        spec.addColorStop(0, dark ? "rgba(246, 178, 114, 0.22)" : "rgba(255, 255, 236, 0.34)");
        spec.addColorStop(1, "rgba(255, 255, 255, 0)");
        sctx.fillStyle = spec;
        sctx.beginPath();
        sctx.moveTo(-baseLen * 0.82, 0);
        sctx.quadraticCurveTo(0, -baseWid * 0.95, baseLen * 0.78, 0);
        sctx.quadraticCurveTo(0, -baseWid * 0.12, -baseLen * 0.82, 0);
        sctx.closePath();
        sctx.fill();
      }

      sctx.strokeStyle = pal.vein;
      sctx.lineWidth = 1.1;
      sctx.lineCap = "round";
      sctx.beginPath();
      sctx.moveTo(-baseLen * 1.18, 0);
      sctx.lineTo(baseLen * 0.86, 0);
      sctx.stroke();

      sctx.lineWidth = 0.65;
      sctx.beginPath();
      for (const frac of [-0.3, 0.05, 0.4]) {
        const vx = baseLen * frac;
        sctx.moveTo(vx, 0);
        sctx.lineTo(vx + baseLen * 0.22, -baseWid * 0.52);
        sctx.moveTo(vx, 0);
        sctx.lineTo(vx + baseLen * 0.22, baseWid * 0.52);
      }
      sctx.stroke();
      return sprite;
    };

    const daySprites = dayPalettes.map((p) => ({
      sun: createLeafSprite(p, true, false),
      shade: createLeafSprite(p, false, false),
    }));
    const nightSprites = nightPalettes.map((p) => ({
      sun: createLeafSprite(p, true, true),
      shade: createLeafSprite(p, false, true),
    }));

    const drawLeaf = (
      x: number,
      y: number,
      len: number,
      wid: number,
      roll: number,
      pitch: number,
      depth: number,
      paletteIdx: number,
      dark: boolean,
    ) => {
      const sprites = dark ? nightSprites : daySprites;
      const entry = sprites[paletteIdx % sprites.length];
      const cosP = Math.cos(pitch);
      const scaleY = 0.26 + 0.74 * Math.abs(cosP);
      const sprite = cosP >= 0 ? entry.sun : entry.shade;
      const sx = len / 20;
      const sy = (wid / 9) * scaleY;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(roll);
      ctx.scale(sx, sy);
      ctx.globalAlpha = clamp(0.42 + depth * 0.42, 0.45, 0.92);
      ctx.drawImage(sprite, -34, -18);
      ctx.restore();
    };

    let raf = 0;
    const render = (nowMs: number) => {
      raf = 0;
      if (!reduced && (!visibleRef.current || document.hidden)) {
        return;
      }

      const t = reduced ? 4.5 : nowMs * 0.001;
      const dark = isDarkRef.current;
      ctx.clearRect(0, 0, W, deskY + 4);

      // Clip strictly to the 3 glass panes so leaves flow BEHIND the two black vertical window frames
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W * 0.145, deskY);
      ctx.rect(W * 0.176, 0, W * (0.828 - 0.176), deskY);
      ctx.rect(W * 0.861, 0, W * (1 - 0.861), deskY);
      ctx.clip();

      for (const lf of leaves) {
        const px = ((lf.x0 + t * lf.vx) % (W + 80)) - 40;
        const py =
          ((lf.y0 + t * lf.vy + Math.sin(t * lf.swayFreq + lf.phase) * lf.swayAmp) %
            (deskY + 50)) -
          25;
        const roll = lf.rot0 + t * lf.rotSpeed + Math.sin(t * 1.1 + lf.phase) * 0.35;
        const pitch = t * lf.pitchSpeed + lf.phase;
        drawLeaf(px, py, lf.len, lf.wid, roll, pitch, lf.depth, lf.paletteIdx, dark);
      }

      ctx.restore();

      // Keep leaves strictly behind the monitor bezel, silver monitor stand, and left book stack
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillRect(W * 0.302, H * 0.332, W * 0.396, H * 0.406);
      ctx.fillRect(W * 0.452, H * 0.732, W * 0.096, H * 0.062);
      ctx.fillRect(W * 0.055, H * 0.768, W * 0.162, H * 0.026);
      ctx.restore();

      if (!reduced && visibleRef.current && !document.hidden) {
        raf = requestAnimationFrame(render);
      }
    };

    const syncLeavesLoop = () => {
      if (reduced) {
        if (!raf) raf = requestAnimationFrame(render);
        return;
      }
      if (visibleRef.current && !document.hidden) {
        if (!raf) raf = requestAnimationFrame(render);
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };

    const stageEl = stickyRef.current;
    const io = stageEl
      ? new IntersectionObserver(([entry]) => {
          visibleRef.current = entry.isIntersecting;
          syncLeavesLoop();
        })
      : null;
    if (stageEl && io) io.observe(stageEl);
    document.addEventListener("visibilitychange", syncLeavesLoop);
    syncLeavesLoop();

    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      document.removeEventListener("visibilitychange", syncLeavesLoop);
      daySprites.forEach(({ sun, shade }) => { sun.width = 0; shade.width = 0; });
      nightSprites.forEach(({ sun, shade }) => { sun.width = 0; shade.width = 0; });
    };
  }, [reduced]);

  // Bidirectional scroll-driven zoom-out & pull-back choreography with off-white -> scene veil transition
  useEffect(() => {
    const scene = sceneRef.current;
    const sticky = stickyRef.current;
    const frame = frameRef.current;
    const camera = cameraRef.current;
    const veil = veilRef.current;
    const screenEl = screenRef.current;
    const monitor = monitorRef.current;
    if (
      !scene ||
      !sticky ||
      !frame ||
      !camera ||
      !veil ||
      !screenEl ||
      !monitor
    ) {
      return;
    }

    if (reduced) {
      monitor.style.removeProperty("--chassis-angle");
      if (headerRef.current) {
        headerRef.current.style.opacity = "1";
        headerRef.current.style.transform = "none";
      }
      veil.style.opacity = "0";
      if (deskBooksRef.current) deskBooksRef.current.style.opacity = "1";
      camera.style.transform = "translate3d(0px, 0px, 0) scale(1)";

      scene.classList.add("is-desk-ready");
      monitor.classList.add("is-settled");
      onTelemetryRef.current?.({
        phase: "Seated on Desk (Reduced)",
        scale: "1.00×",
        progress: 100,
        direction: "down",
      });
      return;
    }

    let geom = { maxScale: 2.1, ty0: 0 };
    let targetP = 0;
    let currentP = 0;
    let lastScrollY = window.scrollY;
    let scrollDirection: "down" | "up" = "down";
    let rafId = 0;
    let lastTime = 0;

    const measureGeometry = () => {
      const prevTransform = camera.style.transform;
      camera.style.transform = "translate3d(0px, 0px, 0) scale(1)";
      const vw = frame.clientWidth || window.innerWidth;
      const vh = frame.clientHeight || window.innerHeight;
      const chassisEl = screenEl.parentElement ?? screenEl;
      const cRect = chassisEl.getBoundingClientRect();
      const fRect = frame.getBoundingClientRect();
      camera.style.transform = prevTransform;

      if (cRect.width > 10 && cRect.height > 10) {
        const headerEl = headerRef.current;
        const headerBottom = headerEl
          ? headerEl.getBoundingClientRect().bottom - fRect.top + 18
          : Math.min(104, Math.max(92, vh * 0.115));
        // Frame the zoomed monitor right below the Built end to end. heading (matching initial composition)
        const scaleX = (vw * (vw < 680 ? 0.88 : 0.66)) / cRect.width;
        const scaleY = (vh - headerBottom - 16) / cRect.height;
        const maxScale = Math.max(1, Math.min(scaleX, scaleY));
        const chassisTopAtScale = headerBottom;
        const targetCenterY = chassisTopAtScale + (cRect.height * maxScale) * 0.5;
        const chassisCenterY = cRect.top - fRect.top + cRect.height * 0.5;
        const ty0 = targetCenterY - vh * 0.5 - (chassisCenterY - vh * 0.5) * maxScale;
        const travel = (vh * (maxScale - 1)) / 2;
        geom = { maxScale, ty0: clamp(ty0, -travel, travel) };
      }
    };

    const computeScrollProgress = () => {
      const rect = scene.getBoundingClientRect();
      const vh = sticky.offsetHeight || window.innerHeight;
      if (scene.offsetHeight <= vh + 1) {
        return clamp((window.innerHeight - rect.top) / (window.innerHeight * 0.78));
      }
      const travel = Math.max(1, scene.offsetHeight - vh);
      return clamp(-rect.top / travel, 0, 1);
    };

    const renderAt = (p: number) => {
      const zoomRaw = clamp(p / 0.8, 0, 1);
      const zoomT = easeInOutCubic(zoomRaw);
      const scale = lerp(geom.maxScale, 1, zoomT);
      const ty = lerp(geom.ty0, 0, zoomT);
      camera.style.transform = `translate3d(0px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;

      // Smoothly cross-fade off-white portfolio backdrop into the scenic studio photo as monitor pulls back
      const studioReveal = smoothstep(clamp((p - 0.02) / 0.28, 0, 1));
      veil.style.opacity = (1 - studioReveal).toFixed(4);
      if (deskBooksRef.current) {
        deskBooksRef.current.style.opacity = studioReveal.toFixed(4);
      }

      monitor.style.setProperty("--chassis-angle", ((1 - zoomT) * -5).toFixed(2) + "deg");
      if (headerRef.current) {
        const headerFade = smoothstep(clamp((p - 0.01) / 0.2, 0, 1));
        headerRef.current.style.opacity = (1 - headerFade).toFixed(4);
        headerRef.current.style.transform = `translate3d(0px, ${(-headerFade * 36).toFixed(1)}px, 0)`;
        headerRef.current.style.pointerEvents = headerFade > 0.6 ? "none" : "auto";
      }

      const isDeskReady = zoomRaw >= 0.995;

      scene.classList.toggle("is-desk-ready", isDeskReady);
      monitor.classList.toggle("is-settled", isDeskReady);

      if (onTelemetryRef.current) {
        let phase = "Screen Full";
        if (isDeskReady) phase = "Seated on Desk";
        else if (p > 0.03) {
          phase = scrollDirection === "down" ? "Pulling Back → Desk" : "Zooming → Screen";
        }
        onTelemetryRef.current({
          phase,
          scale: `${scale.toFixed(2)}×`,
          progress: p * 100,
          direction: scrollDirection,
        });
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.min(40, lastTime ? now - lastTime : 16);
      lastTime = now;
      const factor = 1 - Math.exp(-dt / 65);
      currentP += (targetP - currentP) * factor;
      if (Math.abs(targetP - currentP) < 0.00025) currentP = targetP;
      renderAt(currentP);
      if (Math.abs(targetP - currentP) > 0.00025) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      const sy = window.scrollY;
      if (Math.abs(sy - lastScrollY) > 1) {
        scrollDirection = sy > lastScrollY ? "down" : "up";
        lastScrollY = sy;
      }
      if (near) follow();
    };
    const follow = () => {
      targetP = computeScrollProgress();
      if (!rafId && targetP !== currentP) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    };
    // Measuring the desk while it is out of sight would make the browser lay it out just for that.
    // Coming back, it takes its place before it can be seen.
    let near = true;
    const sight = new IntersectionObserver(([entry]) => {
      const back = !near && entry.isIntersecting;
      near = entry.isIntersecting;
      if (!back) return;
      const { top, bottom } = entry.boundingClientRect;
      if (top < window.innerHeight && bottom > 0) return follow();
      targetP = currentP = computeScrollProgress();
      renderAt(currentP);
    }, { rootMargin: "200px 0px" });
    sight.observe(scene);

    const onResize = () => {
      measureGeometry();
      targetP = computeScrollProgress();
      renderAt(currentP);
    };

    measureGeometry();
    targetP = computeScrollProgress();
    currentP = targetP;
    renderAt(currentP);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      sight.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(rafId);
    };
  }, [reduced, sceneRef]);

  useEffect(() => {
    const stage = stickyRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver(([entry]) => {
      visibleRef.current = entry.isIntersecting;
      stage.classList.toggle("is-visible", entry.isIntersecting);
    });
    observer.observe(stage);
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          !(event.key === "ArrowLeft" || event.key === "ArrowRight") ||
          event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable=true], dialog, nav")) return;
      const rect = stage.getBoundingClientRect();
      if (rect.bottom < Math.min(rect.height / 2, 180) || rect.top > innerHeight * 0.6) return;
      event.preventDefault();
      if (!event.repeat) switchSlide(event.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    // Keep pages turning automatically (pausing briefly only right after a manual click/keypress)
    const timer = window.setInterval(() => {
      if (
        !reduced &&
        visibleRef.current &&
        !document.hidden &&
        Date.now() - lastInteractRef.current >= 4200
      ) {
        stepSlide(1);
      }
    }, 4600);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      window.clearTimeout(keyTimer.current);
      window.removeEventListener("keydown", onKey);
    };
  }, [reduced, switchSlide, stepSlide]);

  return (
    <div ref={sceneRef} className="fms-scene" data-reduced={reduced}
      style={{
        "--studio-day": `url("${asset("assets/freelance/studio-day.webp")}")`,
        "--studio-evening": `url("${asset("assets/freelance/studio-evening.webp")}")`,
      } as CSSProperties}
    >
      <div ref={stickyRef} className="fms-sticky">
        {header && (
          <div ref={headerRef} className="fms-header-overlay">
            {header}
          </div>
        )}
        <div ref={frameRef} className="fms-frame">
          <div ref={cameraRef} className="fms-camera">
            <div className="fms-world">
              <div className="fms-studio-photo" aria-hidden="true" />
              <div className="fms-canopy fms-canopy-left" aria-hidden="true" />
              <div className="fms-canopy fms-canopy-right" aria-hidden="true" />
              {/* Flowing botanical leaves clipped behind the static window mullions */}
              <canvas
                ref={leavesCanvasRef}
                className="fms-window-leaves"
                width={1672}
                height={941}
                aria-hidden="true"
              />
              {/* Off-white (Light) / midnight (Dark) veil cross-fading smoothly into the studio scenery */}
              <div ref={veilRef} className="fms-studio-veil" aria-hidden="true" />
              <img ref={deskBooksRef} className="fms-desk-books" src={asset("assets/freelance/desk-jackets.webp")} alt="Zero to One, Atomic Habits, and Shoe Dog stacked on the desk" />
              <div ref={monitorRef} className="fms-monitor">
                <div className="fms-chassis">
                  <i className="fms-chassis-side" aria-hidden="true" />
                  <div
                    ref={screenRef}
                    className="fms-monitor-screen"
                  >
                    {previous !== activeSlide && (
                      <img className="fms-screen-img" src={asset(SLIDES[previous].src)} alt="" />
                    )}
                    <img
                      key={activeSlide}
                      className={`fms-screen-img fms-screen-base${previous !== activeSlide ? " fms-slide-reveal" : ""}`}
                      src={asset(SLIDES[activeSlide].src)}
                      alt={`Moriveda ${SLIDES[activeSlide].label}`}
                    />
                    <div className="fms-glass-glare" aria-hidden="true" />
                  </div>
                </div>

              </div>
              {[-1, 1].map(direction => (
                <button
                  key={direction}
                  type="button"
                  className={`fms-arrow-key ${direction < 0 ? "previous" : "next"}`}
                  aria-label={direction < 0 ? "Previous storefront image" : "Next storefront image"}
                  data-pressed={pressedKey === direction}
                  onClick={() => switchSlide(direction)}
                >
                  <span aria-hidden="true">{direction < 0 ? "◀" : "▶"}</span>
                </button>
              ))}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
