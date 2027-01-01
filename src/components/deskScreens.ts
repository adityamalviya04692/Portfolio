import { onBeat } from "./beat";
import type { Clip } from "./deskFilm";

/*
 * What a data engineer's two monitors show, drawn live in the clay look of the illustration. They go by what
 * his hands do, picture by picture of the film: one character for every key he presses (KEYS), and a pointer
 * that moves and clicks while his hand is on the mouse (MOUSE). When his fingers rest, nothing is written.
 * Whatever he sets off comes from one of these too: a click opens the file an alert is about or another page,
 * his last keys before he turns away start a run, and a shortcut runs the query he reads over his coffee. Only
 * what a computer does by itself moves by itself: logs, a job run, results, a report that refreshes, an alert.
 *
 * Every page is laid out flat, about one unit to a pixel of the 1536×1024 illustration, and projected onto the
 * glass of its monitor.
 */
type Point = [number, number];
/** What a monitor can show: its title, colours and place in the side bar, and its content, given how long it has been up. */
type Page = { title: string; bar: string; active: number; accent: string; draw: (age: number, dt: number) => void };
type Monitor = { glass: Glass; dots: string[]; page: Page; age: number; from: Page; fromAge: number; turn: number; next: Page | null };
type Toast = { title: string; body: string; good: boolean; age: number; gone: number };

/**
 * The pictures of each clip, 24 a second, in which one of his fingers has pressed a key. Measured in the clips;
 * measure them again when a clip is replaced.
 */
const KEYS: Partial<Record<Clip, number[]>> = {
  turn: [48, 52, 54, 59, 61, 64, 68, 71, 73, 76, 78, 80, 82, 86, 88, 90, 93, 95, 98, 100, 102, 106, 108, 111, 113, 116, 119],
  type: [7, 17, 19, 21, 25, 27, 31, 34, 55, 59, 61, 63, 67, 70, 72, 74, 126, 128, 131, 134, 137, 139, 143, 147, 151, 154, 157, 160, 163, 165, 168, 170, 172],
  unturn: [2, 4, 7, 9, 13, 16, 18, 21],
  sip: [7, 9, 13, 17, 19, 22, 176, 180, 182, 184],
  idle: [64, 68, 71, 74, 77, 81],
};
/** While he types, his hand goes to the mouse once: it is on it, has moved it, and clicks. */
const MOUSE = { on: 83, there: 96, click: 100 };
const RUN_KEY = 22; // the key of "sip" that runs the query, before he reaches for his cup

/** Area of the illustration covered by the canvas. */
export const SCREEN_BOX = { x: 680, y: 218, w: 424, h: 264 };

/** A flat page of w × h units seen in perspective: its corners from the top left, clockwise. */
const glass = ([p0, p1, p2, p3]: [Point, Point, Point, Point], w: number, h: number) => {
  const [ax, ay, bx, by] = [p1[0] - p2[0], p1[1] - p2[1], p3[0] - p2[0], p3[1] - p2[1]];
  const [sx, sy] = [p0[0] - p1[0] + p2[0] - p3[0], p0[1] - p1[1] + p2[1] - p3[1]];
  const den = ax * by - bx * ay;
  const [m, n] = [(sx * by - bx * sy) / den, (ax * sy - sx * ay) / den];
  return {
    w,
    h,
    at(x: number, y: number): Point {
      const [u, v] = [x / w, y / h];
      const d = m * u + n * v + 1;
      return [0, 1].map((k) => ((p1[k] - p0[k] + m * p1[k]) * u + (p3[k] - p0[k] + n * p3[k]) * v + p0[k]) / d) as Point;
    },
  };
};
type Glass = ReturnType<typeof glass>;
const LEFT = glass([[687.5, 222.6], [886.6, 256.8], [880, 416], [684, 375.6]], 202, 156);
const RIGHT = glass([[908, 269.4], [1099, 318.4], [1088.2, 477.8], [900.2, 420.5]], 198, 156);
const TOP = 16; // height of the title bar
const SIDE = 33; // width of the side bar

const C = {
  orange: "#e58843", amber: "#e39f45", yellow: "#d8af5f", lime: "#a9ab5a", mint: "#9ab6a6", teal: "#6399a1",
  green: "#7fc48a", cream: "#e8dcc0", dim: "#8294a3", faint: "#54687a", pipe: "#5f9dac", red: "#e0705a", blue: "#7fa8cf",
  card: "#3a4859", ink: "#263140",
};
const MONO = '"Space Mono", monospace';
const SANS = '"DM Sans", sans-serif';
const COLUMN = 5.05; // width of a character of code
const ROW = 13;
const ROWS = 10;

// Lines fit the glass: 30 characters at most.
const FILES = [
  { name: "silver_orders.py", start: 4, code: `@dp.table(cluster_by=["day"])
@dp.expect_or_drop(
  "paid", "amount > 0")
def silver_orders():
  return (spark.readStream
    .table("bronze_orders")
    .withColumn("day",
      F.to_date("ts"))
    .select("id", "day",
      "sku", "amount"))

@dp.materialized_view
def gold_daily_sales():
  s = spark.read.table(
    "silver_orders")
  return (s.groupBy("day")
    .agg(F.sum("amount")
      .alias("revenue")))` },
  { name: "skew_fix.py", start: 3, code: `# one hot key, 52 min join
SALT = 32
salted = orders.withColumn(
  "salt", F.floor(
    F.rand() * SALT))
skus = skus.crossJoin(
  spark.range(SALT)
    .toDF("salt"))
joined = salted.join(
  skus, ["sku", "salt"])
joined.explain("formatted")
# 14 min now` },
  { name: "scd2_customers.sql", start: 3, code: `MERGE INTO dim_customer d
USING staged_updates u
  ON d.id = u.merge_id
 AND d.is_current
WHEN MATCHED
 AND d.hash <> u.hash
THEN UPDATE SET
  is_current = false,
  valid_to = u.ts
WHEN NOT MATCHED THEN
INSERT (id, hash,
  valid_from, is_current)
VALUES (u.id, u.hash,
  u.ts, true);` },
  { name: "ingest_events.py", start: 3, code: `@dp.table
def bronze_orders():
  return (spark.readStream
    .format("cloudFiles")
    .option(
      "cloudFiles.format",
      "json")
    .load(LANDING)
    .withColumn("file",
      F.col("_metadata")
        ["file_path"]))

dp.create_streaming_table(
  "dim_customer")` },
  { name: "SQL editor · sales", start: 4, code: `SELECT region,
  SUM(revenue) AS revenue
FROM gold_daily_sales
GROUP BY region
ORDER BY 2 DESC;

SELECT sku, SUM(amount)
  AS sold
FROM silver_orders
WHERE day = current_date()
GROUP BY sku
ORDER BY sold DESC
LIMIT 10;` },
];
const SQL = FILES.length - 1; // the query, with its results below it
/** What calls him back to the keyboard: one for each of the other files. */
const ALERTS = [
  { title: "Data quality", body: "silver_orders: 3 dropped" },
  { title: "Slow join", body: "1 task still running" },
  { title: "Review requested", body: "scd2_customers.sql" },
  { title: "Freshness", body: "bronze_orders 12 min late" },
];

/** The words of a line, each with its column and colour. */
const paint = (line: string) =>
  [...line.matchAll(/#.*|"[^"]*"?|@?[A-Za-z_][\w.]*|\d+|[^\s\w]/g)].map((match): [number, string, string] => {
    const [word] = match;
    const after = line[match.index + word.length];
    const color = word[0] === "#" ? C.dim
      : word[0] === '"' ? C.yellow
      : word[0] === "@" ? C.orange
      : /^(def|return|MERGE|INTO|USING|ON|AND|WHEN|NOT|MATCHED|THEN|UPDATE|SET|INSERT|VALUES|SELECT|FROM|WHERE|GROUP|ORDER|LIMIT|DESC|AS|BY|SUM)$/.test(word) ? C.orange
      : /^(\d+|true|false|[A-Z]{4,})$/.test(word) ? C.lime
      : after === "(" ? C.mint
      : /\w/.test(word) ? C.cream
      : C.teal;
    return [match.index, word, color];
  });
const PAINTED = FILES.map(({ code }) => code.split("\n").map((text) => ({ text, words: paint(text) })));
const indent = (index: number, row: number) => (PAINTED[index][row]?.text ?? "").search(/\S|$/);
const REGIONS: [string, number, string][] = [["South", 0.58, C.yellow], ["North", 0.86, C.orange], ["East", 0.44, C.mint], ["West", 0.71, C.teal]];
const SORTED = [...REGIONS].sort((a, b) => b[1] - a[1]);
const COMMAND = "databricks bundle run orders";
const ASIDES = [["git pull", "Already up to date."], ["git status", "nothing to commit"], ["pytest -q", "42 passed"]];

// One run of the job: what it does, and from when to when.
const TASKS: [string, number, number, string][] = [
  ["ingest", 0, 0.24, C.teal], ["bronze", 0.16, 0.44, C.orange], ["silver", 0.38, 0.68, C.mint],
  ["checks", 0.6, 0.76, C.blue], ["gold", 0.72, 0.94, C.yellow], ["publish", 0.9, 1, C.cream],
];
const RUN_TIME = 17000; // ms for all of it

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const soft = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const out = (t: number) => 1 - (1 - clamp(t)) ** 3;

export function createDeskScreens(canvas: HTMLCanvasElement) {
  const main = canvas.getContext("2d");
  const spare = document.createElement("canvas").getContext("2d"); // for the content of a page while it fades
  if (!main || !spare) return null;
  for (const font of [`700 8px ${MONO}`, `600 8px ${SANS}`]) document.fonts?.load(font).catch(() => {});

  // ------------------------------------------------------------ drawing on the glass
  let g = main;
  let on: Glass = LEFT;
  let slide = 0;
  const spot = (x: number, y: number) => on.at(x + slide, y);
  const shape = (x: number, y: number, w: number, h: number, r: number) => {
    g.beginPath();
    g.moveTo(...spot(x + r, y));
    g.lineTo(...spot(x + w - r, y));
    g.quadraticCurveTo(...spot(x + w, y), ...spot(x + w, y + r));
    g.lineTo(...spot(x + w, y + h - r));
    g.quadraticCurveTo(...spot(x + w, y + h), ...spot(x + w - r, y + h));
    g.lineTo(...spot(x + r, y + h));
    g.quadraticCurveTo(...spot(x, y + h), ...spot(x, y + h - r));
    g.lineTo(...spot(x, y + r));
    g.quadraticCurveTo(...spot(x, y), ...spot(x + r, y));
    g.closePath();
  };
  const box = (x: number, y: number, w: number, h: number, color: string, r = 2.5) => {
    if (w <= 0 || h <= 0) return;
    shape(x, y, w, h, Math.min(r, w / 2, h / 2));
    g.fillStyle = color;
    g.fill();
  };
  const line = (points: Point[], color: string, width: number) => {
    g.beginPath();
    points.forEach((p, i) => (i ? g.lineTo(...spot(...p)) : g.moveTo(...spot(...p))));
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = g.lineJoin = "round";
    g.stroke();
  };
  /** A block of clay: lit along its upper edge. */
  const clay = (x: number, y: number, w: number, h: number, color: string, r = 2.5) => {
    box(x, y, w, h, color, r);
    if (w > 2 * r + 1 && h > 3) line([[x + r, y + 0.9], [x + w - r, y + 0.9]], "rgba(255,244,222,.2)", 0.9);
  };
  const oval = (x: number, y: number, rx: number, ry: number, color: string) => {
    const [cx, cy] = spot(x, y);
    const [ex, ey] = spot(x + 1, y);
    g.beginPath();
    g.ellipse(cx, cy, rx * 0.97, ry, Math.atan2(ey - cy, ex - cx), 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
  };
  const dot = (x: number, y: number, r: number, color: string) => oval(x, y, r, r, color);
  const arc = (x: number, y: number, r: number, from: number, to: number, color: string, width: number) => {
    const [cx, cy] = spot(x, y);
    g.beginPath();
    g.arc(cx, cy, r, from, to);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = "round";
    g.stroke();
  };
  const write = (text: string, x: number, y: number, size: number, color: string, font = `600 1px ${SANS}`, align: CanvasTextAlign = "left") => {
    const [p, q, s] = [spot(x, y), spot(x + 1, y), spot(x, y + 1)];
    g.save();
    g.transform(q[0] - p[0], q[1] - p[1], s[0] - p[0], s[1] - p[1], p[0], p[1]);
    g.font = font.replace("1px", `${size}px`);
    g.textAlign = align;
    g.fillStyle = color;
    g.fillText(text, 0, 0);
    g.restore();
  };
  /** Draws with less than full strength. */
  const faint = (strength: number, act: () => void) => {
    if (strength <= 0) return;
    const alpha = g.globalAlpha;
    g.globalAlpha = alpha * Math.min(1, strength);
    act();
    g.globalAlpha = alpha;
  };
  const code = (text: string, x: number, y: number, color: string, size = 8.2) => write(text, x, y, size, color, `700 1px ${MONO}`);
  const tick = (x: number, y: number, r: number) => {
    dot(x, y, r, C.green);
    line([[x - r * 0.45, y], [x - r * 0.1, y + r * 0.4], [x + r * 0.5, y - r * 0.4]], C.ink, r * 0.34);
  };
  const chip = (text: string, x: number, y: number, color: string) => {
    const w = text.length * 3.5 + 13;
    clay(x - w, y - 6.5, w, 10, C.card, 5);
    dot(x - w + 6, y - 1.5, 1.9, color);
    write(text, x - w + 10.5, y + 1, 6.4, C.cream);
  };
  /** The drums of the illustration: a table. */
  const drum = (x: number, y: number, colors: string[]) => {
    const [w, h] = [11, 7.4];
    colors.forEach((_, k) => {
      const i = colors.length - 1 - k;
      const base = y + (i - colors.length / 2) * h;
      box(x - w, base, 2 * w, h, colors[i], 0);
      oval(x, base + h, w, 3.4, colors[i]);
      line([[x - w, base + h + 0.4], [x - w * 0.5, base + h + 3.1], [x + w * 0.5, base + h + 3.1], [x + w, base + h + 0.4]], "rgba(30,38,50,.28)", 0.9);
    });
    oval(x, y - (colors.length / 2) * h, w, 3.4, colors[0]);
    oval(x, y - (colors.length / 2) * h - 0.3, w * 0.82, 2.4, "rgba(255,244,222,.22)");
  };
  /** The window around a page. It stays where it is when the page changes; only its colours do. */
  const chrome = ({ bar, active, accent }: Page, dots: string[]) => {
    const { w, h } = on;
    const fill = g.createLinearGradient(...on.at(0, 0), ...on.at(w, h));
    fill.addColorStop(0, "#2f3b49");
    fill.addColorStop(1, "#2b3542");
    g.fillStyle = fill;
    shape(0, 0, w, h, 0);
    g.fill();
    box(0, 0, w, TOP, bar, 0);
    box(0, TOP, SIDE, h, "#3a475a", 0);
    line([[0, TOP], [w, TOP]], "rgba(28,36,48,.55)", 0.9);
    line([[SIDE, TOP], [SIDE, h]], "rgba(28,36,48,.4)", 0.9);
    ["#d49a86", "#d9a982", "#9fc4bd"].forEach((color, i) => dot(8.5 + i * 8.2, 8.4, 2.5, color));
    for (let i = 0; i < 9; i++) {
      const y = TOP + 12 + i * 13;
      if (i === active) box(3, y - 5.5, SIDE - 6, 11, "#51607a", 3);
      dot(9, y, 2.6, i === active ? accent : dots[i % dots.length]);
      box(14, y - 2, i === active ? 14 : 9 + ((i * 7) % 5), 4, i === active ? "#a9b8c6" : "#62748a", 2);
    }
  };

  // ------------------------------------------------------------ what is going on
  let clock = 0;
  let free = false; // nobody at the desk to go by
  let clip: Clip | null = null; // the one he is in, and how many of its pictures have been shown
  let picture = 0;
  let coming: Clip | null = null; // where he is on his way to
  let struck = -1e4; // when the last key was
  let later: { at: number; act: () => void }[] = [];
  const soon = (ms: number, act: () => void) => later.push({ at: clock + ms, act });

  let file = 0;
  let before = 0; // the file he was in before the query
  const written = FILES.map(({ start }, i) => ({ row: start, column: indent(i, start), top: 0 }));
  let asked = 0; // ms since the query was run
  let results = REGIONS; // in the order he asked for, and those that make way for them
  let former: typeof REGIONS = [];
  let shell = 0; // how far the terminal is open
  let shellWanted = false;
  /** What is in the terminal: what he types, up to a letter; what is said back; the job and its two latest tasks. */
  let rows: { kind: "typed" | "said" | "run" | "task"; text: string; typed: number }[] = [];
  let scrolled = 0;
  let asides = 0;
  let run = 1; // the job: 1 is done
  let queue = 0; // ms until it starts
  let past = 0; // 1 to 0 while the marks of the run before fade
  let runs = 213;
  let alerts = 1;
  let waiting = -1; // the file an alert is about
  let toast: Toast | null = null;
  const announce = (title: string, body: string, good: boolean) => {
    const mine: Toast = { title, body, good, age: 0, gone: 0 };
    if (toast) {
      toast.gone = Math.max(toast.gone, 700); // makes room for it
      soon(400, () => (toast = mine));
    } else toast = mine;
    return mine;
  };

  const rest = (index: number) => PAINTED[index].slice(written[index].row).reduce((sum, { text }) => sum + text.length + 1, 0);
  const open = (index: number) => {
    // Written nearly to its end: he starts over, unseen.
    if (index !== file && rest(index) < 80) Object.assign(written[index], { row: FILES[index].start, column: indent(index, FILES[index].start), top: 0 });
    if (index === SQL && file !== SQL) before = file;
    file = index;
    turnTo(left, EDITORS[index]);
  };
  const startRun = (wait: number) => {
    past = run === 1 ? 1 : 0;
    run = 0;
    runs++;
    queue = wait;
  };
  const query = () => {
    former = file === SQL ? results : [];
    asked = file === SQL ? 0 : -500; // once the page has turned
    open(SQL);
    results = written[SQL].row > FILES[SQL].start ? SORTED : REGIONS;
  };

  // ------------------------------------------------------------ his hands
  /** One key more in the file that is open. */
  const strike = () => {
    const state = written[file];
    const lines = PAINTED[file];
    if (state.row >= lines.length) return;
    if (state.column < lines[state.row].text.length) return void state.column++;
    state.row++;
    state.column = indent(file, state.row);
    if (file !== SQL || results === SORTED) return;
    former = results; // the end of the query: it runs again
    results = SORTED;
    asked = 0;
  };
  /** The nth of the keys he presses in a clip, and how many are still to come. */
  const press = (n: number, togo: number) => {
    struck = clock;
    pointer.wanted = false;
    if (clip === "sip" && KEYS.sip![n] === RUN_KEY) {
      query();
      turnTo(right, REPORT);
    } else if (clip === "turn" && !n && shellWanted) shellWanted = false;
    else if (clip === "unturn" && !n && run === 1) {
      shellWanted = true;
      scrolled = 0;
      rows = [{ kind: "typed", text: COMMAND, typed: 0 }];
    } else if (!shellWanted) strike();
    else {
      let row = rows[rows.length - 1];
      if (row.kind !== "typed") rows.push((row = { kind: "typed", text: ASIDES[asides % ASIDES.length][0], typed: 0 }));
      // A few letters, then he takes the rest the terminal suggests, then enter.
      if (togo > 1) row.typed = Math.min(row.typed + 1, row.text.length);
      else if (togo) row.typed = row.text.length;
      else if (row.text === COMMAND) {
        rows.push({ kind: "run", text: "", typed: 0 }, { kind: "task", text: "", typed: 0 }, { kind: "task", text: "", typed: 1 });
        startRun(900);
        turnTo(right, coming === "board" ? PIPELINE : RUN);
      } else {
        rows.push({ kind: "said", text: "", typed: 0 });
        const answer = rows[rows.length - 1];
        soon(420, () => (answer.text = ASIDES[asides++ % ASIDES.length][1]));
      }
    }
  };
  /** The mouse pointer, in pixels of the illustration: where it goes, from where, and what it clicks there. */
  const pointer = { from: LEFT.at(120, 96), to: LEFT.at(120, 96), way: 0, wanted: false, shown: 0, clicked: 1e4, act: () => {} };
  const reachFor = () => {
    const item = (page: Page): Point => [17, TOP + 13.5 + page.active * 13];
    const next = right.page === PIPELINE ? AZURE : PIPELINE;
    const [to, act]: [Point, () => void] =
      waiting >= 0 && toast && !toast.good
        ? [RIGHT.at(RIGHT.w - 44, TOP + 21), () => {
            open(waiting);
            waiting = -1;
            if (toast) toast.gone ||= 1;
          }]
        : file === SQL || rest(file) < 80
          ? ((index): [Point, () => void] => [LEFT.at(...item(EDITORS[index])), () => open(index)])(file === SQL ? before : (file + 1) % SQL)
          : [RIGHT.at(...item(next)), () => turnTo(right, next)];
    Object.assign(pointer, { from: pointer.to, to, act, wanted: true });
  };
  /** The film shows this moment of a clip. */
  const watch = (now: Clip, at: number) => {
    const shown = Math.floor(at * 24 + 0.2);
    if (now !== clip || shown < picture - 2) {
      clip = now;
      pointer.wanted = false;
      picture = shown < 8 ? -1 : shown - 1; // the first pictures of a clip may be skipped, their keys are not
    }
    const passed = (moment: number) => moment > Math.max(picture, shown - 8) && moment <= shown;
    const keys = KEYS[now] ?? [];
    const pressed = keys.filter(passed);
    pressed.forEach((key) => press(keys.indexOf(key), keys.filter((other) => other > key).length));
    if (now === "type" && passed(MOUSE.on)) reachFor();
    const click = now === "type" && pointer.wanted && passed(MOUSE.click);
    if (click) {
      pointer.clicked = 0;
      pointer.act();
    }
    picture = shown;
    if (pressed.length || click) draw(0); // in the same picture of the page as his finger
  };

  // ------------------------------------------------------------ left: editor, terminal, query
  const drawEditor = (index: number, dt: number) => {
    const state = written[index];
    const lines = PAINTED[index];
    const bottom = index === SQL ? 4 : ROWS - 1 - soft(shell) * 5; // the code moves up when the terminal opens
    state.top += (Math.max(0, state.row - bottom) - state.top) * (1 - Math.exp(-dt / 130));
    g.save();
    shape(SIDE + 0.5, TOP + 3.5, on.w, index === SQL ? 5 * ROW + 1 : on.h, 0);
    g.clip();
    const y0 = TOP + 13.5;
    lines.forEach(({ words }, row) => {
      const v = y0 + (row - state.top) * ROW;
      if (row > state.row || v < TOP - 4 || v > on.h + 10) return;
      if (row === state.row) box(SIDE + 1, v - 9, on.w, ROW - 0.5, "rgba(143,180,255,.08)", 0);
      dot(SIDE + 6, v - 2.6, 1.5, row === state.row ? C.cream : row % 5 === 0 ? C.pipe : C.faint);
      for (const [column, word, color] of words) {
        const seen = row < state.row ? word : word.slice(0, Math.max(0, state.column - column));
        if (seen) code(seen, SIDE + 12 + column * COLUMN, v, color);
      }
    });
    const v = y0 + (Math.min(state.row, lines.length - 1) - state.top) * ROW;
    const column = state.row < lines.length ? state.column : lines[lines.length - 1].text.length;
    if (!shellWanted) caret(SIDE + 12 + column * COLUMN + 0.4, v - 7.4, 9.4);
    g.restore();
    if (index === SQL) drawResults();
  };
  /** Steady while he types, blinking when he does not. */
  const caret = (x: number, y: number, h: number) => {
    if (clock - struck < 500 || (clock - struck) % 1060 > 530) box(x, y, 1.5, h, "#f4efe4", 0.6);
  };
  const drawShell = (dt: number) => {
    if (!shell) return;
    const y = on.h - 66 * soft(shell);
    box(SIDE, y, on.w, 80, "#222c39", 0);
    line([[SIDE, y], [on.w + 10, y]], "#4a5b70", 1.1);
    scrolled += (Math.max(0, rows.length - 4) - scrolled) * (1 - Math.exp(-dt / 110));
    g.save();
    shape(SIDE, y + 11.6, on.w, 60, 0);
    g.clip();
    const running = TASKS.filter(([, from]) => run >= from).slice(-2);
    rows.forEach(({ kind, text, typed }, i) => {
      const v = y + 21 + (i - scrolled) * 11.4;
      if (kind === "typed") {
        code("$", SIDE + 7, v, C.green, 7.2);
        if (typed) code(text, SIDE + 16, v, C.faint, 7.2); // what the terminal suggests
        code(text.slice(0, typed), SIDE + 16, v, C.cream, 7.2);
        if (i === rows.length - 1) caret(SIDE + 16.4 + typed * 7.2 * 0.612, v - 6.4, 8);
      } else if (kind === "said") code(text, SIDE + 7, v, C.dim, 7.2);
      else if (queue) return;
      else if (kind === "run") {
        code(`Run ${runs}`, SIDE + 7, v, C.dim, 7.2);
        if (run < 1) arc(SIDE + 46, v - 2.4, 2.6, clock / 160, clock / 160 + 4.2, C.amber, 1.2);
        else tick(SIDE + 46, v - 2.4, 3.2);
      } else {
        const task = running[typed];
        if (!task) return;
        code(`"${task[0]}"`, SIDE + 7, v, C.yellow, 7.2);
        code(run >= task[2] ? "SUCCESS" : "RUNNING", SIDE + 56, v, run >= task[2] ? C.green : C.amber, 7.2);
      }
    });
    g.restore();
    write("TERMINAL", SIDE + 7, y + 9.5, 5.6, C.dim);
  };
  const drawResults = () => {
    const y = TOP + 73;
    clay(SIDE + 6, y, on.w - SIDE - 13, 62, C.card, 3.5);
    const busy = clamp(asked / 900);
    write("region", SIDE + 12, y + 9, 6.2, C.dim);
    write("revenue", SIDE + 48, y + 9, 6.2, C.dim);
    if (busy < 1) box(SIDE + 10, y + 11.6, (on.w - SIDE - 22) * busy, 1.6, C.amber, 0.8);
    else tick(on.w - 14, y + 7, 3);
    (busy < 1 ? former : results).forEach(([name, share, color], i) => {
      const shown = busy < 1 ? 1 - soft(asked / 500) : out((asked - 950 - i * 150) / 600);
      const v = y + 21 + i * 11.6;
      faint(shown, () => {
        write(name, SIDE + 12, v, 7, C.cream);
        code(`${(share * 4.2).toFixed(2)}M`, SIDE + 46, v, C.yellow, 6.8);
        clay(SIDE + 82, v - 6, 66 * share * (busy < 1 ? 1 : shown), 7.4, color, 2.6);
      });
    });
  };
  /** The arrow of a mouse, over both monitors. It presses down when he clicks. */
  const drawPointer = () => {
    if (!pointer.shown) return;
    if (clip === "type" && pointer.wanted) pointer.way = clamp((picture + since * 24 - MOUSE.on) / (MOUSE.there - MOUSE.on));
    const { way } = pointer;
    const t = way < 0.5 ? 4 * way ** 3 : 1 - (2 - 2 * way) ** 3 / 2;
    const [x, y] = [0, 1].map((k) => pointer.from[k] + (pointer.to[k] - pointer.from[k]) * t);
    const hit = pointer.clicked / 420;
    faint(pointer.shown, () => {
      if (hit < 1) {
        g.beginPath();
        g.ellipse(x, y, 3 + 9 * out(hit), 2.8 + 8.4 * out(hit), 0.2, 0, Math.PI * 2);
        g.strokeStyle = `rgba(255,246,226,${0.85 * (1 - hit)})`;
        g.lineWidth = 1.6;
        g.stroke();
      }
      const size = 1.16 - 0.2 * Math.sin(Math.PI * clamp(pointer.clicked / 200));
      g.save();
      g.transform(size, 0.2 * size, -0.02 * size, size, x, y);
      g.beginPath();
      [[0, 0], [0, 12.4], [3, 9.7], [5, 14.2], [7.2, 13.2], [5.2, 8.8], [9.2, 8.6]].forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
      g.closePath();
      g.lineJoin = "round";
      g.lineWidth = 2;
      g.strokeStyle = "#263140";
      g.stroke();
      g.fillStyle = "#fffaf0";
      g.fill();
      g.restore();
    });
  };

  // ------------------------------------------------------------ right: pipeline, job run, Azure, report
  const state = (task: number) => clamp((run - TASKS[task][1]) / (TASKS[task][2] - TASKS[task][1]));
  const badge = (x: number, y: number, done: number) => {
    dot(x, y, 4.4, C.ink);
    if (done >= 1) tick(x, y, 3.4);
    else if (done > 0) arc(x, y, 2.6, clock / 170, clock / 170 + 4.3, C.amber, 1.4);
    else faint(1 - past, () => arc(x, y, 2.4, 0, 6.3, C.faint, 1));
    if (done < 1) faint(past, () => tick(x, y, 3.4));
  };
  const status = (x: number, y: number) => {
    if (run >= 1) return chip("Succeeded", x, y, C.green);
    faint(1 - past, () => chip(queue ? "Queued" : `Running ${Math.floor(run * 100)}%`, x, y, queue ? C.dim : C.amber));
    faint(past, () => chip("Succeeded", x, y, C.green));
  };
  // x, y, name, colours of the drum, and which task fills it
  const NODES: [number, number, string, string[], number][] = [
    [54, 58, "events", [C.pipe, "#4f8794"], 0],
    [54, 112, "files", ["#b7ac78", "#9d9566"], 0],
    [93, 84, "bronze", [C.orange, C.orange, "#d9783a"], 1],
    [132, 84, "silver", ["#c9cfcb", "#b9c1bf", "#a9b4b4"], 2],
    [172, 58, "gold", ["#e0b64f", "#c9b05a", "#d3a53f"], 4],
  ];
  const PIPES: [Point, Point, number][] = [
    [[65, 58], [82, 80], 0], [[65, 112], [82, 90], 0], [[104, 84], [121, 84], 1], [[143, 80], [161, 58], 2], [[143, 90], [160, 114], 2],
  ];
  const bend = ([a, b]: Point, [c, d]: Point, t: number): Point => {
    const mid = (a + c) / 2;
    const [p, q, r, s] = [(1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3];
    return [p * a + q * mid + r * mid + s * c, p * b + q * b + r * d + s * d];
  };
  const drawPipeline = () => {
    status(on.w - 7, TOP + 13);
    PIPES.forEach(([a, b, task], i) => {
      const points = Array.from({ length: 13 }, (_, k) => bend(a, b, k / 12));
      line(points, C.pipe, 3.2);
      line(points.map(([x, y]): Point => [x, y - 0.8]), "rgba(255,244,222,.22)", 0.9);
      for (let k = 0; k < 2; k++) {
        const t = (clock / 2100 + i * 0.23 + k * 0.5) % 1;
        faint(Math.max(past, clamp(8 * state(task))) * Math.min(1, 6 * t, 6 * (1 - t)), () => dot(...bend(a, b, t), 2.1, "#eafcff"));
      }
    });
    NODES.forEach(([x, y, name, colors, task]) => {
      drum(x, y, colors);
      badge(x + 11, y - colors.length * 3.7 - 2, state(task));
      write(name, x, y + colors.length * 3.7 + 13, 6.8, C.cream, `600 1px ${SANS}`, "center");
    });
    // The report at the end of it is the illustration's cloud.
    [[168, 118, 7.5], [176, 112, 8.5], [182, 119, 6.5], [174, 120, 7]].forEach(([x, y, r]) => dot(x, y, r, "#efe7d8"));
    write("report", 174, 137, 6.8, C.cream, `600 1px ${SANS}`, "center");
    badge(186, 105, state(5));
    write(`${(38.2 + 1.9 * (runs - 213 + run) + 0.004 * (clock / 1000)).toFixed(2)}M rows`, 113, 119, 6.4, C.dim, `600 1px ${SANS}`, "center");
  };
  const drawRun = () => {
    write(`orders ${runs}`, SIDE + 8, TOP + 14, 7.6, C.cream);
    status(on.w - 7, TOP + 13);
    const [x0, width] = [SIDE + 41, on.w - SIDE - 51];
    [0, 0.25, 0.5, 0.75, 1].forEach((t) => line([[x0 + width * t, TOP + 22], [x0 + width * t, TOP + 112]], "rgba(130,148,163,.16)", 0.8));
    TASKS.forEach(([name, from, to, color], i) => {
      const y = TOP + 29 + i * 14.6;
      const done = state(i);
      write(name, SIDE + 8, y + 2.4, 7, done > 0 ? C.cream : C.dim);
      box(x0 + width * from, y - 4, width * (to - from), 8.4, "rgba(130,148,163,.17)", 3);
      faint(past, () => clay(x0 + width * from, y - 4, width * (to - from), 8.4, color, 3));
      if (done <= 0) return;
      const w = Math.max(4, width * (to - from) * done);
      clay(x0 + width * from, y - 4, w, 8.4, color, 3);
      if (done < 1) dot(x0 + width * from + w - 2, y + 0.2, 2 + 0.7 * Math.sin(clock / 150), "#fff6e2");
    });
    if (run < 1) line([[x0 + width * run, TOP + 21], [x0 + width * run, TOP + 112]], "rgba(232,220,192,.55)", 1);
    const seconds = Math.floor(run * 14 * 60);
    write(`${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`, SIDE + 8, on.h - 8, 7.4, C.cream);
    box(x0, on.h - 13, width, 4.6, "rgba(130,148,163,.2)", 2.3);
    faint(past, () => clay(x0, on.h - 13, width, 4.6, C.green, 2.3));
    clay(x0, on.h - 13, Math.max(4.6, width * run), 4.6, run < 1 ? C.teal : C.green, 2.3);
  };
  const wave = (x: number) => 0.5 + 0.26 * Math.sin(x * 0.55) + 0.17 * Math.sin(x * 1.27 + 1);
  /** A curve that moves on to the left as time goes by. */
  const graph = (x: number, y: number, w: number, h: number, color: string, shade: string, grown: number) => {
    const from = clock / 520;
    const n = 16;
    const first = Math.floor(from);
    const points = Array.from({ length: n + 2 }, (_, i): Point => [x + ((i + first - from) / n) * w, y + h - h * wave(i + first) * grown]);
    g.save();
    shape(x, y - 2, w, h + 3, 0);
    g.clip();
    g.beginPath();
    [...points, [x + w + 14, y + h] as Point, [x - 14, y + h] as Point].forEach((p, i) => (i ? g.lineTo(...spot(...p)) : g.moveTo(...spot(...p))));
    g.fillStyle = shade;
    g.fill();
    line(points, color, 1.9);
    g.restore();
    dot(x + w, y + h - h * grown * (wave(Math.floor(from + n)) + (wave(Math.floor(from + n) + 1) - wave(Math.floor(from + n))) * ((from + n) % 1)), 2.2, C.cream);
  };
  const SERVICES: [string, string][] = [["Data Factory", "#6fa3cf"], ["Databricks", C.orange], ["Data Lake", "#8fc0b4"], ["Event Hubs", "#b79bd0"], ["Key Vault", C.yellow]];
  const drawAzure = (age: number) => {
    write("Resources", SIDE + 8, TOP + 13, 7.2, C.cream);
    const checked = age / 850;
    SERVICES.forEach(([name, color], i) => {
      const y = TOP + 19 + i * 13.2;
      const look = i === Math.floor(checked) % 5 ? Math.sin((checked % 1) * Math.PI) : 0; // each in turn is checked
      faint(out((age - 150 - i * 90) / 420), () => {
        box(SIDE + 6, y, 78, 11.4, C.card, 3);
        faint(look, () => box(SIDE + 6, y, 78, 11.4, "#4a5d78", 3));
        clay(SIDE + 9, y + 2.4, 6.6, 6.6, color, 1.8);
        write(name, SIDE + 19, y + 8, 6.6, C.cream);
        dot(SIDE + 78, y + 5.7, 2 + 0.8 * look, C.green);
      });
    });
    clay(SIDE + 90, TOP + 7, 68, 78, C.card, 3.5);
    write("Events / s", SIDE + 95, TOP + 17, 6.2, C.dim);
    write(`${(4.6 + 1.7 * wave(clock / 520 + 16)).toFixed(1)}k`, SIDE + 95, TOP + 30, 10.5, C.cream);
    graph(SIDE + 95, TOP + 38, 57, 40, "#8fb9e0", "rgba(127,168,207,.25)", out(age / 900));
    clay(SIDE + 6, TOP + 92, 152, 40, C.card, 3.5);
    write("Ingested today", SIDE + 12, TOP + 103, 6.2, C.dim);
    write(`${(31.4 + clock / 9000).toFixed(1)} GB`, SIDE + 12, TOP + 118, 11, C.cream);
    for (let i = 0; i < 12; i++) {
      const h = (8 + 18 * wave(i * 1.7 + 2)) * out((age - 250 - i * 45) / 600);
      clay(SIDE + 74 + i * 6.7, TOP + 127 - h, 4.6, h, i === 11 ? C.amber : C.blue, 1.4);
    }
  };
  const drawReport = (age: number) => {
    // Every four seconds it refreshes, and everything moves on to its new value.
    const turn = Math.floor(age / 4000);
    const fresh = soft((age % 4000) / 900);
    const value = (seed: number) => {
      const of = (k: number) => 0.5 + 0.5 * Math.sin(seed * 2.1 + k * 0.9);
      return (turn ? of(turn - 1) + (of(turn) - of(turn - 1)) * fresh : of(0)) * 0.42 + 0.5;
    };
    const tiles: [string, string, string][] = [
      ["Revenue", `${(9 + 2 * value(1)).toFixed(1)}M`, C.orange],
      ["Orders", `${Math.round(180 + 60 * value(2))}k`, C.teal],
      ["On time", `${(97 + 2 * value(3)).toFixed(1)}%`, C.yellow],
    ];
    tiles.forEach(([name, text, color], i) => {
      const x = SIDE + 6 + i * 51.5;
      faint(out((age - i * 110) / 500), () => {
        clay(x, TOP + 7, 48.5, 30, C.card, 3.5);
        box(x + 5, TOP + 12.4, 2.4, 19, color, 1.2);
        write(name, x + 11, TOP + 18, 6, C.dim);
        write(text, x + 11, TOP + 30, 9.6, C.cream);
      });
    });
    clay(SIDE + 6, TOP + 43, 84, 89, C.card, 3.5);
    write("By week", SIDE + 12, TOP + 53, 6.2, C.dim);
    for (let i = 0; i < 7; i++) {
      const h = 66 * value(i + 4) * out((age - 200 - i * 70) / 700);
      clay(SIDE + 13 + i * 10.6, TOP + 126 - h, 7.4, h, i === 6 ? C.orange : i % 3 === 2 ? C.yellow : C.teal, 2);
    }
    clay(SIDE + 95, TOP + 43, 63, 42, C.card, 3.5);
    write("Trend", SIDE + 100, TOP + 53, 6.2, C.dim);
    graph(SIDE + 100, TOP + 57, 52, 24, "#7cc0c6", "rgba(99,153,161,.3)", out((age - 300) / 900));
    clay(SIDE + 95, TOP + 90, 63, 42, C.card, 3.5);
    let from = -Math.PI / 2;
    const parts = [value(12), value(13) * 0.7, value(14) * 0.5];
    const all = parts.reduce((a, b) => a + b);
    parts.forEach((part, i) => {
      const to = from + (part / all) * Math.PI * 2 * out((age - 350) / 900);
      arc(SIDE + 114, TOP + 111, 11, from + 0.12, Math.max(from + 0.13, to - 0.12), [C.orange, C.teal, C.yellow][i], 5);
      box(SIDE + 132, TOP + 101 + i * 9, 20 * (part / all) + 8, 4, [C.orange, C.teal, C.yellow][i], 2);
      from = to;
    });
  };
  const drawToast = (dt: number) => {
    if (!toast) return;
    toast.age += dt;
    if (toast.gone) toast.gone += dt;
    const shown = out(toast.age / 420) * (1 - soft((toast.gone - 700) / 380));
    if (toast.gone > 1100) return void (toast = null);
    const x = on.w + 4 - 110 * shown;
    const done = toast.good || toast.gone > 0;
    box(x + 1, TOP + 6.5, 102, 29, "rgba(20,27,38,.4)", 5);
    clay(x, TOP + 5, 102, 28, "#4a5a70", 5);
    if (done) tick(x + 12, TOP + 19, 5.4);
    else {
      // A bell that rings when it comes in.
      const ring = Math.sin(toast.age / 45) * 2.2 * Math.max(0, 1 - toast.age / 900);
      dot(x + 12, TOP + 19, 6.6, C.red);
      dot(x + 12 + ring * 0.4, TOP + 17.8, 2.7, "#fff3e0");
      box(x + 8.6 + ring * 0.4, TOP + 18.4, 6.8, 2.6, "#fff3e0", 1);
      dot(x + 12 - ring * 0.6, TOP + 22.6, 1.2, "#fff3e0");
    }
    write(toast.title, x + 22, TOP + 16.4, 7.4, "#fff3e0", `700 1px ${SANS}`);
    write(toast.gone && !toast.good ? "on it" : toast.body, x + 22, TOP + 26, 6, "#c6d0d8");
  };

  // ------------------------------------------------------------ both, picture by picture
  const page = (title: string, bar: string, active: number, accent: string, draw: Page["draw"]): Page => ({ title, bar, active, accent, draw });
  const EDITORS = FILES.map(({ name }, i) => page(name, "#414e63", Math.min(8, 1 + i * 2), i === SQL ? C.yellow : C.orange, (_, dt) => drawEditor(i, dt)));
  const PIPELINE = page("Databricks · orders pipeline", "#414e63", 2, C.orange, drawPipeline);
  const RUN = page("Databricks · job runs", "#414e63", 4, C.amber, drawRun);
  const AZURE = page("Azure · rg-lakehouse", "#3a648d", 3, C.blue, drawAzure);
  const REPORT = page("Power BI · Sales", "#4a4c55", 5, C.yellow, drawReport);
  const monitor = (glass: Glass, dots: string[], page: Page): Monitor => ({ glass, dots, page, age: 0, from: page, fromAge: 0, turn: 1, next: null });
  const left = monitor(LEFT, ["#d9d2bd", "#d9d2bd", "#9fc4bd"], EDITORS[0]);
  const right = monitor(RIGHT, ["#9fc4bd", "#cfe0d4", "#d9d2bd"], PIPELINE);
  /** One page after another: a turn that has begun is seen through first. */
  const turnTo = (monitor: Monitor, page: Page) => {
    if (monitor.turn < 1) monitor.next = page;
    else if (monitor.page !== page) Object.assign(monitor, { from: monitor.page, fromAge: monitor.age, page, age: -260, turn: 0 });
  };
  /** The window stays and changes colour, the old content fades away, and then the new one glides in. */
  const show = (monitor: Monitor, dt: number, extra?: () => void) => {
    const { page, from, turn, dots } = monitor;
    on = monitor.glass;
    g = main;
    g.save();
    shape(0, 0, on.w, on.h, 3.5);
    g.clip();
    const content = ({ title, draw }: Page, age: number) => {
      write(title, SIDE + 6, 11, 7.2, C.cream);
      draw(Math.max(0, age), dt);
    };
    chrome(turn < 1 ? from : page, dots);
    if (turn < 1) {
      g.globalAlpha = soft((turn - 0.1) / 0.6);
      chrome(page, dots);
      const leaving = turn < 0.38;
      g = spare;
      g.clearRect(SCREEN_BOX.x, SCREEN_BOX.y, SCREEN_BOX.w, SCREEN_BOX.h);
      slide = leaving ? -5 * soft(turn / 0.38) : 9 * (1 - out((turn - 0.38) / 0.62));
      if (leaving) content(from, monitor.fromAge);
      else content(page, monitor.age);
      slide = 0;
      g = main;
      g.globalAlpha = leaving ? 1 - soft(turn / 0.38) : soft((turn - 0.38) / 0.5);
      g.drawImage(spare.canvas, SCREEN_BOX.x, SCREEN_BOX.y, SCREEN_BOX.w, SCREEN_BOX.h);
      g.globalAlpha = 1;
    } else content(page, monitor.age);
    extra?.();
    g.restore();
  };

  const size = () => {
    const scale = Math.min(3, Math.max(1, (canvas.clientWidth * window.devicePixelRatio) / SCREEN_BOX.w));
    const width = Math.round(SCREEN_BOX.w * scale);
    if (canvas.width === width) return;
    for (const { canvas: sheet } of [main, spare]) {
      sheet.width = width;
      sheet.height = Math.round(SCREEN_BOX.h * scale);
    }
    for (const context of [main, spare]) context.setTransform(scale, 0, 0, scale, -SCREEN_BOX.x * scale, -SCREEN_BOX.y * scale);
    draw(0);
  };
  const draw = (dt: number) => {
    main.clearRect(SCREEN_BOX.x, SCREEN_BOX.y, SCREEN_BOX.w, SCREEN_BOX.h);
    show(left, dt, () => {
      drawShell(dt);
      drawPointer();
    });
    show(right, dt, () => {
      drawToast(dt);
      drawPointer();
    });
  };
  const ROUND = [PIPELINE, AZURE, REPORT, RUN];
  const nextPage = () => {
    const to = ROUND[(ROUND.indexOf(right.page) + 1) % ROUND.length];
    if (free && to === RUN) startRun(1500);
    turnTo(right, to);
  };

  let frame = 0;
  let calm: (() => void) | null = null;
  let last = 0;
  let since = 0; // seconds since the 24th of a second he is in began, one of them at most
  let pause = 0; // ms to the next key when nobody is there to press it
  const loop = (now: number) => {
    // Every picture while a page turns; otherwise along with the rest of the desk (beat.ts).
    const moving = left.turn < 1 || right.turn < 1 || pointer.shown > 0 || pointer.wanted || shellWanted !== shell > 0.99;
    cancelAnimationFrame(frame);
    frame = moving ? requestAnimationFrame(loop) : 0;
    if (now - last < 12) return;
    const dt = Math.min(now - last, 100);
    last = now;
    clock += dt;
    asked += dt;
    since = Math.min(1 / 24, since + dt / 1000);
    pointer.clicked += dt;
    pointer.shown = clamp(pointer.shown + (pointer.wanted ? dt : -dt) / 160);
    for (const monitor of [left, right]) {
      monitor.age += dt;
      monitor.fromAge += dt;
      monitor.turn = Math.min(1, monitor.turn + dt / 760);
      if (monitor.turn < 1 || !monitor.next) continue;
      const { next } = monitor;
      monitor.next = null;
      turnTo(monitor, next);
    }
    shell = clamp(shell + (shellWanted ? dt : -dt) / 460);
    past = Math.max(0, past - dt / 600);
    queue = Math.max(0, queue - dt);
    if (run < 1 && !queue) {
      run = Math.min(1, run + dt / RUN_TIME);
      if (run === 1 && !toast) {
        const mine = announce("Job succeeded", "orders · 14 min", true);
        soon(3000, () => (mine.gone ||= 1));
      }
    }
    if (free) {
      if (right.age > 11000) nextPage();
      pause -= dt;
      if (pause < 0 && left.turn === 1) {
        struck = clock;
        if (rest(file)) strike();
        else open((file + 1) % SQL);
        pause = 70 + 60 * Math.abs(Math.sin(rest(file) * 2.3)) + (rest(file) % 19 ? 0 : 600);
      }
    }
    const due = later.filter(({ at }) => at <= clock);
    later = later.filter(({ at }) => at > clock);
    due.forEach(({ act }) => act());
    draw(dt);
  };
  const observer = new ResizeObserver(size);
  observer.observe(canvas);
  size();

  return {
    start() {
      calm ??= onBeat(loop);
    },
    stop() {
      calm?.();
      calm = null;
      cancelAnimationFrame(frame);
      frame = 0;
    },
    remove() {
      this.stop();
      observer.disconnect();
    },
    /** The film shows this moment of a clip, in seconds. */
    watch(clip: Clip, at: number) {
      watch(clip, at);
      since = Math.max(0, at - picture / 24); // the film shows more pictures a second than its keys are counted in
    },
    /** There is no film of him: the monitors go on by themselves. */
    leave() {
      free = true;
      shellWanted = pointer.wanted = false;
    },
    /** The clip he is on his way to, about a second before he leaves the present one. */
    expect(next: Clip) {
      coming = next;
      if (clip === "type" || next !== "type" || waiting >= 0) return;
      if (alerts % ALERTS.length === file) alerts++; // it is about another file than the one he is in
      waiting = alerts++ % ALERTS.length;
      announce(ALERTS[waiting].title, ALERTS[waiting].body, false);
    },
    /** A visitor points at the other monitor. */
    switchView: nextPage,
  };
}
