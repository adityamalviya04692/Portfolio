import portfolioData from "./portfolio.json";
import type { LinkedInCategory, LinkedInFormat } from "./linkedinPosts";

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

export const LINKEDIN_TOTAL_COUNT = 131;

export const LINKEDIN_PREVIEW_POSTS: LinkedInPreviewPost[] = [
  {
    id: "2026-11-28-scopeddeltarepair",
    title: "Reprocess one bad business-day partition",
    hook: "One day’s files were corrected. Do you really need to rewrite the whole month?",
    category: "Spark & Databricks",
    format: "Deep Dive",
    date: "Nov 28, 2026",
    readTime: "2 min read",
    image: "content/2026-11-28-scopeddeltarepair.jpg",
    imageAlt: "Reprocess one bad business-day partition — infographic visual",
  },
  {
    id: "2026-11-27-missingfilegate",
    title: "Find a missing file before downstream refresh",
    hook: "The copy activity is green. The downstream refresh is still waiting on a third file.",
    category: "Lakehouse & Architecture",
    format: "Deep Dive",
    date: "Nov 27, 2026",
    readTime: "2 min read",
    image: "content/2026-11-27-missingfilegate.jpg",
    imageAlt: "Find a missing file before downstream refresh — infographic visual",
  },
  {
    id: "2026-11-26-schemadrift",
    title: "Keep schema drift from reaching Silver",
    hook: "A supplier adds currency and starts sending \"N/A\" in amount. Should either change reach Silver?",
    category: "Spark & Databricks",
    format: "Deep Dive",
    date: "Nov 26, 2026",
    readTime: "2 min read",
    image: "content/2026-11-26-schemadrift.jpg",
    imageAlt: "Keep schema drift from reaching Silver — infographic visual",
  },
];
