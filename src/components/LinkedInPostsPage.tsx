import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bookmark,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Database,
  Eye,
  FileCode2,
  Film,
  Flame,
  FolderKanban,
  Hash,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  Linkedin,
  List,
  Maximize2,
  MessageSquare,
  Pause,
  Play,
  Radio,
  Repeat2,
  Search,
  TrendingUp,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import {
  LINKEDIN_CATEGORIES,
  LINKEDIN_POSTS,
  LINKEDIN_PROFILE,
  type LinkedInCategory,
  type LinkedInFormat,
  type LinkedInPost,
} from "../data/linkedinPosts";
import { RippleWords } from "./HeadingRipples";
import LiquidSectionWave from "./LiquidSectionWave";
import { Counter, Reveal, useMotionPreference } from "./MotionSystem";
import { VaultSticker } from "./VaultSectionBadge";
import "./LinkedInPostsPage.css";

const asset = (path: string) =>
  path.startsWith("https://") || path.startsWith("http://")
    ? path
    : `${import.meta.env.BASE_URL}${path}`;
const BOOKMARKS_KEY = "am-linkedin-bookmarks-v1";
const PAGE_SIZE = 20;

// Real LinkedIn Performance metrics from Notion LinkedIn Performance snapshot (Nov 28, 2026)
const LINKEDIN_PERFORMANCE = {
  totalImpressions: "5,961",
  peakImpressions: "258",
  medianPerPost: "71",
  sparkSqlMedian: "94.5",
  publishedVerified: "70",
  reactions: "41",
  comments: "5",
  interactionRate: "0.77%",
  profileViewers: "152",
  snapshotDate: "Nov 28, 2026",
};

// Verified top-performing post impressions from Notion LinkedIn Performance & local metrics JSONs
const VERIFIED_IMPRESSIONS: Record<string, number> = {
  "2026-11-17-whatisdatabricks": 219,
  "2026-10-18-sparkreuselifecycle": 208,
  "2026-11-28-scopeddeltarepair": 186,
  "2026-11-27-missingfilegate": 172,
  "2026-11-26-schemadrift": 164,
  "2026-11-21-sparksorting": 158,
  "2026-11-20-etlvselt": 149,
  "2026-11-19-unitycatalogbasics": 144,
  "2026-11-23-batchreplay": 138,
  "2026-11-14-semijoinmembership": 132,
  "2026-11-13-previousreadinglag": 128,
  "2026-11-11-countmissingvalues": 121,
  "2026-11-10-filternulllogic": 116,
  "2026-11-09-nullfallbackpriority": 112,
  "2026-11-07-runningtotalframes": 108,
  "2026-11-06-grouptotalskeeprows": 104,
  "2026-11-15-eventsflowsidentity": 75,
};

interface LinkedInPostsPageProps {
  onBackToPortfolio: (sectionId?: string) => void;
  onReaderOpenChange?: (open: boolean) => void;
}

type CategoryFilter = "All" | "Saved" | LinkedInCategory;
type FormatFilter = "All" | LinkedInFormat;
type ViewMode = "grid" | "feed";
type SortMode = "newest" | "engaging";
type MediaMode = "image" | "video";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const SPRING_PILL = { type: "spring" as const, stiffness: 380, damping: 32, mass: 0.85 };

function formatMonthKey(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTH_NAMES[(m || 1) - 1]} ${y}`;
}

function formatVideoTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function getPostTopScore(post: LinkedInPost): number {
  const verifiedImpressions = VERIFIED_IMPRESSIONS[post.id] ?? 0;
  const statsScore =
    (post.stats?.reactions ?? 0) * 12 +
    (post.stats?.comments ?? 0) * 24 +
    (post.stats?.reposts ?? 0) * 32;
  const hasDirectPermalink = post.linkedinUrl.includes("/feed/update/") ? 28 : 0;
  const categoryWeight =
    post.category === "Spark & Databricks"
      ? 24 // 94.5 median impressions in Notion Performance
      : post.category === "3-Day Radar"
        ? 16 // 74 median impressions in Notion Performance
        : post.category === "Lakehouse & Architecture"
          ? 14
          : 10;
  const depthScore = Math.min(20, post.body.length * 1.5);
  return verifiedImpressions * 10 + statsScore + hasDirectPermalink + categoryWeight + depthScore;
}

function getInitialPostIdFromHash(): string | null {
  try {
    const hash = window.location.hash;
    const queryIdx = hash.indexOf("?");
    if (queryIdx === -1) return null;
    const params = new URLSearchParams(hash.slice(queryIdx + 1));
    return params.get("post");
  } catch {
    return null;
  }
}

function CategoryIcon({ category, size = 15 }: { category: LinkedInCategory; size?: number }) {
  switch (category) {
    case "Spark & Databricks":
      return <Zap size={size} />;
    case "Lakehouse & Architecture":
      return <Database size={size} />;
    case "3-Day Radar":
      return <Radio size={size} />;
    case "Deep Dives":
      return <FileCode2 size={size} />;
    case "Career & Leadership":
      return <Briefcase size={size} />;
  }
}

/**
 * Portfolio-themed inline video player matching the site's warm cream / royal blue / orange
 * aesthetic (replaces browser-default black controls with crisp custom controls & animations).
 */
function ThemedVideoPlayer({
  src,
  poster,
  title,
  compact = false,
}: {
  src: string;
  poster?: string;
  title: string;
  compact?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [src]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const handleSeek = (val: number) => {
    const v = videoRef.current;
    if (!v || !Number.isFinite(duration) || duration <= 0) return;
    v.currentTime = val;
    setCurrentTime(val);
  };

  const handleFullscreen = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div ref={wrapRef} className={`li-themed-player ${compact ? "is-compact" : ""}`}>
      <div className="li-themed-video-stage" onClick={togglePlay}>
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          playsInline
          autoPlay
          loop
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          aria-label={`Video for ${title}`}
        />
        <AnimatePresence>
          {!playing && (
            <motion.button
              type="button"
              className="li-video-center-play"
              onClick={(e) => {
                e.stopPropagation();
                togglePlay();
              }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.2 }}
              aria-label="Play video"
            >
              <Play size={22} fill="currentColor" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <div className="li-themed-controls" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="li-ctrl-btn"
          onClick={togglePlay}
          aria-label={playing ? "Pause video" : "Play video"}
        >
          {playing ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
        </button>

        <span className="li-ctrl-time">
          {formatVideoTime(currentTime)}
          {duration > 0 ? ` / ${formatVideoTime(duration)}` : ""}
        </span>

        <input
          type="range"
          min={0}
          max={duration || 100}
          step={0.1}
          value={currentTime}
          onChange={(e) => handleSeek(Number(e.target.value))}
          className="li-ctrl-seek"
          style={{ "--li-progress": `${pct}%` } as React.CSSProperties}
          aria-label="Seek video"
        />

        <button
          type="button"
          className="li-ctrl-btn"
          onClick={toggleMute}
          aria-label={muted ? "Unmute video" : "Mute video"}
        >
          {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
        </button>

        <button
          type="button"
          className="li-ctrl-btn"
          onClick={handleFullscreen}
          aria-label="Fullscreen video"
        >
          <Maximize2 size={13} />
        </button>
      </div>
    </div>
  );
}

interface DropdownOption {
  value: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

/**
 * Portfolio-themed custom dropdown replacing native OS <select> menus.
 * Warm cream / royal-blue / orange editorial surface with smooth Framer Motion popover.
 */
function ThemedDropdown({
  id,
  label,
  value,
  options,
  onChange,
  leadingIcon,
  reduced,
}: {
  id: string;
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (next: string) => void;
  leadingIcon?: React.ReactNode;
  reduced: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const current = options.find((o) => o.value === value) ?? options[0];

  return (
    <div ref={rootRef} className={`li-dropdown ${open ? "is-open" : ""}`}>
      <button
        id={id}
        type="button"
        className="li-dropdown-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="li-dropdown-trigger-lead">
          {leadingIcon && <span className="li-dropdown-lead-icon">{leadingIcon}</span>}
          <span className="li-dropdown-value">{current?.label}</span>
          {current?.count !== undefined && (
            <span className="li-dropdown-count">{current.count}</span>
          )}
        </span>
        <ChevronDown
          size={15}
          className={`li-dropdown-caret ${open ? "is-open" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label={label}
            className="li-dropdown-menu"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            {options.map((opt) => {
              const selected = opt.value === value;
              return (
                <li key={opt.value} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    className={`li-dropdown-option ${selected ? "is-selected" : ""}`}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                  >
                    <span className="li-dropdown-opt-lead">
                      {opt.icon && <span className="li-dropdown-opt-icon">{opt.icon}</span>}
                      <span>{opt.label}</span>
                    </span>
                    <span className="li-dropdown-opt-right">
                      {opt.count !== undefined && <small>{opt.count}</small>}
                      {selected && <Check size={13} className="li-dropdown-check" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function LinkedInPostsPage({ onBackToPortfolio, onReaderOpenChange }: LinkedInPostsPageProps) {
  const { reduced } = useMotionPreference();

  // Single unified royal-blue side panel state
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1040 : true,
  );
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    dispatches: true,
    categories: true,
    months: true,
    topics: false,
  });

  // Track which panel button is visually active for the gliding spring highlight
  const [activeNavKey, setActiveNavKey] = useState<string>("all");

  // Filters, sorting, view mode & pagination
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>("All");
  const [selectedFormat, setSelectedFormat] = useState<FormatFilter>("All");
  const [selectedMonth, setSelectedMonth] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [currentPageNum, setCurrentPageNum] = useState(1);

  // Inline video playback state (plays right inside the clicked card / spotlight!)
  const [inlineMediaMode, setInlineMediaMode] = useState<Record<string, MediaMode>>({});
  const [readerMediaMode, setReaderMediaMode] = useState<MediaMode>("video");

  const [expandedFeedIds, setExpandedFeedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(BOOKMARKS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [activePostId, setActivePostId] = useState<string | null>(() => {
    const fromHash = getInitialPostIdFromHash();
    if (fromHash && LINKEDIN_POSTS.some((p) => p.id === fromHash)) return fromHash;
    return null;
  });

  const dialogRef = useRef<HTMLDialogElement>(null);
  const readerScrollRef = useRef<HTMLDivElement>(null);
  const spotlightSectionRef = useRef<HTMLElement>(null);
  const feedSectionRef = useRef<HTMLElement>(null);
  const previousSectionRef = useRef<{
    category: CategoryFilter;
    month: string;
    search: string;
    navKey: string;
  }>({
    category: "All",
    month: "All",
    search: "",
    navKey: "all",
  });
  const [leavingSavedId, setLeavingSavedId] = useState<string | null>(null);
  const leavingSavedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(savedIds));
    } catch {
      /* ignore storage failures */
    }
    if (savedIds.length === 0 && selectedCategory === "Saved" && !leavingSavedId) {
      const prev = previousSectionRef.current;
      setSelectedCategory(prev.category === "Saved" ? "All" : prev.category);
      setSelectedMonth(prev.month);
      setSearchQuery(prev.search);
      setActiveNavKey(prev.navKey === "cat:Saved" ? "all" : prev.navKey);
    }
  }, [savedIds, selectedCategory, leavingSavedId]);

  useEffect(() => {
    return () => {
      if (leavingSavedTimerRef.current !== null) {
        window.clearTimeout(leavingSavedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setCurrentPageNum(1);
  }, [selectedCategory, selectedFormat, selectedMonth, searchQuery, sortMode]);

  const scrollToFeed = () => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        feedSectionRef.current?.scrollIntoView({
          behavior: reduced ? "instant" : "smooth",
          block: "start",
        });
      });
    });
  };

  const scrollToSpotlight = () => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (spotlightSectionRef.current) {
          spotlightSectionRef.current.scrollIntoView({
            behavior: reduced ? "instant" : "smooth",
            block: "center",
          });
        } else {
          window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
        }
      });
    });
  };

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleSave = (id: string) => {
    const isCurrentlySaved = savedIds.includes(id);
    // Smooth two-phase exit when un-bookmarking the last saved post while viewing Saved
    if (isCurrentlySaved && savedIds.length === 1 && selectedCategory === "Saved") {
      if (leavingSavedId) return;
      setLeavingSavedId(id);
      const delay = reduced ? 10 : 280;
      leavingSavedTimerRef.current = window.setTimeout(() => {
        leavingSavedTimerRef.current = null;
        const prev = previousSectionRef.current;
        const nextCat: CategoryFilter = prev.category === "Saved" ? "All" : prev.category;
        const nextNavKey = prev.navKey === "cat:Saved" ? "all" : prev.navKey;
        setSavedIds((curr) => curr.filter((item) => item !== id));
        setSelectedCategory(nextCat);
        setSelectedMonth(prev.month);
        setSearchQuery(prev.search);
        setActiveNavKey(nextNavKey);
        setLeavingSavedId(null);
        if (nextNavKey === "todays-pick") {
          scrollToSpotlight();
        } else {
          scrollToFeed();
        }
      }, delay);
      return;
    }

    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleFeedExpand = (id: string) => {
    setExpandedFeedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const setCardMediaMode = (postId: string, mode: MediaMode) => {
    setInlineMediaMode((prev) => {
      if (mode === "video") {
        return { [postId]: "video" };
      }
      const next = { ...prev };
      next[postId] = "image";
      return next;
    });
  };

  const featuredPost = LINKEDIN_POSTS[0];

  const availableMonths = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of LINKEDIN_POSTS) {
      const ym = post.isoDate.slice(0, 7);
      map.set(ym, (map.get(ym) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, count]) => ({ key, label: formatMonthKey(key), count }));
  }, []);

  const topTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of LINKEDIN_POSTS) {
      for (const tag of post.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14)
      .map(([tag, count]) => ({ tag, count }));
  }, []);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = LINKEDIN_POSTS.filter((post) => {
      if (selectedCategory === "Saved" && !savedIds.includes(post.id)) return false;
      if (
        selectedCategory !== "All" &&
        selectedCategory !== "Saved" &&
        post.category !== selectedCategory
      ) {
        return false;
      }
      if (selectedFormat !== "All" && post.format !== selectedFormat) return false;
      if (selectedMonth !== "All" && !post.isoDate.startsWith(selectedMonth)) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.hook.toLowerCase().includes(q) ||
        post.takeaway.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q)) ||
        post.body.some((line) => line.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortMode === "engaging") {
        const diff = getPostTopScore(b) - getPostTopScore(a);
        if (diff !== 0) return diff;
      }
      return b.isoDate.localeCompare(a.isoDate);
    });
  }, [searchQuery, selectedCategory, selectedFormat, selectedMonth, savedIds, sortMode]);

  const hasActiveFilters =
    selectedCategory !== "All" ||
    selectedFormat !== "All" ||
    selectedMonth !== "All" ||
    Boolean(searchQuery.trim());

  const includeSpotlight = !hasActiveFilters && sortMode === "newest" && Boolean(featuredPost);
  const showSpotlight = includeSpotlight && currentPageNum === 1;

  const gridPosts = useMemo(() => {
    if (!includeSpotlight || !featuredPost) return filteredPosts;
    return filteredPosts.filter((p) => p.id !== featuredPost.id);
  }, [filteredPosts, includeSpotlight, featuredPost]);

  const totalPages = Math.max(1, Math.ceil(gridPosts.length / PAGE_SIZE));
  const safePage = Math.min(currentPageNum, totalPages);
  const paginatedPosts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return gridPosts.slice(start, start + PAGE_SIZE);
  }, [gridPosts, safePage]);

  const activePost = useMemo(
    () => LINKEDIN_POSTS.find((p) => p.id === activePostId) ?? null,
    [activePostId],
  );

  const activePostIndex = useMemo(() => {
    if (!activePost) return -1;
    return filteredPosts.findIndex((p) => p.id === activePost.id);
  }, [activePost, filteredPosts]);

  useEffect(() => {
    const dlg = dialogRef.current;
    onReaderOpenChange?.(Boolean(activePost));
    if (!dlg) return;
    if (activePost) {
      if (!dlg.open) dlg.showModal();
      readerScrollRef.current?.scrollTo({ top: 0 });
      const prevBodyOverflow = document.body.style.overflow;
      const prevHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prevBodyOverflow;
        document.documentElement.style.overflow = prevHtmlOverflow;
        onReaderOpenChange?.(false);
      };
    } else if (dlg.open) {
      dlg.close();
    }
  }, [activePost, onReaderOpenChange]);

  useEffect(() => {
    if (!activePost) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "ArrowRight" &&
        activePostIndex >= 0 &&
        activePostIndex < filteredPosts.length - 1
      ) {
        const nextPost = filteredPosts[activePostIndex + 1];
        setActivePostId(nextPost.id);
        setReaderMediaMode(nextPost.video ? "video" : "image");
      } else if (event.key === "ArrowLeft" && activePostIndex > 0) {
        const prevPost = filteredPosts[activePostIndex - 1];
        setActivePostId(prevPost.id);
        setReaderMediaMode(prevPost.video ? "video" : "image");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePost, activePostIndex, filteredPosts]);

  const openPost = (id: string, preferredMode?: MediaMode) => {
    const target = LINKEDIN_POSTS.find((p) => p.id === id);
    setInlineMediaMode({});
    setReaderMediaMode(preferredMode ?? (target?.video ? "video" : "image"));
    setActivePostId(id);
    try {
      const nextHash = `#/content?post=${encodeURIComponent(id)}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, "", nextHash);
      }
    } catch {
      /* ignore history failures */
    }
  };

  const closePost = () => {
    setActivePostId(null);
    try {
      if (window.location.hash.includes("?post=")) {
        window.history.replaceState(null, "", "#/content");
      }
    } catch {
      /* ignore history failures */
    }
  };

  // --- Unified Panel Navigation Handlers (work identically when expanded OR collapsed!) ---
  const resetAllFilters = (shouldScroll = false) => {
    setSelectedCategory("All");
    setSelectedFormat("All");
    setSelectedMonth("All");
    setSearchQuery("");
    setCurrentPageNum(1);
    setActiveNavKey("all");
    if (shouldScroll) scrollToFeed();
  };

  const handleNavTodaysPick = () => {
    setSelectedCategory("All");
    setSelectedFormat("All");
    setSelectedMonth("All");
    setSearchQuery("");
    setCurrentPageNum(1);
    setSortMode("newest");
    setActiveNavKey("todays-pick");
    if (featuredPost?.video) {
      setCardMediaMode(featuredPost.id, "video");
    }
    scrollToSpotlight();
  };

  const handleNavCategory = (cat: CategoryFilter) => {
    if (cat === "Saved" && selectedCategory !== "Saved") {
      previousSectionRef.current = {
        category: selectedCategory,
        month: selectedMonth,
        search: searchQuery,
        navKey: activeNavKey,
      };
    }
    setSelectedCategory(cat);
    setSelectedFormat("All");
    setSelectedMonth("All");
    setSearchQuery("");
    setCurrentPageNum(1);
    setActiveNavKey(cat === "All" ? "all" : `cat:${cat}`);
    scrollToFeed();
  };

  const handleNavMonth = (ym: string) => {
    setSelectedCategory("All");
    setSelectedFormat("All");
    setSelectedMonth(ym);
    setSearchQuery("");
    setCurrentPageNum(1);
    setActiveNavKey(ym === "All" ? "all" : `month:${ym}`);
    scrollToFeed();
  };

  const handleNavTopic = (tag: string) => {
    setSelectedCategory("All");
    setSelectedFormat("All");
    setSelectedMonth("All");
    setSearchQuery(tag);
    setCurrentPageNum(1);
    setActiveNavKey(`topic:${tag}`);
    scrollToFeed();
  };

  const goToPage = (page: number) => {
    const clamped = Math.max(1, Math.min(totalPages, page));
    setCurrentPageNum(clamped);
    setInlineMediaMode({});
    scrollToFeed();
  };

  const copyPostShareLink = async (post: LinkedInPost) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/content?post=${encodeURIComponent(post.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(post.id);
      window.setTimeout(() => setCopiedId((curr) => (curr === post.id ? null : curr)), 2200);
    } catch {
      setCopiedId(null);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: LINKEDIN_POSTS.length,
      Saved: savedIds.length,
    };
    for (const post of LINKEDIN_POSTS) {
      counts[post.category] = (counts[post.category] ?? 0) + 1;
    }
    return counts;
  }, [savedIds.length]);

  const activeSectionMeta = useMemo(() => {
    if (searchQuery.trim()) {
      return {
        label: `Topic: #${searchQuery.trim()}`,
        sub: `${filteredPosts.length} matching ${filteredPosts.length === 1 ? "post" : "posts"}`,
        icon: <Hash size={17} />,
      };
    }
    if (selectedCategory === "Saved") {
      return {
        label: "Saved Posts",
        sub: `${filteredPosts.length} bookmarked ${filteredPosts.length === 1 ? "post" : "posts"}`,
        icon: <Bookmark size={17} />,
      };
    }
    if (selectedCategory !== "All") {
      return {
        label: selectedCategory,
        sub: `${filteredPosts.length} ${filteredPosts.length === 1 ? "post" : "posts"} in this category`,
        icon: <CategoryIcon category={selectedCategory} size={17} />,
      };
    }
    if (selectedMonth !== "All") {
      return {
        label: `${formatMonthKey(selectedMonth)} Posts`,
        sub: `${filteredPosts.length} ${filteredPosts.length === 1 ? "post" : "posts"} shared`,
        icon: <Calendar size={17} />,
      };
    }
    return {
      label: sortMode === "engaging" ? "Most Popular Posts" : "All Posts",
      sub:
        sortMode === "engaging"
          ? "Ranked by LinkedIn reach & technical engagement"
          : `${LINKEDIN_POSTS.length} total posts · newest first`,
      icon: sortMode === "engaging" ? <TrendingUp size={17} /> : <LayoutGrid size={17} />,
    };
  }, [searchQuery, selectedCategory, selectedMonth, sortMode, filteredPosts.length]);

  const featuredMode: MediaMode = inlineMediaMode[featuredPost?.id ?? ""] ?? "image";
  const feedTransitionKey = `${selectedCategory}|${selectedMonth}|${sortMode}|${viewMode}|${safePage}|${searchQuery.trim()}`;

  const renderSideActiveBg = (key: string) =>
    activeNavKey === key ? (
      <motion.span
        layoutId="li-side-active-bg"
        className="li-side-active-bg"
        transition={reduced ? { duration: 0 } : SPRING_PILL}
        aria-hidden="true"
      />
    ) : null;

  return (
    <main className={`li-page ${sidebarOpen ? "is-sidebar-open" : "is-sidebar-closed"}`}>
      {/* Unified Single Royal-Blue Side Panel (works identically expanded & icon-only collapsed) */}
      <aside
        className={`li-sidebar-unified ${sidebarOpen ? "is-open" : "is-collapsed"}`}
        aria-label="Content studio sections and categories"
      >
        {/* Circular collapse / expand toggle button on the blue/cream seam */}
        <button
          type="button"
          className="li-sidebar-toggle"
          onClick={() => setSidebarOpen((prev) => !prev)}
          aria-expanded={sidebarOpen}
          aria-label={sidebarOpen ? "Collapse side panel" : "Expand side panel"}
          title={sidebarOpen ? "Collapse side panel" : "Expand side panel"}
        >
          {sidebarOpen ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
        </button>

        {/* Unified Header */}
        <div className="li-side-header">
          <button
            type="button"
            className="li-side-brand-badge"
            onClick={() => resetAllFilters(true)}
            title="All Posts"
            aria-label="Go to all posts"
          >
            <Linkedin size={16} />
          </button>
          {sidebarOpen && (
            <div className="li-side-brand-text">
              <strong>Posts &amp; Notes</strong>
              <span>{LINKEDIN_POSTS.length} posts</span>
            </div>
          )}
        </div>

        {/* Unified Scrollable Navigation */}
        <div className="li-side-scroll" role="navigation" aria-label="Filter posts">
          {/* Group 1: Browse */}
          <div className="li-side-group">
            {sidebarOpen && (
              <button
                type="button"
                className="li-side-group-head"
                onClick={() => toggleGroup("dispatches")}
                aria-expanded={openGroups.dispatches}
              >
                <ChevronDown
                  size={12}
                  className={`li-side-chevron ${openGroups.dispatches ? "is-open" : ""}`}
                />
                <span>BROWSE</span>
              </button>
            )}
            <AnimatePresence initial={false}>
              {(openGroups.dispatches || !sidebarOpen) && (
                <motion.div
                  className="li-side-group-body"
                  initial={reduced ? false : { height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={reduced ? undefined : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  <button
                    type="button"
                    className={`li-side-item ${activeNavKey === "all" ? "is-active" : ""}`}
                    onClick={() => resetAllFilters(true)}
                    title={`All Posts (${LINKEDIN_POSTS.length})`}
                  >
                    {renderSideActiveBg("all")}
                    <span className="li-side-item-lead">
                      <LayoutGrid size={16} />
                      {sidebarOpen && <span>All Posts</span>}
                    </span>
                    {sidebarOpen && <small>{LINKEDIN_POSTS.length}</small>}
                  </button>

                  {featuredPost && (
                    <button
                      type="button"
                      className={`li-side-item ${activeNavKey === "todays-pick" ? "is-active" : ""}`}
                      onClick={handleNavTodaysPick}
                      title="Latest Post"
                    >
                      {renderSideActiveBg("todays-pick")}
                      <span className="li-side-item-lead">
                        <Flame size={16} />
                        {sidebarOpen && <span>Latest Post</span>}
                      </span>
                      {sidebarOpen && <small className="li-side-pill-new">NEW</small>}
                    </button>
                  )}

                  <AnimatePresence initial={false}>
                    {savedIds.length > 0 && !leavingSavedId && (
                      <motion.div
                        key="side-saved-item"
                        className="li-side-saved-wrap"
                        initial={
                          reduced
                            ? { opacity: 0 }
                            : { height: 0, opacity: 0, x: -16, scale: 0.9 }
                        }
                        animate={
                          reduced
                            ? { opacity: 1 }
                            : { height: "auto", opacity: 1, x: 0, scale: 1 }
                        }
                        exit={
                          reduced
                            ? { opacity: 0 }
                            : { height: 0, opacity: 0, x: -12, scale: 0.92 }
                        }
                        transition={
                          reduced
                            ? { duration: 0.01 }
                            : {
                                height: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
                                opacity: { duration: 0.24 },
                                x: { type: "spring", stiffness: 360, damping: 26 },
                                scale: { type: "spring", stiffness: 380, damping: 22 },
                              }
                        }
                      >
                        <button
                          type="button"
                          className={`li-side-item li-side-item-saved-appear ${activeNavKey === "cat:Saved" ? "is-active" : ""}`}
                          onClick={() => handleNavCategory("Saved")}
                          title={`Saved Bookmarks (${savedIds.length})`}
                        >
                          {renderSideActiveBg("cat:Saved")}
                          <span className="li-side-item-lead">
                            <Bookmark size={16} />
                            {sidebarOpen && <span>Saved</span>}
                          </span>
                          {sidebarOpen && (
                            <motion.small
                              key={savedIds.length}
                              initial={reduced ? false : { scale: 1.45, color: "#ed8838" }}
                              animate={{ scale: 1, color: "inherit" }}
                              transition={{ type: "spring", stiffness: 420, damping: 20 }}
                            >
                              {savedIds.length}
                            </motion.small>
                          )}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Group 2: Categories (each with its accurate domain icon!) */}
          <div className="li-side-group">
            {sidebarOpen && (
              <button
                type="button"
                className="li-side-group-head"
                onClick={() => toggleGroup("categories")}
                aria-expanded={openGroups.categories}
              >
                <ChevronDown
                  size={12}
                  className={`li-side-chevron ${openGroups.categories ? "is-open" : ""}`}
                />
                <span>CATEGORIES</span>
              </button>
            )}
            <AnimatePresence initial={false}>
              {(openGroups.categories || !sidebarOpen) && (
                <motion.div
                  className="li-side-group-body"
                  initial={reduced ? false : { height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={reduced ? undefined : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                >
                  {LINKEDIN_CATEGORIES.filter((c) => c !== "All").map((cat) => {
                    const key = `cat:${cat}`;
                    return (
                      <button
                        type="button"
                        key={cat}
                        className={`li-side-item ${activeNavKey === key ? "is-active" : ""}`}
                        onClick={() => handleNavCategory(cat)}
                        title={`${cat} (${categoryCounts[cat] ?? 0})`}
                      >
                        {renderSideActiveBg(key)}
                        <span className="li-side-item-lead">
                          <CategoryIcon category={cat} size={16} />
                          {sidebarOpen && <span>{cat}</span>}
                        </span>
                        {sidebarOpen && <small>{categoryCounts[cat] ?? 0}</small>}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Group 3: Archive by Month (quick icon in collapsed mode, full list when expanded) */}
          <div className="li-side-group">
            {sidebarOpen ? (
              <>
                <button
                  type="button"
                  className="li-side-group-head"
                  onClick={() => toggleGroup("months")}
                  aria-expanded={openGroups.months}
                >
                  <ChevronDown
                    size={12}
                    className={`li-side-chevron ${openGroups.months ? "is-open" : ""}`}
                  />
                  <span>BY MONTH</span>
                </button>
                <AnimatePresence initial={false}>
                  {openGroups.months && (
                    <motion.div
                      className="li-side-group-body"
                      initial={reduced ? false : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={reduced ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {availableMonths.map((m) => {
                        const key = `month:${m.key}`;
                        return (
                          <button
                            type="button"
                            key={m.key}
                            className={`li-side-item ${activeNavKey === key ? "is-active" : ""}`}
                            onClick={() => handleNavMonth(m.key)}
                          >
                            {renderSideActiveBg(key)}
                            <span className="li-side-item-lead">
                              <Calendar size={14} />
                              <span>{m.label}</span>
                            </span>
                            <small>{m.count}</small>
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            ) : (
              <div className="li-side-group-body">
                <button
                  type="button"
                  className={`li-side-item ${selectedMonth !== "All" ? "is-active" : ""}`}
                  onClick={() => {
                    if (availableMonths[0]) {
                      handleNavMonth(availableMonths[0].key);
                    }
                    setSidebarOpen(true);
                    setOpenGroups((prev) => ({ ...prev, months: true }));
                  }}
                  title="Archive by Month"
                >
                  {selectedMonth !== "All" && renderSideActiveBg(`month:${selectedMonth}`)}
                  <span className="li-side-item-lead">
                    <Calendar size={16} />
                  </span>
                </button>
                <button
                  type="button"
                  className={`li-side-item ${searchQuery.trim() ? "is-active" : ""}`}
                  onClick={() => {
                    setSidebarOpen(true);
                    setOpenGroups((prev) => ({ ...prev, topics: true }));
                  }}
                  title="Top Topics"
                >
                  <span className="li-side-item-lead">
                    <Hash size={16} />
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Group 4: Top Topics (shown when expanded) */}
          {sidebarOpen && (
            <div className="li-side-group">
              <button
                type="button"
                className="li-side-group-head"
                onClick={() => toggleGroup("topics")}
                aria-expanded={openGroups.topics}
              >
                <ChevronDown
                  size={12}
                  className={`li-side-chevron ${openGroups.topics ? "is-open" : ""}`}
                />
                <span>TOP TOPICS</span>
              </button>
              <AnimatePresence initial={false}>
                {openGroups.topics && (
                  <motion.div
                    className="li-side-group-body li-side-topics"
                    initial={reduced ? false : { height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={reduced ? undefined : { height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {topTopics.map(({ tag }) => (
                      <button
                        type="button"
                        key={tag}
                        className={`li-side-topic-chip ${searchQuery.toLowerCase() === tag.toLowerCase() ? "is-active" : ""}`}
                        onClick={() => handleNavTopic(tag)}
                      >
                        <Hash size={10} />
                        <span>{tag}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Footer author link pinned to bottom of the royal-blue panel */}
        <div className="li-side-footer">
          <a
            href={LINKEDIN_PROFILE.profileUrl}
            target="_blank"
            rel="noreferrer"
            className="li-side-profile-link"
            title="Open Aditya Malviya on LinkedIn"
          >
            <img
              src={asset(LINKEDIN_PROFILE.avatar)}
              alt={LINKEDIN_PROFILE.name}
              className="li-side-avatar"
            />
            {sidebarOpen && (
              <div className="li-side-profile-copy">
                <strong>{LINKEDIN_PROFILE.name}</strong>
                <span>LinkedIn Profile ↗</span>
              </div>
            )}
          </a>
        </div>
      </aside>

      {/* Off-White Cream Main Workspace */}
      <div className="li-workspace">
        {/* Editorial Hero Masthead with Real LinkedIn Impressions & Performance Metrics */}
        <section className="li-hero" aria-labelledby="li-page-heading">
          <div className="li-hero-aura" aria-hidden="true">
            <span className="li-orb li-orb-a" />
            <span className="li-orb li-orb-b" />
          </div>
          <div className="li-rail">
            {/* Mobile-only sidebar toggle bar (hidden on desktop so hero starts cleanly right below navbar) */}
            <div className="li-topbar li-topbar-mobile-only">
              <button
                type="button"
                className="li-mobile-panel-btn"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-expanded={sidebarOpen}
              >
                <FolderKanban size={14} />
                <span>{sidebarOpen ? "Hide panel" : "Sections"}</span>
              </button>
              <a
                href={LINKEDIN_PROFILE.profileUrl}
                target="_blank"
                rel="noreferrer"
                className="li-btn-primary li-topbar-cta"
              >
                <Linkedin size={15} />
                <span>Follow on LinkedIn</span>
                <ArrowUpRight size={15} />
              </a>
            </div>

            <div className="li-hero-grid">
              <div className="li-hero-copy">
                <VaultSticker text="LINKEDIN POSTS" />
                <h1 id="li-page-heading" className="li-hero-title">
                  <RippleWords text="Field notes from" />
                  <br />
                  <span className="li-hero-italic">production</span>
                  <motion.span
                    className="orange li-bouncy-dot"
                    aria-hidden="true"
                    initial={reduced ? false : { y: -26, scaleX: 0.72, scaleY: 1.3, opacity: 0 }}
                    animate={
                      reduced
                        ? { y: 0, opacity: 1 }
                        : {
                            y: [-26, 2, -10, 1, -4, 0],
                            scaleX: [0.72, 1.28, 0.88, 1.12, 0.96, 1],
                            scaleY: [1.3, 0.72, 1.14, 0.88, 1.04, 1],
                            opacity: [0, 1, 1, 1, 1, 1],
                          }
                    }
                    transition={{ duration: 1.1, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  >
                    .
                  </motion.span>
                </h1>
                <p className="li-hero-lead">
                  Real-world PySpark, Azure Databricks, and lakehouse lessons I share on
                  LinkedIn—built from production systems, not textbooks. Tap any post to watch the
                  short video or inspect the full diagram.
                </p>

                {/* Real Performance Highlights + Follow CTA */}
                <div className="li-hero-pills">
                  <a
                    href={LINKEDIN_PROFILE.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="li-btn-primary li-hero-follow-btn"
                  >
                    <Linkedin size={14} />
                    <span>Follow on LinkedIn</span>
                    <ArrowUpRight size={14} />
                  </a>
                  <span className="li-perf-chip">
                    <Eye size={13} />
                    <strong>{LINKEDIN_PERFORMANCE.totalImpressions}</strong> impressions
                  </span>
                  <span className="li-perf-chip">
                    <TrendingUp size={13} />
                    <strong>{LINKEDIN_PERFORMANCE.peakImpressions}</strong> peak reach
                  </span>
                  <span className="li-perf-chip">
                    <BarChart3 size={13} />
                    <strong>{LINKEDIN_PERFORMANCE.sparkSqlMedian}</strong> Spark/SQL median
                  </span>
                </div>
              </div>

              {/* Redesigned Editorial Creator Telemetry Card */}
              <motion.aside
                className="li-author-card li-telemetry-card"
                initial={reduced ? false : { opacity: 0, y: 24, rotate: 0.6 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                aria-label="LinkedIn performance metrics"
              >
                {/* Royal-Blue Editorial Masthead */}
                <div className="li-tel-masthead">
                  <div className="li-tel-identity">
                    <div className="li-tel-avatar-ring">
                      <img
                        src={asset(LINKEDIN_PROFILE.avatar)}
                        alt={LINKEDIN_PROFILE.name}
                        className="li-tel-avatar"
                      />
                      <span className="li-tel-live-dot" aria-hidden="true" />
                    </div>
                    <div className="li-tel-name-block">
                      <span className="li-tel-kicker">
                        LINKEDIN REACH · {LINKEDIN_PERFORMANCE.snapshotDate.toUpperCase()}
                      </span>
                      <strong>{LINKEDIN_PROFILE.name}</strong>
                      <p>Senior Data Engineer · Databricks &amp; Spark</p>
                    </div>
                  </div>
                  <a
                    href={LINKEDIN_PROFILE.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="li-tel-li-badge"
                    aria-label="Open LinkedIn profile"
                    title="Open LinkedIn profile"
                  >
                    <Linkedin size={14} />
                  </a>
                </div>

                {/* Dominant Hero KPI + Animated SVG Reach Sparkline */}
                <div className="li-tel-hero-kpi">
                  <div className="li-tel-hero-num">
                    <span className="li-tel-kpi-label">TOTAL IMPRESSIONS</span>
                    <div className="li-tel-big-value">
                      <Counter value={LINKEDIN_PERFORMANCE.totalImpressions} />
                    </div>
                    <span className="li-tel-benchmark-pill">
                      <TrendingUp size={11} />
                      <span>{LINKEDIN_PERFORMANCE.sparkSqlMedian} Spark/SQL median</span>
                    </span>
                  </div>

                  <div className="li-tel-sparkline-box" aria-hidden="true">
                    <svg viewBox="0 0 132 54" className="li-tel-spark-svg">
                      <defs>
                        <linearGradient id="liSparkFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ed8838" stopOpacity="0.32" />
                          <stop offset="100%" stopColor="#ed8838" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M4 44 C22 40, 32 22, 48 26 C64 30, 74 16, 92 18 C108 20, 116 8, 128 6 L128 52 L4 52 Z"
                        fill="url(#liSparkFill)"
                      />
                      <motion.path
                        d="M4 44 C22 40, 32 22, 48 26 C64 30, 74 16, 92 18 C108 20, 116 8, 128 6"
                        fill="none"
                        stroke="#ed8838"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        initial={reduced ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1.15, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      />
                      <circle cx="128" cy="6" r="3.5" fill="#102b79" stroke="#fffdf7" strokeWidth="1.6" />
                    </svg>
                    <span className="li-tel-spark-caption">Peak 258 reach</span>
                  </div>
                </div>

                {/* Clean 3-Column Scannable Metrics Strip */}
                <div className="li-tel-tri-grid">
                  <div className="li-tel-tri-cell">
                    <div className="li-tel-tri-val">
                      <Counter value={LINKEDIN_PERFORMANCE.peakImpressions} />
                    </div>
                    <span className="li-tel-tri-lbl">Peak Views</span>
                  </div>
                  <div className="li-tel-tri-cell">
                    <div className="li-tel-tri-val">
                      <Counter value={LINKEDIN_PERFORMANCE.medianPerPost} />
                    </div>
                    <span className="li-tel-tri-lbl">Median / Post</span>
                  </div>
                  <div className="li-tel-tri-cell">
                    <div className="li-tel-tri-val">
                      <Counter value={String(LINKEDIN_POSTS.length)} />
                    </div>
                    <span className="li-tel-tri-lbl">Posts</span>
                  </div>
                </div>

                {/* Interactive Monthly Posting Activity Bars */}
                <div className="li-tel-cadence" aria-label="Monthly posting activity">
                  <div className="li-tel-cadence-head">
                    <span>POSTING ACTIVITY</span>
                    <span>MONTHLY POSTS</span>
                  </div>
                  <div className="li-tel-cadence-bars">
                    {[...availableMonths].reverse().map((m) => {
                      const maxCount = Math.max(...availableMonths.map((x) => x.count), 1);
                      const pct = Math.max(18, Math.round((m.count / maxCount) * 100));
                      const activeMonth = selectedMonth === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          className={`li-tel-bar-col ${activeMonth ? "is-active" : ""}`}
                          onClick={() => handleNavMonth(m.key)}
                          title={`${m.label}: ${m.count} posts — click to filter`}
                        >
                          <span className="li-tel-bar-count">{m.count}</span>
                          <span className="li-tel-bar-track">
                            <motion.span
                              className="li-tel-bar-fill"
                              initial={reduced ? false : { height: 0 }}
                              animate={{ height: `${pct}%` }}
                              transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                            />
                          </span>
                          <span className="li-tel-bar-lbl">{m.label.split(" ")[0]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Verification Footer Strip */}
                <div className="li-tel-footer">
                  <span>
                    <strong>{LINKEDIN_PERFORMANCE.publishedVerified}</strong> verified
                  </span>
                  <span className="li-tel-dot">·</span>
                  <span>
                    <strong>{LINKEDIN_PERFORMANCE.reactions}</strong> reactions
                  </span>
                  <span className="li-tel-dot">·</span>
                  <span>
                    <strong>{LINKEDIN_PERFORMANCE.interactionRate}</strong> rate
                  </span>
                  <span className="li-tel-dot">·</span>
                  <span>
                    <strong>{LINKEDIN_PERFORMANCE.profileViewers}</strong> viewers
                  </span>
                </div>
              </motion.aside>
            </div>
          </div>
        </section>

        {/* Today's / Latest Featured Spotlight Card */}
        <AnimatePresence initial={false}>
          {showSpotlight && featuredPost && (
            <motion.section
              ref={spotlightSectionRef}
              key="spotlight-section"
              className="li-spotlight-section"
              aria-label="Today's featured LinkedIn post"
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -14 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="li-rail">
                <Reveal>
                  <article className="li-spotlight-card">
                    <div className="li-spotlight-body">
                      <div className="li-card-badges">
                        <span className="li-pin-badge">LATEST POST</span>
                        <span className="li-format-badge">{featuredPost.format}</span>
                        {featuredPost.highlightMetric && (
                          <span className="li-metric-pill">{featuredPost.highlightMetric}</span>
                        )}
                      </div>
                      <h2>
                        <button
                          type="button"
                          className="li-title-btn"
                          onClick={() =>
                            featuredPost.video
                              ? setCardMediaMode(
                                  featuredPost.id,
                                  featuredMode === "video" ? "image" : "video",
                                )
                              : openPost(featuredPost.id)
                          }
                        >
                          {featuredPost.title}
                        </button>
                      </h2>
                      <p className="li-spotlight-hook">{featuredPost.hook}</p>
                      <p className="li-spotlight-excerpt">{featuredPost.body[0]}</p>

                      <div className="li-tags">
                        {featuredPost.tags.map((tag) => (
                          <button
                            type="button"
                            key={tag}
                            className="li-tag"
                            onClick={() => handleNavTopic(tag)}
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>

                      <div className="li-spotlight-footer">
                        <div className="li-meta-inline">
                          <span>{featuredPost.date}</span>
                          <span>·</span>
                          <span>
                            <Clock size={12} /> {featuredPost.readTime}
                          </span>
                        </div>
                        <div className="li-card-actions">
                          <button
                            type="button"
                            className={`li-icon-btn ${savedIds.includes(featuredPost.id) ? "is-saved" : ""}`}
                            onClick={() => toggleSave(featuredPost.id)}
                            aria-label={
                              savedIds.includes(featuredPost.id) ? "Remove bookmark" : "Save post"
                            }
                            aria-pressed={savedIds.includes(featuredPost.id)}
                          >
                            <Bookmark
                              size={15}
                              fill={savedIds.includes(featuredPost.id) ? "currentColor" : "none"}
                            />
                          </button>
                          <button
                            type="button"
                            className="li-icon-btn"
                            onClick={() => copyPostShareLink(featuredPost)}
                            aria-label="Copy link to post"
                          >
                            {copiedId === featuredPost.id ? <Check size={15} /> : <Copy size={15} />}
                          </button>
                          <button
                            type="button"
                            className="li-read-btn"
                            onClick={() => openPost(featuredPost.id)}
                          >
                            <span>Read full post</span>
                            <ArrowRight size={15} />
                          </button>
                          <a
                            href={featuredPost.linkedinUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="li-ext-btn"
                            aria-label="Open post on LinkedIn"
                          >
                            <Linkedin size={14} />
                            <span>LinkedIn</span>
                            <ArrowUpRight size={13} />
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Zero-crop Spotlight Media Stage with animated Video <-> Image switch */}
                    {(featuredPost.image || featuredPost.video) && (
                      <div className="li-spotlight-media">
                        <div className="li-spotlight-browser">
                          <span>FEATURED POST · {featuredPost.category.toUpperCase()}</span>
                          {featuredPost.video && featuredPost.image && (
                            <div className="li-media-switch" role="group" aria-label="Switch media view">
                              <button
                                type="button"
                                className={featuredMode === "video" ? "is-active" : ""}
                                onClick={() => setCardMediaMode(featuredPost.id, "video")}
                              >
                                {featuredMode === "video" && (
                                  <motion.span
                                    layoutId="li-spotlight-media-pill"
                                    className="li-switch-pill-bg"
                                    transition={reduced ? { duration: 0 } : SPRING_PILL}
                                  />
                                )}
                                <span className="li-switch-label">
                                  <Film size={12} />
                                  <span>Video</span>
                                </span>
                              </button>
                              <button
                                type="button"
                                className={featuredMode === "image" ? "is-active" : ""}
                                onClick={() => setCardMediaMode(featuredPost.id, "image")}
                              >
                                {featuredMode === "image" && (
                                  <motion.span
                                    layoutId="li-spotlight-media-pill"
                                    className="li-switch-pill-bg"
                                    transition={reduced ? { duration: 0 } : SPRING_PILL}
                                  />
                                )}
                                <span className="li-switch-label">
                                  <ImageIcon size={12} />
                                  <span>Image</span>
                                </span>
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="li-spotlight-stage">
                          <AnimatePresence mode="wait">
                            {featuredMode === "video" && featuredPost.video ? (
                              <motion.div
                                key="spotlight-video"
                                className="li-stage-motion"
                                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -8 }}
                                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                              >
                                <ThemedVideoPlayer
                                  src={asset(featuredPost.video)}
                                  poster={featuredPost.image ? asset(featuredPost.image) : undefined}
                                  title={featuredPost.title}
                                />
                              </motion.div>
                            ) : (
                              <motion.button
                                key="spotlight-image"
                                type="button"
                                className="li-stage-trigger"
                                onClick={() =>
                                  featuredPost.video
                                    ? setCardMediaMode(featuredPost.id, "video")
                                    : openPost(featuredPost.id)
                                }
                                whileTap={reduced ? undefined : { scale: 0.985 }}
                                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                                aria-label={`Play video for ${featuredPost.title}`}
                              >
                                {featuredPost.image && (
                                  <img
                                    src={asset(featuredPost.image)}
                                    alt={featuredPost.imageAlt ?? featuredPost.title}
                                    loading="eager"
                                  />
                                )}
                                {featuredPost.video && (
                                  <span className="li-play-badge">
                                    <Play size={16} fill="currentColor" />
                                    <span>Play video</span>
                                  </span>
                                )}
                              </motion.button>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    )}
                  </article>
                </Reveal>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Active Section Header + Filter Bar + Square Post Grid */}
        <section ref={feedSectionRef} className="li-feed-section" aria-label="All LinkedIn posts">
          <div className="li-rail">
            {/* Animated Active Section Header so every panel click clearly displays its section */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`sec-hdr-${activeSectionMeta.label}-${sortMode}`}
                className="li-active-section-banner"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="li-active-section-lead">
                  <span className="li-active-section-icon">{activeSectionMeta.icon}</span>
                  <div>
                    <h2>{activeSectionMeta.label}</h2>
                    <p>{activeSectionMeta.sub}</p>
                  </div>
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    className="li-reset-pill"
                    onClick={() => resetAllFilters(false)}
                  >
                    <X size={13} />
                    <span>Show all {LINKEDIN_POSTS.length}</span>
                  </button>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="li-toolbar li-toolbar-ref">
              <div className="li-filter-field li-filter-search-field">
                <label className="li-field-label" htmlFor="li-search-input">
                  Search
                </label>
                <div className="li-search-box">
                  <Search size={15} className="li-search-icon" />
                  <input
                    id="li-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setActiveNavKey(e.target.value.trim() ? `topic:${e.target.value.trim()}` : "all");
                    }}
                    placeholder="Name of post, Spark, Delta, Radar..."
                    aria-label="Search LinkedIn posts"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="li-search-clear"
                      onClick={() => {
                        setSearchQuery("");
                        setActiveNavKey("all");
                      }}
                      aria-label="Clear search"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>

              <div className="li-filter-field">
                <label className="li-field-label" htmlFor="li-cat-select">
                  Category
                </label>
                <ThemedDropdown
                  id="li-cat-select"
                  label="Category"
                  value={selectedCategory}
                  reduced={reduced}
                  leadingIcon={
                    selectedCategory === "All" ? (
                      <LayoutGrid size={14} />
                    ) : selectedCategory === "Saved" ? (
                      <Bookmark size={14} />
                    ) : (
                      <CategoryIcon category={selectedCategory} size={14} />
                    )
                  }
                  options={[
                    ...LINKEDIN_CATEGORIES.map((cat) => ({
                      value: cat,
                      label: cat === "All" ? "All Categories" : cat,
                      count: categoryCounts[cat] ?? 0,
                      icon:
                        cat === "All" ? (
                          <LayoutGrid size={14} />
                        ) : (
                          <CategoryIcon category={cat} size={14} />
                        ),
                    })),
                    ...(savedIds.length > 0
                      ? [
                          {
                            value: "Saved",
                            label: "Saved",
                            count: savedIds.length,
                            icon: <Bookmark size={14} />,
                          },
                        ]
                      : []),
                  ]}
                  onChange={(next) => {
                    const cat = next as CategoryFilter;
                    setSelectedCategory(cat);
                    setActiveNavKey(cat === "All" ? "all" : `cat:${cat}`);
                  }}
                />
              </div>

              <div className="li-filter-field">
                <label className="li-field-label" htmlFor="li-month-select">
                  Published Month
                </label>
                <ThemedDropdown
                  id="li-month-select"
                  label="Published Month"
                  value={selectedMonth}
                  reduced={reduced}
                  leadingIcon={<Calendar size={14} />}
                  options={[
                    {
                      value: "All",
                      label: "All dates",
                      count: LINKEDIN_POSTS.length,
                      icon: <Calendar size={14} />,
                    },
                    ...availableMonths.map((m) => ({
                      value: m.key,
                      label: m.label,
                      count: m.count,
                      icon: <Calendar size={14} />,
                    })),
                  ]}
                  onChange={(next) => {
                    setSelectedMonth(next);
                    setActiveNavKey(next === "All" ? "all" : `month:${next}`);
                  }}
                />
              </div>

              <div className="li-right-controls">
                {/* Animated Sliding Pill for Newest / Top */}
                <div className="li-segmented" role="group" aria-label="Sort posts">
                  <button
                    type="button"
                    className={sortMode === "newest" ? "is-active" : ""}
                    onClick={() => setSortMode("newest")}
                  >
                    {sortMode === "newest" && (
                      <motion.span
                        layoutId="li-sort-pill"
                        className="li-seg-pill"
                        transition={reduced ? { duration: 0 } : SPRING_PILL}
                      />
                    )}
                    <span className="li-seg-label">Newest</span>
                  </button>
                  <button
                    type="button"
                    className={sortMode === "engaging" ? "is-active" : ""}
                    onClick={() => setSortMode("engaging")}
                  >
                    {sortMode === "engaging" && (
                      <motion.span
                        layoutId="li-sort-pill"
                        className="li-seg-pill"
                        transition={reduced ? { duration: 0 } : SPRING_PILL}
                      />
                    )}
                    <span className="li-seg-label">Top</span>
                  </button>
                </div>

                {/* Animated Sliding Pill for Grid / Stream */}
                <div className="li-segmented" role="group" aria-label="Switch layout view">
                  <button
                    type="button"
                    className={viewMode === "grid" ? "is-active" : ""}
                    onClick={() => setViewMode("grid")}
                    aria-label="Card grid view"
                    title="Card grid"
                  >
                    {viewMode === "grid" && (
                      <motion.span
                        layoutId="li-view-pill"
                        className="li-seg-pill"
                        transition={reduced ? { duration: 0 } : SPRING_PILL}
                      />
                    )}
                    <span className="li-seg-label">
                      <LayoutGrid size={14} />
                    </span>
                  </button>
                  <button
                    type="button"
                    className={viewMode === "feed" ? "is-active" : ""}
                    onClick={() => setViewMode("feed")}
                    aria-label="Stream view"
                    title="Stream view"
                  >
                    {viewMode === "feed" && (
                      <motion.span
                        layoutId="li-view-pill"
                        className="li-seg-pill"
                        transition={reduced ? { duration: 0 } : SPRING_PILL}
                      />
                    )}
                    <span className="li-seg-label">
                      <List size={14} />
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Smooth Animated Section Transition for Posts Grid / Stream */}
            {paginatedPosts.length === 0 && (!showSpotlight || hasActiveFilters) ? (
              <motion.div
                key={`empty-${feedTransitionKey}`}
                className="li-empty-state"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="li-empty-kicker">NO MATCHING POSTS</p>
                <h3>
                  {selectedCategory === "Saved"
                    ? "You haven't bookmarked any posts yet."
                    : "Nothing matched that filter."}
                </h3>
                <p>
                  {selectedCategory === "Saved"
                    ? "Tap the bookmark icon on any post to build your own reading list."
                    : "Try clearing your search or resetting the side panel filters."}
                </p>
                <button
                  type="button"
                  className="li-btn-primary"
                  onClick={() => resetAllFilters(false)}
                >
                  Show all posts
                </button>
              </motion.div>
            ) : (
              <motion.div
                key={feedTransitionKey}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
                animate={
                  leavingSavedId
                    ? reduced
                      ? { opacity: 0 }
                      : { opacity: 0, y: -12, scale: 0.975 }
                    : { opacity: 1, y: 0, scale: 1 }
                }
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              >
                  <div className={`li-posts-container is-${viewMode}`}>
                    {paginatedPosts.map((post, index) => {
                      const isSaved = savedIds.includes(post.id);
                      const isExpanded = Boolean(expandedFeedIds[post.id]);
                      const isCopied = copiedId === post.id;
                      const cardMode: MediaMode = inlineMediaMode[post.id] ?? "image";
                      const verifiedViews = VERIFIED_IMPRESSIONS[post.id];

                      return (
                        <motion.article
                          key={post.id}
                          className={`li-post-card tone-${post.accentTone ?? "blue"} ${cardMode === "video" ? "is-playing-video" : ""}`}
                          initial={reduced ? false : { opacity: 0, y: 20, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={
                            reduced
                              ? { duration: 0 }
                              : {
                                  duration: 0.34,
                                  ease: [0.22, 1, 0.36, 1],
                                  delay: Math.min(index, 8) * 0.03,
                                }
                          }
                        >
                          {/* Square 1:1 Zero-Crop Media Box with Portfolio-Themed Video Player */}
                          {(post.image || post.video) && (
                            <div className="li-card-media-box">
                              <AnimatePresence mode="wait">
                                {cardMode === "video" && post.video ? (
                                  <motion.div
                                    key="card-video"
                                    className="li-card-video-wrap"
                                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 6 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -6 }}
                                    transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                                  >
                                    <ThemedVideoPlayer
                                      src={asset(post.video)}
                                      poster={post.image ? asset(post.image) : undefined}
                                      title={post.title}
                                      compact
                                    />
                                  </motion.div>
                                ) : (
                                  <motion.button
                                    key="card-image"
                                    type="button"
                                    className="li-card-thumb-btn"
                                    onClick={() =>
                                      post.video
                                        ? setCardMediaMode(post.id, "video")
                                        : openPost(post.id)
                                    }
                                    whileTap={reduced ? undefined : { scale: 0.975 }}
                                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                                    aria-label={`Play video for ${post.title}`}
                                  >
                                    {post.image && (
                                      <img
                                        src={asset(post.image)}
                                        alt={post.imageAlt ?? post.title}
                                        loading="lazy"
                                      />
                                    )}
                                    {post.video && (
                                      <span className="li-card-play-pill" aria-hidden="true">
                                        <Play size={12} fill="currentColor" />
                                        <span>Play</span>
                                      </span>
                                    )}
                                  </motion.button>
                                )}
                              </AnimatePresence>

                              {/* Video / Image Switcher Pill */}
                              {post.video && post.image && (
                                <div
                                  className={`li-card-media-toggle ${cardMode === "video" ? "is-visible" : ""}`}
                                  role="group"
                                  aria-label="Switch between video and image"
                                >
                                  <button
                                    type="button"
                                    className={cardMode === "video" ? "is-active" : ""}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setCardMediaMode(post.id, "video");
                                    }}
                                    title="Watch video"
                                  >
                                    <Film size={11} />
                                    <span>Video</span>
                                  </button>
                                  <button
                                    type="button"
                                    className={cardMode === "image" ? "is-active" : ""}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setCardMediaMode(post.id, "image");
                                    }}
                                    title="Show image"
                                  >
                                    <ImageIcon size={11} />
                                    <span>Image</span>
                                  </button>
                                </div>
                              )}

                              {/* Subtle frosted engagement/meta overlay on hover */}
                              {cardMode === "image" && (
                                <div className="li-card-media-overlay">
                                  {post.stats && (post.stats.reactions || post.stats.comments) ? (
                                    <div className="li-overlay-stats">
                                      <span>
                                        <Heart size={12} /> {post.stats.reactions ?? 0}
                                      </span>
                                      <span>
                                        <MessageSquare size={12} /> {post.stats.comments ?? 0}
                                      </span>
                                      <span>
                                        <Repeat2 size={12} /> {post.stats.reposts ?? 0}
                                      </span>
                                    </div>
                                  ) : (
                                    <div className="li-overlay-stats">
                                      <span>{post.format}</span>
                                      <span>·</span>
                                      <span>{post.readTime}</span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="li-card-body">
                            <div className="li-card-eyebrow">
                              <span className="li-category-label">{post.category}</span>
                              <div className="li-eyebrow-right">
                                {sortMode === "engaging" && verifiedViews && (
                                  <span className="li-views-pill">
                                    <Eye size={10} />
                                    {verifiedViews}
                                  </span>
                                )}
                                <span className="li-format-badge">{post.format}</span>
                              </div>
                            </div>

                            <h3>
                              <button
                                type="button"
                                className="li-title-btn"
                                onClick={() =>
                                  post.video
                                    ? setCardMediaMode(
                                        post.id,
                                        cardMode === "video" ? "image" : "video",
                                      )
                                    : openPost(post.id)
                                }
                              >
                                {post.title}
                              </button>
                            </h3>

                            <p className="li-card-hook">{post.hook}</p>

                            {viewMode === "feed" && (
                              <div className="li-feed-inline">
                                {(isExpanded ? post.body : post.body.slice(0, 2)).map(
                                  (paragraph, pIdx) => (
                                    <p key={pIdx}>{paragraph}</p>
                                  ),
                                )}
                                {post.body.length > 2 && (
                                  <button
                                    type="button"
                                    className="li-see-more"
                                    onClick={() => toggleFeedExpand(post.id)}
                                  >
                                    {isExpanded ? "Show less" : "...see more"}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          <footer className="li-card-footer">
                            {viewMode === "feed" ? (
                              <div className="li-card-author-inline">
                                <img
                                  src={asset(LINKEDIN_PROFILE.avatar)}
                                  alt={LINKEDIN_PROFILE.name}
                                  className="li-card-avatar-sm"
                                />
                                <div className="li-card-author-meta">
                                  <strong>{LINKEDIN_PROFILE.name}</strong>
                                  <span>{post.date}</span>
                                </div>
                              </div>
                            ) : (
                              <span className="li-card-date-compact">{post.date}</span>
                            )}

                            <div className="li-card-actions">
                              <button
                                type="button"
                                className={`li-icon-btn ${isSaved ? "is-saved" : ""}`}
                                onClick={() => toggleSave(post.id)}
                                aria-label={isSaved ? "Remove bookmark" : "Save post"}
                                aria-pressed={isSaved}
                                title={isSaved ? "Saved" : "Save"}
                              >
                                <Bookmark size={14} fill={isSaved ? "currentColor" : "none"} />
                              </button>
                              <button
                                type="button"
                                className="li-icon-btn"
                                onClick={() => copyPostShareLink(post)}
                                aria-label="Copy post link"
                                title={isCopied ? "Link copied!" : "Copy link"}
                              >
                                {isCopied ? <Check size={14} /> : <Copy size={14} />}
                              </button>
                              <button
                                type="button"
                                className="li-read-btn"
                                onClick={() => openPost(post.id)}
                              >
                                <span>Read</span>
                                <ArrowRight size={13} />
                              </button>
                              <a
                                href={post.linkedinUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="li-ext-btn"
                                aria-label={`Open ${post.title} on LinkedIn`}
                              >
                                <Linkedin size={13} />
                                <ArrowUpRight size={12} />
                              </a>
                            </div>
                          </footer>
                        </motion.article>
                      );
                    })}
                  </div>

                  {/* Pagination Bar */}
                  {totalPages > 1 && (
                    <div className="li-pagination" aria-label="Pagination">
                      <span className="li-pagination-count">
                        <strong>
                          {(safePage - 1) * PAGE_SIZE + 1}–
                          {Math.min(safePage * PAGE_SIZE, gridPosts.length)}
                        </strong>{" "}
                        / {gridPosts.length} posts
                      </span>
                      <div className="li-pagination-controls">
                        <span className="li-page-pill">{safePage}</span>
                        <span className="li-page-of">of {totalPages}</span>
                        <button
                          type="button"
                          className="li-page-btn"
                          disabled={safePage <= 1}
                          onClick={() => goToPage(safePage - 1)}
                          aria-label="Previous page"
                        >
                          <ChevronLeft size={15} />
                        </button>
                        <button
                          type="button"
                          className="li-page-btn"
                          disabled={safePage >= totalPages}
                          onClick={() => goToPage(safePage + 1)}
                          aria-label="Next page"
                        >
                          <ChevronRight size={15} />
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
            )}
          </div>
        </section>

        {/* Bottom Royal Blue CTA Band with seamless liquid wave edge matching main Contact section */}
        <LiquidSectionWave edge="top" seed={5.2} />
        <section className="li-bottom-cta blue-section" aria-label="Connect on LinkedIn">
          <div className="li-rail">
            <Reveal className="li-bottom-cta-inner">
              <div>
                <VaultSticker text="KEEP READING" light />
                <h2>
                  Want the next post <br />
                  <span className="li-cta-accent">in your feed</span>
                  <span className="orange">?</span>
                </h2>
                <p>
                  Follow me on LinkedIn for production PySpark lessons, Azure Databricks
                  architecture breakdowns, and weekly data engineering updates—or jump back to
                  explore my projects.
                </p>
              </div>
              <div className="li-bottom-actions">
                <a
                  href={LINKEDIN_PROFILE.profileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="li-btn-cream"
                >
                  <Linkedin size={16} />
                  <span>Follow on LinkedIn</span>
                  <ArrowUpRight size={16} />
                </a>
                <button
                  type="button"
                  className="li-btn-outline-light"
                  onClick={() => onBackToPortfolio("projects")}
                >
                  <span>Explore Portfolio Projects</span>
                  <ArrowUpRight size={16} />
                </button>
              </div>
            </Reveal>
          </div>
        </section>
      </div>

      {/* Full Post Reader Modal (with themed inline video player + Video/Image toggle) */}
      <dialog
        ref={dialogRef}
        data-lenis-prevent
        className="li-reader-dialog"
        aria-labelledby="li-reader-title"
        onCancel={(event) => {
          event.preventDefault();
          closePost();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closePost();
        }}
      >
        <AnimatePresence>
          {activePost && (
            <motion.div
              key={activePost.id}
              data-lenis-prevent
              className="li-reader-panel"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 36, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="li-reader-topbar">
                <div className="li-reader-badges">
                  <span className="li-format-badge">{activePost.format}</span>
                  <span className="li-category-label">{activePost.category}</span>
                  {activePost.video && activePost.image && (
                    <div
                      className="li-media-switch li-media-switch-reader"
                      role="group"
                      aria-label="Switch media view"
                    >
                      <button
                        type="button"
                        className={readerMediaMode === "video" ? "is-active" : ""}
                        onClick={() => setReaderMediaMode("video")}
                      >
                        <Film size={12} />
                        <span>Video</span>
                      </button>
                      <button
                        type="button"
                        className={readerMediaMode === "image" ? "is-active" : ""}
                        onClick={() => setReaderMediaMode("image")}
                      >
                        <ImageIcon size={12} />
                        <span>Image</span>
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className="li-reader-close"
                  onClick={closePost}
                  aria-label="Close post reader"
                  autoFocus
                >
                  <X size={20} />
                </button>
              </div>

              <div ref={readerScrollRef} data-lenis-prevent className="li-reader-scroll">
                <div
                  className={`li-reader-layout ${activePost.video || activePost.image ? "" : "is-single"}`}
                >
                  <div className="li-reader-left">
                    <div className="li-reader-author">
                      <img
                        src={asset(LINKEDIN_PROFILE.avatar)}
                        alt={LINKEDIN_PROFILE.name}
                        className="li-card-avatar"
                      />
                      <div>
                        <strong>{LINKEDIN_PROFILE.name}</strong>
                        <span>
                          {activePost.date} · {activePost.readTime}
                        </span>
                      </div>
                    </div>

                    <div className="li-reader-topic-row">
                      <span className="li-category-label">{activePost.category}</span>
                      <span className="li-format-badge">{activePost.format}</span>
                    </div>

                    <h2 id="li-reader-title" className="li-reader-title">
                      {activePost.title}
                    </h2>
                    {activePost.hook.trim() !== activePost.title.trim() && (
                      <p className="li-reader-hook">{activePost.hook}</p>
                    )}

                    <div className="li-reader-body">
                      {activePost.body.map((paragraph, idx) => (
                        <p key={idx}>{paragraph}</p>
                      ))}
                    </div>

                    {activePost.takeaway && activePost.takeaway.trim() && (
                      <div className="li-reader-takeaway">
                        <span>KEY TAKEAWAY</span>
                        <p>{activePost.takeaway}</p>
                      </div>
                    )}

                    <div className="li-tags">
                      {activePost.tags.map((tag) => (
                        <button
                          type="button"
                          key={tag}
                          className="li-tag"
                          onClick={() => {
                            handleNavTopic(tag);
                            closePost();
                          }}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  {(activePost.video || activePost.image) && (
                    <div className="li-reader-right">
                      <figure className="li-reader-figure">
                        <AnimatePresence mode="wait">
                          {readerMediaMode === "video" && activePost.video ? (
                            <motion.div
                              key="reader-video"
                              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                              transition={{ duration: 0.25 }}
                            >
                              <ThemedVideoPlayer
                                src={asset(activePost.video)}
                                poster={activePost.image ? asset(activePost.image) : undefined}
                                title={activePost.title}
                              />
                            </motion.div>
                          ) : (
                            activePost.image && (
                              <motion.img
                                key="reader-image"
                                src={asset(activePost.image)}
                                alt={activePost.imageAlt ?? activePost.title}
                                initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                                transition={{ duration: 0.25 }}
                              />
                            )
                          )}
                        </AnimatePresence>
                      </figure>
                    </div>
                  )}
                </div>
              </div>

              <div className="li-reader-footer">
                <div className="li-reader-nav">
                  <button
                    type="button"
                    className="li-nav-step"
                    disabled={activePostIndex <= 0}
                    onClick={() => {
                      if (activePostIndex > 0) {
                        const prev = filteredPosts[activePostIndex - 1];
                        setActivePostId(prev.id);
                        setReaderMediaMode(prev.video ? "video" : "image");
                      }
                    }}
                  >
                    <ArrowLeft size={14} />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    className="li-nav-step"
                    disabled={activePostIndex < 0 || activePostIndex >= filteredPosts.length - 1}
                    onClick={() => {
                      if (activePostIndex >= 0 && activePostIndex < filteredPosts.length - 1) {
                        const next = filteredPosts[activePostIndex + 1];
                        setActivePostId(next.id);
                        setReaderMediaMode(next.video ? "video" : "image");
                      }
                    }}
                  >
                    <span>Next</span>
                    <ArrowRight size={14} />
                  </button>
                </div>

                <div className="li-reader-actions">
                  <button
                    type="button"
                    className={`li-icon-btn ${savedIds.includes(activePost.id) ? "is-saved" : ""}`}
                    onClick={() => toggleSave(activePost.id)}
                    aria-label={savedIds.includes(activePost.id) ? "Remove bookmark" : "Save post"}
                  >
                    <Bookmark
                      size={15}
                      fill={savedIds.includes(activePost.id) ? "currentColor" : "none"}
                    />
                  </button>
                  <button
                    type="button"
                    className="li-icon-btn"
                    onClick={() => copyPostShareLink(activePost)}
                    aria-label="Copy share link"
                  >
                    {copiedId === activePost.id ? <Check size={15} /> : <Copy size={15} />}
                  </button>
                  <a
                    href={activePost.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="li-btn-primary"
                  >
                    <Linkedin size={15} />
                    <span>Discuss on LinkedIn</span>
                    <ArrowUpRight size={15} />
                  </a>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </dialog>
    </main>
  );
}
