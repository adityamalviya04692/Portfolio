import { memo, useEffect, useRef, useState, type RefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import data from "../data/portfolio.json";
import skillIcons from "../data/skillIcons.json";
import { RippleWords } from "./HeadingRipples";
import { useIntroState, useMotionPreference } from "./MotionSystem";
import { VaultSticker } from "./VaultSectionBadge";
import { completePrewarmTask, updatePrewarmTask } from "./PrewarmManager";
import { onBeat } from "./beat";
import type { City } from "./skills-city/city";

const assetUrl = (p: string) => `${import.meta.env.BASE_URL}${p}`;
const iconMap: Record<string, string> = skillIcons;

const SHORT_LABELS: Record<string, string> = {
  "Azure Portal": "Azure",
  "Azure Databricks": "Databricks",
  "Azure Data Factory (ADF)": "ADF",
  "ADLS Gen2": "ADLS Gen2",
  "Apache Kafka": "Kafka",
  "Azure Event Hubs": "Event Hubs",
  "Delta Lake": "Delta",
  "Unity Catalog": "Unity",
  "Databricks Jobs & Pipelines": "DBX Jobs",
  "Auto Loader": "Auto Loader",
  "Azure Key Vault": "Key Vault",
  "Azure DevOps": "DevOps",
  "Azure Blob Storage": "Blob",
  "Apache Spark": "Spark",
  "Spark Structured Streaming": "Streaming",
  "Spark Performance Tuning": "Tuning",
  "Medallion Architecture": "Medallion",
  "SCD Type 2": "SCD-2",
  "Apache Airflow": "Airflow",
  "Delta Live Tables": "DLT",
  "Data Governance": "Governance",
  "Data Quality Frameworks": "Quality",
  "Data Lineage": "Lineage",
  "Scrum Master": "Scrum",
  "Code Reviews": "Reviews",
  "SQL / T-SQL": "SQL",
  "Data Warehousing": "Warehouse",
  "Dimensional Data Modeling": "Modeling",
  "MS SQL Server": "SQL Server",
  "PostgreSQL": "Postgres",
  "Redis Cache": "Redis",
  "Azure API Management": "APIM",
  "Azure Synapse Analytics": "Synapse",
  "Google Cloud Platform (GCP)": "GCP",
  "Databricks on Google Cloud": "DBX GCP",
  "Google Cloud Functions": "Functions",
  "Vector Databases": "Vector DB",
  "Google Gemini": "Gemini",
  "Google Antigravity": "Antigravity",
  "GitHub Copilot": "Copilot",
  "Microsoft Copilot": "M365 AI",
};
const shortLabel = (name: string) => SHORT_LABELS[name] || name;

const SKILL_ROTATION = [
  { name: "Azure Databricks", file: "azure-databricks.svg" },
  { name: "Apache Spark / PySpark", file: "apache-spark.svg" },
  { name: "Delta Lake", file: "delta-lake.svg" },
  { name: "Unity Catalog", file: "unity-catalog.svg" },
  { name: "Azure Data Factory", file: "azure-data-factory-adf.svg" },
  { name: "Apache Kafka", file: "apache-kafka.svg" },
  { name: "Azure Event Hubs", file: "azure-event-hubs.svg" },
  { name: "ADLS Gen2", file: "adls-gen2.svg" },
  { name: "Python", file: "python.svg" },
  { name: "SQL / T-SQL", file: "sql-t-sql.svg" },
  { name: "FastAPI", file: "fastapi.svg" },
  { name: "Docker", file: "docker.svg" },
  { name: "Redis Cache", file: "redis-cache.svg" },
  { name: "Power BI", file: "power-bi.svg" },
  { name: "Apache Airflow", file: "apache-airflow.svg" },
  { name: "Azure DevOps", file: "azure-devops.svg" },
  { name: "Google Cloud Platform", file: "google-cloud-platform-gcp.svg" },
  { name: "Google Gemini", file: "google-gemini.svg" },
];

// 3 sleek curved orbital rows — frameless monochrome white -> vibrant full-color on hover
const ARC_ROWS = [
  {
    baseSpeed: 0.000017,
    yOffset: 30,
    curve: 84,
    items: [
      { label: "Databricks", icon: "azure-databricks.svg" },
      { label: "PySpark", icon: "apache-spark.svg" },
      { label: "Delta Lake", icon: "delta-lake.svg" },
      { label: "Unity Catalog", icon: "unity-catalog.svg" },
      { label: "Data Factory", icon: "azure-data-factory-adf.svg" },
      { label: "Kafka", icon: "apache-kafka.svg" },
      { label: "Event Hubs", icon: "azure-event-hubs.svg" },
      { label: "ADLS Gen2", icon: "adls-gen2.svg" },
      { label: "Azure", icon: "azure-portal.svg" },
      { label: "Synapse", icon: "azure-synapse-analytics.svg" },
      { label: "Key Vault", icon: "azure-key-vault.svg" },
      { label: "Blob Storage", icon: "azure-blob-storage.svg" },
    ],
  },
  {
    baseSpeed: -0.000015,
    yOffset: 108,
    curve: 84,
    items: [
      { label: "Python", icon: "python.svg" },
      { label: "SQL", icon: "sql-t-sql.svg" },
      { label: "Airflow", icon: "apache-airflow.svg" },
      { label: "FastAPI", icon: "fastapi.svg" },
      { label: "Docker", icon: "docker.svg" },
      { label: "Redis", icon: "redis-cache.svg" },
      { label: "PostgreSQL", icon: "postgresql.svg" },
      { label: "MySQL", icon: "mysql.svg" },
      { label: "SQL Server", icon: "ms-sql-server.svg" },
      { label: "Power BI", icon: "power-bi.svg" },
      { label: "APIM", icon: "azure-api-management.svg" },
      { label: "Medallion", icon: "medallion-architecture.svg" },
    ],
  },
  {
    baseSpeed: 0.000014,
    yOffset: 186,
    curve: 84,
    items: [
      { label: "GCP", icon: "google-cloud-platform-gcp.svg" },
      { label: "Gemini", icon: "google-gemini.svg" },
      { label: "Claude", icon: "claude.svg" },
      { label: "ChatGPT", icon: "chatgpt.svg" },
      { label: "Copilot", icon: "github-copilot.svg" },
      { label: "M365 Copilot", icon: "microsoft-copilot.svg" },
      { label: "Azure DevOps", icon: "azure-devops.svg" },
      { label: "Pytest", icon: "pytest.svg" },
      { label: "SonarQube", icon: "sonarqube.svg" },
      { label: "Git", icon: "git.svg" },
      { label: "VS Code", icon: "vs-code.svg" },
      { label: "Governance", icon: "data-governance.svg" },
    ],
  },
];



/* ==============================================================
   VERTICAL INVISIBLE STRING TIED TO TOP-CENTER OF DESKTOP
   Icons hang & flow vertically down the middle like beads on an
   invisible thread with pendulum sway + directional pull physics.
   ============================================================== */
function VerticalBeadString({
  items,
  direction,
  reduced,
}: {
  items: string[];
  direction: number;
  reduced: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const beadRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    if (reduced) return;
    let rafId = 0;
    let phase = 0;
    let last = performance.now();
    let H = window.innerHeight;
    let resting = false; // out of sight
    const size = new ResizeObserver(([entry]) => { H = entry.contentRect.height || window.innerHeight; });
    const sight = new IntersectionObserver(([entry]) => {
      resting = !entry.isIntersecting;
      cancelAnimationFrame(rafId);
      if (!resting) rafId = requestAnimationFrame(tick);
    });
    if (stageRef.current) { size.observe(stageRef.current); sight.observe(stageRef.current); }

    const tick = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      const el = stageRef.current;
      if (el && !resting) {
        const count = items.length;
        const spacing = 74; // sleek vertical spacing for frameless logo lockups
        const totalSpan = Math.max(H + 140, count * spacing);
        // Gentle vertical flow along the invisible string tied to top-center
        phase = (phase + dt * 0.038) % totalSpan;

        for (let i = 0; i < count; i++) {
          const node = beadRefs.current[i];
          if (!node) continue;
          const y = ((i * spacing + phase) % totalSpan) - 70;
          const depthRatio = Math.max(0, Math.min(1, y / H));
          // Real pendulum sway: pinned tightly at top (depthRatio≈0), sways gently lower down
          const swayX = Math.sin(now * 0.0017 + i * 0.55) * (5 + depthRatio * 14);
          const tilt = Math.cos(now * 0.0017 + i * 0.55) * (1.2 + depthRatio * 2.8);
          node.style.transform = `translate3d(${swayX.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, 0) rotate(${tilt.toFixed(2)}deg)`;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      size.disconnect();
      sight.disconnect();
    };
  }, [items, reduced]);

  const enterY = direction >= 0 ? -260 : 260;
  const vstringVariants = {
    enter: (dir: number) => ({
      opacity: 0,
      y: dir >= 0 ? -280 : 280,
      scale: 0.96,
    }),
    center: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { type: "spring" as const, stiffness: 180, damping: 19, mass: 0.95 },
    },
    exit: (dir: number) => ({
      opacity: 0,
      y: dir >= 0 ? 280 : -320,
      scale: 0.94,
      transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
    }),
  };

  return (
    <motion.div
      ref={stageRef}
      className="skills-vstring-stage"
      custom={direction}
      variants={vstringVariants}
      initial={reduced ? false : "enter"}
      animate="center"
      exit="exit"
    >
      {items.map((name, i) => {
        const iconFile = iconMap[name];
        return (
          <div
            key={name}
            ref={(el) => {
              beadRefs.current[i] = el;
            }}
            className="skills-vstring-bead"
            title={name}
          >
            <motion.div
              className="skills-vstring-inner"
              initial={reduced ? false : { scale: 0.78, y: enterY * 0.2 }}
              animate={{
                scale: 1,
                y: 0,
                transition: {
                  type: "spring",
                  stiffness: 240,
                  damping: 17,
                  delay: Math.min(i, 10) * 0.024,
                },
              }}
            >
              <span className="skills-arc-badge">
                {iconFile ? (
                  <img src={assetUrl(`assets/skills/${iconFile}`)} alt="" />
                ) : (
                  <span style={{ color: "#f4f0e6", fontWeight: 800, fontSize: 15 }}>
                    {shortLabel(name).slice(0, 2).toUpperCase()}
                  </span>
                )}
              </span>
              <span>{shortLabel(name)}</span>
            </motion.div>
          </div>
        );
      })}
    </motion.div>
  );
}

/** The headline with its changing skill. It keeps the change to itself: the whole section need not be gone through for it. */
function OrbitHead({ compact, reduced, category, seen, onReset }: {
  compact: boolean;
  reduced: boolean;
  category?: string;
  seen: RefObject<boolean>;
  onReset: () => void;
}) {
  const [skillIdx, setSkillIdx] = useState(0);
  const [slotState, setSlotState] = useState<"" | "is-leaving" | "is-entering">("");
  useEffect(() => {
    if (reduced) return;
    let swapTimer = 0;
    const timer = window.setInterval(() => {
      if (!seen.current || document.hidden) return;
      setSlotState("is-leaving");
      swapTimer = window.setTimeout(() => {
        setSkillIdx((p) => (p + 1) % SKILL_ROTATION.length);
        setSlotState("is-entering");
        requestAnimationFrame(() => requestAnimationFrame(() => setSlotState("")));
      }, 200);
    }, 1400);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(swapTimer);
    };
  }, [reduced, seen]);
  const activeSkill = SKILL_ROTATION[reduced ? 0 : skillIdx];
  const Headline = compact ? "h2" : "p";
  return (
    <>
      {compact && <VaultSticker text="SKILLS & CAPABILITIES" />}
      <Headline
        id={compact ? "skills-heading" : undefined}
        className="skills-orbit-headline"
      >
        I use{" "}
        <span className={`skills-orbit-slot ${slotState}`} role="img" aria-label={activeSkill.name}>
          <img src={assetUrl(`assets/skills/${activeSkill.file}`)} alt="" />
        </span>{" "}
        to turn<br />
        raw data into <em>answers</em><span className="orange-dot">.</span>
      </Headline>
      <div className="skills-orbit-meta-row">
        <motion.span layout className="skills-orbit-pill">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={category ?? activeSkill.name}
              className="skills-orbit-pill-text"
              initial={reduced ? false : { opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={reduced ? undefined : { opacity: 0, y: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {category ?? activeSkill.name}
            </motion.span>
          </AnimatePresence>
        </motion.span>
        {category && (
          <button
            type="button"
            className="skills-reset-orbit-btn"
            onClick={onReset}
          >
            ← All skills
          </button>
        )}
      </div>
    </>
  );
}

const MOBILE_SKILLS_MEDIA = "(max-width: 960px), (hover: none) and (pointer: coarse) and (max-width: 1024px)";

const SkillsShowcase = memo(function SkillsShowcase({ sectionRef }: { sectionRef: RefObject<HTMLElement> }) {
  const { reduced } = useMotionPreference();
  const { introPhase } = useIntroState();
  const introPhaseRef = useRef(introPhase);
  introPhaseRef.current = introPhase;
  const otherThemeRef = useRef<(() => void) | null>(null);
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(MOBILE_SKILLS_MEDIA).matches
      : false
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(MOBILE_SKILLS_MEDIA);
    const syncMobileView = () => setIsMobileView(mq.matches);
    syncMobileView();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", syncMobileView);
      return () => mq.removeEventListener("change", syncMobileView);
    }
    mq.addListener(syncMobileView);
    return () => mq.removeListener(syncMobileView);
  }, []);

  useEffect(() => {
    // The picture for the other theme waits until the opening is over.
    if (introPhase === "complete") otherThemeRef.current?.();
  }, [introPhase]);
  const cityLayerRef = useRef<HTMLDivElement>(null);
  const cityWrapRef = useRef<HTMLDivElement>(null);
  const cityHeaderRef = useRef<HTMLDivElement>(null);
  const orbitTopRef = useRef<HTMLDivElement>(null);
  const catWrapRef = useRef<HTMLDivElement>(null);
  const arcStageRef = useRef<HTMLDivElement>(null);
  const cityMistRef = useRef<HTMLDivElement>(null);
  const cityRef = useRef<HTMLCanvasElement>(null);

  const [catMenuOpen, setCatMenuOpen] = useState(false);

  useEffect(() => {
    if (!catMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (catWrapRef.current && !catWrapRef.current.contains(e.target as Node)) {
        setCatMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCatMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [catMenuOpen]);
  // null = 2-arc Orbit; 0..3 = Selected category vertical hanging string + expanded list in right dropdown!
  const [selectedCatIdx, setSelectedCatIdx] = useState<number | null>(null);
  const [stringDir, setStringDir] = useState<number>(1);
  const catActiveRef = useRef(false);
  const orbitResumeAtRef = useRef(0);
  const wakeRef = useRef(() => {});
  const orbitSeenRef = useRef(false);

  const handleSelectCategory = (idx: number | null) => {
    if (idx === selectedCatIdx) {
      if (typeof window !== "undefined" && window.innerWidth <= 820) setCatMenuOpen(false);
      return;
    }
    if (idx === null) {
      setStringDir(-1);
      catActiveRef.current = false;
      orbitResumeAtRef.current = performance.now() + 140;
    } else if (selectedCatIdx !== null) {
      setStringDir(idx > selectedCatIdx ? 1 : -1);
      catActiveRef.current = true;
    } else {
      setStringDir(1);
      catActiveRef.current = true;
    }
    setSelectedCatIdx(idx);
    wakeRef.current();
    // Auto-close the category sheet on mobile so the selected skills chips are immediately unobstructed
    if (idx !== null && typeof window !== "undefined" && window.innerWidth <= 820) {
      setCatMenuOpen(false);
    }
  };

  useEffect(() => {
    if (reduced) return;
    const section = sectionRef.current;
    const canvas = cityRef.current;
    const arcStage = arcStageRef.current;
    if (!section || !arcStage) return;

    const skipCity = isMobileView || !canvas;
    const compact = skipCity || window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    const pan = canvas?.closest<HTMLDivElement>(".skills-city-pan") ?? null;
    const centerMap = () => { if (pan) pan.scrollLeft = (pan.scrollWidth - pan.clientWidth) / 2; };
    const mapSize = new ResizeObserver(centerMap);
    if (pan) mapSize.observe(pan);
    centerMap();
    arcStage.textContent = "";
    const arcNodes: Array<{ el: HTMLDivElement; row: (typeof ARC_ROWS)[number]; basePhase: number; ride?: Animation }> = [];
    ARC_ROWS.forEach((row) => {
      const count = row.items.length;
      row.items.forEach((item, i) => {
        const el = document.createElement("div");
        el.className = "skills-arc-item";

        const badge = document.createElement("span");
        badge.className = "skills-arc-badge";
        const img = document.createElement("img");
        img.src = assetUrl(`assets/skills/${item.icon}`);
        img.alt = "";
        img.loading = "lazy";
        badge.appendChild(img);

        const span = document.createElement("span");
        span.textContent = item.label;

        el.append(badge, span);
        arcStage.appendChild(el);
        const basePhase = ((i - 2) / count + 0.5 + 1) % 1;
        arcNodes.push({ el, row, basePhase });
      });
    });

    let city: City | undefined;
    const loading = new AbortController();
    const isDark = () => document.documentElement.dataset.theme === "dark";
    const openCity = async () => {
      if (skipCity) return completePrewarmTask("city");
      updatePrewarmTask("city", 0.08);
      try {
        const { createCity } = await import("./skills-city/city");
        city = await createCity(canvas, assetUrl("assets/city/"), isDark(), loading.signal, (done) => updatePrewarmTask("city", 0.1 + done * 0.85));
        if (loading.signal.aborted) return city.dispose();
        canvas.classList.remove("is-still");
        // The first picture is the slow one, so it is drawn while the curtain is still down.
        city.draw(performance.now(), { dark: isDark(), iris: 0, mouseX: 0, mouseY: 0 });
        wakeRef.current();
        otherThemeRef.current = () => { void city?.load(!isDark()).catch(() => {}); };
        if (introPhaseRef.current === "complete") otherThemeRef.current();
      } catch (error) {
        if (loading.signal.aborted) return;
        // Without WebGL the same city is shown as a still picture.
        canvas.classList.add("is-still");
        console.warn("Showing the city as a still picture", error);
      }
      completePrewarmTask("city");
    };
    const onLost = (e: Event) => { e.preventDefault(); city = undefined; };
    const onRestored = () => { void openCity(); };
    canvas?.addEventListener("webglcontextlost", onLost);
    canvas?.addEventListener("webglcontextrestored", onRestored);
    void openCity();

    let lastScrollY = window.scrollY;
    let rawScrollVel = 0;
    let smoothScrollVel = 0;
    let smoothP = 0;
    let mouseX = 0;
    let mouseY = 0;
    let smoothMX = 0;
    let smoothMY = 0;
    let lastFrame = performance.now();
    let orbitReveal = catActiveRef.current ? 0 : 1;
    let cityHidden = skipCity;
    let arcHidden = false;
    const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

    const onScroll = () => {
      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      rawScrollVel = Math.max(-60, Math.min(60, dy));
      wake();
    };
    const onPointer = (e: PointerEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
      if (city && !cityHidden) wake();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });

    // The badges ride along their arcs by themselves, beside whatever the page is busy with; a scroll only
    // changes how fast they go. Deep into the ride, as a scroll upwards takes them back past where they began.
    const STOPS = 24;
    const lapOf = (row: (typeof ARC_ROWS)[number]) => 1 / Math.abs(row.baseSpeed);
    const startOf = (n: (typeof arcNodes)[number]) => (1000 + (n.row.baseSpeed < 0 ? 1 - n.basePhase : n.basePhase)) * lapOf(n.row);
    let riding = false;
    let paced = 0;
    let railWidth = 0;
    const layRails = () => {
      const W = sectionWidth || window.innerWidth;
      if (W === railWidth) return;
      railWidth = W;
      // Generous span for big 66px icons so every badge has crisp breathing room
      const half = Math.max(W * 1.38, 1780) / 2;
      for (const n of arcNodes) {
        const rail = Array.from({ length: STOPS + 1 }, (_, i) => {
          const norm = (i / STOPS - 0.5) * 2;
          const y = n.row.yOffset + (1 - norm * norm) * n.row.curve;
          const deg = Math.atan((-2 * norm * n.row.curve) / half) * (180 / Math.PI) * 0.78;
          // Each badge fades by itself at both ends: a mask over all of them would be laid on anew for every picture.
          const edge = Math.min(W * 0.5 + norm * half, W * 0.5 - norm * half);
          return { opacity: clamp((edge + W * 0.01) / (W * 0.08)), transform: `translate3d(${(W * 0.5 + norm * half).toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${deg.toFixed(2)}deg)` };
        });
        if (n.ride) (n.ride.effect as KeyframeEffect).setKeyframes(rail);
        else {
          n.ride = n.el.animate(rail, { duration: lapOf(n.row), iterations: Infinity, direction: n.row.baseSpeed < 0 ? "reverse" : "normal" });
          n.ride.pause();
          n.ride.currentTime = startOf(n);
        }
      }
    };
    const letRide = (on: boolean) => {
      if (on === riding) return;
      riding = on;
      arcNodes.forEach((n) => (on ? n.ride?.play() : n.ride?.pause()));
    };

    const written = new Map<HTMLElement, Record<string, string>>();
    const put = (el: HTMLElement | null, name: "opacity" | "transform" | "visibility" | "pointerEvents", value: string) => {
      if (!el) return;
      const was = written.get(el) ?? {};
      if (was[name] === value) return;
      written.set(el, { ...was, [name]: value });
      el.style[name] = value;
    };

    let rafId = 0;
    let rest: (() => void) | null = null; // the city by itself goes at an easy pace
    let sectionTop = 0;
    let sectionTravel = 1;
    let sectionWidth = 0;
    // Measured when the page is laid out, so drawing never has to wait for a layout.
    const measureSection = () => {
      const box = section.getBoundingClientRect();
      sectionTop = box.top + window.scrollY;
      sectionTravel = Math.max(1, compact ? section.offsetHeight - (section.firstElementChild?.clientHeight ?? window.innerHeight) : box.height - window.innerHeight);
      sectionWidth = arcStage.clientWidth;
      layRails();
    };
    // It is measured anew whenever it comes near, so out of sight nothing needs to be.
    let nearby = false;
    const remeasure = () => {
      if (!nearby) return;
      measureSection();
      wake();
    };
    const layoutObserver = new ResizeObserver(remeasure);
    layoutObserver.observe(document.body);
    layoutObserver.observe(section);
    window.addEventListener("resize", remeasure);
    measureSection();
    const render = (now: number) => {
      rafId = 0;
      if (now === lastFrame) return;
      lastFrame = now;

      smoothScrollVel += (rawScrollVel - smoothScrollVel) * 0.12;
      rawScrollVel *= 0.86;
      const hurried = Math.abs(smoothScrollVel) > 0.03 || Math.abs(rawScrollVel) > 0.03;
      if (!hurried) smoothScrollVel = rawScrollVel = 0;

      const targetP = clamp((lastScrollY - sectionTop) / sectionTravel);
      smoothP += (targetP - smoothP) * 0.14;
      const settling = Math.abs(targetP - smoothP) > 0.0003;
      if (!settling) smoothP = targetP;

      smoothMX += (mouseX - smoothMX) * 0.06;
      smoothMY += (mouseY - smoothMY) * 0.06;

      const fadeOutCity = skipCity ? 1 : clamp((smoothP - 0.38) / 0.22);
      const irisP = skipCity ? 1 : clamp((smoothP - 0.03) / 0.36);

      cityHidden = fadeOutCity > 0.85;
      const looking = !cityHidden && !compact && Math.abs(mouseX - smoothMX) + Math.abs(mouseY - smoothMY) > 0.004;
      const arriving = catActiveRef.current ? orbitReveal > 0 : orbitReveal < 1;
      // How fast the page goes only matters to the badges. While the city just comes into the window or leaves it,
      // the browser moves its picture, and drawing a new one each time would only hold that up.
      const moving = settling || looking || arriving || (hurried && !arcHidden);

      // Phones skip the city and open straight on the skills.
      if (city && !cityHidden) city.draw(now, { dark: isDark(), iris: irisP, mouseX: compact ? 0 : smoothMX, mouseY: compact ? 0 : smoothMY, easy: !moving });
      put(cityLayerRef.current, "opacity", String(1 - fadeOutCity));
      put(cityLayerRef.current, "pointerEvents", cityHidden ? "none" : "auto");
      put(cityLayerRef.current, "visibility", cityHidden ? "hidden" : "visible");
      cityLayerRef.current?.classList.toggle("is-hidden", cityHidden);
      // Let the city be seen unobstructed during the existing colour reveal.
      const headerIn = String(1 - clamp((smoothP - .06) / .18));
      put(cityHeaderRef.current, "opacity", headerIn);
      put(cityMistRef.current, "opacity", headerIn);
      put(cityHeaderRef.current, "transform", `translate3d(0, ${(-fadeOutCity * 38).toFixed(1)}px, 0)`);

      const headIn = skipCity ? 1 : clamp((smoothP - 0.5) / 0.16);
      orbitSeenRef.current = headIn > 0;
      put(orbitTopRef.current, "opacity", String(headIn));
      put(orbitTopRef.current, "transform", skipCity ? "none" : `translate3d(0, ${((1 - headIn) * 30).toFixed(1)}px, 0)`);

      const arcIn = skipCity ? 1 : clamp((smoothP - 0.54) / 0.16);
      const nowActive = catActiveRef.current;
      const targetOrbit = nowActive ? 0 : now >= orbitResumeAtRef.current ? 1 : 0;
      orbitReveal += (targetOrbit - orbitReveal) * (nowActive ? 0.16 : 0.1);
      if (Math.abs(targetOrbit - orbitReveal) < 0.001) orbitReveal = targetOrbit;
      const arcVis = arcIn * orbitReveal;
      arcHidden = arcVis === 0;
      put(arcStage, "visibility", arcHidden ? "hidden" : "visible");
      put(arcStage, "opacity", arcVis.toFixed(4));
      put(arcStage, "transform", `translate3d(0, ${((1 - arcVis) * 32).toFixed(1)}px, 0) scale(${(0.96 + 0.04 * arcVis).toFixed(4)})`);
      put(arcStage, "pointerEvents", arcVis > 0.5 ? "auto" : "none");

      letRide(!arcHidden);
      if (!arcHidden && (!hurried || now - paced > 60)) {
        paced = now;
        for (const { ride, row } of arcNodes) {
          const pace = 1 + (smoothScrollVel * 0.000012) / Math.abs(row.baseSpeed);
          if (ride && ride.playbackRate !== pace) ride.playbackRate = pace;
        }
      }

      if (moving) {
        rest?.();
        rest = null;
        rafId = requestAnimationFrame(render);
      } else if (city && !cityHidden) rest ??= onBeat(render);
      else {
        rest?.();
        rest = null;
      }
    };
    const wake = () => {
      if (rafId || !nearby || document.hidden) return;
      if (!rest) lastFrame = performance.now() - 8;
      rafId = requestAnimationFrame(render);
    };
    wakeRef.current = wake;

    const syncFrames = () => {
      cancelAnimationFrame(rafId);
      rafId = 0;
      rest?.();
      rest = null;
      if (nearby && !document.hidden) wake();
      else letRide(false);
    };
    // The city is only drawn while some of the section is in sight.
    const cityVisibility = new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      if (nearby) {
        measureSection();
        lastScrollY = window.scrollY;
      }
      if (!nearby) orbitSeenRef.current = false;
      syncFrames();
    });
    cityVisibility.observe(section);
    document.addEventListener("visibilitychange", syncFrames);
    return () => {
      cityVisibility.disconnect();
      document.removeEventListener("visibilitychange", syncFrames);
      cancelAnimationFrame(rafId);
      rest?.();
      wakeRef.current = () => {};
      otherThemeRef.current = null;
      mapSize.disconnect();
      layoutObserver.disconnect();
      window.removeEventListener("resize", remeasure);
      loading.abort();
      canvas?.removeEventListener("webglcontextlost", onLost);
      canvas?.removeEventListener("webglcontextrestored", onRestored);
      city?.dispose();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [reduced, isMobileView]);

  const selectedCategory = selectedCatIdx !== null ? data.skills.categories[selectedCatIdx] : null;

  return (
      <div className="skills-showcase-sticky">
        {/* STAGE A: FULL-BLEED PORTFOLIO-THEMED METROPOLIS + FLUID WAVE (Desktop only) */}
        {!isMobileView && (
          <div className="skills-city-layer" ref={cityLayerRef}>
            <div className="skills-city-wrap" ref={cityWrapRef}>
              <div className="skills-city-pan">
                <div className="skills-city-map">
                  <canvas className="skills-city-canvas" ref={cityRef} aria-hidden="true" />
                </div>
              </div>
              <div className="skills-city-mist" ref={cityMistRef} />
            </div>

            <div className="skills-city-header" ref={cityHeaderRef}>
              <VaultSticker text="SKILLS & CAPABILITIES" />
              <h2 id="skills-heading" className="skills-city-title">
                <RippleWords text="A city built" />
                <br />
                <RippleWords text="from my" /> <em>stack</em><span className="orange">.</span>
              </h2>
              <p className="skills-city-sub">
                Every landmark here is a tool I work with.
                <br />
                Scroll to bring the city to life. <span className="skills-pan-hint">Swipe sideways to explore the edges.</span>
              </p>
            </div>
          </div>
        )}

        {/* STAGE B: PORTFOLIO NAVY/NIGHT + HEADLINE + RIGHT EXPANDABLE CATEGORY LIST + ORBIT / VERTICAL STRING */}
        <div className="skills-orbit-layer">
          {/* VERTICAL INVISIBLE STRING TIED TO TOP-CENTER OF DESKTOP */}
          <div className="skills-vstring-overlay" aria-label="Selected category vertical skill string">
            <AnimatePresence custom={stringDir}>
              {selectedCategory && (
                <VerticalBeadString
                  key={selectedCategory.name}
                  items={selectedCategory.items}
                  direction={stringDir}
                  reduced={reduced}
                />
              )}
            </AnimatePresence>
          </div>

          <div className="skills-orbit-top" ref={orbitTopRef}>
            <div className="skills-orbit-head">
              <OrbitHead
                compact={isMobileView}
                reduced={reduced}
                category={selectedCategory?.name}
                seen={orbitSeenRef}
                onReset={() => handleSelectCategory(null)}
              />

              <AnimatePresence>
                {selectedCategory && (
                  <motion.div
                    key={selectedCategory.name}
                    className="skills-selected-panel"
                    aria-label={`${selectedCategory.name} skills`}
                    initial={reduced ? false : { opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ opacity: 1, height: "auto", marginTop: 16 }}
                    exit={reduced ? undefined : { opacity: 0, height: 0, marginTop: 0 }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="skills-selected-grid">
                      {selectedCategory.items.map((item, i) => (
                        <motion.span
                          key={item}
                          className="skills-selected-chip"
                          initial={reduced ? false : { opacity: 0, y: 8, scale: 0.94 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{
                            duration: 0.24,
                            delay: Math.min(i, 16) * 0.018,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        >
                          {iconMap[item] && (
                            <img src={assetUrl(`assets/skills/${iconMap[item]}`)} alt="" loading="lazy" />
                          )}
                          {item}
                        </motion.span>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right-side Animated Dropdown displaying expandable category list */}
            <div className="skills-cat-wrap" ref={catWrapRef}>
              <motion.button
                layout
                type="button"
                className="skills-cat-trigger"
                aria-expanded={catMenuOpen}
                onClick={() => setCatMenuOpen((open) => !open)}
              >
                <span className="skills-cat-trigger-label">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={catMenuOpen ? "close" : selectedCategory ? "switch" : "browse"}
                      initial={reduced ? false : { opacity: 0, y: 8, filter: "blur(3px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={reduced ? undefined : { opacity: 0, y: -8, filter: "blur(3px)" }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      style={{ display: "inline-block" }}
                    >
                      {catMenuOpen
                        ? "Close categories"
                        : selectedCategory
                          ? "Switch category"
                          : "Browse by category"}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className="skills-cat-chevron" aria-hidden="true">▾</span>
              </motion.button>

              <AnimatePresence>
                {catMenuOpen && (
                  <motion.div
                    className="skills-cat-dropdown"
                    role="region"
                    aria-label="Filter skills by category"
                    initial={reduced ? false : { opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.96 }}
                    transition={{ type: "spring", stiffness: 420, damping: 28 }}
                  >
                    {selectedCategory && (
                      <div className="skills-cat-item-wrap">
                        <button
                          type="button"
                          className="skills-cat-option"
                          onClick={() => {
                            handleSelectCategory(null);
                            setCatMenuOpen(false);
                          }}
                        >
                          <span>← All skills (Orbit)</span>
                        </button>
                      </div>
                    )}
                    {data.skills.categories.map(({ name, items }, idx) => {
                      const isSelected = selectedCatIdx === idx;
                      return (
                        <div key={name} className="skills-cat-item-wrap">
                          <button
                            type="button"
                            className={`skills-cat-option ${isSelected ? "is-active" : ""}`}
                            onClick={() => handleSelectCategory(idx)}
                          >
                            <span>{name}</span>
                            <span className="skills-cat-option-count">{items.length}</span>
                          </button>
                        </div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* 3-ARC ORBIT STAGE */}
          <div className="skills-stream-wrap" aria-label="Skills and capabilities orbital stream">
            <div
              className="skills-arc-stage"
              ref={arcStageRef}
              aria-hidden={Boolean(selectedCategory)}
            />
          </div>
        </div>
      </div>
  );
});

export default SkillsShowcase;
