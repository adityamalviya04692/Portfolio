export const SECTION_ROUTES = [
  "about",
  "skills",
  "education",
  "experience",
  "projects",
  "research",
  "freelance",
  "contact",
] as const;

export const STATIC_ROUTES = [
  ...SECTION_ROUTES,
  "profile",
  "content",
  "linkedin",
  "posts",
  "freelance-draft",
] as const;

export type AppPage = "home" | "linkedin" | "draft";

export type ParsedRoute = {
  page: AppPage;
  section: string | null;
  postId: string | null;
  canonicalPath: string;
  needsCanonicalReplace: boolean;
};

const RAW_BASE = import.meta.env.BASE_URL || "/Portfolio/";
export const BASE_PATH = RAW_BASE.endsWith("/") ? RAW_BASE : `${RAW_BASE}/`;
const BASE_NO_TRAIL = BASE_PATH.slice(0, -1);

function normalizeSection(slug: string): string | null {
  const lower = slug.toLowerCase();
  if (lower === "profile") return "about";
  if ((SECTION_ROUTES as readonly string[]).includes(lower)) return lower;
  return null;
}

function isContentSlug(slug: string): boolean {
  const lower = slug.toLowerCase();
  return lower === "content" || lower === "linkedin" || lower === "posts";
}

/**
 * Builds a clean, hash-free URL path under BASE_PATH (e.g. "/Portfolio/about", "/Portfolio/content?post=xyz").
 * Preserves existing non-route query params (such as ?ref=..., ?theme=..., ?me=1).
 */
export function buildRouteUrl(
  route: string | null,
  options?: { postId?: string | null; preserveSearch?: boolean },
): string {
  const params = options?.preserveSearch === false
    ? new URLSearchParams()
    : new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");

  params.delete("__route");
  if (options?.postId !== undefined) {
    if (options.postId) params.set("post", options.postId);
    else params.delete("post");
  } else if (route !== "content") {
    params.delete("post");
  }

  const slug = !route || route === "home" ? "" : route.replace(/^\/+|\/+$/g, "").toLowerCase();
  const pathname = slug ? `${BASE_PATH}${slug}` : BASE_PATH;
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function getRouteHref(route?: string | null, postId?: string | null): string {
  const slug = !route || route === "home" ? "" : route.replace(/^\/+|\/+$/g, "").toLowerCase();
  const pathname = slug ? `${BASE_PATH}${slug}` : BASE_PATH;
  if (postId) return `${pathname}?post=${encodeURIComponent(postId)}`;
  return pathname;
}

/**
 * Parses clean path routes (/Portfolio/about, /Portfolio/content?post=...),
 * legacy hash routes (/Portfolio/#about, /Portfolio/#/content?post=...),
 * and encoded hash routes (/Portfolio/%23projects).
 */
export function parseRoute(loc: Location = window.location): ParsedRoute {
  const rawPathname = loc.pathname || BASE_PATH;
  const params = new URLSearchParams(loc.search);
  let rawHash = loc.hash || "";

  // Strip BASE_PATH prefix to inspect the relative route segment.
  let relPath = rawPathname;
  if (rawPathname === BASE_NO_TRAIL) {
    relPath = "";
  } else if (rawPathname.startsWith(BASE_PATH)) {
    relPath = rawPathname.slice(BASE_PATH.length);
  }
  try {
    relPath = decodeURIComponent(relPath);
  } catch {
    /* keep raw */
  }
  const cleanRel = relPath.replace(/^\/+|\/+$/g, "");

  // Handle encoded hash segments like /Portfolio/%23projects
  if (!rawHash && cleanRel.startsWith("#")) {
    rawHash = cleanRel;
  }

  // 1) Legacy hash routing takes precedence if present (e.g. old bookmarks / shared links).
  if (rawHash && rawHash !== "#") {
    const hashQueryIdx = rawHash.indexOf("?");
    const hashPathPart = (hashQueryIdx >= 0 ? rawHash.slice(0, hashQueryIdx) : rawHash)
      .replace(/^#\/?/, "")
      .replace(/\/+$/, "")
      .toLowerCase();
    const hashParams = hashQueryIdx >= 0 ? new URLSearchParams(rawHash.slice(hashQueryIdx + 1)) : null;

    if (hashParams) {
      hashParams.forEach((value, key) => {
        if (!params.has(key)) params.set(key, value);
      });
    }

    if (hashPathPart === "freelance-draft") {
      params.delete("post");
      const qs = params.toString();
      return {
        page: "draft",
        section: null,
        postId: null,
        canonicalPath: `${BASE_PATH}freelance-draft${qs ? `?${qs}` : ""}`,
        needsCanonicalReplace: true,
      };
    }

    if (isContentSlug(hashPathPart)) {
      const postId = params.get("post");
      const qs = params.toString();
      return {
        page: "linkedin",
        section: null,
        postId,
        canonicalPath: `${BASE_PATH}content${qs ? `?${qs}` : ""}`,
        needsCanonicalReplace: true,
      };
    }

    if (hashPathPart === "" || hashPathPart === "home") {
      params.delete("post");
      const qs = params.toString();
      return {
        page: "home",
        section: hashPathPart === "home" ? "home" : null,
        postId: null,
        canonicalPath: `${BASE_PATH}${qs ? `?${qs}` : ""}`,
        needsCanonicalReplace: true,
      };
    }

    const mappedSection = normalizeSection(hashPathPart);
    if (mappedSection) {
      params.delete("post");
      const qs = params.toString();
      return {
        page: "home",
        section: mappedSection,
        postId: null,
        canonicalPath: `${BASE_PATH}${mappedSection}${qs ? `?${qs}` : ""}`,
        needsCanonicalReplace: true,
      };
    }
  }

  // 2) Clean path routing (/Portfolio/about, /Portfolio/content, etc.)
  const firstSegment = (cleanRel.split("/")[0] || "").toLowerCase();
  const hasTrailingSlashOnRoute = Boolean(cleanRel) && rawPathname.endsWith("/");
  const hadExtraSegments = cleanRel.includes("/");
  const hadUppercase = cleanRel !== cleanRel.toLowerCase();
  const hadEncodedHash = rawPathname.includes("%23");

  if (!firstSegment || firstSegment === "home") {
    params.delete("post");
    const qs = params.toString();
    const canonicalPath = `${BASE_PATH}${qs ? `?${qs}` : ""}`;
    return {
      page: "home",
      section: firstSegment === "home" ? "home" : null,
      postId: null,
      canonicalPath,
      needsCanonicalReplace: rawPathname + loc.search + loc.hash !== canonicalPath,
    };
  }

  if (firstSegment === "freelance-draft") {
    params.delete("post");
    const qs = params.toString();
    const canonicalPath = `${BASE_PATH}freelance-draft${qs ? `?${qs}` : ""}`;
    return {
      page: "draft",
      section: null,
      postId: null,
      canonicalPath,
      needsCanonicalReplace:
        hasTrailingSlashOnRoute || hadExtraSegments || hadUppercase || hadEncodedHash || Boolean(loc.hash),
    };
  }

  if (isContentSlug(firstSegment)) {
    const postId = params.get("post");
    const qs = params.toString();
    const canonicalPath = `${BASE_PATH}content${qs ? `?${qs}` : ""}`;
    return {
      page: "linkedin",
      section: null,
      postId,
      canonicalPath,
      needsCanonicalReplace:
        firstSegment !== "content" || hasTrailingSlashOnRoute || hadExtraSegments || hadUppercase || hadEncodedHash || Boolean(loc.hash),
    };
  }

  const section = normalizeSection(firstSegment);
  if (section) {
    params.delete("post");
    const qs = params.toString();
    const canonicalPath = `${BASE_PATH}${section}${qs ? `?${qs}` : ""}`;
    return {
      page: "home",
      section,
      postId: null,
      canonicalPath,
      needsCanonicalReplace:
        firstSegment !== section || hasTrailingSlashOnRoute || hadExtraSegments || hadUppercase || hadEncodedHash || Boolean(loc.hash),
    };
  }

  // Unknown path under /Portfolio/ falls back cleanly to home.
  params.delete("post");
  const qs = params.toString();
  const canonicalPath = `${BASE_PATH}${qs ? `?${qs}` : ""}`;
  return {
    page: "home",
    section: null,
    postId: null,
    canonicalPath,
    needsCanonicalReplace: true,
  };
}
