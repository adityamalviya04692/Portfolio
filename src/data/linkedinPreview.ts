import portfolioData from "./portfolio.json";
import publishedPosts from "./linkedinPublished.json";
import excludedPosts from "./linkedinExcluded.json";
import type { LinkedInCategory, LinkedInFormat, LinkedInPost } from "./linkedinPosts";

export interface LinkedInPreviewPost {
  id: string;
  title: string;
  hook: string;
  category: LinkedInCategory;
  format: LinkedInFormat;
  date: string;
  readTime: string;
  highlightMetric?: string;
  image?: string;
  imageAlt?: string;
}

const baseProfileUrl = portfolioData.profile.social.linkedin.replace(/\/+$/, "");

export const LINKEDIN_PREVIEW_PROFILE = {
  profileUrl: `${baseProfileUrl}/`,
  cadence: "4-Day Cycle · Deep Dives & Tech Radar",
};

const ARCHIVED_POST_COUNT = 131;

const excludedIds = new Set(excludedPosts.excludedIds ?? []);
const excludedActivityIds = new Set((excludedPosts.excludedActivityIds ?? []).map(String));

function normalizeHookKey(post: LinkedInPost): string {
  return String(post.title || post.hook || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 110);
}

const activePublished = (() => {
  const sorted = [...(publishedPosts as LinkedInPost[])].sort(
    (a, b) =>
      (b.isoDate ?? "").localeCompare(a.isoDate ?? "") ||
      (b.sentAt ?? "").localeCompare(a.sentAt ?? ""),
  );
  const kept: LinkedInPost[] = [];
  const seenHooks = new Map<string, number[]>();
  for (const post of sorted) {
    if (excludedIds.has(post.id)) continue;
    const act = post.linkedinUrl?.match(/\d{16,}/)?.[0];
    if (act && excludedActivityIds.has(act)) continue;
    const key = normalizeHookKey(post);
    const ts = Date.parse(post.sentAt || `${post.isoDate}T00:00:00Z`) || 0;
    const prev = key ? seenHooks.get(key) ?? [] : [];
    if (key && prev.some((t) => Math.abs(t - ts) <= 72 * 3600 * 1000)) continue;
    kept.push(post);
    if (key) {
      prev.push(ts);
      seenHooks.set(key, prev);
    }
  }
  return kept;
})();

export const LINKEDIN_TOTAL_COUNT = ARCHIVED_POST_COUNT + activePublished.length;

export const LINKEDIN_PREVIEW_POSTS: LinkedInPreviewPost[] = activePublished
  .slice(0, 3)
  .map((post) => ({
    id: post.id,
    title: post.title,
    hook: post.hook,
    category: post.category,
    format: post.format,
    date: post.date,
    readTime: post.readTime,
    highlightMetric: post.highlightMetric,
    image: post.image,
    imageAlt: post.imageAlt ?? post.title,
  }));
