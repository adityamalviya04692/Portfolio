import { ArrowRight, ArrowUpRight, Clock, Linkedin } from "lucide-react";
import {
  LINKEDIN_PREVIEW_POSTS,
  LINKEDIN_PREVIEW_PROFILE,
  LINKEDIN_TOTAL_COUNT,
} from "../data/linkedinPreview";
import { RippleWords } from "./HeadingRipples";
import { Reveal } from "./MotionSystem";
import { VaultSticker } from "./VaultSectionBadge";
import "./LinkedInPostsPage.css";

const asset = (path: string) =>
  path.startsWith("https://") || path.startsWith("http://")
    ? path
    : `${import.meta.env.BASE_URL}${path}`;

interface ContentSectionProps {
  onExploreAll: (postId?: string) => void;
}

export default function ContentSection({ onExploreAll }: ContentSectionProps) {
  const previewPosts = LINKEDIN_PREVIEW_POSTS;

  return (
    <section
      id="content"
      className="content-section"
      aria-labelledby="content-heading"
    >
      <div className="section-wrap">
        <Reveal className="section-heading">
          <div>
            <VaultSticker text="LINKEDIN CONTENT" />
            <h2 id="content-heading">
              <RippleWords text="Content" suffix={<span className="orange">.</span>} />
            </h2>
          </div>
          <p>
            LinkedIn deep dives, Spark tuning breakdowns, and 3-day tech radar
            <br />
            dispatches from production data engineering.
          </p>
        </Reveal>

        <div className="content-preview-grid">
          {previewPosts.map((post, idx) => (
            <Reveal key={post.id} delay={idx * 0.06}>
              <article
                className={`content-preview-card ${idx === 0 ? "is-featured" : ""}`}
              >
                <div className="content-preview-top">
                  <span className="li-format-badge">{post.format}</span>
                  {post.highlightMetric && (
                    <span className="li-metric-pill">{post.highlightMetric}</span>
                  )}
                </div>

                {post.image && idx === 0 && (
                  <button
                    type="button"
                    className="content-preview-thumb"
                    onClick={() => onExploreAll(post.id)}
                    aria-label={`Read ${post.title}`}
                  >
                    <img
                      src={asset(post.image)}
                      alt={post.imageAlt ?? post.title}
                      loading="lazy"
                    />
                  </button>
                )}

                <span className="li-category-label">{post.category}</span>
                <h3>
                  <button
                    type="button"
                    className="li-title-btn"
                    onClick={() => onExploreAll(post.id)}
                  >
                    {post.title}
                  </button>
                </h3>
                <p className="content-preview-hook">{post.hook}</p>

                <div className="content-preview-footer">
                  <span className="li-meta-inline">
                    {post.date} · <Clock size={11} /> {post.readTime}
                  </span>
                  <button
                    type="button"
                    className="content-preview-open"
                    onClick={() => onExploreAll(post.id)}
                  >
                    Read <ArrowRight size={13} />
                  </button>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal className="content-section-cta">
          <div className="content-cta-copy">
            <span className="content-cta-kicker">
              <Linkedin size={13} /> {LINKEDIN_PREVIEW_PROFILE.cadence.toUpperCase()}
            </span>
            <p>
              Browse all <strong>{LINKEDIN_TOTAL_COUNT} dispatches</strong> with
              topic filters, search, bookmarks, and LinkedIn stream mode.
            </p>
          </div>
          <div className="content-cta-buttons">
            <button
              type="button"
              className="li-btn-primary"
              onClick={() => onExploreAll()}
            >
              <span>Explore full Content section</span>
              <ArrowUpRight size={16} />
            </button>
            <a
              href={LINKEDIN_PREVIEW_PROFILE.profileUrl}
              target="_blank"
              rel="noreferrer"
              className="li-btn-secondary"
            >
              <Linkedin size={15} />
              <span>Follow on LinkedIn</span>
              <ArrowUpRight size={15} />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
