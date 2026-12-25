/*
 * Live content for the two monitors in the hero illustration, drawn in its own clay-bar style.
 * Left: an editor that types, scrolls and runs. Right: the illustrated pipeline, which now
 * and then switches to a dashboard. Coordinates are pixels in the 1536×1024 source image;
 * the first frame repeats the illustrated code exactly, so switching it on is invisible.
 */
type Point = [number, number];
type Quad = [Point, Point, Point, Point]; // top-left, top-right, bottom-right, bottom-left
type Line = { dot?: string; indent: number; bars: [color: string, length: number, gap?: number][] };

/** Area of the illustration covered by the canvas. */
export const SCREEN_BOX = { x: 684, y: 224, w: 424, h: 260 };
const SCALE = 2;
const CODE: Quad = [[722, 246], [884.5, 273], [879, 416], [719, 380]];
const DATA: Quad = [[941.5, 294.5], [1095.5, 334], [1088.5, 476], [935, 429]];

const C = {
  orange: "#e58843", amber: "#e39f45", yellow: "#d8af5f", sage: "#b7ac78", lime: "#a0a24c", olive: "#828960",
  mint: "#9ab6a6", teal: "#6399a1", sea: "#5b8f8f", green: "#739b73", dim: "#3f5c67", cream: "#e3d1ab", blue: "#6c93a1",
};
const illustrated: Line[] = [
  { dot: C.cream, indent: 0.11, bars: [[C.orange, 0.35]] },
  { indent: 0.12, bars: [[C.mint, 0.15], [C.lime, 0.24, 0.015], [C.dim, 0.035]] },
  { indent: 0.155, bars: [[C.teal, 0.145], [C.dim, 0.07]] },
  { indent: 0.165, bars: [[C.amber, 0.51], [C.olive, 0.11]] },
  { indent: 0.165, bars: [[C.orange, 0.1], [C.olive, 0.045], [C.sea, 0.11], [C.dim, 0.095]] },
  { dot: C.blue, indent: 0.115, bars: [[C.teal, 0.015], [C.orange, 0.06], [C.yellow, 0.3], [C.teal, 0.11], [C.dim, 0.12]] },
  { dot: C.blue, indent: 0.115, bars: [[C.orange, 0.185], [C.olive, 0.045]] },
  { indent: 0.135, bars: [[C.sage, 0.175], [C.green, 0.1, 0.015], [C.dim, 0.065]] },
  { indent: 0.155, bars: [[C.yellow, 0.13], [C.sea, 0.25], [C.dim, 0.13]] },
  { dot: C.blue, indent: 0.145, bars: [[C.orange, 0.63], [C.dim, 0.03]] },
];
const typed: Line[] = [
  { indent: 0.165, bars: [[C.mint, 0.12], [C.sage, 0.22, 0.015]] },
  { indent: 0.165, bars: [[C.yellow, 0.34], [C.teal, 0.14], [C.dim, 0.06]] },
  { indent: 0.2, bars: [[C.sea, 0.2], [C.orange, 0.09, 0.015]] },
  { indent: 0.2, bars: [[C.amber, 0.27], [C.dim, 0.18]] },
  { indent: 0.165, bars: [[C.green, 0.16], [C.mint, 0.1, 0.015]] },
  { dot: C.cream, indent: 0.115, bars: [[C.orange, 0.24], [C.olive, 0.05]] },
  { indent: 0.145, bars: [[C.teal, 0.31], [C.yellow, 0.16]] },
  { indent: 0.145, bars: [[C.sage, 0.13], [C.lime, 0.28, 0.015], [C.dim, 0.08]] },
  { dot: C.blue, indent: 0.115, bars: [[C.orange, 0.09], [C.amber, 0.38]] },
  { indent: 0.155, bars: [[C.mint, 0.18], [C.sea, 0.12]] },
];
const ROWS = illustrated.length;
const ROW_TOP = 0.097;
const ROW_STEP = 0.0876;
const lengthOf = (line: Line) => line.bars.reduce((sum, [, length, gap = 0]) => sum + length + gap, 0);
const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export function createDeskScreens(canvas: HTMLCanvasElement, onDashboard: (on: boolean) => void) {
  canvas.width = SCREEN_BOX.w * SCALE;
  canvas.height = SCREEN_BOX.h * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.setTransform(SCALE, 0, 0, SCALE, -SCREEN_BOX.x * SCALE, -SCREEN_BOX.y * SCALE);

  const at = ([a, b, c, d]: Quad, u: number, v: number): Point => [
    (a[0] * (1 - u) + b[0] * u) * (1 - v) + (d[0] * (1 - u) + c[0] * u) * v,
    (a[1] * (1 - u) + b[1] * u) * (1 - v) + (d[1] * (1 - u) + c[1] * u) * v,
  ];
  const trace = (points: Point[]) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  const patch = (q: Quad, u0: number, v0: number, u1: number, v1: number) =>
    trace([at(q, u0, v0), at(q, u1, v0), at(q, u1, v1), at(q, u0, v1)]);
  const panel = (q: Quad) => {
    const fill = ctx.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1]);
    fill.addColorStop(0, "#303c49");
    fill.addColorStop(1, "#2c3744");
    trace(q);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const stroke = (q: Quad, u0: number, u1: number, v: number, color: string, width: number, cap: CanvasLineCap = "butt") => {
    trace([at(q, u0, v), at(q, u1, v)]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = cap;
    ctx.stroke();
  };
  const dot = (q: Quad, u: number, v: number, r: number, color: string) => {
    const [x, y] = at(q, u, v);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.88, r, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };

  // Editor state
  let lines = [...illustrated];
  let next = 0;
  let written = lengthOf(lines[ROWS - 1]);
  let scroll = 0; // 0…1 while the page moves up by one row
  let typing = true;
  let run = 0; // rows executed so far, while he is not typing
  let rush = 0; // ms of hurried work left after a hover
  // Dashboard state
  let clock = 0;
  let dash = 0;
  let shown = false;
  let since = 0;

  const drawLine = (line: Line, row: number, limit: number, done: boolean) => {
    const v = ROW_TOP + row * ROW_STEP;
    if (v < -0.05 || v > 1.02) return;
    if (line.dot) dot(CODE, 0.068, v + 0.008, 2.6, done ? "#7fc48a" : line.dot);
    let u = line.indent;
    let left = limit;
    for (const [color, length, gap = 0] of line.bars) {
      u += gap;
      left -= gap;
      const drawn = Math.min(length, left);
      if (drawn <= 0) break;
      stroke(CODE, u, u + drawn, v, color, 4.9);
      stroke(CODE, u + 0.004, u + Math.max(0.004, drawn - 0.004), v - 0.0095, "rgba(255,244,222,.16)", 1.3);
      u += length;
      left -= length;
    }
  };

  const drawEditor = (dt: number) => {
    const speed = rush > 0 ? 3.2 : 1;
    const last = lines[ROWS - 1];
    if (scroll > 0) {
      scroll = Math.max(0, scroll - dt / (260 / speed));
    } else if (typing || rush > 0) {
      run = 0;
      // Short bursts with small pauses read as a person typing, not a progress bar.
      const burst = Math.sin(clock / 230) + Math.sin(clock / 97) > -0.55 ? 1 : 0.08;
      written += (dt / 1000) * 0.3 * burst * speed;
      if (written >= lengthOf(last) + 0.05) {
        lines = [...lines.slice(1), typed[next++ % typed.length]];
        written = 0;
        scroll = 1;
      }
    } else {
      written = Math.max(written, lengthOf(last));
      run = (run + dt / 420) % (ROWS + 5);
    }

    ctx.save();
    panel(CODE);
    ctx.clip();
    const shift = ease(1 - scroll) - 1;
    if (run > 0 && run < ROWS) {
      const v = ROW_TOP + (Math.floor(run) - 0.5) * ROW_STEP;
      patch(CODE, 0, v, 1, v + ROW_STEP);
      ctx.fillStyle = "rgba(143,180,255,.13)";
      ctx.fill();
    }
    lines.forEach((line, i) =>
      drawLine(line, i - shift, i === ROWS - 1 ? written : Infinity, run > i + 1),
    );
    if (run > 0) {
      const end = 0.06 + 0.88 * Math.min(1, run / ROWS);
      stroke(CODE, 0.06, 0.94, 0.965, "#3a4a59", 2.4, "round");
      stroke(CODE, 0.06, end, 0.965, run >= ROWS ? "#7fc48a" : C.teal, 2.4, "round");
    } else if (scroll === 0 && (written < lengthOf(last) || clock % 1060 < 530)) {
      const u = last.indent + Math.min(written, lengthOf(last)) + 0.012;
      const v = ROW_TOP + (ROWS - 1) * ROW_STEP;
      patch(CODE, u, v - 0.034, u + 0.014, v + 0.034);
      ctx.fillStyle = "#f4efe4";
      ctx.fill();
    }
    ctx.restore();
  };

  const drawDashboard = (dt: number) => {
    since += dt;
    if (since > (shown ? 9500 : 14000)) {
      since = 0;
      shown = !shown;
      onDashboard(shown);
    }
    dash = Math.min(1, Math.max(0, dash + (shown ? dt : -dt) / 450));
    if (!dash) return;
    const grow = (delay: number) => ease((since - delay) / 900) * (shown ? 1 : 0) + (shown ? 0 : 1);

    ctx.save();
    ctx.globalAlpha = dash;
    panel(DATA);
    ctx.clip();
    // Three headline tiles
    [C.orange, C.teal, C.yellow].forEach((color, i) => {
      const u = 0.07 + i * 0.305;
      patch(DATA, u, 0.075, u + 0.27, 0.27);
      ctx.fillStyle = "#3b4a5c";
      ctx.fill();
      stroke(DATA, u + 0.045, u + 0.045 + 0.1 * grow(200 + i * 140), 0.135, "#7e8f9e", 2.2, "round");
      stroke(DATA, u + 0.045, u + 0.045 + (0.14 + 0.03 * Math.sin(clock / 900 + i * 2)) * grow(260 + i * 140), 0.21, color, 4, "round");
    });
    // Rows processed per run
    const palette = [C.teal, C.teal, C.orange, C.teal, C.yellow, C.teal, C.orange];
    palette.forEach((color, i) => {
      const u = 0.075 + i * 0.062;
      const h = (0.2 + 0.24 * Math.abs(Math.sin(i * 1.9 + 0.6)) + 0.035 * Math.sin(clock / 620 + i * 1.3)) * grow(350 + i * 90);
      patch(DATA, u, 0.9 - h, u + 0.043, 0.9);
      ctx.fillStyle = color;
      ctx.fill();
      patch(DATA, u, 0.9 - h, u + 0.012, 0.9);
      ctx.fillStyle = "rgba(255,244,222,.14)";
      ctx.fill();
    });
    // Throughput, scrolling from right to left
    const wave = Array.from({ length: 13 }, (_, i): Point => {
      const x = clock / 480 + i;
      const v = 0.62 - 0.13 * Math.sin(x * 0.55) - 0.07 * Math.sin(x * 1.27);
      return at(DATA, 0.57 + i * 0.03, 0.9 - (0.9 - v) * grow(500));
    });
    trace([...wave, at(DATA, 0.93, 0.9), at(DATA, 0.57, 0.9)]);
    ctx.fillStyle = "rgba(99,153,161,.28)";
    ctx.fill();
    trace(wave);
    ctx.strokeStyle = "#7cc0c6";
    ctx.lineWidth = 2.6;
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.stroke();
    const [x, y] = wave[wave.length - 1];
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fillStyle = C.cream;
    ctx.fill();
    ctx.restore();
  };

  let frame = 0;
  let before = 0;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = now - before;
    if (dt < 60) return; // about 15 pictures a second is plenty for a monitor this small
    before = now;
    const step = Math.min(dt, 120);
    clock += step;
    rush = Math.max(0, rush - step);
    ctx.clearRect(SCREEN_BOX.x, SCREEN_BOX.y, SCREEN_BOX.w, SCREEN_BOX.h);
    drawEditor(step);
    drawDashboard(step);
  };

  return {
    start() {
      if (!frame) frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    },
    /** True while he is at the keyboard; otherwise the finished code runs by itself. */
    setTyping(on: boolean) {
      typing = on;
    },
    hurry(ms: number) {
      rush = ms;
    },
    switchView() {
      since = Infinity;
    },
  };
}
