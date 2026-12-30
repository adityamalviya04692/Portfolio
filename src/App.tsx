import { lazy, Suspense, useEffect, useRef, useState, type ComponentProps, type CSSProperties, type RefObject } from "react";
import { AnimatePresence, cancelFrame, frame, motion } from "framer-motion";
import Lenis from "lenis";
import {
  ArrowUpRight,
  ArrowDown,
  Download,
  Github,
  Linkedin,
  Mail,
  MapPin,
  Check,
  Copy,
  X,
  FileText,
  Play,
} from "lucide-react";
import data from "./data/portfolio.json";
import PortfolioCursor from "./components/PortfolioCursor";
import HeadingRipples, { RippleWord, RippleWords } from "./components/HeadingRipples";
import { useFooterReturn } from "./components/useFooterReturn";
import LiquidTop from "./components/LiquidTop";
import NoticeRibbon from "./components/NoticeRibbon";
import DeltaNavbar from "./components/DeltaNavbar";
import ExperienceTimeline from "./components/ExperienceTimeline";
import "./components/Footer.css";
import LivingDesk, { DeskNote } from "./components/LivingDesk";
import AboutEditorial from "./components/AboutEditorial";
import { buildRouteUrl, getRouteHref, parseRoute } from "./utils/routes";
import SkillsPanel from "./components/SkillsPanel";
import SkillsShowcase from "./components/SkillsShowcase";
import "./components/SkillsShowcase.css";
import ProjectGallery from "./components/ProjectGallery";
import FreelanceSavviaDraft from "./components/FreelanceSavviaDraft";
import FreelanceMonitorStage from "./components/FreelanceMonitorStage";
import "./components/FreelanceSavviaDraft.css";
import { completePrewarmTask } from "./components/PrewarmManager";
import ScrollPinnedStats from "./components/ScrollPinnedStats";
import LiquidSectionWave from "./components/LiquidSectionWave";
import { SectionWatermarkCards, VaultSticker } from "./components/VaultSectionBadge";
import {
  Accordion,
  Counter,
  HeroFrame,
  MotionSystem,
  Reveal,
  Scramble,
  useIntroState,
  useMotionPreference,
} from "./components/MotionSystem";

let linkedInPageLoaded = false;
let linkedInPagePromise: Promise<typeof import("./components/LinkedInPostsPage")> | null = null;
const loadLinkedInPostsPage = () => {
  if (!linkedInPagePromise) {
    linkedInPagePromise = import("./components/LinkedInPostsPage")
      .then((mod) => {
        linkedInPageLoaded = true;
        return mod;
      })
      .catch((err) => {
        linkedInPagePromise = null;
        throw err;
      });
  }
  return linkedInPagePromise;
};
const LinkedInPostsPage = lazy(loadLinkedInPostsPage);
const ProjectVideoDialog = lazy(() => import("./components/ProjectVideoDialog"));
const LOGO_ANGLES = Array.from({ length: 12 }, (_, index) => index * 30);

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
const profile = data.profile,
  email = `mailto:${profile.social.email}`;
const moriveda = data.projects.find((project) => project.id === "moriveda")!;
const skillProjects = data.projects.filter((project) => project.id !== "moriveda");

function MorivedaTypewriter({ reduced }: { reduced: boolean }) {
  const fullText = "moriveda.in";
  const hostRef = useRef<HTMLHeadingElement>(null);
  const [shown, setShown] = useState(reduced ? fullText.length : 0);
  const [runId, setRunId] = useState(0);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (reduced) {
      setShown(fullText.length);
      return;
    }
    const el = hostRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduced]);

  useEffect(() => {
    if (reduced || !inView) return;
    setShown(0);
    let idx = 0;
    let timer = 0;
    const step = () => {
      idx += 1;
      setShown(idx);
      if (idx < fullText.length) {
        // Realistic website typing cadence with a tiny beat before the domain extension
        const delay = fullText[idx] === "." ? 190 : 95 + ((idx * 23) % 45);
        timer = window.setTimeout(step, delay);
      }
    };
    timer = window.setTimeout(step, 220);
    return () => window.clearTimeout(timer);
  }, [inView, runId, reduced]);

  const typed = fullText.slice(0, shown);
  const dotIdx = typed.indexOf(".");
  const base = dotIdx >= 0 ? typed.slice(0, dotIdx) : typed;
  const tld = dotIdx >= 0 ? typed.slice(dotIdx) : "";

  return (
    <h3
      ref={hostRef}
      className="moriveda-typewriter"
      aria-label="moriveda.in"
      onClick={() => !reduced && setRunId((n) => n + 1)}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse" && !reduced && shown === fullText.length) {
          setRunId((n) => n + 1);
        }
      }}
    >
      <span className="moriveda-ghost" aria-hidden="true">
        moriveda<span className="orange">.in</span>
      </span>
      <span className="moriveda-typed" aria-hidden="true">
        <span>
          {base}
          {tld && <span className="orange">{tld}</span>}
        </span>
        {!reduced && <span className="moriveda-caret" />}
      </span>
    </h3>
  );
}

function SkillsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  // Mount eagerly with zero lazy-chunk waterfall so the 3D Skills City bakes cleanly under the loader curtain
  return (
    <section id="skills" className="skills-showcase" ref={sectionRef} data-reduced="false" aria-label="Skills and capabilities">
      <SkillsShowcase sectionRef={sectionRef} />
    </section>
  );
}

/** The navigation bar follows the section on screen by itself, so the page need not render again for it. */
function SectionNavbar({ phase, ...bar }: Omit<ComponentProps<typeof DeltaNavbar>, "active" | "onBlue"> & { phase: RefObject<string> }) {
  const { currentPage } = bar;
  const [active, setActive] = useState("home");
  const activeRef = useRef(active);
  activeRef.current = active;
  useEffect(() => {
    if (currentPage !== "home") return;
    const sections = [
      ...document.querySelectorAll<HTMLElement>("main section[id]"),
    ];
    // Cache section document tops off the scroll path so scrolling triggers zero reflows
    let sectionTops: Array<{ id: string; top: number }> = [];
    let threshold = window.innerHeight * 0.35;
    let maxScroll = 0;
    const measureSections = () => {
      if (phase.current !== "idle") return;
      const y = window.scrollY;
      threshold = window.innerHeight * 0.35;
      maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      sectionTops = sections.map((s) => ({
        id: s.id,
        top: s.getBoundingClientRect().top + y,
      }));
    };
    measureSections();
    let lastActive = activeRef.current;
    const update = () => {
      if (phase.current !== "idle" || sectionTops.length === 0) return;
      const y = window.scrollY;
      const probe = y + threshold;
      let current = "home";
      for (let i = 0; i < sectionTops.length; i++) {
        if (sectionTops[i].top <= probe) current = sectionTops[i].id;
      }
      if (y >= maxScroll - 4 && sectionTops.length > 0) {
        current = sectionTops[sectionTops.length - 1].id;
      }
      if (current !== lastActive) {
        lastActive = current;
        setActive(current);
      }
    };
    const onLayout = () => {
      measureSections();
      update();
    };
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onLayout) : null;
    ro?.observe(document.body);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", onLayout, { passive: true });
    window.addEventListener("load", onLayout, { passive: true });
    update();
    return () => {
      ro?.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", onLayout);
      window.removeEventListener("load", onLayout);
    };
  }, [currentPage]);
  return (
    <DeltaNavbar
      {...bar}
      active={active === "skills" || active === "education" ? "about" : active}
      onBlue={currentPage === "home" && ["about", "education", "experience", "contact"].includes(active)}
    />
  );
}

function Portfolio() {
  const { reduced } = useMotionPreference();
  const { introPhase } = useIntroState();
  const [currentPage, setCurrentPage] = useState<"home" | "linkedin">(() =>
    parseRoute().page === "linkedin" ? "linkedin" : "home",
  );
  const [contentMounted, setContentMounted] = useState(() =>
    parseRoute().page === "linkedin",
  );
  const [transitionPhase, setTransitionPhase] = useState<"idle" | "to-content" | "to-home">("idle");
  const currentPageRef = useRef(currentPage);
  currentPageRef.current = currentPage;
  const transitionPhaseRef = useRef(transitionPhase);
  transitionPhaseRef.current = transitionPhase;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;
  const navSeqRef = useRef(0);
  const homeScrollRef = useRef(0);
  const contentScrollRef = useRef(0);
  const pendingSectionRef = useRef<string | null>(null);

  // Normalize legacy #section, #/content, %23section, or trailing-slash URLs to clean paths on initial load.
  useEffect(() => {
    const parsed = parseRoute();
    if (parsed.needsCanonicalReplace) {
      window.history.replaceState(null, "", parsed.canonicalPath);
    }
    if (parsed.page === "home" && parsed.section && parsed.section !== "home") {
      pendingSectionRef.current = parsed.section;
    }
  }, []);

  // Preload the Content route chunk in idle time after the intro settles so desktop switches start instantaneously
  useEffect(() => {
    if (introPhase !== "complete" || linkedInPageLoaded) return;
    let cancelled = false;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    const preload = () => {
      if (!cancelled) void loadLinkedInPostsPage().catch(() => {});
    };
    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(preload, { timeout: 1200 });
      return () => {
        cancelled = true;
        win.cancelIdleCallback?.(id);
      };
    }
    const id = window.setTimeout(preload, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [introPhase]);

  const commitToContent = (nextUrl?: string) => {
    if (currentPageRef.current !== "linkedin") {
      homeScrollRef.current = window.scrollY;
      setContentMounted(true);
      setTransitionPhase(reducedRef.current ? "idle" : "to-content");
      lenisRef.current?.scrollTo(0, { immediate: true });
      window.scrollTo({ top: 0, behavior: "instant" });
      currentPageRef.current = "linkedin";
      setCurrentPage("linkedin");
    }
    if (nextUrl) {
      const currentUrl = window.location.pathname + window.location.search + window.location.hash;
      if (currentUrl !== nextUrl) {
        window.history.pushState(null, "", nextUrl);
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  const navigatePage = (page: "home" | "linkedin", sectionId?: string) => {
    if (page === "linkedin") {
      const nextUrl = buildRouteUrl("content", { postId: sectionId ?? null });
      if (linkedInPageLoaded || currentPageRef.current === "linkedin") {
        commitToContent(nextUrl);
        return;
      }
      const seq = ++navSeqRef.current;
      void loadLinkedInPostsPage()
        .catch(() => {})
        .finally(() => {
          if (navSeqRef.current !== seq) return;
          commitToContent(nextUrl);
        });
      return;
    }
    ++navSeqRef.current;
    const wasOnContent = currentPageRef.current !== "home";
    const targetId = sectionId || (wasOnContent ? "__restore__" : "home");
    pendingSectionRef.current = targetId;
    if (wasOnContent) {
      if (reducedRef.current) {
        setTransitionPhase("idle");
        setContentMounted(false);
      } else {
        contentScrollRef.current = window.scrollY;
        setTransitionPhase("to-home");
      }
      lenisRef.current?.scrollTo(0, { immediate: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    currentPageRef.current = "home";
    setCurrentPage("home");
    const currentUrl = window.location.pathname + window.location.search + window.location.hash;
    if (targetId === "home" || targetId === "__restore__") {
      const homeUrl = buildRouteUrl(null);
      if (currentUrl !== homeUrl) {
        if (wasOnContent) {
          window.history.pushState(null, "", homeUrl);
        } else {
          window.history.replaceState(null, "", homeUrl);
        }
      }
      if (!wasOnContent) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } else {
      const nextUrl = buildRouteUrl(targetId);
      if (currentUrl !== nextUrl) {
        window.history.pushState(null, "", nextUrl);
      }
      if (!wasOnContent) {
        const target = document.getElementById(targetId === "profile" ? "about" : targetId);
        target?.scrollIntoView({ behavior: reducedRef.current ? "instant" : "smooth", block: "start" });
      }
    }
  };

  useEffect(() => {
    const onRouteChange = () => {
      const parsed = parseRoute();
      if (parsed.needsCanonicalReplace) {
        window.history.replaceState(null, "", parsed.canonicalPath);
      }
      const nextPage = parsed.page === "linkedin" ? "linkedin" : "home";
      if (nextPage === currentPageRef.current) {
        if (nextPage === "home" && parsed.section) {
          const target = document.getElementById(parsed.section === "profile" ? "about" : parsed.section);
          if (target && parsed.section !== "home") {
            target.scrollIntoView({ behavior: reducedRef.current ? "instant" : "smooth", block: "start" });
          } else if (parsed.section === "home") {
            window.scrollTo({ top: 0, behavior: reducedRef.current ? "instant" : "smooth" });
          }
        }
        return;
      }
      if (nextPage === "linkedin") {
        if (linkedInPageLoaded) {
          commitToContent();
          return;
        }
        const seq = ++navSeqRef.current;
        void loadLinkedInPostsPage()
          .catch(() => {})
          .finally(() => {
            if (navSeqRef.current !== seq || parseRoute().page !== "linkedin") return;
            commitToContent();
          });
        return;
      }
      ++navSeqRef.current;
      pendingSectionRef.current = parsed.section || "__restore__";
      if (reducedRef.current) {
        setTransitionPhase("idle");
        setContentMounted(false);
      } else {
        contentScrollRef.current = window.scrollY;
        setTransitionPhase("to-home");
      }
      lenisRef.current?.scrollTo(0, { immediate: true });
      window.scrollTo({ top: 0, behavior: "instant" });
      currentPageRef.current = "home";
      setCurrentPage("home");
    };
    window.addEventListener("hashchange", onRouteChange);
    window.addEventListener("popstate", onRouteChange);
    return () => {
      window.removeEventListener("hashchange", onRouteChange);
      window.removeEventListener("popstate", onRouteChange);
    };
  }, []);

  useEffect(() => {
    if (currentPage === "linkedin") {
      completePrewarmTask("desk");
      completePrewarmTask("monitor");
      completePrewarmTask("city");
    }
  }, [currentPage]);

  // Cleanly finalize the 3-beat macOS desktop switch on the exact 760ms beat (zero continuity gap)
  useEffect(() => {
    if (transitionPhase === "idle") return;
    const timer = window.setTimeout(() => {
      const returningHome = transitionPhase === "to-home";
      setTransitionPhase("idle");
      if (returningHome) {
        setContentMounted(false);
        const pending = pendingSectionRef.current;
        pendingSectionRef.current = null;
        const restoreY = pending === "__restore__" ? homeScrollRef.current : null;
        requestAnimationFrame(() => {
          if (restoreY !== null) {
            lenisRef.current?.scrollTo(restoreY, { immediate: true });
            window.scrollTo({ top: restoreY, behavior: "instant" });
          } else if (pending && pending !== "home") {
            const target = document.getElementById(pending === "profile" ? "about" : pending);
            target?.scrollIntoView({ behavior: "instant", block: "start" });
            lenisRef.current?.scrollTo(window.scrollY, { immediate: true });
          } else if (pending === "home") {
            lenisRef.current?.scrollTo(0, { immediate: true });
            window.scrollTo({ top: 0, behavior: "instant" });
          }
          window.dispatchEvent(new Event("monitorinvalidate"));
          window.dispatchEvent(new Event("resize"));
          window.dispatchEvent(new Event("scroll"));
        });
      }
    }, 765);
    return () => window.clearTimeout(timer);
  }, [transitionPhase]);

  const [activeVideo, setActiveVideo] = useState({ id: "", request: 0, explore: false });
  const videoTrigger = useRef<HTMLElement | null>(null);
  const playProject = (id: string, trigger?: HTMLElement) => {
    if (trigger) videoTrigger.current = trigger;
    setActiveVideo((previous) => ({ id, request: previous.request + 1, explore: previous.id === id && previous.explore }));
  };
  // Explore opens the project details with its walkthrough paused until the visitor presses play.
  const exploreProject = (id: string, trigger: HTMLElement) => {
    videoTrigger.current = trigger;
    setActiveVideo((previous) => ({ id, request: previous.request + 1, explore: true }));
  };
  // The 70-second profile intro plays in the same dialog as the project walkthroughs.
  const intro = { id: "intro", title: "Meet Aditya", link: "" };
  const videoProject =
    activeVideo.id === "intro" ? intro : skillProjects.find((project) => project.id === activeVideo.id);
  const [activeResearchNote, setActiveResearchNote] = useState<string | null>(null);
  const researchHoverRef = useRef<{ key: string; at: number }>({ key: "", at: 0 });
  const enterResearchNote = (key: string, pointerType?: string) => {
    if (pointerType !== "mouse" || window.innerWidth <= 760 || activeResearchNote === key) return;
    researchHoverRef.current = { key, at: performance.now() };
    setActiveResearchNote(key);
  };
  const toggleResearchNote = (key: string) => {
    const justHovered =
      researchHoverRef.current.key === key && performance.now() - researchHoverRef.current.at < 450;
    researchHoverRef.current.key = "";
    if (justHovered) {
      setActiveResearchNote(key);
      return;
    }
    setActiveResearchNote((prev) => (prev === key ? null : key));
  };
  useEffect(() => {
    if (!activeResearchNote) return;
    const timer = window.setTimeout(() => setActiveResearchNote(null), 3200);
    return () => window.clearTimeout(timer);
  }, [activeResearchNote]);
  const [copied, setCopied] = useState(false),
    [caseOpen, setCaseOpen] = useState(false),
    [readerOpen, setReaderOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const canReturn = introPhase === "complete" && currentPage === "home" && transitionPhase === "idle" && !caseOpen && !videoProject && !readerOpen;
  const returnHome = useFooterReturn(lenisRef, canReturn, reduced);

  // Unified smooth-scroll authority via Lenis synced to Framer Motion's frame clock
  useEffect(() => {
    if (reduced) {
      lenisRef.current?.destroy();
      lenisRef.current = null;
      return;
    }
    const lenis = new Lenis({
      lerp: 0.11,
      smoothWheel: true,
      autoRaf: false,
      respectReducedMotion: false,
    });
    lenisRef.current = lenis;
    const onMotionFrame = ({ timestamp }: { timestamp: number }) => {
      lenis.raf(timestamp);
    };
    frame.update(onMotionFrame, true);
    return () => {
      cancelFrame(onMotionFrame);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reduced]);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (caseOpen || Boolean(videoProject) || readerOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [caseOpen, videoProject, readerOpen]);
  // FreelanceMonitorStage renders natively in React/WebGL without legacy 3D turn scripts
  useEffect(() => {
    completePrewarmTask("monitor");
  }, []);
  useEffect(() => {
    if (currentPage !== "home") return;
    const isSlidingHome = transitionPhaseRef.current === "to-home";
    const frame = requestAnimationFrame(() => {
      if (isSlidingHome || transitionPhaseRef.current === "to-home") return;
      const pending = pendingSectionRef.current;
      pendingSectionRef.current = null;
      if (pending === "__restore__") {
        lenisRef.current?.scrollTo(homeScrollRef.current, { immediate: true });
        window.scrollTo({ top: homeScrollRef.current, behavior: "instant" });
        window.dispatchEvent(new Event("resize"));
        window.dispatchEvent(new Event("scroll"));
        return;
      }
      const fragment = pending || parseRoute().section || "";
      const target = document.getElementById(fragment === "profile" ? "about" : fragment);
      if (target && fragment !== "home") {
        target.scrollIntoView({ behavior: "instant", block: "start" });
      } else if (pending === "home") {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [currentPage]);

  // Endless motion rests while its part of the page is out of sight ([data-away] in index.css).
  useEffect(() => {
    if (currentPage !== "home") return;
    const sight = new IntersectionObserver(
      (parts) => parts.forEach(({ target, isIntersecting }) => target.toggleAttribute("data-away", !isIntersecting)),
      { rootMargin: "120px 0px" },
    );
    const parts = document.querySelectorAll(".spaces-home main > *");
    parts.forEach((part) => sight.observe(part));
    // At a new window size the parts out of sight are laid out once more, so that the page has its true length.
    const onResize = () => parts.forEach((part) => {
      part.removeAttribute("data-away");
      sight.unobserve(part);
      sight.observe(part);
    });
    window.addEventListener("resize", onResize);
    return () => {
      sight.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [currentPage, reduced]);

  useEffect(() => {
    if (caseOpen) {
      dialog.current?.showModal();
      const previous = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = previous;
      };
    }
  }, [caseOpen]);
  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(profile.social.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      window.location.href = email;
    }
  }
  return (
    <>
      <a
        className="skip-link"
        href={getRouteHref("about")}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          e.preventDefault();
          navigatePage("home", "about");
        }}
      >
        Skip to content
      </a>
      <PortfolioCursor />
      <HeadingRipples />
      {canReturn && <LiquidTop reduced={reduced} onTop={returnHome} />}
      <SectionNavbar
        phase={transitionPhaseRef}
        email={email}
        currentPage={currentPage}
        isTransitioning={transitionPhase !== "idle"}
        onNavigatePage={navigatePage}
      />
      <div className={`spaces-stage ${transitionPhase !== "idle" ? "is-transitioning" : ""}`}>
        {/* Main Portfolio Space — macOS 3-finger pull-back, horizontal desktop glide, then zoom forward */}
        <div
          className={`spaces-pane spaces-home ${transitionPhase !== "idle" ? "is-sliding" : ""} ${transitionPhase === "to-content" ? "anim-exit-left" : transitionPhase === "to-home" ? "anim-enter-from-left" : ""} ${currentPage === "linkedin" && transitionPhase === "idle" ? "is-parked" : ""}`}
          style={
            transitionPhase === "to-content"
              ? ({
                  position: "fixed",
                  top: -homeScrollRef.current,
                  left: 0,
                  width: "100vw",
                  zIndex: 4,
                  pointerEvents: "none",
                  transformOrigin: `50% calc(${homeScrollRef.current}px + 50vh)`,
                  "--clip-top": `${homeScrollRef.current}px`,
                } as CSSProperties)
              : transitionPhase === "to-home"
                ? ({
                    position: "fixed",
                    top: -(pendingSectionRef.current === "__restore__" ? homeScrollRef.current : 0),
                    left: 0,
                    width: "100vw",
                    zIndex: 5,
                    pointerEvents: "none",
                    transformOrigin: `50% calc(${pendingSectionRef.current === "__restore__" ? homeScrollRef.current : 0}px + 50vh)`,
                    "--clip-top": `${pendingSectionRef.current === "__restore__" ? homeScrollRef.current : 0}px`,
                  } as CSSProperties)
                : undefined
          }
          aria-hidden={currentPage === "linkedin"}
        >
      <main>
        {/* Top overscroll blue liquid reservoir: sits strictly above y = 0 with zero gap so pulling past the top reveals seamless blue */}
        <div className="top-overscroll-liquid" aria-hidden="true">
          <div className="top-overscroll-reservoir" />
        </div>
        <HeroFrame>
          {introPhase === "complete" && <NoticeRibbon reduced={reduced} />}
          <section className="hero" id="home">
            <div className="zero-flow-aura" aria-hidden="true">
              <span className="zero-orb zero-orb-a" />
              <span className="zero-orb zero-orb-b" />
            </div>
            <div className="hero-copy">
              <div className="eyebrow">
                <span className="status-dot" />
                <Scramble text="HELLO PARTITION_0, I'M" scrambleOnMount={false} />
              </div>
              <h1 aria-label={profile.name}>
                {["Aditya", "Malviya."].map((name) => (
                  <span className="name-line" aria-hidden="true" key={name}>
                    <RippleWord>
                      {name.split("").map((letter, index) => (
                        <span key={index} className="name-letter">{letter}</span>
                      ))}
                    </RippleWord>
                  </span>
                ))}
              </h1>
              <div className="role-sticker">
                <Scramble text="AZURE DATA" scrambleOnMount={false} />
                <br />
                <Scramble text="ENGINEER" scrambleOnMount={false} />
              </div>
              <p>{profile.tagline}</p>
              <div className="hero-links">
                <a
                  className="text-link"
                  href={getRouteHref("experience")}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    navigatePage("home", "experience");
                  }}
                >
                  Explore my work <ArrowUpRight size={20} />
                </a>
                <button
                  className="text-link intro-link"
                  onClick={(event) => playProject("intro", event.currentTarget)}
                  aria-haspopup="dialog"
                >
                  <Play size={15} fill="currentColor" /> Watch my 70-sec intro
                </button>
              </div>
            </div>
            <motion.div
              className="hero-scene"
              initial={reduced ? false : { opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="desk-parallax">
                <LivingDesk
                  src={asset("assets/workspace-aditya.webp")}
                  resume={asset(profile.resume)}
                  alt="Personalized avatar of Aditya Malviya at his data engineering workspace"
                />
              </div>
              <DeskNote />
            </motion.div>
            <div className="hero-bottom">
              <span>
                <MapPin size={14} /> MUMBAI, INDIA
              </span>
              <a
                href={getRouteHref("about")}
                aria-label="Scroll to about"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  navigatePage("home", "about");
                }}
              >
                <ArrowDown size={23} />
              </a>
              <span>SCROLL TO EXPLORE</span>
            </div>
          </section>
        </HeroFrame>
        <section id="about" className="about blue-section">
          <SectionWatermarkCards section="about" tone="blue" />
          <AboutEditorial onIntro={(trigger) => playProject("intro", trigger)} />
          <ScrollPinnedStats stats={data.stats} />
        </section>
        {!reduced && <SkillsSection />}
        <section id={reduced ? "skills" : "education"} className="education-band blue-section" aria-label={reduced ? "Skills, education and certifications" : "Education and certifications"}>
          <div className="section-wrap">
            <div className="about-details">
              {reduced && (
                <Accordion title="Skills & capabilities" sheet>
                  <SkillsPanel />
                </Accordion>
              )}
              <Accordion title="Education & certifications" sheet>
                <div className="detail-content">
                  {data.certifications.map((c) => (
                    <p key={c.code}>
                      <strong>{c.code}</strong> — {c.name}
                    </p>
                  ))}
                  {data.education.map((e) => (
                    <div key={e.degree}>
                      <h3>{e.degree}</h3>
                      <p>
                        {e.institution} · {e.period} · {e.result}
                      </p>
                    </div>
                  ))}
                  <p>Languages: {data.languages.join(" · ")}</p>
                </div>
              </Accordion>
            </div>
          </div>
        </section>
        <ExperienceTimeline />
        <LiquidSectionWave edge="bottom" seed={3.7} />
        <section id="projects" className="projects showcase-section" aria-labelledby="projects-heading">
          <SectionWatermarkCards section="projects" tone="light" />
          <div className="section-wrap">
            <Reveal className="section-heading">
              <div>
                <VaultSticker text="PERSONAL PROJECTS" />
                <h2 id="projects-heading"><RippleWords text="Built to explore" suffix={<span className="orange">.</span>} /></h2>
              </div>
              <p>Tools I built to explore reel-first search, orchestration, <br />document AI, data quality, pipeline design, Spark diagnostics and SQL.</p>
            </Reveal>
            <ProjectGallery projects={skillProjects} onExplore={exploreProject} />
          </div>
        </section>
        <section id="research" className="research-section" aria-labelledby="research-heading" onMouseLeave={() => setActiveResearchNote(null)}>
          <SectionWatermarkCards section="research" tone="light" />
          <div className="section-wrap">
            <Reveal className="section-heading">
              <div><VaultSticker text="INDEPENDENT RESEARCH" /><h2 id="research-heading"><RippleWords text="Built on evidence" suffix={<span className="orange">.</span>} /></h2></div>
              <p>Testing the assumptions behind <br />Spark performance tuning.</p>
            </Reveal>
            <Reveal>
              <article className="research-feature">
                <div className="research-board" onMouseLeave={() => setActiveResearchNote(null)} aria-label="Illustrated research evidence board">
                  <div className={`research-note research-note-skew${activeResearchNote === "skew" ? " is-open" : ""}`} role="button" tabIndex={0} aria-expanded={activeResearchNote === "skew"} onPointerMove={(event) => enterResearchNote("skew", event.pointerType)} onClick={() => toggleResearchNote("skew")} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleResearchNote("skew"); } else if (event.key === "Escape") setActiveResearchNote(null); }}>
                    <span>FIELD NOTE / 01</span>
                    <strong>ONE HOT KEY.<br />TOO MUCH WORK.</strong>
                    <div className="research-skew-bars" aria-hidden="true"><i /><i /><i /><i /></div>
                    <p>Skewed partitions can dominate a join.</p>
                  </div>
                  <div className={`research-note research-note-aqe${activeResearchNote === "aqe" ? " is-open" : ""}`} role="button" tabIndex={0} aria-expanded={activeResearchNote === "aqe"} onPointerMove={(event) => enterResearchNote("aqe", event.pointerType)} onClick={() => toggleResearchNote("aqe")} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleResearchNote("aqe"); } else if (event.key === "Escape") setActiveResearchNote(null); }}>
                    <span>FIELD NOTE / 02</span>
                    <strong>CAN AQE SPLIT IT?</strong>
                    <div className="research-split-diagram" aria-hidden="true"><b />→<b /><b /><b /></div>
                    <p>Advisory partition size mattered in the measured probes.</p>
                  </div>
                  <div className={`research-note research-note-salt${activeResearchNote === "salt" ? " is-open" : ""}`} role="button" tabIndex={0} aria-expanded={activeResearchNote === "salt"} onPointerMove={(event) => enterResearchNote("salt", event.pointerType)} onClick={() => toggleResearchNote("salt")} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleResearchNote("salt"); } else if (event.key === "Escape") setActiveResearchNote(null); }}>
                    <span>FIELD NOTE / 03</span>
                    <strong>SPREAD THE KEY</strong>
                    <div className="research-salt-diagram" aria-hidden="true">HOT KEY <em>→</em> #0 · #1 · #2 · #3</div>
                    <p>Balance reduced skew against replicated rows.</p>
                  </div>
                  <div className={`research-note research-note-trigger${activeResearchNote === "trigger" ? " is-open" : ""}`} role="button" tabIndex={0} aria-expanded={activeResearchNote === "trigger"} onPointerMove={(event) => enterResearchNote("trigger", event.pointerType)} onClick={() => toggleResearchNote("trigger")} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleResearchNote("trigger"); } else if (event.key === "Escape") setActiveResearchNote(null); }}>
                    <span>CONFIGURATION / TRIGGER</span><strong>101:1 SKEW<br />RULE DID NOT FIRE</strong>
                    <div className="research-pencil-line" aria-hidden="true">hot partition &lt; advisory size → no split</div>
                    <p>The final adaptive plan showed partition coalescing. Lowering the advisory size engaged the skew rule.</p>
                  </div>
                  <div className={`research-note research-note-replication${activeResearchNote === "replication" ? " is-open" : ""}`} role="button" tabIndex={0} aria-expanded={activeResearchNote === "replication"} onPointerMove={(event) => enterResearchNote("replication", event.pointerType)} onClick={() => toggleResearchNote("replication")} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleResearchNote("replication"); } else if (event.key === "Escape") setActiveResearchNote(null); }}>
                    <span>SHUFFLE RECORDS / REPLICATION</span><strong>11 vs 20,000</strong>
                    <div className="research-mini-table"><span>Selective salting</span><b>11 / salt</b><span>Uniform salting</span><b>20,000</b></div>
                    <p>The measured row-count ratio was 1,818. Runtime cost remained unresolved.</p>
                  </div>
                  <div className={`research-note research-note-method${activeResearchNote === "method" ? " is-open" : ""}`} role="button" tabIndex={0} aria-expanded={activeResearchNote === "method"} onPointerMove={(event) => enterResearchNote("method", event.pointerType)} onClick={() => toggleResearchNote("method")} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleResearchNote("method"); } else if (event.key === "Escape") setActiveResearchNote(null); }}>
                    <span>BENCHMARK / SKEWBENCH</span><strong>CONTROL THE NOISE</strong>
                    <div className="research-pencil-line" aria-hidden="true">baseline ≈ selective salt k=1</div>
                    <p>Fixed-seed cell order and warmup address the cold-JVM effect. Small speedups are judged against the control floor.</p>
                  </div>
                  <div className={`research-note research-note-model${activeResearchNote === "model" ? " is-open" : ""}`} role="button" tabIndex={0} aria-expanded={activeResearchNote === "model"} onPointerMove={(event) => enterResearchNote("model", event.pointerType)} onClick={() => toggleResearchNote("model")} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleResearchNote("model"); } else if (event.key === "Escape") setActiveResearchNote(null); }}>
                    <span>COST MODEL / THEORY</span><strong>T(k) = aH/k + bP(k−1) + c</strong>
                    <div className="research-pencil-line" aria-hidden="true">less skew ↔ more replication</div>
                    <p>The predicted optimum is theoretical. This single-node study did not validate its runtime estimate.</p>
                  </div>
                  <div className={`research-figure research-paper${activeResearchNote ? " is-shifted" : ""}`}>
                    <span className="research-kicker">SKEWBENCH / {data.research.year}</span>
                    <h3>THE SKEW QUESTION</h3>
                    <a href={asset(data.research.document)} target="_blank" rel="noreferrer" aria-label="Read AQE vs Salting research paper"><img src={asset(data.research.image)} alt={data.research.imageAlt} width="1536" height="1024" loading="eager" decoding="async" /></a>
                    <p>A conceptual illustration of adaptive splitting and selective salting. Read the paper for measured results and limitations.</p>
                  </div>
                </div>
                <div className="research-copy">
                  <span className="showcase-category">RESEARCH PAPER / {data.research.pages}</span>
                  <h3>{data.research.title}</h3>
                  <p className="research-subtitle">{data.research.subtitle}</p>
                  <p>{data.research.description}</p>
                  <p>{data.research.finding}</p>
                  <p className="research-limit">{data.research.limitation}</p>
                  <div className="tags">{data.research.stack.map((item) => <span key={item}>{item}</span>)}</div>
                  <div className="showcase-links">
                    <a className="showcase-primary" href={asset(data.research.document)} target="_blank" rel="noreferrer"><FileText size={17} /> Read paper <span>PDF</span></a>
                    <a href={data.research.github} target="_blank" rel="noreferrer"><Github size={16} /> Research code <ArrowUpRight size={14} /></a>
                    <a href={asset(data.research.presentation)} download><Download size={16} /> Presentation <span>PPTX</span></a>
                  </div>
                </div>
              </article>
            </Reveal>
          </div>
        </section>
        <section id="freelance" className="projects freelance-section integrated-freelance">
          <SectionWatermarkCards section="freelance" tone="light" />
          <FreelanceMonitorStage
            reduced={reduced}
            header={
              <div className="integrated-freelance-heading section-heading">
                <div>
                  <VaultSticker text="INDEPENDENT WORK" />
                  <h2>
                    <RippleWords text="Built end to end" suffix={<span className="orange">.</span>} />
                  </h2>
                </div>
                <p>
                  One brand. Every layer.{" "}
                  <br />
                  From idea to a live storefront.
                </p>
              </div>
            }
          />
          <div className="integrated-freelance-studio-band">
            <div className="studio-bookcase-shell">
              <div className="bookcase-interior">
                <div className="bookcase-row-unified">
                  <div className="shelf-story-split">
                    <article className="shelf-story-bay">
                      <div className="project-meta">
                        <span>SOLO FULL-STACK BUILD · MAY–JUN 2026</span>
                      </div>
                      <MorivedaTypewriter reduced={reduced} />
                      <p>
                        A pan-India D2C commerce platform, built freelance for a
                        friend&apos;s wellness brand. I owned research, design, code,
                        integrations, infrastructure, and launch.
                      </p>
                      <div className="project-actions">
                        <button
                          className="button case-study-button"
                          onClick={() => setCaseOpen(true)}
                        >
                          Behind the build <ArrowUpRight size={17} />
                        </button>
                        <a
                          className="text-link"
                          href={moriveda.link}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Visit moriveda.in <ArrowUpRight size={17} />
                        </a>
                      </div>
                    </article>

                    <div className="shelf-tech-bay shelf-tech-inline">
                      <span className="shelf-label">ARCHITECTURE &amp; STACK</span>
                      <div className="tags">
                        {moriveda.stack.map((t) => (
                          <span key={t}>{t}</span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="bookcase-v-divider" aria-hidden="true" />

                  <div className="shelf-metrics-col">
                    <div className="shelf-metric-cell">
                      <strong>
                        <Counter value="21" /> days
                      </strong>
                      <span>Concept to public launch</span>
                    </div>
                    <div className="bookcase-plank" aria-hidden="true" />
                    <div className="shelf-metric-cell">
                      <strong>17 Jun 2026</strong>
                      <span>First paid order · launch day</span>
                    </div>
                    <div className="bookcase-plank" aria-hidden="true" />
                    <div className="shelf-metric-cell">
                      <strong>100% solo</strong>
                      <span>Engineer, designer &amp; integrator</span>
                    </div>
                  </div>
                </div>

                <div className="bookcase-plank" aria-hidden="true" />
              </div>
            </div>
          </div>
        </section>
        <LiquidSectionWave edge="top" seed={5.2} />
        <section id="contact" className="contact blue-section">
          <SectionWatermarkCards section="contact" tone="blue" />
          <div className="section-wrap">
            <Reveal>
              <VaultSticker text="HAVE SOMETHING IN MIND?" light />
              <h2>
                <RippleWords text="Let's work" />
                <br />
                <RippleWord className="heading-accent">together<span className="orange">!</span></RippleWord>
              </h2>
            </Reveal>
            <Reveal className="contact-lower">
              <div>
                <p>Good things start with a conversation.</p>
                <a className="email-link" href={email}>
                  {profile.social.email} <ArrowUpRight size={22} />
                </a>
                <button className="copy-email" onClick={copyEmail}>
                  {copied ? <Check size={14} /> : <Copy size={14} />}{" "}
                  {copied ? "Email copied" : "Copy email"}
                </button>

                <span className="sr-only" role="status">
                  {copied ? "Email address copied to clipboard" : ""}
                </span>
              </div>
              <div className="social-links">
                <a
                  href={profile.social.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                >
                  <Linkedin />
                </a>
                <a
                  href={profile.social.github}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub"
                >
                  <Github />
                </a>
                <a href={email} aria-label="Email">
                  <Mail />
                </a>
              </div>
            </Reveal>
            <div className="availability">
              <span className="status-dot" />
              {profile.availability} <span>·</span> Mumbai, India
            </div>
          </div>
          <div className="footer-ring" aria-hidden="true">
            <div className="footer-ring-plane">
              <svg className="footer-ring-wheel" viewBox="0 0 640 640">
                {LOGO_ANGLES.map((angle) => (
                  <g
                    key={angle}
                    className="footer-ring-logo"
                    transform={`rotate(${angle} 320 320) translate(320)`}
                  >
                    <rect className="footer-ring-hit" x="-62" y="20" width="124" height="118" />
                    <g transform="translate(-59 21) scale(0.0694117647)">
                      <g transform="translate(0 1110) scale(1 -1)">
                        <g className="footer-ring-a">
                          <path
                            className="footer-ring-initial"
                            d="M212 -12Q151.125 -12 112.4375 7.5Q73.75 27 55.625 60.5Q37.5 94 37.5 135Q37.5 177 59.02888808139535 211.4358108108108Q80.5577761627907 245.8716216216216 128.11010174418607 266.43581081081084Q175.6624273255814 287 253.35719476744185 287H371.5Q371.5 316 364.4634146341464 334.4375Q357.4268292682927 352.875 340.532012195122 361.9375Q323.6371951219512 371 294.5 371Q263.5 371 241.5 359.0Q219.5 347 214.5 321H51.5Q56.5703125 376.1006097560976 87.53515625 418.0503048780488Q118.5 460 172.0 484.0Q225.5 508 295.5 508Q367.6286231884058 508 423.5244565217391 485.5Q479.42028985507244 463 510.96014492753625 418.0Q542.5 373 542.5 305V0H401.5L381.375 70.5H378.875Q364.8414634146341 49.896551724137936 347.29573170731703 34.51077586206897Q329.75 19.125 309.0 8.75Q288.25 -1.625 263.8588235294118 -6.8125Q239.46764705882353 -12 212 -12ZM270.4096715328467 116Q290.5 116 305.5 121.5Q320.5 127 331.5 136.98874999999998Q342.5 146.9775 350.0 161.0075Q357.5 175.0375 362.5 192H274.5Q256.5 192 244.0 187.0Q231.5 182 225.0 173.0Q218.5 164 218.5 152Q218.5 139 225.53284671532847 131.0Q232.56569343065695 123 244.4425182481752 119.5Q256.31934306569343 116 270.4096715328467 116Z"
                          />
                        </g>
                        <g className="footer-ring-m">
                          <path
                            className="footer-ring-accent"
                            transform="translate(467.35 0)"
                            d="M48.25 0V496H197.25L211.625 419.875H214.125Q236.25 462.625 276.1875 485.3125Q316.125 508 372.625 508Q408.8560606060606 508 439.3655303030303 499.0Q469.875 490 494.125 470.125Q518.375 450.25 535 418H537.5Q566.25 459.17578125 609.0625 483.587890625Q651.875 508 713.75 508Q776.875 508 819.875 479.5Q862.875 451 885.0625 397.9186320754717Q907.25 344.8372641509434 907.25 270V0H737.25V255Q737.25 306.01063829787233 718.3364130434783 335.50531914893617Q699.4228260869565 365 655.25 365Q626.3538461538461 365 605.7514423076923 351.49330357142856Q585.1490384615385 337.9866071428571 574.1995192307693 313.49330357142856Q563.25 289 563.25 255V0H393.25V255Q393.25 306.01063829787233 374.32802013422815 335.50531914893617Q355.40604026845637 365 308.16191275167785 365Q281.25 365 261.25 351.5Q241.25 338 230.25 313.5Q219.25 289 219.25 255V0Z"
                          />
                          <path
                            className="footer-ring-accent"
                            transform="translate(1299.71 0)"
                            d="M138.875 -5Q92.875 -5 64.875 22.0Q36.875 49 36.875 87Q36.875 127 64.875 154.0Q92.875 181 138.875 181Q183.875 181 211.875 154.0Q239.875 127 239.875 87Q239.875 49 211.875 22.0Q183.875 -5 138.875 -5Z"
                          />
                        </g>
                      </g>
                    </g>
                  </g>
                ))}
              </svg>
            </div>
          </div>
        </section>
      </main>
        </div>
        {/* Content Desktop Space — macOS 3-finger pull-back, horizontal desktop glide, then zoom forward */}
        {contentMounted && (
          <div
            key="content-space"
            className={`spaces-pane spaces-content ${transitionPhase !== "idle" ? "is-sliding" : ""} ${transitionPhase === "to-content" ? "anim-enter-from-right" : transitionPhase === "to-home" ? "anim-exit-right" : ""}`}
            style={
              transitionPhase === "to-home"
                ? ({
                    position: "fixed",
                    top: -contentScrollRef.current,
                    left: 0,
                    width: "100vw",
                    zIndex: 6,
                    pointerEvents: "none",
                    transformOrigin: `50% calc(${contentScrollRef.current}px + 50vh)`,
                    "--clip-top": `${contentScrollRef.current}px`,
                  } as CSSProperties)
                : transitionPhase === "to-content"
                  ? { transformOrigin: "50% 50vh" }
                  : undefined
            }
          >
            <Suspense fallback={null}>
              <LinkedInPostsPage
                onBackToPortfolio={(sectionId) => navigatePage("home", sectionId)}
                onReaderOpenChange={setReaderOpen}
              />
            </Suspense>
          </div>
        )}
      </div>
      {videoProject && (
        <Suspense fallback={null}>
          <ProjectVideoDialog key={videoProject.id} returnFocusTo={videoTrigger.current} project={videoProject} details={activeVideo.explore && videoProject.id !== "intro" ? skillProjects.find((project) => project.id === videoProject.id) : undefined} autoPlay={!activeVideo.explore} eyebrow={videoProject.id === "intro" ? "70-SECOND INTRO" : undefined} kind={videoProject.id === "intro" ? "Narrated profile video" : undefined} index={skillProjects.findIndex((project) => project.id === videoProject.id)} request={activeVideo.request} onClose={() => setActiveVideo((previous) => ({ id: "", request: previous.request, explore: false }))} />
        </Suspense>
      )}
      <dialog
        ref={dialog}
        className="case-dialog"
        aria-labelledby="case-title"
        onCancel={(e) => {
          e.preventDefault();
          setCaseOpen(false);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setCaseOpen(false);
        }}
      >
        <AnimatePresence onExitComplete={() => dialog.current?.close()}>
          {caseOpen && (
            <motion.div
              className="case-panel"
              initial={{
                opacity: 0,
                y: reduced ? 0 : 70,
                scale: reduced ? 1 : 0.96,
              }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: reduced ? 0 : 40 }}
              transition={{ duration: 0.35 }}
            >
              <button
                className="case-close"
                autoFocus
                onClick={() => setCaseOpen(false)}
                aria-label="Close Moriveda case study"
              >
                <X size={22} />
              </button>
              <img
                src={asset("assets/moriveda-live-1.webp")}
                alt="Moriveda live storefront artwork"
              />
              <div className="case-body">
                <Scramble className="label-sticker" text="FREELANCE · MAY–JUN 2026" />
                <h2 id="case-title">Moriveda</h2>
                <p>{moriveda.description}</p>
                <h3>What I built</h3>
                <ul>
                  <li>
                    Dual payment rails: Razorpay prepaid and Cash on Delivery,
                    webhook verification, and distinct failure handling.
                  </li>
                  <li>Phone OTP and Google OAuth 2.0 authentication.</li>
                  <li>
                    Automated courier dispatch, AWB generation, label printing,
                    and shipment cancellation through iThink Logistics.
                  </li>
                  <li>
                    Custom admin dashboard for orders, customers, coupons, and
                    fulfilment.
                  </li>
                  <li>
                    Coupon engine, transactional SMTP, newsletter, sitemap, and
                    robots configuration.
                  </li>
                  <li>
                    Seven-table normalized MySQL schema, foreign-key integrity,
                    product variants, and line-item order models.
                  </li>
                  <li>
                    Hostinger infrastructure, GoDaddy DNS, and .htaccess
                    protection for schema and logs.
                  </li>
                </ul>
                <h3>Delivered in 21 days</h3>
                <p>
                  Eight frontend pages, four external integrations, and the
                  first paid order on launch day: 17 June 2026. Sole engineer,
                  designer, and integrator.
                </p>
                <a
                  className="button case-study-button"
                  href={moriveda.link}
                  target="_blank"
                  rel="noreferrer"
                >
                  Visit the live store <ArrowUpRight size={17} />
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </dialog>
    </>
  );
}
export default function App() {
  const [isDraft, setIsDraft] = useState(() => parseRoute().page === "draft");
  useEffect(() => {
    const sync = () => {
      const parsed = parseRoute();
      if (parsed.page === "draft" && parsed.needsCanonicalReplace) {
        window.history.replaceState(null, "", parsed.canonicalPath);
      }
      setIsDraft(parsed.page === "draft");
    };
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  if (isDraft) {
    return (
      <MotionSystem>
        <FreelanceSavviaDraft
          onBackToPortfolio={() => {
            window.history.pushState(null, "", buildRouteUrl(null));
            setIsDraft(false);
            window.scrollTo({ top: 0, behavior: "instant" });
          }}
        />
      </MotionSystem>
    );
  }
  return (
    <MotionSystem>
      <Portfolio />
    </MotionSystem>
  );
}
