import { useEffect, useRef } from "react";

export default function NoticeRibbon({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const narrow = window.matchMedia("(max-width: 1240px)");
    let start = performance.now();
    let frame = 0;
    let phone = narrow.matches;
    const play = () => {
      cancelAnimationFrame(frame);
      const tick = (now: number) => {
        const ms = reduced ? 3000 : now - start;
        draw(ctx, phone, ms);
        if (!reduced && ms < 2850) frame = requestAnimationFrame(tick);
      };
      tick(performance.now());
    };
    function resize() {
      if (!canvas || !ctx) return;
      phone = narrow.matches;
      if (phone && canvas.clientWidth < 1) return;
      canvas.width = phone ? canvas.clientWidth * 2 : 692;
      canvas.height = phone ? 130 : 692;
      play();
    }
    const onReplay = (e: Event) => {
      if (reduced) return;
      const mode = (e as CustomEvent<"unroll" | "shine">).detail;
      // On halfway returns the ribbon stays visible, so replay the soft settle + shine pass without blinking it blank.
      start = performance.now() - (mode === "shine" ? 1280 : 220);
      play();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    window.addEventListener("notice-ribbon-replay", onReplay);
    return () => {
      observer.disconnect();
      window.removeEventListener("notice-ribbon-replay", onReplay);
      cancelAnimationFrame(frame);
    };
  }, [reduced]);
  return (
    <canvas
      ref={ref}
      className="notice-ribbon"
      role="img"
      aria-label="Serving notice period"
    />
  );
}
const clamp = (x: number) => Math.max(0, Math.min(1, x)),
  smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
function draw(c: CanvasRenderingContext2D, phone: boolean, ms: number) {
  function gradient(
    x: number,
    y: number,
    X: number,
    Y: number,
    colors: [number, string][],
  ) {
    const g = c.createLinearGradient(x, y, X, Y);
    colors.forEach(([p, v]) => g.addColorStop(p, v));
    return g;
  }

  const W = phone ? c.canvas.width / 2 : 346,
    H = phone ? 65 : 346,
    h = phone ? 18 : 23,
    L = phone ? W / 2 + 3 : 173;
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, W, H);
  // Unroll the top face, then ease the folded tip flat.
  const t = clamp((ms - 250) / 1200),
    u = smooth(t),
    end = L + 32,
    tip = -end + 2 * end * u;
  if (!t) return;
  c.save();
  c.beginPath();
  c.rect(0, 0, W, H);
  c.clip();
  c.translate(phone ? W / 2 : 122.4, phone ? 27 : 122.4);
  c.rotate(phone ? -13 / W : -Math.PI / 4);
  let lift = Math.sin(Math.PI * u),
    curl = lift * (phone ? 32 : 42),
    fold = tip - curl * 0.36;
  const settle = clamp((ms - 1250) / 500);
  c.translate(0, -lift * 4 + Math.sin(settle * 2 * Math.PI) * 3 * (1 - settle));
  c.save();
  c.shadowColor = "#63300655";
  c.shadowOffsetY = 5 + lift * 6;
  c.shadowBlur = 10 + lift * 12;
  c.fillStyle = "#eb7e26";
  c.fillRect(-end, -h, fold + end, 2 * h);
  c.restore();
  function fabric(x: number, w: number, back: boolean) {
    c.fillStyle = gradient(
      0,
      -h,
      0,
      h,
      back
        ? [
            [0, "#b2450f"],
            [0.55, "#e76a1d"],
            [1, "#9a370d"],
          ]
        : [
            [0, "#ffb360"],
            [0.1, "#ff9b42"],
            [0.75, "#ff983e"],
            [1, "#f48830"],
          ],
    );
    c.fillRect(x, -h, w, h * 2);
    c.save();
    c.beginPath();
    c.rect(x, -h, w, h * 2);
    c.clip();
    c.setLineDash([4, 3]);
    c.strokeStyle = back ? "#ffbf7899" : "#6a391fc9";
    c.lineWidth = 1;
    for (let y of [4 - h, h - 4]) {
      c.beginPath();
      c.moveTo(-end, y);
      c.lineTo(end, y);
      c.stroke();
    }
    c.restore();
  }
  fabric(-end, fold + end, false);
  c.save();
  c.beginPath();
  c.rect(-end, -h, fold + end, h * 2);
  c.clip();
  c.fillStyle = "#241d19";
  c.font = "bold " + (phone ? 13 : 15.3) + "px Arial";
  c.letterSpacing = "1px";
  c.textAlign = "center";
  c.textBaseline = "middle";
  let text = "SERVING NOTICE PERIOD";
  c.fillText(text, 0, 1);
  let d = c.measureText(text).width / 2 + 17;
  c.fillStyle = "#243961";
  for (let x of [-d, d]) {
    c.beginPath();
    c.arc(x, 0, phone ? 3.6 : 4.3, 0, 7);
    c.fill();
  }
  let shine = -end - 90 + (2 * end + 180) * smooth((ms - 1600) / 1200);
  c.fillStyle = gradient(shine - 68, 15, shine + 68, -15, [
    [0, "#fff0"],
    [0.5, "#fff9"],
    [1, "#fff0"],
  ]);
  c.fillRect(-end, -h, 2 * end, h * 2);
  c.restore();
  // The darker reverse side curls over the printed face.
  if (curl > 0.1) {
    let tail = fold - curl * 1.55;
    c.save();
    c.shadowColor = "#4f210969";
    c.shadowOffsetY = 9 * lift;
    c.shadowBlur = 18 * lift;
    c.translate(fold, 0);
    c.rotate(0.18 * lift);
    c.translate(-fold, 0);
    fabric(tail, fold - tail + 0.2, true);
    c.restore();
    c.fillStyle = gradient(tail, 0, tip, 0, [
      [0, "#83270000"],
      [0.55, "#91310866"],
      [0.81, "#ffad55"],
      [0.95, "#ffdf9c"],
      [1, "#d75a17"],
    ]);
    c.beginPath();
    c.moveTo(tail, -h - 11 * lift * lift);
    c.lineTo(fold, -h);
    c.bezierCurveTo(tip + curl * 0.12, -h, tip + curl * 0.12, h, fold, h);
    c.lineTo(tail, h - 11 * lift * lift);
    c.fill();
  }
  c.restore();
}
