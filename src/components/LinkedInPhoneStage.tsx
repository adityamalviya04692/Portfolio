import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, Github, Maximize2 } from "lucide-react";
import {
  LINKEDIN_PROFILE as profile,
  type LinkedInPost,
} from "../data/linkedinPosts";
import { useIntroState, useMotionPreference } from "./MotionSystem";
import { onBeat } from "./beat";
import "./LinkedInPhoneStage.css";

type Phase = "enter" | "launch" | "loading" | "profile" | "tap" | "post";
const asset = (path: string) =>
  /^https?:/.test(path) ? path : import.meta.env.BASE_URL + path;
const homeApps = [
  ["GitHub", ""],
  ["Azure", "azure-portal"],
  ["Databricks", "azure-databricks"],
  ["VS Code", "vs-code"],
  ["Python", "python"],
  ["Power BI", "power-bi"],
  ["Spark", "apache-spark"],
  ["Delta Lake", "delta-lake"],
  ["SQL Server", "ms-sql-server"],
  ["DevOps", "azure-devops"],
  ["Data Factory", "azure-data-factory-adf"],
  ["LinkedIn", ""],
  ["Git", "git"],
  ["Copilot", "github-copilot"],
  ["ChatGPT", "chatgpt"],
] as const;
const handArt = asset("assets/linkedin-grip.webp");
// Fetched as soon as this code is there, long before the page is opened.
new Image().src = handArt;
const profileLink = {
  href: profile.profileUrl,
  target: "_blank",
  rel: "noopener noreferrer",
};
const url = profile.profileUrl.replace(/^https:\/\/|\/$/g, "");

// Semi-implicit Euler with bounded substeps keeps interrupted gestures continuous.
function spring(position = 0) {
  let velocity = 0;
  return (target: number, dt: number, frequency: number, damping = 0.91) => {
    while (dt > 0) {
      const h = Math.min(dt, 1 / 120);
      velocity +=
        h *
        (frequency ** 2 * (target - position) -
          2 * damping * frequency * velocity);
      position += velocity * h;
      dt -= h;
    }
    return position;
  };
}

export default function LinkedInPhoneStage({
  featuredPost: post,
  latestRef: latest,
  metrics,
}: {
  featuredPost: LinkedInPost;
  latestRef: React.RefObject<HTMLButtonElement>;
  metrics: React.ReactNode;
}) {
  const { reduced } = useMotionPreference();
  const ready = useIntroState().introPhase === "complete";
  const wrap = useRef<HTMLDivElement>(null),
    screen = useRef<HTMLDivElement>(null),
    art = useRef<HTMLDivElement>(null),
    thumb = useRef<HTMLDivElement>(null);
  const reader = useRef<HTMLDivElement>(null),
    back = useRef<HTMLButtonElement>(null);
  const [phase, setPhase] = useState<Phase>(reduced ? "profile" : "enter");
  const redraw = useRef<() => void>(() => {});
  const current = useRef(phase);
  const elapsed = useRef(0);
  function go(next: Phase) {
    elapsed.current = 0;
    current.current = next;
    setPhase(next);
  }

  const [imageOpen, setImageOpen] = useState(false);
  const imageBack = useRef<HTMLButtonElement>(null);
  const thumbnail = useRef<HTMLButtonElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  function returnToPost() {
    setImageOpen(false);
    if (detail.current) detail.current.inert = false;
    thumbnail.current?.focus({preventScroll:true});
  }
  useEffect(() => {
    if (detail.current) detail.current.inert = imageOpen;
    if (imageOpen) imageBack.current?.focus({preventScroll:true});
  }, [imageOpen]);
  const [expanded, setExpanded] = useState(false);
  const focused = phase === "post";
  const opening = phase === "enter" || phase === "launch";
  const showProfile = phase === "profile" || phase === "tap";
  function open() {
    if (current.current === "tap") return;
    go(reduced ? "post" : "tap");
  }
  function close() {
    go("profile");
    latest.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (!ready) return;
    const host = wrap.current!,
      plane = screen.current!,
      hand = art.current!,
      surface = hand.parentElement!,
      finger = thumb.current!;
    const beats = host.querySelectorAll<HTMLElement>(".lip-beat");
    const joint = hand.querySelector<HTMLElement>(".lip-joint")!;
    const reach = host.querySelector<HTMLElement>(".lip-board")!;
    const sheet = reach.querySelector<HTMLElement>(".lip-reach")!;
    const lowerEdge = spring(current.current === "post" ? 1 : 0);
    const pane = host.closest<HTMLElement>(".spaces-content");
    // From where the board lies in its page, wherever that page is at the moment.
    const wayOut = () => {
      let left = reach.offsetLeft;
      for (let node: HTMLElement | null = host; node && node !== pane; node = node.offsetParent as HTMLElement | null) left += node.offsetLeft;
      return window.innerWidth - left + 24;
    };
    let travel = wayOut();
    let width = surface.clientWidth,
      height = surface.clientHeight;
    if (reduced && current.current !== "post") go("profile");
    const enter = spring(current.current === "enter" ? 0 : 1),
      zoom = spring(current.current === "post" ? 1 : 0);
    const press = spring(),
      tilt = spring(),
      slide = spring(current.current === "post" ? 1 : 0);
    let pointer = 0,
      time = 0,
      last = 0,
      frame = 0,
      rest: (() => void) | null = null,
      visible = false;
    const reveal = spring(current.current === "enter" ? 0 : 1);
    /** Where the hand is: away from 1 (out of sight) to 0, and how far the post is opened. */
    const pose = (away: number, focus: number, touch: number, lean: number, at: number) => {
      const breathe = reduced ? 0 : Math.sin(at * 1.7) * (1 - focus);
      const compact = width / height < 0.96;
      const x =
        width * ((compact ? 0.39 : 0.27) * (1 - focus) + 0.46 * focus) +
        away * (width + 270);
      const y =
        height * (0.526 - 0.026 * focus + 0.27 * away) +
        breathe * 4 +
        touch * 2;
      const scale = (height / 1090) * (1 + 0.25 * focus - 0.16 * away);
      return `translate3d(${x - 553}px,${y - 413}px,0) perspective(1700px) rotateY(${away * 30 + lean * 3}deg) rotateX(${away * 8 + breathe}deg) rotateZ(${4.5 - focus * 2 + away * 14 + breathe * 0.55 - touch * 0.7}deg) scale(${scale})`;
    };
    // It comes in at the busiest moment there is, so the browser gets the whole way at once and needs nobody after that.
    let coming: Animation | undefined;
    const comeIn = () => {
      const way = spring();
      const steps = Array.from({ length: 46 }, (_, i) => ({ transform: pose(1 - way(1, i && 1 / 30, 7, 0.83), 0, 0, 0, i / 30) }));
      coming = hand.animate(steps, { duration: 1500 });
      coming.onfinish = () => { coming = undefined; };
    };
    function tick(now: number) {
      const late = last ? (now - last) / 1000 : 0;
      const dt = coming ? late : Math.min(0.1, late);
      last = now;
      if (!coming && !reduced && current.current === "enter" && !time) comeIn();
      time += dt;
      elapsed.current += dt;
      const exiting = pane?.classList.contains("anim-exit-right");
      const state = current.current;
      // One continuous circular reveal per button, with a short hold at full fill.
      if (state === "profile" && !reduced) {
        beats.forEach((wave, index) => {
          const t = (elapsed.current + index * 1.9) % 3.8;
          const phase = Math.max(0, Math.min(1, t / .82, (1.95 - t) / .82));
          const radius = 36 * (1 - Math.cos(Math.PI * phase));
          wave.style.clipPath = `circle(${radius}% at 50% 50%)`;
        });
      }

      const retract = exiting;
      const tapped = state === "tap" || state === "launch";
      const arrival = reduced
        ? 1
        : enter(retract ? 0 : 1, dt, retract ? 12 : 7, 0.83);
      const focus = reduced
        ? Number(state === "post")
        : zoom(state === "post" && !exiting ? 1 : 0, dt, 9, 0.86);
      const touch = reduced
        ? 0
        : press(tapped && !exiting && arrival > 0.92 ? 1 : 0, dt, 19, 1);
      const panel = reduced
        ? focus
        : slide(state === "post" && !exiting ? 1 : 0, dt, 14, 1);

      const appOpen = ["profile", "tap", "post"].includes(state);
      const cover = reduced ? 1 : reveal(appOpen ? 1 : 0, dt, 14, 1);
      plane.style.setProperty(
        "--cover",
        (cover > 0.999 ? 0 : (1 - cover) * 101) + "%",
      );
      plane.style.setProperty(
        "--panel",
        String(panel < 0.001 ? 0 : panel > 0.999 ? 1 : panel),
      );
      // The phone, fingers and live UI share the source image's 1774 × 887 coordinate space.
      // Follow the same spring in both directions without restarting a CSS transition.
      const progress = Math.min(1, Math.max(0, focus));
      reach.style.transform = `translate3d(${progress * travel}px,0,0)`;
      // The pin follows the board. The free edge lags, overshoots and settles.
      // Positive rotation swings the bottom left. Keep hover on its own transform.
      const lag = reduced ? 0 : progress - lowerEdge(progress, dt, 12, 0.32);
      const angle = 12 * Math.tanh(lag * 2.6);
      sheet.style.rotate = Math.abs(angle) < 0.01 ? "none" : `${angle}deg`;
      const lean = reduced ? 0 : tilt(pointer, dt, 8);
      if (!coming) hand.style.transform = pose(1 - arrival, focus, touch, lean, time);
      // Pivot at the thumb base. Lift before crossing the bezel and settle on the target.
      const lift = Math.sin(Math.PI * touch);
      joint.style.opacity = String(Math.min(1, touch * 3));
      const bend = Math.min(1, touch * 3);
      joint.style.translate = `0 ${(1 - bend) * 26}px`;
      finger.style.setProperty("--skin-start", (78 - 9 * bend) + "%");
      finger.style.setProperty("--skin-end", (94 - 16 * bend) + "%");
      finger.style.transform = `rotate(${-91 * touch}deg) scale(${1 + 0.055 * lift - 0.015 * touch})`;
      if (!hand.hasAttribute("data-drawn")) hand.setAttribute("data-drawn", "");
      if (!exiting) {
        if (state === "enter" && arrival > 0.97 && elapsed.current > 1.1)
          go("launch");
        if (tapped && touch > 0.986 && arrival > 0.95)
          go(state === "tap" ? "post" : "loading");
        if (state === "loading" && elapsed.current > 0.75) go("profile");
      } else if (state !== "profile") go("profile");
      if (!visible || reduced) return;
      // Held still in the hand it only breathes, and that goes at an easy pace.
      const held =
        state === "profile" && arrival > 0.999 && focus < 0.001 && touch < 0.001 && cover > 0.999 &&
        Math.abs(lean - pointer) < 0.01;
      if (held) rest ??= onBeat(tick);
      else {
        rest?.();
        rest = null;
        frame = requestAnimationFrame(tick);
      }
    }
    function restart() {
      cancelAnimationFrame(frame);
      rest?.();
      rest = null;
      last = 0;
      if (visible && loaded) frame = requestAnimationFrame(tick);
    }
    // Wait until the visitor can see the tap, especially below the mobile headline.
    let loaded = false,
      active = true;
    const image = hand.querySelector("img")!;
    image
      .decode()
      .catch(() => {})
      .then(() => {
        if (!active) return;
        loaded = true;
        restart();
      });
    let started = reduced;
    const observer = new IntersectionObserver(
      (entries) => {
        // Several may come at once when the page was busy: only the last one is how things stand.
        const entry = entries[entries.length - 1];
        if (
          entry.intersectionRatio >= 0.3 ||
          entry.intersectionRect.height >= window.innerHeight * 0.4
        )
          started = true;
        visible = entry.isIntersecting && started;
        if (!visible && ["tap", "post"].includes(current.current))
          go("profile");
        restart();
      },
      { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5] },
    );
    observer.observe(host);
    redraw.current = restart;
    const resize = new ResizeObserver(() => {
      travel = wayOut();
      width = surface.clientWidth;
      height = surface.clientHeight;
      restart();
    });
    resize.observe(surface);
    const move = (event: PointerEvent) => {
      pointer = (event.clientX / window.innerWidth) * 2 - 1;
    };
    const reset = () => {
      pointer = 0;
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", reset);
    return () => {
      cancelAnimationFrame(frame);
      coming?.cancel();
      rest?.();
      active = false;
      observer.disconnect();
      resize.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", reset);
    };
  }, [reduced, ready]);

  useEffect(() => {
    if (reduced) redraw.current();
    if (!focused) setImageOpen(false);
    if (!focused && phase !== "tap") return;
    if (focused) {
      setExpanded(false);
      reader.current?.scrollTo(0, 0);
      back.current?.focus({ preventScroll: true });
      const stage = art.current?.parentElement;
      const bounds = stage?.getBoundingClientRect();
      if (
        bounds &&
        (bounds.top < 40 || bounds.bottom + 50 > window.innerHeight)
      )
        stage?.scrollIntoView({
          block: "center",
          behavior: reduced ? "instant" : "smooth",
        });
    }
    function away(e: Event) {
      if (!screen.current?.contains(e.target as Node)) go("profile");
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (detail.current?.inert) returnToPost();
      else close();
    };
    const retreat = () => {
      go("profile");
    };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", key);
    window.addEventListener("blur", retreat);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", key);
      window.removeEventListener("blur", retreat);
    };
  }, [focused, phase, reduced]);

  return (
    <div className="lip-wrap" ref={wrap} data-phase={phase}>
      <div className="lip-board">{metrics}</div>
      <div className="lip-stage-shell">
        <div className="lip-hand" ref={art}>
          <div className="lip-screen-plane" ref={screen}>
            <div
              className={
                "lip-phone-os" +
                (opening || phase === "loading" ? " is-splash" : "")
              }
            >
              <div className="lip-statusbar" aria-hidden="true">
                <span className="lip-time">9:41</span>
                <span className="lip-island" />
                <span className="lip-sys-icons">
                  <span className="lip-bars">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="lip-battery">
                    <i />
                  </span>
                </span>
              </div>
              <div className="lip-viewport">
                <div className="lip-app-screen lip-home" aria-hidden={!opening}>
                  {homeApps.map(([name, icon]) =>
                    name === "LinkedIn" ? (
                      <button
                        key={name}
                        tabIndex={opening ? 0 : -1}
                        onClick={() => go("launch")}
                        aria-label="Open LinkedIn"
                      >
                        <b>in</b>
                        {name}
                      </button>
                    ) : (
                      <span key={name} aria-hidden="true">
                        {icon ? (
                          <img
                            src={asset("assets/skills/" + icon + ".svg")}
                            alt=""
                          />
                        ) : (
                          <Github size={32} fill="white" />
                        )}
                        {name}
                      </span>
                    ),
                  )}
                </div>
                <div
                  className="lip-app-screen lip-splash-screen"
                  aria-hidden={phase !== "loading"}
                >
                  <div className="lip-splash-logo">
                    Linked<span className="lip-splash-in">in</span>
                  </div>
                  <div className="lip-splash-bar-track">
                    <div className="lip-splash-bar-fill" />
                  </div>
                  <a
                    {...profileLink}
                    tabIndex={phase === "loading" ? 0 : -1}
                    className="lip-splash-url"
                  >
                    {url}
                  </a>
                </div>
                <div
                  className="lip-app-screen lip-profile"
                  aria-hidden={!showProfile}
                  onClick={(e) => {
                    if (
                      showProfile &&
                      !(e.target as Element).closest("a,button")
                    )
                      open();
                  }}
                >
                  <a
                    {...profileLink}
                    tabIndex={showProfile ? 0 : -1}
                    className="lip-url-bar"
                  >
                    {url}
                  </a>
                  <a
                    {...profileLink}
                    tabIndex={showProfile ? 0 : -1}
                    className="lip-identity"
                  >
                    <img
                      className="lip-cover"
                      src={asset("assets/linkedin-banner.png")}
                      alt=""
                    />
                    <img
                      className="lip-photo"
                      src={asset(profile.avatar)}
                      alt=""
                    />
                    <strong>
                      {profile.name} <ArrowUpRight size={17} />
                    </strong>
                  </a>
                  <p>{profile.headline}</p>
                  <small>Mumbai, India</small>
                  <div className="lip-buttons">
                    <a {...profileLink} tabIndex={showProfile ? 0 : -1}>
                      Profile <ArrowUpRight size={15} />
                      <span className="lip-beat" aria-hidden="true">Profile <ArrowUpRight size={15} /></span>
                    </a>
                    <button
                      ref={latest}
                      tabIndex={showProfile ? 0 : -1}
                      onClick={open}
                    >
                      Latest post
                      <span className="lip-beat" aria-hidden="true">Latest post</span>
                    </button>
                  </div>
                  <div className="lip-preview">
                    <small>{post.date}</small>
                    <strong>{post.title}</strong>
                    {post.image && <img src={asset(post.image)} alt="" />}
                  </div>
                </div>
                <div
                  ref={detail} className="lip-app-screen lip-detail"
                  aria-hidden={!focused}
                >
                  <button
                    ref={back}
                    tabIndex={focused ? 0 : -1}
                    onClick={close}
                  >
                    <ChevronLeft /> Back
                  </button>
                  <div
                    className="lip-reader"
                    ref={reader}
                    data-lenis-prevent
                    tabIndex={focused ? 0 : -1}
                  >
                    <a {...profileLink} tabIndex={focused ? 0 : -1}>
                      <img src={asset(profile.avatar)} alt="" />
                      {profile.name}
                    </a>
                    <small>{post.date}</small>
                    <h3>{post.title}</h3>
                    {expanded && (
                      <div id="phone-post-body">
                        {post.hook !== post.title && <p>{post.hook}</p>}
                        {post.body.map((line, i) => (
                          <p key={i}>{line}</p>
                        ))}
                        {post.takeaway && <p>{post.takeaway}</p>}
                        <p>
                          {post.tags
                            .filter((t) => !/^\d+$/.test(t))
                            .map((t) => "#" + t)
                            .join(" ")}
                        </p>
                      </div>
                    )}
                    <button
                      className="lip-more"
                      tabIndex={focused ? 0 : -1}
                      aria-expanded={expanded}
                      onClick={() => {
                        if (expanded) reader.current?.scrollTo(0, 0);
                        setExpanded(!expanded);
                      }}
                    >
                      {expanded ? "Show less" : "Read more"}
                    </button>
                    {post.image && (
                      <button
                        className="lip-enlarge"
                        tabIndex={focused ? 0 : -1}
                        aria-label="View image on phone"
                        ref={thumbnail} onClick={() => setImageOpen(true)}
                      >
                        <img
                          src={asset(post.image)}
                          alt={post.imageAlt || post.title}
                        />
                        <Maximize2 size={30} />
                      </button>
                    )}
                    {focused && post.video && (
                      <video src={asset(post.video)} playsInline controls />
                    )}
                    <a
                      href={post.linkedinUrl}
                      tabIndex={focused ? 0 : -1}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View on LinkedIn <ArrowUpRight size={16} />
                    </a>
                  </div>
                </div>
                {post.image && (
                  <div className="lip-app-screen lip-image-viewer" aria-hidden={!imageOpen} data-lenis-prevent>
                    <button ref={imageBack} tabIndex={imageOpen ? 0 : -1} onClick={returnToPost} aria-label="Back to post">
                      <ChevronLeft /> Back
                    </button>
                    <img src={asset(post.image)} alt={post.imageAlt || post.title} />
                  </div>
                )}
              </div>
              <div className="lip-glass-sheen" />
            </div>
          </div>
          <img className="lip-fingertips" src={handArt} alt="" draggable={false} />
          <img className="lip-sleeve" src={handArt} alt="" draggable={false} />
          <div
            className="lip-joint"
            aria-hidden="true"
            style={{ backgroundImage: `url(${handArt})` }}
          />
          <div
            className="lip-thumb"
            aria-hidden="true"
            ref={thumb}
            style={{ backgroundImage: `url(${handArt})` }}
          />
        </div>
      </div>
    </div>
  );
}
