import { useEffect, useRef, type RefObject } from "react";
import type Lenis from "lenis";
import { buildRouteUrl } from "../utils/routes";
import { isTouchpad } from "./pageScroll";
import { footerSplash, readySplash } from "./footerSplash";

// How much pulling at the bottom of the page brings the visitor back to the top of it.
const PULL = { touchpad: 220, finger: 130 }; // px
const NOTCH = 0.4; // what one step of a mouse wheel counts, however small the system makes it: three do
const HOLD = 900; // ms a pull that was broken off waits for more
const ENOUGH = 0.65; // letting go of the screen from here on finishes the way

export function useFooterReturn(
  lenis: RefObject<Lenis>,
  enabled: boolean,
  reduced: boolean,
) {
  const trigger = useRef<() => void>(() => {});
  useEffect(() => {
    const footer = document.getElementById("contact");
    if (!footer || !enabled) return;
    const root = document.documentElement;
    const seam = footer.previousElementSibling?.classList.contains("liquid-seam")
      ? (footer.previousElementSibling as HTMLElement)
      : null;
    // The length of the page is noted when it changes, not asked for at every step of a scroll.
    let length = 0;
    const measure = () => { length = Math.max(root.scrollHeight, document.body.scrollHeight); };
    const grown = new ResizeObserver(measure);
    grown.observe(document.body);
    measure();
    const remaining = () => Math.max(0, length - innerHeight - scrollY);
    const still = () => reduced;
    let cancel: (() => void) | null = null;
    let pull = 0,
      softEnergy = 0,
      softTarget = 0,
      springVal = 0,
      springVel = 0,
      springRaf = 0,
      springLast = 0,
      wavePhase = 0,
      atBottomSince = 0,
      reset = 0,
      softReset = 0,
      touchY: number | null = null,
      lastWheel = 0,
      calm = 0,
      rise = 0;

    // What gives way when the footer is pulled, and by how much of the pull. Written on each part itself: a variable
    // on the footer would have the styles of everything in it worked out again at every step.
    const ring = footer.querySelector<HTMLElement>(".footer-ring-plane");
    const parts = Array.from(footer.querySelectorAll<HTMLElement>(":scope > .section-wrap > *"), (part, i) =>
      [part, part.matches(".availability") ? 0.3 : [1.18, 0.78][i] ?? 0] as const).filter(([, share]) => share);
    const glass = seam?.querySelector<SVGElement>(".liquid-glass-svg");
    let tall = 0;
    // The ring around the round button shows how far the pull has come, and a line beside it what it is for.
    const cue = document.querySelector<HTMLElement>(".liquid-top-travel");
    const gauge = cue?.querySelector<SVGElement>(".liquid-top-ring circle:last-child");
    const setPull = (v: number) => {
      pull = v;
      if (gauge) gauge.style.strokeDashoffset = String(1 - v);
    };
    const clearVars = () => {
      footer.style.removeProperty("--loop-scale-y");
      footer.classList.remove("is-pulling");
      for (const [part] of parts) part.style.translate = "";
      if (ring) ring.style.translate = ring.style.scale = "";
      if (seam) {
        seam.style.transform = seam.style.filter = "";
        if (glass) glass.style.transform = "";
        seam.classList.remove("is-footer-stretching");
      }
    };

    const applyStretch = (v: number) => {
      const clamped = Math.max(-0.12, Math.min(1.08, v));
      const mag = Math.abs(clamped);
      const shaped = Math.sign(clamped) * (1 - (1 - Math.min(1, mag)) ** 1.85);
      const pullPx = -46 * shaped;
      const stretch = Math.max(0, clamped);
      const scaleY =
        1 + Math.max(0, -pullPx) / Math.max(220, tall);
      const waveShift = Math.sin(wavePhase) * (6 + stretch * 22);
      footer.style.setProperty("--loop-scale-y", scaleY.toFixed(5));
      footer.classList.toggle("is-pulling", stretch > 0.002);
      for (const [part, share] of parts) part.style.translate = `0 ${(pullPx * share).toFixed(2)}px`;
      if (ring) {
        ring.style.translate = `0 ${(pullPx * 0.58).toFixed(2)}px`;
        ring.style.scale = `${(1 - stretch * 0.032).toFixed(5)} ${(1 + stretch * 0.16).toFixed(5)}`;
      }
      if (seam) {
        const moved = Math.abs(pullPx) > 0.2;
        seam.classList.toggle("is-footer-stretching", moved);
        seam.style.transform = moved ? `translate3d(0, ${pullPx.toFixed(2)}px, 0) scaleY(${(1 + stretch * 0.28).toFixed(5)})` : "";
        seam.style.filter = moved ? `brightness(${(1 + stretch * 0.34).toFixed(4)})` : "";
        if (glass) glass.style.transform = moved ? `translate3d(${waveShift.toFixed(2)}px, 0, 0) scaleX(1.06)` : "";
      }
    };

    const stopSpring = () => {
      if (springRaf) {
        cancelAnimationFrame(springRaf);
        springRaf = 0;
      }
    };

    const stepSpring = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - springLast) / 1000));
      springLast = now;
      const target = Math.max(pull, softTarget);
      const releasing = target === 0;
      const stiffness = releasing ? 310 : 320;
      const damping = releasing ? 16.5 : 24;
      const force = (target - springVal) * stiffness;
      springVel = springVel + (force - springVel * damping) * dt;
      springVal += springVel * dt;
      wavePhase += dt * (releasing ? 6.5 : 10.5);
      if (
        releasing &&
        Math.abs(springVal) < 0.0015 &&
        Math.abs(springVel) < 0.003
      ) {
        springVal = 0;
        springVel = 0;
        springRaf = 0;
        clearVars();
        return;
      }
      applyStretch(springVal);
      springRaf = requestAnimationFrame(stepSpring);
    };

    const wakeSpring = () => {
      if (springRaf || still() || cancel) return;
      tall = footer.offsetHeight;
      springLast = performance.now();
      springRaf = requestAnimationFrame(stepSpring);
    };

    const release = () => {
      window.clearTimeout(reset);
      window.clearTimeout(softReset);
      setPull(0);
      softEnergy = 0;
      softTarget = 0;
      if (springVal !== 0 || springVel !== 0) wakeSpring();
      else clearVars();
    };
    const releaseNow = () => {
      window.clearTimeout(reset);
      window.clearTimeout(softReset);
      setPull(0);
      softEnergy = 0;
      softTarget = 0;
      springVal = 0;
      springVel = 0;
      stopSpring();
      clearVars();
    };
    const finish = () => {
      if (!cancel) return;
      cancel();
      cancel = null;
      releaseNow();
      root.removeAttribute("data-footer-loop");
      if (performance.now() - lastWheel < 100) coast();
      else letGo();
      touchY = null;
    };
    // A hard push on a touchpad outlasts the wave: what is left of it must not carry the landing section away.
    let coasting = 0;
    const letGo = () => {
      window.clearTimeout(coasting);
      coasting = 0;
      lenis.current?.start();
    };
    const coast = () => {
      window.clearTimeout(coasting);
      coasting = window.setTimeout(letGo, 120);
    };
    const home = () => {
      history.replaceState(null, "", buildRouteUrl(null));
      lenis.current?.scrollTo(0, { immediate: true, force: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    const go = () => {
      if (cancel) return;
      const keyboard =
        footer.contains(document.activeElement) ||
        document.activeElement?.matches(".liquid-top");
      const focusHome = () => {
        if (keyboard)
          document
            .querySelector<HTMLElement>(".delta-logo-btn")
            ?.focus({ preventScroll: true });
      };
      if (still()) {
        home();
        focusHome();
        return;
      }
      if (remaining() > Math.min(180, innerHeight * 0.2)) {
        const main = footer.closest("main");
        const heroScroll = main?.querySelector<HTMLElement>(".hero-scroll");
        const heroFrame = heroScroll?.querySelector<HTMLElement>(".hero-frame");
        const heroRect = heroFrame?.getBoundingClientRect();
        const heroVisible = Boolean(
          heroFrame &&
            heroRect &&
            heroRect.bottom > 40 &&
            heroRect.top < innerHeight,
        );
        if (!main || !heroScroll || !heroFrame || heroVisible) {
          history.replaceState(null, "", buildRouteUrl(null));
          window.dispatchEvent(
            new CustomEvent("notice-ribbon-replay", { detail: "shine" }),
          );
          if (lenis.current)
            lenis.current.scrollTo(0, {
              duration: heroVisible
                ? Math.min(1.75, Math.max(1.25, 1.05 + scrollY / 1100))
                : Math.min(1.15, 0.65 + scrollY / 12000),
              easing: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t),
              onComplete: focusHome,
            });
          else window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        releaseNow();
        const prevPaddingTop = main.style.paddingTop;
        const heroHeight = heroScroll.getBoundingClientRect().height;
        const scrim = document.createElement("div");
        scrim.className = "hero-return-scrim";
        scrim.setAttribute("aria-hidden", "true");
        main.insertBefore(scrim, heroScroll);
        main.style.paddingTop = `${heroHeight}px`;
        root.dataset.heroReturn = "true";
        lenis.current?.stop();
        window.dispatchEvent(
          new CustomEvent("notice-ribbon-replay", { detail: "unroll" }),
        );

        const timing: KeyframeAnimationOptions = {
          duration: 1380,
          easing: "cubic-bezier(0.32, 0.04, 0.18, 1)",
          fill: "forwards",
        };
        const scrimAnim = scrim.animate(
          [
            { opacity: 0 },
            { opacity: 0.65, offset: 0.45 },
            { opacity: 1 },
          ],
          timing,
        );
        // Animate only GPU-composited transform & opacity so LivingDesk stays fully live with zero repaint glitch.
        const cardAnim = heroFrame.animate(
          [
            {
              transform: "translate3d(-5vw, -96%, 0) scale(0.84) rotate(-3deg)",
              opacity: 0.72,
            },
            {
              transform: "translate3d(-2.8vw, -40%, 0) scale(0.885) rotate(-1.9deg)",
              opacity: 0.96,
              offset: 0.38,
            },
            {
              transform: "translate3d(-0.8vw, -8%, 0) scale(0.955) rotate(-0.6deg)",
              opacity: 1,
              offset: 0.72,
            },
            {
              transform: "translate3d(-0.12vw, -1.2%, 0) scale(0.99) rotate(-0.1deg)",
              opacity: 1,
              offset: 0.9,
            },
            {
              transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)",
              opacity: 1,
            },
          ],
          timing,
        );

        let cleaned = false;
        let handoffRaf = 0;
        // Square corners and the navbar's place under the ribbon before it settles, not after.
        const landing = window.setTimeout(() => {
          root.dataset.heroReturn = "landing";
          root.dataset.navLanding = "true";
        }, 560);
        // The navbar follows the scroll position a frame or two late: hold it until it has caught up.
        const releaseNav = (frames = 60) => {
          const offset = document
            .querySelector<HTMLElement>(".delta-header")
            ?.style.getPropertyValue("--notice-offset");
          if (offset === "54px" || frames === 0) delete root.dataset.navLanding;
          else requestAnimationFrame(() => releaseNav(frames - 1));
        };
        const cleanup = () => {
          if (cleaned) return;
          cleaned = true;
          window.clearTimeout(landing);
          cancelAnimationFrame(handoffRaf);
          cardAnim.cancel();
          scrimAnim.cancel();
          scrim.remove();
          main.style.paddingTop = prevPaddingTop;
          delete root.dataset.heroReturn;
          delete root.dataset.navLanding;
          delete heroFrame.dataset.rounded;
        };
        cancel = cleanup;
        cardAnim.onfinish = () => {
          window.clearTimeout(landing);
          home();
          window.dispatchEvent(new Event("hero-return-snap"));
          main.style.paddingTop = prevPaddingTop;
          delete root.dataset.heroReturn;
          delete heroFrame.dataset.rounded;
          scrimAnim.cancel();
          scrim.remove();
          // Keep the settled card frame for two paints so Framer Motion syncs scrollY = 0 with zero flash.
          handoffRaf = requestAnimationFrame(() => {
            handoffRaf = requestAnimationFrame(() => {
              cardAnim.cancel();
              cleaned = true;
              cancel = null;
              releaseNav();
              lenis.current?.start();
              focusHome();
            });
          });
        };
        return;
      }
      cancel = footerSplash(
        footer,
        home,
        () => {
          finish();
          focusHome();
        },
        () => { root.dataset.footerLoop = "true"; },
      );
      window.clearTimeout(reset);
      window.clearTimeout(softReset);
      stopSpring();
      pull = 0;
      softEnergy = 0;
      softTarget = 0;
      springVal = 0;
      springVel = 0;
      if (!cancel) {
        clearVars();
        home();
        focusHome();
        return;
      }
      lenis.current?.stop();
    };
    trigger.current = go;
    // A scroll that arrives at the footer only stretches it; a push made there takes the visitor back to the top.
    const canPull = () =>
      !still() &&
      remaining() <= 4 &&
      !document.querySelector(".delta-mobile-drawer,dialog[open]");
    let armed = false;
    const syncBottom = () => {
      if (remaining() <= 4) {
        if (!atBottomSince) {
          atBottomSince = performance.now();
          if (!still()) {
            readySplash();
            cue?.classList.add("is-end");
          }
        }
      } else if (atBottomSince) {
        atBottomSince = 0;
        armed = false;
        cue?.classList.remove("is-end");
      }
    };
    const stretchSoft = (amount: number) => {
      softEnergy = Math.min(2.6, softEnergy + amount);
      softTarget = 0.42 * (1 - Math.exp(-softEnergy * 0.9));
      wakeSpring();
      window.clearTimeout(softReset);
      softReset = window.setTimeout(() => {
        softEnergy = 0;
        softTarget = 0;
        wakeSpring();
      }, 125);
    };
    const push = (amount: number) => {
      setPull(Math.min(1, pull + amount));
      softTarget = Math.max(softTarget, pull);
      wakeSpring();
      window.clearTimeout(reset);
      window.clearTimeout(softReset);
      if (pull >= 1) go();
      else
        reset = window.setTimeout(() => {
          armed = false;
          release();
        }, HOLD);
    };
    // A touchpad goes on reporting a push for a second or more, but that only ever gets slower. When it grows, the
    // visitor is pushing anew. A single larger one may be two reports that arrived together.
    const pushedAnew = (delta: number) => {
      rise = delta > calm * 1.5 + 4 ? rise + 1 : 0;
      calm = Math.min(calm, delta);
      return rise >= 3;
    };
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))
        return;
      if (!e.deltaY) return;
      const now = performance.now(),
        gap = now - lastWheel,
        touchpad = isTouchpad(e);
      lastWheel = now;
      if (cancel) {
        calm = e.deltaY;
        rise = 0;
        return;
      }
      if (coasting) {
        if (e.deltaY < 0 || !touchpad || pushedAnew(e.deltaY)) letGo();
        else coast();
        return;
      }
      if (e.deltaY < 0 || !canPull()) {
        armed = false;
        if (pull || softTarget) release();
        return;
      }
      syncBottom();
      const delta =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      // A fast scroll into the footer must always stop there. Only a push made at the bottom counts.
      const settled = now - atBottomSince;
      if (settled < 300) {
        calm = delta;
        rise = 0;
      } else if (gap >= 200 || (!touchpad && settled >= 650)) armed = true;
      else if (!armed) armed = touchpad && pushedAnew(delta);
      if (!armed) stretchSoft(delta / 360);
      else push(touchpad ? Math.min(0.12, delta / PULL.touchpad) : NOTCH);
    };
    const touchStart = (e: TouchEvent) => {
      touchY = e.touches.length === 1 ? e.touches[0].clientY : null;
    };
    const touchMove = (e: TouchEvent) => {
      if (touchY === null || cancel || e.touches.length !== 1) return;
      const delta = touchY - e.touches[0].clientY;
      touchY = e.touches[0].clientY;
      if (delta > 0 && canPull()) {
        syncBottom();
        if (performance.now() - atBottomSince < 250) stretchSoft(delta / 160);
        else push(Math.min(0.25, delta / PULL.finger));
      } else if (delta < 0 && (pull || softTarget)) {
        release();
        touchY = null;
      }
    };
    const touchEnd = (e: TouchEvent) => {
      touchY = null;
      if (pull >= ENOUGH && e.type === "touchend" && !cancel) go();
      else if (pull || softTarget) release();
    };
    const key = (e: KeyboardEvent) => {
      if (!cancel) return;
      if (e.key === "Escape") interrupt();
      if (
        [
          "ArrowUp",
          "ArrowDown",
          "PageUp",
          "PageDown",
          "Home",
          "End",
          " ",
        ].includes(e.key)
      )
        e.preventDefault();
    };
    const interrupt = () => {
      if (cancel) {
        home();
        finish();
      }
    };
    window.addEventListener("scroll", syncBottom, { passive: true });
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("touchstart", touchStart, { passive: true });
    window.addEventListener("touchmove", touchMove, { passive: true });
    window.addEventListener("touchend", touchEnd);
    window.addEventListener("touchcancel", touchEnd);
    window.addEventListener("keydown", key);
    window.addEventListener("orientationchange", interrupt);
    syncBottom();
    return () => {
      trigger.current = () => {};
      grown.disconnect();
      releaseNow();
      finish();
      if (coasting) letGo();
      cue?.classList.remove("is-end");
      window.removeEventListener("scroll", syncBottom);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("touchend", touchEnd);
      window.removeEventListener("touchcancel", touchEnd);
      window.removeEventListener("keydown", key);
      window.removeEventListener("orientationchange", interrupt);
    };
  }, [enabled, reduced, lenis]);
  return () => trigger.current();
}
