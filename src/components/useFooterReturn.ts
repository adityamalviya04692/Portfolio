import { useEffect, useRef, type RefObject } from "react";
import type Lenis from "lenis";
import { buildRouteUrl } from "../utils/routes";
import { footerSplash } from "./footerSplash";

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
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const remaining = () => root.scrollHeight - innerHeight - scrollY;
    const still = () => reduced || motion.matches;
    let cancel: (() => void) | null = null;
    let pull = 0,
      reset = 0,
      touchY: number | null = null,
      lastWheel = 0;
    const release = () => {
      window.clearTimeout(reset);
      pull = 0;
      footer.style.removeProperty("--loop-pull");
      footer.classList.remove("is-pulling");
    };
    const finish = () => {
      if (!cancel) return;
      cancel();
      cancel = null;
      root.removeAttribute("data-footer-loop");
      lenis.current?.start();
      touchY = null;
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
        history.replaceState(null, "", buildRouteUrl(null));
        if (lenis.current)
          lenis.current.scrollTo(0, {
            duration: Math.min(0.94, 0.45 + scrollY / 15500),
            easing: (t) => 1 - (1 - t) ** 3,
            onComplete: focusHome,
          });
        else window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      cancel = footerSplash(footer, home, () => {
        finish();
        focusHome();
      });
      release();
      if (!cancel) {
        home();
        focusHome();
        return;
      }
      root.dataset.footerLoop = "true";
      lenis.current?.stop();
    };
    trigger.current = go;
    // A fresh push at the limit arms the loop. Ordinary momentum must still
    // let visitors stop at the footer and use its links.
    const canPull = () =>
      !still() &&
      remaining() <= 2 &&
      !document.querySelector(".delta-mobile-drawer,dialog[open]");
    const push = (amount: number) => {
      pull = Math.min(1, pull + amount);
      footer.classList.add("is-pulling");
      footer.style.setProperty(
        "--loop-pull",
        -42 * (1 - (1 - pull) ** 2) + "px",
      );
      window.clearTimeout(reset);
      if (pull >= 1) go();
      else reset = window.setTimeout(release, 260);
    };
    let armed = false;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))
        return;
      if (cancel) return;
      const now = performance.now(),
        gap = now - lastWheel;
      lastWheel = now;
      if (e.deltaY <= 0 || !canPull()) {
        armed = false;
        if (pull) release();
        return;
      }
      const delta =
        e.deltaY *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (gap > 110 || delta >= 75) armed = true;
      if (!armed) return;
      push(gap > 110 ? delta / 230 : Math.min(0.55, delta / 230));
    };
    const touchStart = (e: TouchEvent) => {
      touchY =
        e.touches.length === 1 && canPull() ? e.touches[0].clientY : null;
    };
    const touchMove = (e: TouchEvent) => {
      if (touchY === null || cancel || e.touches.length !== 1) return;
      const delta = touchY - e.touches[0].clientY;
      touchY = e.touches[0].clientY;
      if (delta > 0 && canPull()) push(delta / 105);
      else if (delta < 0) {
        release();
        touchY = null;
      }
    };
    const touchEnd = () => {
      touchY = null;
      if (pull) release();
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
    window.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("touchstart", touchStart, { passive: true });
    window.addEventListener("touchmove", touchMove, { passive: true });
    window.addEventListener("touchend", touchEnd);
    window.addEventListener("touchcancel", touchEnd);
    window.addEventListener("keydown", key);
    window.addEventListener("orientationchange", interrupt);
    motion.addEventListener("change", interrupt);
    return () => {
      trigger.current = () => {};
      release();
      finish();
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", touchMove);
      window.removeEventListener("touchend", touchEnd);
      window.removeEventListener("touchcancel", touchEnd);
      window.removeEventListener("keydown", key);
      window.removeEventListener("orientationchange", interrupt);
      motion.removeEventListener("change", interrupt);
    };
  }, [enabled, reduced, lenis]);
  return () => trigger.current();
}
