import { useEffect, type RefObject } from "react";
import { useMotionValue } from "framer-motion";

/**
 * How far an element has travelled through the window, 0 to 1, as framer's
 * useScroll({ target }) reports it. That one measures every target on every scroll step;
 * this one only measures the few that are in sight.
 * "enter" runs from the element's top meeting the window's bottom, "leave" from it meeting
 * the window's top, both until its bottom leaves at the top.
 */
export function useTravel(ref: RefObject<HTMLElement | null>, from: "enter" | "leave" = "enter") {
  const progress = useMotionValue(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let near = false;
    const pane = el.closest(".spaces-pane"); // scrolls by itself while the pages change places
    const update = () => {
      // Untransformed position, so what the progress moves does not feed back into it.
      let top = 0;
      for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
      const lead = from === "enter" ? window.innerHeight : 0;
      const span = el.offsetHeight + lead;
      if (span > 0) progress.set(Math.max(0, Math.min(1, (window.scrollY + (pane?.scrollTop ?? 0) + lead - top) / span)));
    };
    const onScroll = () => { if (near) update(); };
    const io = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; update(); }, { rootMargin: "120px 0px" });
    io.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", update);
    };
  }, [ref, from, progress]);
  return progress;
}
