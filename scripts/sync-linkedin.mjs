import { readFile, writeFile } from "node:fs/promises";

const feedPath = "src/data/linkedinPublished.json";
const excludedPath = "src/data/linkedinExcluded.json";

const feed = JSON.parse(await readFile(feedPath, "utf8"));
const archive = await readFile("src/data/linkedinPosts.ts", "utf8");
const excluded = JSON.parse(await readFile(excludedPath, "utf8").catch(() => '{"excludedIds":[],"excludedActivityIds":[]}'));

const excludedIds = new Set(excluded.excludedIds ?? []);
const excludedActivityIds = new Set((excluded.excludedActivityIds ?? []).map(String));

function extractActivityId(url = "") {
  return String(url).match(/\d{16,}/)?.[0] ?? null;
}

function isExcluded(post) {
  if (excludedIds.has(post.id)) return true;
  const act = extractActivityId(post.linkedinUrl);
  return Boolean(act && excludedActivityIds.has(act));
}

function normalizeHookKey(post) {
  const raw = String(post.title || post.hook || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return raw.slice(0, 110);
}

/**
 * When a post is deleted & reposted with an improved image/text using the same
 * opening title/hook within 72 hours, automatically keep only the newest sentAt.
 */
function dedupeLatestReposts(posts) {
  const sorted = [...posts].sort(
    (a, b) =>
      String(b.sentAt ?? b.isoDate ?? "").localeCompare(String(a.sentAt ?? a.isoDate ?? "")) ||
      String(b.isoDate ?? "").localeCompare(String(a.isoDate ?? "")),
  );
  const kept = [];
  const seenKeys = new Map();
  const seenActivities = new Set();

  for (const post of sorted) {
    if (isExcluded(post)) continue;

    const act = extractActivityId(post.linkedinUrl);
    if (act && seenActivities.has(act)) continue;

    const hookKey = normalizeHookKey(post);
    const ts = Date.parse(post.sentAt || `${post.isoDate}T00:00:00Z`) || 0;
    const prevTsList = hookKey ? seenKeys.get(hookKey) ?? [] : [];
    const isDuplicateRepost = hookKey && prevTsList.some((prevTs) => Math.abs(prevTs - ts) <= 72 * 3600 * 1000);
    if (isDuplicateRepost) continue;

    kept.push(post);
    if (act) seenActivities.add(act);
    if (hookKey) {
      prevTsList.push(ts);
      seenKeys.set(hookKey, prevTsList);
    }
  }
  return kept;
}

function isPermanentMediaUrl(url = "") {
  return String(url).startsWith("https://raw.githubusercontent.com/") || !String(url).startsWith("http");
}

const known = new Map(feed.map((post) => [post.id, post]));
const seenBufferIds = new Set();
const nextPosts = [];

const query = `query Published($after: String) {
  posts(first: 100, after: $after, input: {
    organizationId: "6aeed29f48ec9c0f4c8f9ce1",
    filter: {status: [sent], channelIds: ["6aeed425e29c69a171903f3e"]}
  }) {
    edges { node { id text sentAt externalLink assets { mimeType source thumbnail } } }
    pageInfo { hasNextPage endCursor }
  }
}`;

let after = null;
do {
  const response = await fetch("https://api.buffer.com", {
    method: "POST",
    headers: { Authorization: "Bearer " + process.env.BUFFER_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { after } }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error("Buffer returned HTTP " + response.status);
  const result = await response.json();
  if (result.errors?.length) throw new Error(result.errors.map((error) => error.message).join(", "));
  const { edges, pageInfo } = result.data.posts;

  for (const { node } of edges) {
    const id = "linkedin-" + node.id;
    seenBufferIds.add(id);
    if (!node.sentAt || !node.text?.trim()) continue;
    if (excludedIds.has(id)) continue;

    const activityId = extractActivityId(node.externalLink ?? "");
    if (activityId && excludedActivityIds.has(activityId)) continue;

    const date = new Date(node.sentAt);
    const isoDate = date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const [hook, ...body] = node.text.trim().split(/\n\s*\n/);
    const imageAsset = node.assets.find((asset) => asset.mimeType?.startsWith("image/"));
    const videoAsset = node.assets.find((asset) => asset.mimeType?.startsWith("video/"));
    const existing = known.get(id);

    if (existing) {
      // Keep permanent GitHub-hosted media URLs over Buffer S3 links if already mapped,
      // while refreshing text, dates, and newly updated media/URLs from Buffer.
      const nextImage =
        existing.image && isPermanentMediaUrl(existing.image)
          ? existing.image
          : (imageAsset?.source ?? videoAsset?.thumbnail ?? existing.image);
      const nextVideo =
        existing.video && isPermanentMediaUrl(existing.video)
          ? existing.video
          : (videoAsset?.source ?? existing.video);

      nextPosts.push({
        ...existing,
        sentAt: node.sentAt,
        isoDate,
        date: date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          timeZone: "Asia/Kolkata",
        }),
        linkedinUrl: /^https:\/\/(?:www\.)?linkedin\.com\/(?:posts|feed\/update)\//i.test(node.externalLink ?? "")
          ? node.externalLink
          : existing.linkedinUrl,
        image: nextImage,
        video: nextVideo,
      });
      continue;
    }

    if (!/^https:\/\/(?:www\.)?linkedin\.com\/(?:posts|feed\/update)\//i.test(node.externalLink ?? "")) continue;
    if (activityId && archive.includes(activityId)) continue;

    nextPosts.push({
      id,
      title: hook.split("\n")[0],
      hook,
      body,
      takeaway: "",
      category: "Deep Dives",
      format: videoAsset ? "Video" : "Breakdown",
      sentAt: node.sentAt,
      isoDate,
      date: date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }),
      readTime: Math.max(1, Math.ceil(node.text.split(/\s+/).length / 200)) + " min",
      tags: [...node.text.matchAll(/(?:^|\s)#(\w+)/g)].map((match) => match[1]),
      linkedinUrl: node.externalLink,
      image: imageAsset?.source ?? videoAsset?.thumbnail ?? undefined,
      video: videoAsset?.source ?? undefined,
    });
  }
  after = pageInfo.hasNextPage ? pageInfo.endCursor : null;
} while (after);

// Keep any non-Buffer manual seed entries, but automatically prune `linkedin-*` posts
// that are no longer returned by Buffer's full paginated `sent` scan.
for (const oldPost of feed) {
  if (!oldPost.id?.startsWith("linkedin-") && !isExcluded(oldPost)) {
    nextPosts.push(oldPost);
  }
}

const finalFeed = dedupeLatestReposts(nextPosts);
await writeFile(feedPath, JSON.stringify(finalFeed, null, 2) + "\n");
console.log(`Synced ${finalFeed.length} published posts (Buffer sent seen: ${seenBufferIds.size}, excluded IDs: ${excludedIds.size}).`);
