import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowLeft, ArrowUpRight, Check, Copy, Github, Linkedin, Mail, X } from "lucide-react";
import data from "../data/portfolio.json";
import PortfolioCursor from "./PortfolioCursor";
import HeadingRipples, { RippleWord, RippleWords } from "./HeadingRipples";
import DeltaNavbar from "./DeltaNavbar";
import LiquidSectionWave from "./LiquidSectionWave";
import { SectionWatermarkCards, VaultSticker } from "./VaultSectionBadge";
import { Counter, Reveal, Scramble, useMotionPreference } from "./MotionSystem";
import { completePrewarmTask } from "./PrewarmManager";
import FreelanceMonitorStage, { type MonitorStageTelemetry } from "./FreelanceMonitorStage";
import "./FreelanceSavviaDraft.css";

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;
const profile = data.profile;
const email = `mailto:${profile.social.email}`;
const moriveda = data.projects.find((project) => project.id === "moriveda")!;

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

/** Changes with every step of the scroll, so it keeps its state to itself: the page stays as it is. */
function StageTelemetry({ report }: { report: MutableRefObject<(telemetry: MonitorStageTelemetry) => void> }) {
  const [telemetry, setTelemetry] = useState<MonitorStageTelemetry>({
    phase: "Screen Full",
    scale: "2.45×",
    progress: 0,
    direction: "down",
  });
  useLayoutEffect(() => {
    report.current = setTelemetry;
  }, [report]);
  return (
    <>
      <div className="draft-dock-top">
        <span className="draft-dock-dot" />
        <strong>{telemetry.phase}</strong>
        <span className="draft-dock-scale">{telemetry.scale}</span>
      </div>
      <div className="draft-dock-bar">
        <i style={{ width: `${telemetry.progress.toFixed(1)}%` }} />
      </div>
    </>
  );
}

export default function FreelanceSavviaDraft({
  onBackToPortfolio,
}: {
  onBackToPortfolio?: () => void;
}) {
  const { reduced } = useMotionPreference();
  const stageRef = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [caseOpen, setCaseOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeNav, setActiveNav] = useState("freelance");
  const report = useRef<(telemetry: MonitorStageTelemetry) => void>(() => {});

  // Immediately clear MotionSystem prewarm curtain on the draft route
  useEffect(() => {
    completePrewarmTask("desk");
    completePrewarmTask("monitor");
    completePrewarmTask("city");
  }, []);

  // Track whether navbar is over #contact (blue) or #freelance/#research (light)
  useEffect(() => {
    const onScroll = () => {
      const contact = document.getElementById("contact");
      const research = document.getElementById("research");
      const probe = window.innerHeight * 0.35;
      if (contact && contact.getBoundingClientRect().top <= probe) {
        setActiveNav("contact");
      } else if (research && research.getBoundingClientRect().bottom > probe) {
        setActiveNav("research");
      } else {
        setActiveNav("freelance");
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

  const jumpStage = (mode: "screen" | "desk" | "copy") => {
    const stage = stageRef.current;
    if (!stage) return;
    const top = stage.getBoundingClientRect().top + window.scrollY;
    const travel = Math.max(1, stage.offsetHeight - window.innerHeight);
    let y = top;
    if (mode === "desk") y = top + travel * 0.88;
    else if (mode === "copy") y = top + stage.offsetHeight - 60;
    window.scrollTo({ top: y, behavior: "smooth" });
  };

  return (
    <>
      <PortfolioCursor />
      <HeadingRipples />
      <DeltaNavbar
        active={activeNav}
        email={email}
        onBlue={activeNav === "contact"}
        currentPage="home"
        onNavigatePage={(page, sectionId) => {
          if (page === "home" && sectionId && document.getElementById(sectionId)) {
            document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
            return;
          }
          onBackToPortfolio?.();
        }}
      />

      <main className="integrated-draft-main">
        {/* Exact bottom seam of the preceding #research writing-pad section for authentic scroll entry */}
        <section id="research" className="research-section draft-research-seam" aria-label="Preceding research section preview">
          <div className="section-wrap">
            <div className="draft-seam-card">
              <span className="showcase-category">PORTFOLIO INTEGRATION PREVIEW · #FREELANCE</span>
              <h3>Exact Freelance Section Integration</h3>
              <p>
                Everything below mirrors your live portfolio — Delta navbar, light/dark theme
                toggle, writing-pad seam, <strong>Built end to end.</strong> header, Moriveda
                typewriter, copy, stack tags, metrics, and case study modal — with only the 3D
                monitor spin replaced by the Savvia screen-to-desk scroll choreography.
              </p>
              <a
                className="text-link"
                href={`${import.meta.env.BASE_URL}freelance`}
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById("freelance")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Scroll into Freelance section <ArrowDown size={16} />
              </a>
            </div>
          </div>
        </section>

        {/* EXACT LIVE #freelance SECTION WITH NEW SAVVIA MONITOR STAGE INTEGRATED */}
        <section id="freelance" className="projects freelance-section integrated-freelance">
          <SectionWatermarkCards section="freelance" tone="light" />

          {/* NEW: Savvia-style monitor zoom-out / desk reveal stage with pinned heading */}
          <FreelanceMonitorStage
            reduced={reduced}
            stageRef={stageRef}
            onTelemetry={(telemetry) => report.current(telemetry)}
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

          {/* Unified Zero-Gap Architectural Bookcase directly beneath the desk apron */}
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

        {/* Exact LiquidSectionWave + #contact section below #freelance so full scroll exit & return can be tested */}
        <LiquidSectionWave edge="top" seed={5.2} />
        <section id="contact" className="contact blue-section">
          <SectionWatermarkCards section="contact" tone="blue" />
          <div className="section-wrap">
            <Reveal>
              <VaultSticker text="HAVE SOMETHING IN MIND?" light />
              <h2>
                <RippleWords text="Let's work" />
                <br />
                <RippleWord className="heading-accent">
                  together<span className="orange">!</span>
                </RippleWord>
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
              </div>
              <div className="social-links">
                <a href={profile.social.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
                  <Linkedin />
                </a>
                <a href={profile.social.github} target="_blank" rel="noreferrer" aria-label="GitHub">
                  <Github />
                </a>
                <a href={email} aria-label="Email">
                  <Mail />
                </a>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Exact Moriveda Case Study Modal from src/App.tsx */}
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

      {/* Unobtrusive floating draft switcher & live stage telemetry */}
      <aside className="draft-floating-dock" aria-label="Freelance integration draft controls">
        <StageTelemetry report={report} />
        <div className="draft-dock-actions">
          <button type="button" onClick={() => jumpStage("screen")}>Screen</button>
          <button type="button" onClick={() => jumpStage("desk")}>Desk</button>
          <button type="button" onClick={() => jumpStage("copy")}>Copy</button>
          {onBackToPortfolio && (
            <button type="button" className="draft-dock-back" onClick={onBackToPortfolio}>
              <ArrowLeft size={11} /> Live
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
