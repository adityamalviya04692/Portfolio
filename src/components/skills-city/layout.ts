// The city plan. Shared by the page and by scripts/city, which renders the pictures.
// World: x runs right, z towards the viewer, y up. Nothing here sits on a grid on purpose.
export const ELEVATION = (42 * Math.PI) / 180;
/** The rendered picture is SPAN wide and SPAN / 2 tall, centred on the origin. */
export const SPAN = 34;
/** The ground in the picture, with a little over: tall things just below the frame still lean into it. */
export const EDGE = { x: SPAN / 2 + 0.4, back: SPAN / 4 / Math.sin(ELEVATION) + 0.6, front: SPAN / 4 / Math.sin(ELEVATION) + 1.6 };
export const seen = (x: number, z: number) => Math.abs(x) < EDGE.x && z > -EDGE.back && z < EDGE.front;

export type Point = [number, number];
/** `gap` is the longest step between two points. */
export type Path = { points: Point[]; at: number[]; length: number; gap: number };
/** Many times faster than Math.hypot, and these run by the hundred thousand while the page opens. */
export const far = (x: number, z: number) => Math.sqrt(x * x + z * z);

/** A smooth line through the given corners, measured along its length. */
export function path(corners: Point[], step = 0.12): Path {
  const points: Point[] = [], c = corners, n = c.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = c[Math.max(0, i - 1)], p1 = c[i], p2 = c[i + 1], p3 = c[Math.min(n - 1, i + 2)];
    const count = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < count; k++) {
      const t = k / count, a = t * t, b = a * t;
      points.push([0, 1].map((q) => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * a + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * b)) as Point);
    }
  }
  points.push(c[n - 1]);
  return trace(points);
}
/** The same for points that are already close together. */
export function trace(points: Point[]): Path {
  const at = [0];
  let gap = 0;
  for (let i = 1; i < points.length; i++) { at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])); gap = Math.max(gap, at[i] - at[i - 1]); }
  return { points, at, length: at[at.length - 1], gap };
}
/** Position and direction a given distance along: [x, z, dx, dz]. */
export function along(p: Path, s: number): [number, number, number, number] {
  let lo = 0, hi = p.at.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p.at[m] <= s) lo = m; else hi = m; }
  const [ax, az] = p.points[lo], [bx, bz] = p.points[hi], l = p.at[hi] - p.at[lo] || 1, t = Math.min(1, Math.max(0, (s - p.at[lo]) / l));
  return [ax + (bx - ax) * t, az + (bz - az) * t, (bx - ax) / l, (bz - az) / l];
}
/** Where two lines cross, as distances along each. */
export function crossings(a: Path, b: Path) {
  const out: Array<{ a: number; b: number; x: number; z: number }> = [];
  for (let i = 1; i < a.points.length; i++) {
    const [x1, z1] = a.points[i - 1], [x2, z2] = a.points[i], dx = x2 - x1, dz = z2 - z1;
    for (let j = 1; j < b.points.length; j++) {
      const [x3, z3] = b.points[j - 1], away = Math.max(Math.abs(x3 - x1), Math.abs(z3 - z1)) - 1;
      // The next points are too far off as well: pass them over.
      if (away > 0) { j += Math.max(0, Math.ceil(away / b.gap - 1e-6) - 1); continue; }
      const [x4, z4] = b.points[j];
      const ex = x4 - x3, ez = z4 - z3, d = dx * ez - dz * ex;
      if (!d) continue;
      const t = ((x3 - x1) * ez - (z3 - z1) * ex) / d, u = ((x3 - x1) * dz - (z3 - z1) * dx) / d;
      if (t >= 0 && t < 1 && u >= 0 && u < 1) out.push({ a: a.at[i - 1] + t * (a.at[i] - a.at[i - 1]), b: b.at[j - 1] + u * (b.at[j] - b.at[j - 1]), x: x1 + dx * t, z: z1 + dz * t });
    }
  }
  return out;
}

export const RIVER = path([[-19, -5.6], [-14.6, -4.6], [-11.4, -3.3], [-8.2, -2.9], [-5.6, -1.2], [-3.4, 1.0], [-0.6, 1.7], [2.4, 0.9], [5.2, 1.3], [7.6, 3.2], [9.6, 5.5], [12.6, 6.6], [19, 7.4]]);
export const riverHalf = (s: number) => 0.62 + 0.16 * Math.sin(s * 0.55) + 0.1 * Math.sin(s * 1.3 + 2);
const nearest = (x: number, z: number) => { let k = 0, d = 1e9; RIVER.points.forEach(([a, b], i) => { const q = Math.hypot(a - x, b - z); if (q < d) { d = q; k = i; } }); return RIVER.at[k]; };
/** The river's reach on each side: the near bank opens into a harbour for the whale. */
const HARBOUR = nearest(5.0, 1.25);
export const bank = (s: number, near: boolean) => { const h = riverHalf(s); if (!near) return h; const t = Math.max(0, 1 - (Math.abs(s - HARBOUR) / 2.15) ** 5); return h + 2.05 * Math.sqrt(t); };

/** Where swans keep to the river: how far along, which bank, how far out. */
export const SWANS: Array<[number, boolean, number]> = [[3.9, false, 0.6], [14.6, true, 0.64], [24.3, true, 0.95], [27.6, true, 1.35], [34.2, false, 0.5], [38.3, true, 0.62]];

/** Streets: centre line and half width. Avenues are wide, lanes are narrow. */
export const ROADS = (
  [
    [[[-19, -8.4], [-14.5, -7.2], [-10.6, -6.6], [-6.4, -5.3], [-2.4, -6.1], [2.2, -5.4], [6.2, -3.9], [10.2, -4.4], [14, -3.2], [19, -2.6]], 0.23],
    [[[-19, 4.4], [-14.6, 3.5], [-11, 3.7], [-7, 3.1], [-3.4, 3.4], [0.4, 3.5], [3.4, 4.5], [6.2, 6.6], [9.2, 8.5], [13, 9.2], [19, 10.8]], 0.23],
    [[[-7.9, -15], [-7.3, -10], [-6.4, -5.3], [-6.7, -1.9], [-7.4, 0.6], [-7, 3.1], [-7.9, 6.2], [-7.2, 9], [-8.6, 15]], 0.21],
    [[[0.6, -15], [1.5, -9.8], [2.2, -5.4], [1.3, -2.2], [1.7, 1.2], [3.4, 4.5], [2.5, 7.6], [3.9, 15]], 0.21],
    [[[10.4, -15], [9.4, -9.6], [10.2, -4.4], [9.6, -0.6], [11.4, 2.4], [14.2, 3.8], [19, 3.6]], 0.19],
    [[[-12.8, -15], [-12.2, -10.6], [-12.6, -7], [-11.7, -3.4], [-12.4, 0.4], [-11, 3.7], [-11.9, 7.4], [-11.2, 11], [-12, 15]], 0.17],
    [[[-19, -10.9], [-15, -10.8], [-12.2, -10.6], [-9.6, -9.6], [-7.3, -10], [-3.2, -9.2], [1.5, -9.8], [5.4, -8.6], [9.4, -9.6], [14, -8.4], [19, -8.9]], 0.17],
    [[[-19, 7.9], [-15.4, 7.2], [-11.9, 7.4], [-7.6, 7.7], [-3.6, 9.0], [-0.4, 8.3], [2.5, 7.6], [5.9, 9.6], [8.4, 11.2], [10, 15]], 0.17],
    [[[9.6, -0.6], [12.6, -0.1], [15.2, 0.7], [19, 0.3]], 0.15],
    [[[2.2, -5.4], [4.4, -7.0], [5.4, -8.6]], 0.13],
    [[[-12.4, 0.4], [-15.4, 0.2], [-19, 1.2]], 0.14],
    [[[-7.4, 0.6], [-9.8, 2.1], [-12.4, 0.4]], 0.12],
    [[[-2.4, -6.1], [-3.1, -7.6], [-3.2, -9.2]], 0.12],
    [[[-3.4, 3.4], [-1.5, 5.6], [-0.4, 8.3]], 0.13],
    [[[6.2, -3.9], [6.15, -1.8], [5.2, -0.35], [3.3, -0.2], [1.45, -0.55]], 0.13],
    [[[13, 9.2], [12.2, 11.4], [12.8, 15]], 0.14],
  ] as Array<[Point[], number]>
).map(([p, half]) => ({ path: path(p), half }));
export const ROUNDABOUT = { x: -7, z: 3.1, r: 0.52 };

/** Bridges: every place a street meets the river. */
export const BRIDGES = ROADS.flatMap((road, r) => crossings(road.path, RIVER).map((c) => ({ r, s: c.a, x: c.x, z: c.z, half: riverHalf(c.b) + 0.5 })));
export function deck(x: number, z: number) {
  let y = 0;
  for (const b of BRIDGES) { const d = Math.hypot(x - b.x, z - b.z) / (b.half + 0.55); if (d < 1) y = Math.max(y, 0.24 * Math.min(1, (1 - d) * 2.6) ** 1.4); }
  return y;
}
/** Elevated metro along the south bank. */
export const RAIL = { path: path([[-19, -3.6], [-14.4, -3.05], [-11.2, -1.85], [-8.3, -1.55], [-6.2, 0.4], [-3.9, 2.35], [-1.2, 2.9], [1.4, 2.95], [3.0, 3.7], [4.5, 4.8], [6.1, 6.05], [7.6, 7.15], [9.3, 8.03], [13, 8.7], [19, 10.2]]), y: 0.78, stop: 19.4 };

/** Data pipelines, between the buildings they feed. */
export const PIPE_Y = 0.2;
export const PIPES = [
  path([[-13.0, 5.9], [-11.0, 6.85], [-8.7, 7.0], [-6.3, 6.8], [-5.1, 6.3]]),
  path([[-2.7, 6.4], [-1.3, 6.5], [-0.4, 6.1]]),
  path([[3.6, 6.9], [2.9, 6.5], [2.1, 6.1]]),
  path([[-4.0, -3.2], [-5.6, -3.4], [-7.0, -4.1], [-8.1, -4.7]]),
  path([[-1.5, -2.9], [0.2, -3.2], [1.0, -3.3], [2.4, -2.75], [3.0, -2.4]]),
];

export type Landmark = {
  name: string;
  file: string;
  x: number;
  z: number;
  /** Width on the ground. */
  w: number;
  turn?: number;
  color: string;
  /** campus: the logo is the plan of the building, seen from the air. Others are built by hand. */
  kind?: "campus" | "azure" | "bars" | "stack" | "factory" | "whale" | "star";
  parts?: number[];
  /** Wings by logo parts, each with its number of floors. */
  wings?: Array<[number[], number]>;
  floors?: number;
  /** What fills the openings in the logo. */
  court?: "garden" | "glass" | "water" | "white";
  /** Joins a gap in an outline before filling it: from x, y to x, y in fractions of the logo. */
  bridge?: [number, number, number, number];
  /** Leaves a corner of the logo out: x, y, x, y in fractions. */
  cut?: [number, number, number, number];
  site?: "lake" | "lawn" | "plaza" | "water";
  /** How the name is put up. */
  sign: "roof" | "facade" | "canopy" | "hoarding" | "screen" | "totem" | "wall" | "letters" | "pontoon";
};

/** The logo buildings, all scaled together to sit well among the houses. */
const LARGE = 0.83;
export const LANDMARKS: Landmark[] = ([
  { name: "Databricks", file: "azure-databricks", kind: "stack", x: -2.7, z: -3.1, w: 2.1, color: "#ea4a33", site: "plaza", sign: "facade" },
  { name: "Azure", file: "azure-portal", kind: "azure", x: 4.0, z: -2.15, w: 2.1, turn: -0.12, color: "#1c86d6", site: "plaza", sign: "roof" },
  { name: "Python", file: "python", x: -9.6, z: -0.05, w: 2.5, turn: 0.1, color: "#3a76a8", wings: [[[0], 4], [[1], 3]], court: "garden", site: "lawn", sign: "facade" },
  { name: "Apache Spark", file: "apache-spark", parts: [0], x: 0.9, z: 5.75, w: 2.2, turn: -0.1, color: "#e25a1c", floors: 4, court: "garden", site: "plaza", sign: "hoarding" },
  { name: "Delta Lake", file: "delta-lake", parts: [1], x: -3.9, z: 6.1, w: 2.1, turn: 0.06, color: "#00add4", floors: 4, court: "water", site: "lake", sign: "pontoon" },
  { name: "Claude", file: "claude", x: -4.9, z: -7.6, w: 2.5, turn: 0.08, color: "#d97757", floors: 3, site: "lawn", sign: "canopy" },
  { name: "Docker", file: "docker", kind: "whale", x: 5.35, z: 2.6, w: 2.5, turn: 0.1, color: "#2496ed", cut: [0, 0, 0.69, 0.485], site: "water", sign: "facade" },
  { name: "Apache Kafka", file: "apache-kafka", x: -13.9, z: 5.4, w: 1.35, turn: 0.14, color: "#3fb6f2", floors: 4, court: "garden", site: "lawn", sign: "hoarding" },
  { name: "Data Factory", file: "azure-data-factory-adf", kind: "factory", x: 4.75, z: 7.05, w: 2.1, turn: 0.16, color: "#0f6fc0", site: "plaza", sign: "facade" },
  { name: "Synapse", file: "azure-synapse-analytics", x: -14.3, z: -8.7, w: 1.9, turn: -0.1, color: "#1b7fd0", wings: [[[0, 1], 4], [[2], 3], [[3], 5]], court: "garden", site: "lawn", sign: "facade" },
  { name: "ChatGPT", file: "chatgpt", x: 7.3, z: -6.6, w: 2.4, turn: 0.1, color: "#10a37f", floors: 4, court: "garden", site: "lawn", sign: "facade" },
  { name: "Google Cloud", file: "google-cloud-platform-gcp", x: 12.3, z: -6.1, w: 2.5, turn: -0.08, color: "#4285f4", wings: [[[0], 4], [[1], 3], [[2], 3], [[3], 4]], court: "water", site: "lawn", sign: "wall" },
  { name: "Gemini", file: "google-gemini", kind: "star", x: 2.95, z: -7.85, w: 1.7, color: "#6f8df0", site: "plaza", sign: "totem" },
  { name: "Airflow", file: "apache-airflow", x: -9.2, z: -4.85, w: 1.85, turn: -0.12, color: "#0aa5b5", wings: [[[0, 3], 3], [[1, 5], 4], [[2, 4, 6, 7, 8], 2]], site: "lawn", sign: "hoarding" },
  { name: "Power BI", file: "power-bi", kind: "bars", x: -9.6, z: 5.25, w: 1.6, turn: 0.12, color: "#e8b321", site: "plaza", sign: "screen" },
  { name: "ADLS Gen2", file: "adls-gen2", x: 9.6, z: 10.0, w: 1.9, turn: 0.1, color: "#35bdaa", wings: [[[0], 2], [[1], 4], [[2, 3, 4], 3]], site: "plaza", sign: "facade" },
  { name: "VS Code", file: "vs-code", x: 12.7, z: 1.7, w: 1.9, turn: 0.12, color: "#2089d5", wings: [[[0], 2], [[1], 3], [[2], 5]], site: "plaza", sign: "canopy" },
  { name: "Git", file: "git", x: -14.3, z: 1.9, w: 1.9, turn: -0.08, color: "#de4c36", floors: 3, court: "white", site: "lawn", sign: "totem" },
  { name: "GitHub Copilot", file: "github-copilot", x: -14, z: 9.4, w: 2.0, turn: 0.1, color: "#a476f0", floors: 3, court: "glass", site: "lawn", sign: "facade" },
  { name: "Pytest", file: "pytest", x: -9.95, z: 9.75, w: 1.7, turn: -0.1, color: "#0a9edc", floors: 3, site: "plaza", sign: "roof" },
  { name: "PostgreSQL", file: "postgresql", x: -10.0, z: -8.0, w: 1.85, turn: 0.1, color: "#336791", wings: [[[0], 2], [[1], 4]], site: "lawn", sign: "wall" },
  { name: "Redis", file: "redis-cache", kind: "stack", x: 0.8, z: 10.0, w: 1.7, turn: 0.1, color: "#c6302b", site: "plaza", sign: "wall" },
  { name: "MySQL", file: "mysql", x: -5.0, z: 10.2, w: 2.1, turn: 0.05, color: "#00a0c0", floors: 2, court: "white", bridge: [0.445, 0.8, 0.765, 0.815], site: "lake", sign: "pontoon" },
  { name: "Event Hubs", file: "azure-event-hubs", x: 14.5, z: -10.3, w: 1.7, turn: 0.1, color: "#76bc2d", wings: [[[3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 2], [[0, 1, 2], 4]], site: "plaza", sign: "facade" },
  { name: "Blob Storage", file: "azure-blob-storage", x: 14.1, z: 5.1, w: 1.7, turn: -0.12, color: "#1f93d8", wings: [[[0], 2], [[1], 4], [[2, 3, 4, 5], 3]], site: "plaza", sign: "facade" },
  { name: "Key Vault", file: "azure-key-vault", x: 12.4, z: -1.75, w: 1.6, turn: -0.1, color: "#f2b51d", wings: [[[0], 4], [[1], 2], [[2, 3, 4, 5], 4]], site: "plaza", sign: "facade" },
  { name: "Unity Catalog", file: "unity-catalog", x: 0.1, z: -7.75, w: 1.8, turn: 0.1, color: "#ff3d95", wings: [[[0], 5], [[1, 2, 3, 4, 5, 6], 2], [[7, 8, 9, 10, 11, 12], 3]], site: "lawn", sign: "canopy" },
  { name: "FastAPI", file: "fastapi", x: -1.7, z: -10.75, w: 1.55, turn: 0.08, color: "#009688", floors: 3, court: "glass", site: "lawn", sign: "facade" },
  { name: "Azure DevOps", file: "azure-devops", x: -9.8, z: -10.95, w: 1.6, turn: -0.1, color: "#1b7ddb", floors: 4, court: "garden", site: "lawn", sign: "hoarding" },
  { name: "API Management", file: "azure-api-management", x: 14.3, z: 10.8, w: 1.55, turn: 0.1, color: "#2fc2ee", wings: [[[0], 3], [[1], 4]], court: "garden", site: "lawn", sign: "wall" },
  { name: "Cloud Functions", file: "google-cloud-functions", x: 7.6, z: -2.4, w: 1.45, turn: 0.1, color: "#4285f4", wings: [[[0, 1], 3], [[2, 3, 4, 5, 6], 4]], site: "plaza", sign: "screen" },
  { name: "SonarQube", file: "sonarqube", parts: [1], x: 11.6, z: -10.75, w: 1.7, turn: 0.1, color: "#2b8bc6", floors: 2, site: "lawn", sign: "letters" },
] as Landmark[]).map((l) => ({ ...l, w: l.w * LARGE }));

/** Everything else worth stopping for: kind, x, z, turn, room it needs. */
export const PLACES: Array<[string, number, number, number, number]> = [
  ["stadium", 7.8, 0.6, 0.2, 1.2],
  ["library", -5.35, 4.75, 0.35, 0.7],
  ["mug", 0.05, -4.35, -0.2, 0.65],
  ["fair", -5.8, 2.1, 0.1, 0.7],
  ["square", -0.55, -0.75, 0.15, 0.85],
  ["glasshouse", -13.9, -1.45, 0.3, 0.85],
  ["wind", -14.4, -11.9, 0.2, 1.1],
  ["airport", 5.4, -11.2, 0.06, 1.9],
  ["port", 7.3, 5.65, 0.7, 0.8],
  ["hospital", -4.6, -4.35, 0.25, 0.7],
  ["school", 7.3, 9.0, 0.6, 0.65],
  ["museum", -2.5, -0.75, 0.3, 0.55],
  ["building-site", 5.0, -5.55, 0.2, 0.62],
  ["spire", 2.65, -3.65, 0.3, 0.45],
  ["water-tower", -16, -6.3, 0, 0.3],
  ["amphitheatre", -2.1, 7.75, -0.1, 0.5],
  ["courts", 12.35, 4.55, 0.1, 0.6],
  ["playground", -8.35, 8.5, 0.2, 0.45],
  ["pool", 10.65, 3.7, 0.4, 0.55],
  ["market", 1.75, 8.45, 0.5, 0.55],
  ["allotments", -13.9, -6.15, 0.4, 0.5],
  ["temple", 14.6, -1.2, -0.2, 0.55],
  ["lighthouse", 14.9, 8.05, 0, 0.2],
  ["parking", 9.45, 2.1, 0.3, 0.55],
  ["cinema", -11.15, -5.0, 0.1, 0.45],
  ["skate", 11.6, 7.55, 0.1, 0.4],
];
