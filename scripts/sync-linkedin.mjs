import { readFile, writeFile } from "node:fs/promises";

const feedPath = "src/data/linkedinPublished.json";
const feed = JSON.parse(await readFile(feedPath, "utf8"));
const archive = await readFile("src/data/linkedinPosts.ts", "utf8");
const known = new Map(feed.map(post => [post.id, post]));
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
    headers: {Authorization: "Bearer " + process.env.BUFFER_API_KEY, "Content-Type": "application/json"},
    body: JSON.stringify({query, variables: {after}}),
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error("Buffer returned HTTP " + response.status);
  const result = await response.json();
  if (result.errors?.length) throw new Error(result.errors.map(error => error.message).join(", "));
  const {edges, pageInfo} = result.data.posts;
  for (const {node} of edges) {
    const id = "linkedin-" + node.id;
    if (!node.sentAt || !node.text?.trim()) continue;
    const date = new Date(node.sentAt);
    const isoDate = date.toLocaleDateString("en-CA", {timeZone: "Asia/Kolkata"});
    const existing = known.get(id);
    if (existing) {
      Object.assign(existing, {sentAt: node.sentAt, isoDate});
      continue;
    }
    if (!/^https:\/\/(?:www\.)?linkedin\.com\/(?:posts|feed\/update)\//i.test(node.externalLink ?? "")) continue;
    const activityId = node.externalLink.match(/\d{16,}/)?.[0];
    if (activityId && (archive.includes(activityId) || feed.some(post => post.linkedinUrl.includes(activityId)))) continue;
    const [hook, ...body] = node.text.trim().split(/\n\s*\n/);
    const image = node.assets.find(asset => asset.mimeType?.startsWith("image/"));
    const video = node.assets.find(asset => asset.mimeType?.startsWith("video/"));
    feed.push({id, title: hook.split("\n")[0], hook, body, takeaway: "",
      category: "Deep Dives", format: video ? "Video" : "Breakdown",
      sentAt: node.sentAt, isoDate, date: date.toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Kolkata"}),
      readTime: Math.max(1, Math.ceil(node.text.split(/\s+/).length / 200)) + " min",
      tags: [...node.text.matchAll(/(?:^|\s)#(\w+)/g)].map(match => match[1]),
      linkedinUrl: node.externalLink, image: image?.source ?? video?.thumbnail ?? undefined,
      video: video?.source ?? undefined});
    known.set(id, feed.at(-1));
  }
  after = pageInfo.hasNextPage ? pageInfo.endCursor : null;
} while (after);
await writeFile(feedPath, JSON.stringify(feed, null, 2) + "\n");
