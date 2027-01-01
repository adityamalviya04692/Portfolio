// The picture of the wave that carries the page from the footer back to the top. Nothing here touches the page:
// it is drawn by a worker, beside the page's own work (footerSplash.worker.ts), and by the page where that cannot be.
export type Mark = { x: number; y: number; angle: number; size: number; order: number };
export type SplashScene = {
  w: number;
  h: number;
  ratio: number;
  base: string;
  dark: boolean;
  focus: number;
  marks: Mark[];
  glyph: { d: string; matrix: number[] | null }[];
};
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const DURATION = 1650;
const COVERED = 0.405; // the water hides the whole window from here
const UNCOVER = 0.6; // and until just after here
// In between the page is moved to the top, which costs the browser a picture or two on any computer. So that nobody
// sees it, the logos have come to rest in their line by then, and only afterwards does one rush to the front.

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const unit = (t: number) => Math.max(0, Math.min(1, t));
const ease = (start: number, end: number, t: number) => {
  const f = unit((t - start) / (end - start));
  return f * f * (3 - 2 * f);
};

export function splashPainter(ctx: Ctx, { w, h, ratio, base, dark, focus, marks, glyph }: SplashScene) {
  const paths = glyph.map(({ d, matrix }) => ({ path: new Path2D(d), matrix }));
  ctx.scale(ratio, ratio);
  const depth = ctx.createLinearGradient(0, 0, w * 0.25, h);
  depth.addColorStop(0, base);
  depth.addColorStop(0.52, dark ? "#122c71" : "#1746ad");
  depth.addColorStop(1, dark ? "#080f28" : "#0b2368");

  // A moving crest and its refracted rim sweep up twice, first covering the
  // contact section, then uncovering the real hero from the bottom edge.
  const amplitude = Math.min(96, h * 0.113, w * 0.125);
  function water(t: number, exit: boolean) {
    const front = exit ? ease(0.61, 1, t) : ease(0, 0.42, t);
    const y = mix(h + amplitude * 1.6, -amplitude * 1.6, front);
    function crest(x: number, offset: number) {
      const phase = (x / w) * 6.28 + t * 8 + offset;
      return (
        y +
        amplitude *
          (0.71 * Math.sin(phase) +
            0.26 * Math.cos(phase * 1.73 - t * 11) +
            0.16 * Math.sin(phase * 3.1 + t * 8))
      );
    }
    const sign = exit ? -1 : 1;
    // Once the wave clears the viewport, only the opaque background is needed.
    if ((!exit && front === 1) || (exit && front === 0)) {
      ctx.fillStyle = depth;
      ctx.fillRect(0, 0, w, h);
      return;
    }
    function sheet(
      offset: number,
      shift: number,
      fill: CanvasGradient | string,
      stroke: string,
      line: number,
    ) {
      ctx.beginPath();
      ctx.moveTo(-2, exit ? -2 : h + 2);
      for (let i = 0; i <= 110; i++) {
        const x = ((w + 4) * i) / 110 - 2;
        ctx.lineTo(x, crest(x, offset) + shift * sign);
      }
      ctx.lineTo(w + 2, exit ? -2 : h + 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = line;
      ctx.stroke();
    }
    sheet(0.38, -12, "#4188ef80", "#abdfff99", 1.5);
    sheet(0.13, -4, "#4189f9", "#d6f4ff", 2);
    sheet(0, 0, depth, "#8ec7ff", 3);
    // Feather the lit edge into the water, following the moving surface.
    const foam = Math.sin(Math.PI * front);
    ctx.save();
    ctx.clip();
    for (let i = 1; i <= 7; i++) {
      ctx.beginPath();
      for (let j = 0; j <= 90; j++) {
        const x = (j * w) / 90;
        ctx.lineTo(x, crest(x, 0.018 * i));
      }
      ctx.lineWidth = 4 + i * i * 2;
      ctx.strokeStyle = `rgba(87,162,255,${(foam * 0.42) / (i + 1)})`;
      ctx.stroke();
    }
    ctx.restore();

    // Spray leaves the crest in staggered arcs, with a smaller trailing bead.
    for (let i = 1; i <= (w < 700 ? 20 : 48); i++) {
      const age = unit((front - 0.24 * ((i * 0.37) % 1)) / 0.7);
      const arc = 4 * age * (1 - age);
      if (!arc) continue;
      const drift = Math.sin(i * 2.41);
      const x = w * ((i * 0.618034) % 1) + drift * age * amplitude * 0.72;
      const r = (1 + (i % 6)) * arc;
      const lift = amplitude * (0.14 + ((i * 1.41) % 1) * 1.22) * arc;
      const cy = crest(x, 0.38) - sign * (12 + lift);
      ctx.beginPath();
      ctx.ellipse(
        x,
        cy,
        r * 0.75,
        r * (1.1 + Math.abs(age - 0.5)),
        drift * 0.63,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = i % 3 ? "#529effcf" : "#b6e1ffde";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - r * 0.2, cy - r * 0.55, r * 0.26, 0, Math.PI * 2);
      ctx.moveTo(x - drift * r * 2 + r * 0.3, cy + sign * r * 3);
      ctx.arc(x - drift * r * 2, cy + sign * r * 3, r * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = "#d6f5ffcc";
      ctx.fill();
    }
  }
  function logo(
    x: number,
    y: number,
    size: number,
    rotation: number,
    flatten: number,
    opacity: number,
  ) {
    if (
      x + size < 0 ||
      x - size > w ||
      y + size < 0 ||
      y - size > h ||
      opacity <= 0
    )
      return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(size / 1450, (-size * flatten) / 1450);
    ctx.translate(-730, -250);
    paths.forEach(({ path, matrix }, i) => {
      ctx.save();
      if (matrix)
        ctx.transform(...(matrix as [number, number, number, number, number, number]));
      ctx.fillStyle = i ? "#ff913c" : "#fffaf0";
      ctx.fill(path);
      ctx.restore();
    });
    ctx.restore();
  }
  const pitch = Math.min(w * 0.32, Math.max(166, w * 0.178));
  // The hidden half of the wheel feeds into the line along its tangent.
  // Projecting it straight across the visible half would cross the glyphs.
  const lead = marks.findIndex((m) => m.y < h + m.size * 0.25 && m.x < w);
  if (lead > 0) {
    const origin = marks[lead];
    for (let i = 0; i < lead; i++) {
      const distance = (lead - i) * pitch;
      marks[i].x = origin.x - distance * 0.8;
      marks[i].y = origin.y + distance * 0.94;
      marks[i].angle = -0.9;
      marks[i].size = origin.size;
    }
  }
  // Keep the far side off the right edge until the camera reaches it.
  for (let i = focus + 1; i < marks.length; i++) {
    if (marks[i].order > Math.PI / 2)
      marks[i].x = Math.max(w + pitch, marks[i - 1].x + pitch);
  }
  function draw(t: number) {
    ctx.clearRect(0, 0, w, h);
    water(t, t >= 0.59);
    const glide = 1 - (1 - unit((t - 0.05) / 0.57)) ** 3.4;
    const fly = ease(0.67, 1, t);
    // Growing by the same share from one picture to the next looks even; by the same width, it starts with a jump.
    const expansion = (1 + (w / pitch) * 0.95) ** ease(0.485, 0.87, t);
    const lineX = w * 0.5 + pitch * 1.48 * (1 - glide);
    const lineY = h * (0.56 - 0.06 * glide);
    // The extended track is drawn behind the marks and stretches as the camera approaches.
    const streak = ease(0.18, 0.39, t) * (1 - ease(0.56, 0.73, t));
    if (streak > 0) {
      ctx.save();
      ctx.globalAlpha = streak;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(-10, lineY + i * pitch * 0.33);
        ctx.bezierCurveTo(
          w * 0.25,
          lineY + i * pitch * 0.33 - 60 * (1 - glide),
          w * 0.65,
          lineY + i * pitch * 0.33 + 50 * (1 - glide),
          w + 10,
          lineY + i * pitch * 0.33,
        );
        ctx.strokeStyle = i === 0 ? "#9dd6ff33" : "#95d4ff80";
        ctx.lineWidth = 1;
        ctx.stroke();
        if (i) {
          ctx.save();
          ctx.setLineDash([pitch * 0.6, pitch * 2.5]);
          ctx.lineDashOffset = (glide * 4 + i) * pitch;
          ctx.lineWidth = 2;
          ctx.strokeStyle = "#c7e6ff";
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }
    marks.forEach((m, i) => {
      const k = i - focus;
      const unfold = ease(
        0.01 + Math.min(0.095, Math.abs(Math.max(i, lead) - focus) * 0.018),
        0.41,
        t,
      );
      const x =
        mix(m.x, lineX + k * pitch * expansion, unfold) - fly * w * 0.15;
      const y =
        mix(m.y, lineY, unfold) -
        Math.sin(unfold * Math.PI) *
          Math.min(h * 0.16, w * 0.135) *
          Math.cos(k * 0.85) -
        fly * (h * 0.75 + w * 0.34);
      const size = mix(m.size, pitch * 0.77 * expansion, unfold);
      const opacity = mix(w < 701 ? 0.31 : 0.88, 1, unfold);
      logo(
        x,
        y,
        size,
        m.angle * (1 - unfold) - fly * 0.2,
        mix(0.52, 1, unfold),
        opacity,
      );
    });
  }
  return draw;
}

/**
 * Runs the wave. Once the window is hidden it asks for the page to be put in its place, and runs ever slower until
 * that is done: what it uncovers is always finished.
 */
export function runSplash(draw: (t: number) => void, on: { begun(): void; covered(): void; done(): void }) {
  let frame = 0;
  let last = performance.now();
  let t = 0;
  let pace = 1;
  let asked = false;
  let placed = false;
  const tick = (now: number) => {
    const dt = Math.min(50, Math.max(0, now - last));
    last = now;
    const want = placed ? 1 : Math.max(0, Math.min(1, (UNCOVER - t) / 0.09));
    pace = placed ? pace + (want - pace) * Math.min(1, dt / 90) : want;
    t = Math.min(1, t + (pace * dt) / DURATION);
    draw(t);
    if (!asked && t >= COVERED) {
      asked = true;
      on.covered();
    }
    if (t < 1) frame = requestAnimationFrame(tick);
    else on.done();
  };
  draw(0);
  on.begun();
  frame = requestAnimationFrame(tick);
  return { placed: () => { placed = true; }, stop: () => cancelAnimationFrame(frame) };
}
