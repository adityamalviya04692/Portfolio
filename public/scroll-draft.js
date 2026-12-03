/* ==============================================================
   1. ULTRA-DENSE, 100% SCREEN-FILLING ARCHITECTURAL METROPOLIS
      + FEATHERED COLOR-WAVE REVEAL (650+ Components @ Locked 60fps)
      - Screen-filling rotated isometric bounds: ZERO empty corners
      - Pre-rendered high-DPI static city cache (vertical wall
        gradients, ambient occlusion, cast shadows, sky-reflective
        & warm-lit windows, 260+ buildings, 180+ rooftop/facade
        micro-details, 110+ streetscape elements, aerial perspective)
      - Live 60fps animated layer: 36 vehicles, 72 walking characters,
        2 elevated metro trains, 7 canal boats with wakes, taking-off
        jetliner + parked aircraft, rotating construction cranes,
        pulsing aviation beacons, water shimmer & drifting cloud shadows
      - Optional Photorealistic 3D Plate Hook: if ./assets/city-metropolis.jpg
        is present, seamlessly uses it as pixel-perfect Mono + Color base
      - Silky Canvas 2D destination-in Feathered Color Wave:
          * Idle: traveling annular wave reveals full color strictly
            inside the wave as it sweeps across the monochrome city
          * Scroll: smooth feathered radial bloom fills entire city
   ============================================================== */
const monoCanvas = document.getElementById("city-mono");
const colorCanvas = document.getElementById("city-color");
const waveGlowCanvas = document.getElementById("city-wave-glow");
const cityWrap = document.getElementById("city-wrap");

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Optional photorealistic 3D diorama plate (if saved to ./assets/city-metropolis.jpg)
const cityPlateImg = new Image();
let cityPlateReady = false;
cityPlateImg.onload = () => {
  cityPlateReady = true;
};
cityPlateImg.src = "./assets/city-metropolis.jpg";

// Harmonious sunlit Cinema4D/Octane architectural diorama palette
const CITY_PALETTES = [
  { top: "#f6f0e6", left: "#e4dac8", leftBot: "#c7bba6", right: "#cbbfa9", rightBot: "#a89b84", win: "#4a6b82", lit: "#fde68a" },
  { top: "#e99672", left: "#d6724c", leftBot: "#b05433", right: "#b85937", rightBot: "#8f3f24", win: "#dceef8", lit: "#fff3c4" },
  { top: "#9bc2de", left: "#5d92ba", leftBot: "#3d6d94", right: "#407196", rightBot: "#295070", win: "#e0f2fe", lit: "#fef08a" },
  { top: "#7cc2a3", left: "#4b9c7a", leftBot: "#317558", right: "#347d5e", rightBot: "#215942", win: "#dcf5ea", lit: "#fef3c7" },
  { top: "#f2cd7a", left: "#dbab4f", leftBot: "#b3832b", right: "#bd8c33", rightBot: "#91671e", win: "#475569", lit: "#fffbeb" },
  { top: "#e69fa9", left: "#cc7886", leftBot: "#a35362", right: "#ab5a68", rightBot: "#823d4a", win: "#fce8eb", lit: "#fef3c7" },
  { top: "#a6abd1", left: "#7b80ad", leftBot: "#585d87", right: "#5c618c", rightBot: "#3f4469", win: "#e8eaf7", lit: "#fef08a" },
  { top: "#72c4bd", left: "#42a199", leftBot: "#2a7872", right: "#2d8079", rightBot: "#1c5954", win: "#d5f5f2", lit: "#fef9c3" },
  { top: "#dbd0bf", left: "#bfb19d", leftBot: "#9c8d78", right: "#a1927e", rightBot: "#7d6f5c", win: "#3b566e", lit: "#fde68a" },
  { top: "#b3c1cf", left: "#8396aa", leftBot: "#5e7287", right: "#63778c", rightBot: "#45576b", win: "#e6f0fa", lit: "#fef08a" },
  { top: "#e8dfd1", left: "#d1c5b4", leftBot: "#b0a28e", right: "#b5a895", rightBot: "#918370", win: "#52687a", lit: "#fde68a" },
  { top: "#8fb0c9", left: "#5c809e", leftBot: "#3e5f7a", right: "#436582", rightBot: "#2b4761", win: "#dbeafe", lit: "#fef3c7" },
];

const ROAD_X = [-5.8, -2.15, 2.15, 5.8];
const ROAD_Y = [-5.4, -1.75, 1.75, 5.4];
const CANAL_Y0 = 3.55;
const CANAL_Y1 = 4.45;
const METRO_Y = -3.75;

function buildDenseCity() {
  const rand = mulberry32(9721);
  const structures = [
    // 14 Signature Architectural Landmarks
    {
      kind: "stadium",
      gx: 0.0,
      gy: -0.05,
      w: 1.92,
      d: 1.46,
      h: 32,
      pal: { top: "#f8fafc", left: "#dce2eb", leftBot: "#bcc5d4", right: "#bfc8d6", rightBot: "#9aa5b8", win: "#22c55e", lit: "#fef08a" },
    },
    {
      kind: "airport",
      gx: 4.1,
      gy: -3.25,
      w: 2.45,
      d: 1.22,
      h: 26,
      pal: { top: "#f1f5f9", left: "#95b5cf", leftBot: "#6d8eab", right: "#6e8fab", rightBot: "#4f6d87", win: "#e0f2fe", lit: "#fef3c7" },
    },
    {
      kind: "controlTower",
      gx: 5.2,
      gy: -2.5,
      w: 0.44,
      d: 0.44,
      h: 96,
      pal: { top: "#f8fafc", left: "#cbd5e1", leftBot: "#94a3b8", right: "#94a3b8", rightBot: "#64748b", win: "#38bdf8", lit: "#34d399" },
    },
    {
      kind: "spire",
      gx: -3.9,
      gy: -3.1,
      w: 0.88,
      d: 0.88,
      h: 138,
      pal: { top: "#bddcf2", left: "#5a90ba", leftBot: "#37678f", right: "#3c6f96", rightBot: "#244a69", win: "#e6f4fc", lit: "#fef08a" },
    },
    {
      kind: "twin",
      gx: -0.3,
      gy: -2.9,
      w: 1.22,
      d: 0.72,
      h: 112,
      pal: { top: "#f2cf7e", left: "#d6a447", leftBot: "#ad7e28", right: "#b5852c", rightBot: "#8c631b", win: "#fff8e1", lit: "#fef08a" },
    },
    {
      kind: "cantilever",
      gx: -3.65,
      gy: -0.05,
      w: 0.92,
      d: 0.88,
      h: 92,
      pal: { top: "#82c9ab", left: "#4a9e7c", leftBot: "#2f7558", right: "#317a5d", rightBot: "#1f5740", win: "#dcf5ea", lit: "#fef3c7" },
    },
    {
      kind: "rotunda",
      gx: 3.55,
      gy: -0.05,
      w: 1.04,
      d: 1.04,
      h: 52,
      pal: { top: "#f4ead8", left: "#dfd0b8", leftBot: "#bfae93", right: "#c4b297", rightBot: "#9e8c72", win: "#4a6b82", lit: "#fde68a" },
    },
    {
      kind: "sawtooth",
      gx: -7.1,
      gy: -0.05,
      w: 1.28,
      d: 0.96,
      h: 32,
      pal: { top: "#e39574", left: "#c9704c", leftBot: "#9e4f30", right: "#a65536", rightBot: "#7d3b22", win: "#dff0fc", lit: "#fef3c7" },
    },
    {
      kind: "clocktower",
      gx: -4.1,
      gy: 2.65,
      w: 0.56,
      d: 0.56,
      h: 82,
      pal: { top: "#f0e3cc", left: "#d9c6a5", leftBot: "#b8a27e", right: "#bda782", rightBot: "#96815f", win: "#1e293b", lit: "#fef08a" },
    },
    {
      kind: "datacenter",
      gx: 0.15,
      gy: 2.68,
      w: 1.24,
      d: 0.86,
      h: 30,
      pal: { top: "#b0becd", left: "#60758a", leftBot: "#425466", right: "#445669", rightBot: "#2c3a47", win: "#38bdf8", lit: "#34d399" },
    },
    {
      kind: "greenhouse",
      gx: -3.2,
      gy: 6.45,
      w: 1.12,
      d: 0.78,
      h: 24,
      pal: { top: "#cceee0", left: "#7ac4a5", leftBot: "#4f997a", right: "#529e7e", rightBot: "#34755a", win: "#ecfdf5", lit: "#fef3c7" },
    },
    {
      kind: "pond",
      gx: 3.85,
      gy: 2.65,
      w: 1.38,
      d: 0.94,
      h: 3,
      pal: { top: "#5ab7d9", left: "#3796ba", leftBot: "#247696", right: "#247696", rightBot: "#18556e", win: "#e0f2fe", lit: "#fef3c7" },
    },
    {
      kind: "spire",
      gx: 7.2,
      gy: -0.1,
      w: 0.84,
      d: 0.84,
      h: 118,
      pal: { top: "#a6abd1", left: "#7b80ad", leftBot: "#555a85", right: "#5c618c", rightBot: "#3d4269", win: "#e8eaf7", lit: "#fef08a" },
    },
    {
      kind: "twin",
      gx: -7.1,
      gy: 2.75,
      w: 1.15,
      d: 0.68,
      h: 96,
      pal: { top: "#8fb8d6", left: "#568bb3", leftBot: "#38688c", right: "#3c6c91", rightBot: "#264b69", win: "#dceef8", lit: "#fef08a" },
    },
  ];

  const isReserved = (gx, gy) => {
    for (const rx of ROAD_X) if (Math.abs(gx - rx) < 0.44) return true;
    for (const ry of ROAD_Y) if (Math.abs(gy - ry) < 0.44) return true;
    if (gy > CANAL_Y0 - 0.42 && gy < CANAL_Y1 + 0.42) return true;
    if (Math.abs(gy - METRO_Y) < 0.36) return true;
    // Airport runway clearance
    if (gx > 2.4 && gx < 7.2 && gy > -4.6 && gy < -3.8) return true;
    for (const s of structures) {
      if (Math.abs(gx - s.gx) < s.w * 0.54 + 0.28 && Math.abs(gy - s.gy) < s.d * 0.54 + 0.28) return true;
    }
    return false;
  };

  const variants = [
    "stepped",
    "gable",
    "courtyard",
    "penthouse",
    "cafe",
    "slim",
    "lshape",
    "terrace",
    "silo",
    "tower",
  ];
  let idx = 0;

  // SCREEN-FILLING ROTATED ISOMETRIC RECTANGLE (|u|<=23, |v|<=21 -> ZERO empty corners!)
  for (let gx = -20; gx <= 20; gx += 0.86) {
    for (let gy = -20; gy <= 20; gy += 0.86) {
      const u = gx - gy;
      const v = gx + gy;
      if (Math.abs(u) > 23.5 || v < -19.5 || v > 20.5) continue;

      const jx = gx + (rand() - 0.5) * 0.12;
      const jy = gy + (rand() - 0.5) * 0.12;
      if (isReserved(jx, jy)) continue;

      if (rand() < 0.085) {
        structures.push({
          kind: "park",
          gx: jx,
          gy: jy,
          w: 0.72,
          d: 0.72,
          h: 2,
          hasFountain: rand() < 0.45,
          pal: CITY_PALETTES[3],
        });
        continue;
      }

      const kind = variants[(idx * 7 + Math.floor(rand() * 3)) % variants.length];
      idx++;
      const dist = Math.hypot(jx * 0.72, jy * 0.78);
      const scaleH = Math.max(18, (88 - dist * 2.65) * (0.46 + rand() * 0.86));
      const pal = CITY_PALETTES[(idx + Math.floor(rand() * 5)) % CITY_PALETTES.length];
      const small = kind === "gable" || kind === "cafe" || kind === "courtyard";

      structures.push({
        kind,
        gx: jx,
        gy: jy,
        w: 0.5 + rand() * 0.28,
        d: 0.48 + rand() * 0.28,
        h: small ? 17 + rand() * 14 : scaleH,
        floors: small ? 2 : Math.max(3, Math.floor(scaleH / 8.8)),
        cols: rand() < 0.5 ? 3 : 4,
        hasHvac: rand() < 0.46,
        hasWaterTower: !small && scaleH > 32 && scaleH < 64 && rand() < 0.22,
        hasHelipad: !small && scaleH > 54 && rand() < 0.25,
        hasSpire: !small && scaleH > 62 && rand() < 0.3,
        hasSolar: !small && rand() < 0.34,
        hasBillboard: !small && scaleH > 34 && rand() < 0.16,
        hasRoofGarden: !small && rand() < 0.24,
        trees: rand() < 0.44 ? 1 : 0,
        seed: rand(),
        pal,
      });
    }
  }

  structures.sort((a, b) => a.gx + a.gy - (b.gx + b.gy));
  return structures;
}

const STRUCTURES = buildDenseCity();

// 4 Animated Construction Tower Cranes on select tall buildings
const CRANES = [
  { gx: -7.1, gy: -3.2, z: 58, speed: 0.00045, phase: 0.4 },
  { gx: 7.4, gy: 2.6, z: 52, speed: -0.00038, phase: 1.9 },
  { gx: -0.4, gy: -6.8, z: 64, speed: 0.00041, phase: 3.1 },
  { gx: 3.9, gy: 6.7, z: 48, speed: -0.00046, phase: 4.7 },
];

// 72 Detailed Walking Characters along sidewalks & plazas
const PEOPLE = Array.from({ length: 72 }, (_, i) => {
  const rand = mulberry32(200 + i * 29);
  const horizontal = i % 2 === 0;
  const lanesH = [-5.72, -5.08, -2.07, -1.43, 1.43, 2.07, 5.08, 5.72];
  const lanesV = [-6.12, -5.48, -2.47, -1.83, 1.83, 2.47, 5.48, 6.12];
  return {
    horizontal,
    lane: horizontal ? lanesH[i % lanesH.length] : lanesV[i % lanesV.length],
    pos: -14 + rand() * 28,
    speed: (0.0065 + rand() * 0.0085) * (rand() < 0.5 ? 1 : -1),
    coat: ["#d9534f", "#3b82f6", "#e6a23c", "#2d9d78", "#d96c8c", "#7c628a", "#2b8a8a", "#e67e22"][i % 8],
    hat: rand() < 0.35,
    umbrella: rand() < 0.14,
    phase: rand() * Math.PI * 2,
  };
});

// 36 Moving Vehicles (sedans, yellow cabs, red buses, white vans)
const VEHICLES = Array.from({ length: 36 }, (_, i) => {
  const rand = mulberry32(950 + i * 41);
  const horizontal = i % 2 === 0;
  const lanesH = [-5.5, -5.3, -1.85, -1.65, 1.65, 1.85, 5.3, 5.5];
  const lanesV = [-5.9, -5.7, -2.25, -2.05, 2.05, 2.25, 5.7, 5.9];
  const isBus = i % 5 === 0;
  return {
    horizontal,
    lane: horizontal ? lanesH[i % lanesH.length] : lanesV[i % lanesV.length],
    pos: -15 + rand() * 30,
    speed: (isBus ? 0.017 : 0.026 + rand() * 0.022) * (i % 4 < 2 ? 1 : -1),
    isBus,
    color: isBus ? "#d9534f" : ["#e6b34c", "#457b9d", "#2d9d78", "#f8fafc", "#d96b43", "#64748b"][i % 6],
  };
});

// 7 Canal Boats & Cargo Barges gliding along the waterfront canal
const BOATS = Array.from({ length: 7 }, (_, i) => {
  const rand = mulberry32(550 + i * 73);
  return {
    pos: -14 + i * 4.2 + rand() * 1.4,
    y: CANAL_Y0 + 0.28 + (i % 2) * 0.34,
    speed: (0.01 + rand() * 0.008) * (i % 2 === 0 ? 1 : -1),
    isBarge: i % 3 === 0,
    hull: i % 2 === 0 ? "#f8fafc" : "#d96b43",
    trim: i % 2 === 0 ? "#2d9d78" : "#f4d58d",
  };
});

// Streetlamps & Parked Cars along avenues
const LAMPS = [];
for (let p = -14; p <= 14; p += 2.0) {
  for (const ry of ROAD_Y) {
    if (ROAD_X.every((rx) => Math.abs(p - rx) > 0.65)) {
      LAMPS.push({ gx: p, gy: ry - 0.33 });
    }
  }
  for (const rx of ROAD_X) {
    if (ROAD_Y.every((ry) => Math.abs(p - ry) > 0.65) && (p < CANAL_Y0 - 0.4 || p > CANAL_Y1 + 0.4)) {
      LAMPS.push({ gx: rx + 0.33, gy: p });
    }
  }
}

/* --- Photorealistic Architectural Drawing Primitives --- */
function drawCastShadow(ctx, iso, gx, gy, hw, hd, h, isColor) {
  if (h < 4) return;
  const sx = h * 0.0088;
  const sy = h * 0.0042;
  const c0 = iso(gx - hw, gy + hd, 0);
  const c1 = iso(gx + hw, gy + hd, 0);
  const c2 = iso(gx + hw, gy - hd, 0);
  const s1 = iso(gx + hw + sx, gy + hd + sy, 0);
  const s2 = iso(gx + hw + sx, gy - hd + sy, 0);
  const s0 = iso(gx - hw + sx, gy + hd + sy, 0);

  ctx.beginPath();
  ctx.moveTo(...c0);
  ctx.lineTo(...c1);
  ctx.lineTo(...c2);
  ctx.lineTo(...s2);
  ctx.lineTo(...s1);
  ctx.lineTo(...s0);
  ctx.closePath();
  ctx.fillStyle = isColor ? "rgba(28, 38, 54, 0.17)" : "rgba(71, 85, 105, 0.095)";
  ctx.fill();
}

function box(ctx, iso, gx, gy, hw, hd, z0, z1, lCol, rCol, tCol, sCol, withParapet = false, lBot = null, rBot = null) {
  const top = [
    iso(gx - hw, gy - hd, z1),
    iso(gx + hw, gy - hd, z1),
    iso(gx + hw, gy + hd, z1),
    iso(gx - hw, gy + hd, z1),
  ];
  const bot = [
    iso(gx - hw, gy - hd, z0),
    iso(gx + hw, gy - hd, z0),
    iso(gx + hw, gy + hd, z0),
    iso(gx - hw, gy + hd, z0),
  ];

  // Left sunlit face with vertical gradient shading
  ctx.beginPath();
  ctx.moveTo(...top[3]);
  ctx.lineTo(...top[2]);
  ctx.lineTo(...bot[2]);
  ctx.lineTo(...bot[3]);
  ctx.closePath();
  if (lBot && z1 - z0 > 10) {
    const gL = ctx.createLinearGradient(top[2][0], top[2][1], bot[2][0], bot[2][1]);
    gL.addColorStop(0, lCol);
    gL.addColorStop(1, lBot);
    ctx.fillStyle = gL;
  } else {
    ctx.fillStyle = lCol;
  }
  ctx.fill();
  ctx.strokeStyle = sCol;
  ctx.lineWidth = 0.5;
  ctx.stroke();

  // Right shaded face with vertical gradient shading
  ctx.beginPath();
  ctx.moveTo(...top[1]);
  ctx.lineTo(...top[2]);
  ctx.lineTo(...bot[2]);
  ctx.lineTo(...bot[1]);
  ctx.closePath();
  if (rBot && z1 - z0 > 10) {
    const gR = ctx.createLinearGradient(top[2][0], top[2][1], bot[2][0], bot[2][1]);
    gR.addColorStop(0, rCol);
    gR.addColorStop(1, rBot);
    ctx.fillStyle = gR;
  } else {
    ctx.fillStyle = rCol;
  }
  ctx.fill();
  ctx.stroke();

  // Street-level ambient occlusion plinth
  if (z1 - z0 > 14 && z0 === 0) {
    const aoZ = 4;
    const aoL = iso(gx - hw, gy + hd, aoZ);
    const aoM = iso(gx + hw, gy + hd, aoZ);
    const aoR = iso(gx + hw, gy - hd, aoZ);
    ctx.beginPath();
    ctx.moveTo(...aoL);
    ctx.lineTo(...aoM);
    ctx.lineTo(...bot[2]);
    ctx.lineTo(...bot[3]);
    ctx.closePath();
    ctx.fillStyle = "rgba(15, 23, 42, 0.14)";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(...aoM);
    ctx.lineTo(...aoR);
    ctx.lineTo(...bot[1]);
    ctx.lineTo(...bot[2]);
    ctx.closePath();
    ctx.fillStyle = "rgba(15, 23, 42, 0.19)";
    ctx.fill();
  }

  // Top roof face
  ctx.beginPath();
  ctx.moveTo(...top[0]);
  ctx.lineTo(...top[1]);
  ctx.lineTo(...top[2]);
  ctx.lineTo(...top[3]);
  ctx.closePath();
  ctx.fillStyle = tCol;
  ctx.fill();
  ctx.strokeStyle = sCol;
  ctx.lineWidth = 0.75;
  ctx.stroke();

  // Architectural recessed parapet rim
  if (withParapet && hw > 0.16 && hd > 0.16) {
    const pad = 0.05;
    const p0 = iso(gx - hw + pad, gy - hd + pad, z1);
    const p1 = iso(gx + hw - pad, gy - hd + pad, z1);
    const p2 = iso(gx + hw - pad, gy + hd - pad, z1);
    const p3 = iso(gx - hw + pad, gy + hd - pad, z1);
    ctx.beginPath();
    ctx.moveTo(...p0);
    ctx.lineTo(...p1);
    ctx.lineTo(...p2);
    ctx.lineTo(...p3);
    ctx.closePath();
    ctx.fillStyle = "rgba(15, 23, 42, 0.075)";
    ctx.fill();
  }
}

function windows(ctx, iso, gx, gy, hw, hd, z0, z1, rows, cols, col, ribbon = false, litCol = null, seed = 0.5) {
  const dz = (z1 - z0) / (rows + 1);
  for (let r = 1; r <= rows; r++) {
    const z = z0 + r * dz;
    if (ribbon) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(...iso(gx - hw * 0.88, gy + hd, z + 1.5));
      ctx.lineTo(...iso(gx + hw * 0.88, gy + hd, z + 1.5));
      ctx.lineTo(...iso(gx + hw * 0.88, gy + hd, z - 1.5));
      ctx.lineTo(...iso(gx - hw * 0.88, gy + hd, z - 1.5));
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(...iso(gx + hw, gy - hd * 0.88, z + 1.5));
      ctx.lineTo(...iso(gx + hw, gy + hd * 0.88, z + 1.5));
      ctx.lineTo(...iso(gx + hw, gy + hd * 0.88, z - 1.5));
      ctx.lineTo(...iso(gx + hw, gy - hd * 0.88, z - 1.5));
      ctx.closePath();
      ctx.fill();
      continue;
    }

    for (let c = 0; c < cols; c++) {
      const hash = ((r * 13 + c * 7 + Math.floor(seed * 100)) % 11) / 11;
      ctx.fillStyle = litCol && hash > 0.78 ? litCol : col;
      const a = -hw + ((c + 0.24) / cols) * hw * 2;
      const b = -hw + ((c + 0.74) / cols) * hw * 2;
      ctx.beginPath();
      ctx.moveTo(...iso(gx + a, gy + hd, z + 1.7));
      ctx.lineTo(...iso(gx + b, gy + hd, z + 1.7));
      ctx.lineTo(...iso(gx + b, gy + hd, z - 1.7));
      ctx.lineTo(...iso(gx + a, gy + hd, z - 1.7));
      ctx.closePath();
      ctx.fill();
    }
    for (let c = 0; c < cols; c++) {
      const hash = ((r * 17 + c * 5 + Math.floor(seed * 100)) % 13) / 13;
      ctx.fillStyle = litCol && hash > 0.82 ? litCol : col;
      const a = -hd + ((c + 0.24) / cols) * hd * 2;
      const b = -hd + ((c + 0.74) / cols) * hd * 2;
      ctx.beginPath();
      ctx.moveTo(...iso(gx + hw, gy + a, z + 1.7));
      ctx.lineTo(...iso(gx + hw, gy + b, z + 1.7));
      ctx.lineTo(...iso(gx + hw, gy + b, z - 1.7));
      ctx.lineTo(...iso(gx + hw, gy + a, z - 1.7));
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawTree(ctx, iso, x, y, isColor, scale = 1, cypress = false) {
  const base = iso(x, y, 0);
  ctx.beginPath();
  ctx.ellipse(base[0] + 3 * scale, base[1] + 1 * scale, 5.2 * scale, 2.3 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = isColor ? "rgba(28, 38, 54, 0.16)" : "rgba(71, 85, 105, 0.085)";
  ctx.fill();

  const trunkTop = iso(x, y, 7 * scale);
  ctx.beginPath();
  ctx.moveTo(...base);
  ctx.lineTo(...trunkTop);
  ctx.strokeStyle = isColor ? "#6b4423" : "#94a3b8";
  ctx.lineWidth = 1.7 * scale;
  ctx.stroke();

  if (cypress) {
    const tip = iso(x, y, 15.5 * scale);
    ctx.beginPath();
    ctx.moveTo(tip[0], tip[1]);
    ctx.lineTo(trunkTop[0] - 3.4 * scale, trunkTop[1] + 2);
    ctx.lineTo(trunkTop[0] + 3.4 * scale, trunkTop[1] + 2);
    ctx.closePath();
    ctx.fillStyle = isColor ? "#2d6a4f" : "#cbd5e1";
    ctx.fill();
    return;
  }

  ctx.beginPath();
  ctx.arc(trunkTop[0] + 2 * scale, trunkTop[1] - 1 * scale, 5.1 * scale, 0, Math.PI * 2);
  ctx.fillStyle = isColor ? "#2b7a53" : "#cbd5e1";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(trunkTop[0] - 2 * scale, trunkTop[1] - 2.3 * scale, 4.9 * scale, 0, Math.PI * 2);
  ctx.fillStyle = isColor ? "#409d6b" : "#dde3ec";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(trunkTop[0] - 1 * scale, trunkTop[1] - 4.2 * scale, 3.4 * scale, 0, Math.PI * 2);
  ctx.fillStyle = isColor ? "#74c69d" : "#eef2f6";
  ctx.fill();
}

function drawStaticStructure(ctx, iso, tile, s, isColor) {
  const hw = s.w * 0.5;
  const hd = s.d * 0.5;
  const lC = isColor ? s.pal.left : "#e2e6ee";
  const lB = isColor ? s.pal.leftBot : "#ccd3df";
  const rC = isColor ? s.pal.right : "#cdd4e0";
  const rB = isColor ? s.pal.rightBot : "#b5bfcf";
  const tC = isColor ? s.pal.top : "#f7f9fb";
  const sC = isColor ? "rgba(255,255,255,0.32)" : "rgba(255,255,255,0.82)";
  const wC = isColor ? s.pal.win : "rgba(148,163,184,0.42)";
  const litC = isColor ? s.pal.lit : null;

  if (s.kind === "park") {
    box(
      ctx,
      iso,
      s.gx,
      s.gy,
      hw,
      hd,
      0,
      2.2,
      isColor ? "#387c54" : "#cfd6e0",
      isColor ? "#2c6443" : "#bcc4d0",
      isColor ? "#6ec088" : "#e7ebf1",
      sC,
    );
    if (s.hasFountain) {
      const fp = iso(s.gx, s.gy, 2.5);
      ctx.beginPath();
      ctx.ellipse(fp[0], fp[1], tile * 0.21, tile * 0.1, 0, 0, Math.PI * 2);
      ctx.fillStyle = isColor ? "#5ab7d9" : "#dce3ec";
      ctx.fill();
      ctx.strokeStyle = isColor ? "#f5efe4" : "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    drawTree(ctx, iso, s.gx - 0.2, s.gy - 0.16, isColor, 0.9, false);
    drawTree(ctx, iso, s.gx + 0.2, s.gy - 0.1, isColor, 0.82, true);
    drawTree(ctx, iso, s.gx + 0.14, s.gy + 0.2, isColor, 0.95, false);
    return;
  }

  if (s.kind === "pond") {
    box(
      ctx,
      iso,
      s.gx,
      s.gy,
      hw + 0.14,
      hd + 0.14,
      0,
      2,
      isColor ? "#387c54" : "#cfd6e0",
      isColor ? "#2c6443" : "#bcc4d0",
      isColor ? "#74c68e" : "#e7ebf1",
      sC,
    );
    const p = iso(s.gx, s.gy, 2.2);
    ctx.beginPath();
    ctx.ellipse(p[0], p[1], tile * 0.74, tile * 0.37, 0, 0, Math.PI * 2);
    ctx.fillStyle = isColor ? "#4da9cf" : "#d8e0ea";
    ctx.fill();
    ctx.strokeStyle = isColor ? "#e5dccb" : "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    const b1 = iso(s.gx - 0.4, s.gy, 5);
    const b2 = iso(s.gx + 0.4, s.gy, 5);
    ctx.beginPath();
    ctx.moveTo(...b1);
    ctx.quadraticCurveTo(p[0], p[1] - 13, b2[0], b2[1]);
    ctx.strokeStyle = isColor ? "#c9833a" : "#94a3b8";
    ctx.lineWidth = 3.2;
    ctx.stroke();

    drawTree(ctx, iso, s.gx - 0.68, s.gy - 0.34, isColor, 1.0, false);
    drawTree(ctx, iso, s.gx + 0.68, s.gy + 0.32, isColor, 0.92, false);
    drawTree(ctx, iso, s.gx - 0.52, s.gy + 0.36, isColor, 0.82, true);
    return;
  }

  if (s.kind === "stadium") {
    const base = iso(s.gx, s.gy, 0);
    const mid = iso(s.gx, s.gy, s.h * 0.55);
    const rim = iso(s.gx, s.gy, s.h);

    ctx.beginPath();
    ctx.ellipse(base[0], base[1], tile * 1.18, tile * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = rC;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(mid[0], mid[1], tile * 1.2, tile * 0.63, 0, 0, Math.PI * 2);
    ctx.fillStyle = lC;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(rim[0], rim[1], tile * 1.18, tile * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = tC;
    ctx.fill();
    ctx.strokeStyle = sC;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(rim[0], rim[1] + 2, tile * 0.93, tile * 0.47, 0, 0, Math.PI * 2);
    ctx.fillStyle = isColor ? "#cbd5e1" : "#dde3ec";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(rim[0], rim[1] + 5, tile * 0.74, tile * 0.35, 0, 0, Math.PI * 2);
    ctx.fillStyle = isColor ? "#2d9d5b" : "#cfd6e0";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(rim[0], rim[1] + 5 - tile * 0.33);
    ctx.lineTo(rim[0], rim[1] + 5 + tile * 0.33);
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(rim[0], rim[1] + 5, tile * 0.13, tile * 0.065, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(rim[0], rim[1] - 3, tile * 1.12, tile * 0.56, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4.8;
    ctx.stroke();

    [
      [-0.88, -0.56],
      [0.88, -0.56],
      [-0.88, 0.56],
      [0.88, 0.56],
    ].forEach(([dx, dy]) => {
      const a = iso(s.gx + dx, s.gy + dy, s.h);
      const b = iso(s.gx + dx, s.gy + dy, s.h + 19);
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.strokeStyle = isColor ? "#e2e8f0" : "#94a3b8";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(b[0], b[1], 3, 0, Math.PI * 2);
      ctx.fillStyle = isColor ? "#fef08a" : "#e2e8f0";
      ctx.fill();
    });
    return;
  }

  if (s.kind === "airport") {
    const rw1 = iso(s.gx - 1.7, s.gy - 0.95, 0);
    const rw2 = iso(s.gx + 2.6, s.gy - 0.95, 0);
    ctx.beginPath();
    ctx.moveTo(...rw1);
    ctx.lineTo(...rw2);
    ctx.strokeStyle = isColor ? "#3f4b5b" : "#cfd6e0";
    ctx.lineWidth = tile * 0.46;
    ctx.stroke();

    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(...rw1);
    ctx.lineTo(...rw2);
    ctx.strokeStyle = "rgba(255,255,255,0.88)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.setLineDash([]);

    box(ctx, iso, s.gx, s.gy, hw, hd * 0.54, 0, s.h, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx, s.gy, hw, hd * 0.54, 3, s.h - 2, 2, 6, wC, true);

    [-0.68, 0.0, 0.68].forEach((dx) => {
      box(
        ctx,
        iso,
        s.gx + dx,
        s.gy - hd * 0.64,
        0.09,
        0.22,
        6,
        11.5,
        isColor ? "#cbd5e1" : "#dde3ec",
        isColor ? "#94a3b8" : "#cbd5e1",
        "#ffffff",
        sC,
      );
    });

    // Parked aircraft at gate
    const pk = iso(s.gx - 0.68, s.gy - hd * 0.95, 2.5);
    ctx.beginPath();
    ctx.moveTo(pk[0] - 8, pk[1] + 4);
    ctx.lineTo(pk[0] + 9, pk[1] - 4);
    ctx.lineTo(pk[0] + 3, pk[1] + 4);
    ctx.closePath();
    ctx.fillStyle = isColor ? "#ffffff" : "#94a3b8";
    ctx.fill();
    return;
  }

  if (s.kind === "controlTower") {
    box(ctx, iso, s.gx, s.gy, hw * 0.68, hd * 0.68, 0, s.h * 0.74, lC, rC, tC, sC, false, lB, rB);
    box(
      ctx,
      iso,
      s.gx,
      s.gy,
      hw * 1.28,
      hd * 1.28,
      s.h * 0.74,
      s.h,
      isColor ? "#3b82a6" : lC,
      isColor ? "#265e7d" : rC,
      tC,
      sC,
      true,
    );
    const tip = iso(s.gx, s.gy, s.h + 18);
    ctx.beginPath();
    ctx.moveTo(...iso(s.gx, s.gy, s.h));
    ctx.lineTo(...tip);
    ctx.strokeStyle = isColor ? "#64748b" : "#94a3b8";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    return;
  }

  if (s.kind === "spire") {
    box(ctx, iso, s.gx, s.gy, hw, hd, 0, s.h * 0.44, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx, s.gy, hw, hd, 4, s.h * 0.44 - 2, 7, 4, wC, true);
    box(ctx, iso, s.gx, s.gy, hw * 0.74, hd * 0.74, s.h * 0.44, s.h * 0.78, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx, s.gy, hw * 0.74, hd * 0.74, s.h * 0.44 + 3, s.h * 0.78 - 2, 6, 3, wC, true);
    box(ctx, iso, s.gx, s.gy, hw * 0.46, hd * 0.46, s.h * 0.78, s.h, lC, rC, tC, sC, true, lB, rB);
    const tip0 = iso(s.gx, s.gy, s.h);
    const tip1 = iso(s.gx, s.gy, s.h + 26);
    ctx.beginPath();
    ctx.moveTo(...tip0);
    ctx.lineTo(...tip1);
    ctx.strokeStyle = isColor ? "#e2e8f0" : "#94a3b8";
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }

  if (s.kind === "twin") {
    box(ctx, iso, s.gx - 0.34, s.gy, hw * 0.42, hd * 0.8, 0, s.h, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx - 0.34, s.gy, hw * 0.42, hd * 0.8, 4, s.h - 2, 9, 2, wC, true);
    box(ctx, iso, s.gx + 0.34, s.gy, hw * 0.42, hd * 0.8, 0, s.h * 0.88, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx + 0.34, s.gy, hw * 0.42, hd * 0.8, 4, s.h * 0.88 - 2, 8, 2, wC, true);
    box(
      ctx,
      iso,
      s.gx,
      s.gy,
      hw * 0.46,
      hd * 0.36,
      s.h * 0.56,
      s.h * 0.67,
      isColor ? "#6fb4d8" : lC,
      isColor ? "#4a8cb0" : rC,
      "#eef7fc",
      sC,
    );
    return;
  }

  if (s.kind === "cantilever") {
    box(ctx, iso, s.gx, s.gy, hw * 0.74, hd * 0.74, 0, s.h * 0.5, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx, s.gy, hw * 0.74, hd * 0.74, 4, s.h * 0.5 - 2, 5, 3, wC, true);
    box(ctx, iso, s.gx + 0.16, s.gy - 0.12, hw * 0.94, hd * 0.86, s.h * 0.5, s.h, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx + 0.16, s.gy - 0.12, hw * 0.94, hd * 0.86, s.h * 0.5 + 3, s.h - 2, 4, 3, wC, true);
    box(
      ctx,
      iso,
      s.gx + 0.16,
      s.gy - 0.12,
      hw * 0.68,
      hd * 0.56,
      s.h,
      s.h + 2.5,
      isColor ? "#2d7a50" : lC,
      isColor ? "#215c3c" : rC,
      isColor ? "#58b87d" : tC,
      sC,
    );
    return;
  }

  if (s.kind === "rotunda") {
    const base = iso(s.gx, s.gy, 0);
    const top = iso(s.gx, s.gy, s.h * 0.68);
    const radX = tile * hw * 1.04;
    const radY = tile * hd * 0.54;
    ctx.beginPath();
    ctx.moveTo(top[0] - radX, top[1]);
    ctx.lineTo(base[0] - radX, base[1]);
    ctx.ellipse(base[0], base[1], radX, radY, 0, Math.PI, 0, true);
    ctx.lineTo(top[0] + radX, top[1]);
    ctx.closePath();
    ctx.fillStyle = lC;
    ctx.fill();
    for (let k = -3; k <= 3; k++) {
      const rx = (k / 3.8) * radX;
      ctx.beginPath();
      ctx.moveTo(top[0] + rx, top[1] + radY * 0.3);
      ctx.lineTo(base[0] + rx, base[1] + radY * 0.35);
      ctx.strokeStyle = isColor ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.72)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(top[0], top[1], radX, radY, 0, 0, Math.PI * 2);
    ctx.fillStyle = tC;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(top[0], top[1], radX * 0.82, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = isColor ? "#529980" : "#d6dde7";
    ctx.fill();
    ctx.strokeStyle = sC;
    ctx.stroke();
    const cup = iso(s.gx, s.gy, s.h + 14);
    ctx.beginPath();
    ctx.arc(cup[0], cup[1], 3.8, 0, Math.PI * 2);
    ctx.fillStyle = isColor ? "#e6b34c" : "#e2e8f0";
    ctx.fill();
    return;
  }

  if (s.kind === "sawtooth") {
    box(ctx, iso, s.gx, s.gy, hw, hd, 0, s.h * 0.72, lC, rC, tC, sC, false, lB, rB);
    windows(ctx, iso, s.gx, s.gy, hw, hd, 3, s.h * 0.72 - 2, 2, 4, wC);
    for (let b = 0; b < 3; b++) {
      const bx0 = s.gx - hw + (b / 3) * s.w;
      const bx1 = s.gx - hw + ((b + 1) / 3) * s.w;
      const p0 = iso(bx0, s.gy - hd, s.h * 0.72);
      const p1 = iso(bx1, s.gy - hd, s.h + 8);
      const p2 = iso(bx1, s.gy + hd, s.h + 8);
      const p3 = iso(bx0, s.gy + hd, s.h * 0.72);
      ctx.beginPath();
      ctx.moveTo(...p0);
      ctx.lineTo(...p1);
      ctx.lineTo(...p2);
      ctx.lineTo(...p3);
      ctx.closePath();
      ctx.fillStyle = isColor ? "#93c5e8" : "#e2e8f0";
      ctx.fill();
      ctx.strokeStyle = sC;
      ctx.stroke();
    }
    return;
  }

  if (s.kind === "clocktower") {
    box(ctx, iso, s.gx, s.gy, hw, hd, 0, s.h * 0.78, lC, rC, tC, sC, false, lB, rB);
    box(ctx, iso, s.gx, s.gy, hw * 1.12, hd * 1.12, s.h * 0.78, s.h * 0.94, lC, rC, tC, sC);
    const cfL = iso(s.gx, s.gy + hd * 1.13, s.h * 0.86);
    const cfR = iso(s.gx + hw * 1.13, s.gy, s.h * 0.86);
    [cfL, cfR].forEach((cf) => {
      ctx.beginPath();
      ctx.arc(cf[0], cf[1], 4.6, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = isColor ? "#334155" : "#94a3b8";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cf[0], cf[1]);
      ctx.lineTo(cf[0], cf[1] - 2.8);
      ctx.moveTo(cf[0], cf[1]);
      ctx.lineTo(cf[0] + 2.4, cf[1] + 1);
      ctx.stroke();
    });
    const peak = iso(s.gx, s.gy, s.h + 24);
    const c1 = iso(s.gx - hw * 1.12, s.gy + hd * 1.12, s.h * 0.94);
    const c2 = iso(s.gx + hw * 1.12, s.gy + hd * 1.12, s.h * 0.94);
    const c3 = iso(s.gx + hw * 1.12, s.gy - hd * 1.12, s.h * 0.94);
    ctx.beginPath();
    ctx.moveTo(...c1);
    ctx.lineTo(...c2);
    ctx.lineTo(...peak);
    ctx.closePath();
    ctx.fillStyle = isColor ? "#49a88a" : "#cbd5e1";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(...c2);
    ctx.lineTo(...c3);
    ctx.lineTo(...peak);
    ctx.closePath();
    ctx.fillStyle = isColor ? "#2f7d64" : "#b8c2d1";
    ctx.fill();
    return;
  }

  if (s.kind === "datacenter") {
    box(ctx, iso, s.gx, s.gy, hw, hd, 0, s.h, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx, s.gy, hw, hd, 5, s.h - 4, 3, 5, isColor ? "rgba(56, 189, 248, 0.78)" : wC, true);
    [-0.3, 0.05, 0.4].forEach((dx) => {
      box(ctx, iso, s.gx + dx, s.gy - 0.1, 0.13, 0.24, s.h, s.h + 5, "#64748b", "#475569", "#cbd5e1", sC);
    });
    return;
  }

  if (s.kind === "greenhouse") {
    box(ctx, iso, s.gx, s.gy, hw, hd, 0, 7, isColor ? "#e2d8c5" : lC, isColor ? "#c9bda6" : rC, tC, sC);
    drawTree(ctx, iso, s.gx - 0.22, s.gy, isColor, 0.82, false);
    drawTree(ctx, iso, s.gx + 0.22, s.gy, isColor, 0.88, false);
    const pL = iso(s.gx - hw, s.gy, 7);
    const pR = iso(s.gx + hw, s.gy, 7);
    const pMid = iso(s.gx, s.gy, s.h + 8);
    ctx.beginPath();
    ctx.moveTo(pL[0], pL[1]);
    ctx.quadraticCurveTo(pMid[0], pMid[1] - 12, pR[0], pR[1]);
    ctx.lineTo(pR[0], pR[1] + 10);
    ctx.lineTo(pL[0], pL[1] + 10);
    ctx.closePath();
    ctx.fillStyle = isColor ? "rgba(186, 236, 224, 0.54)" : "rgba(241, 245, 249, 0.6)";
    ctx.fill();
    ctx.strokeStyle = isColor ? "#ffffff" : "#cbd5e1";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    return;
  }

  if (s.kind === "courtyard") {
    const rim = 0.2;
    box(ctx, iso, s.gx, s.gy - hd + rim * 0.5, hw, rim * 0.5, 0, s.h, lC, rC, tC, sC);
    box(ctx, iso, s.gx - hw + rim * 0.5, s.gy, rim * 0.5, hd, 0, s.h, lC, rC, tC, sC);
    box(
      ctx,
      iso,
      s.gx,
      s.gy,
      hw * 0.55,
      hd * 0.55,
      0,
      2,
      isColor ? "#387c54" : lC,
      isColor ? "#2c6443" : rC,
      isColor ? "#74c68e" : tC,
      sC,
    );
    drawTree(ctx, iso, s.gx, s.gy, isColor, 0.7, false);
    box(ctx, iso, s.gx + hw - rim * 0.5, s.gy, rim * 0.5, hd, 0, s.h, lC, rC, tC, sC);
    box(ctx, iso, s.gx, s.gy + hd - rim * 0.5, hw, rim * 0.5, 0, s.h, lC, rC, tC, sC);
    windows(ctx, iso, s.gx, s.gy, hw, hd, 3, s.h - 2, 2, 3, wC, false, litC, s.seed);
    return;
  }

  if (s.kind === "silo") {
    const base = iso(s.gx, s.gy, 0);
    const top = iso(s.gx, s.gy, s.h);
    const radX = tile * hw * 0.94;
    const radY = tile * hd * 0.49;
    ctx.beginPath();
    ctx.moveTo(top[0] - radX, top[1]);
    ctx.lineTo(base[0] - radX, base[1]);
    ctx.ellipse(base[0], base[1], radX, radY, 0, Math.PI, 0, true);
    ctx.lineTo(top[0] + radX, top[1]);
    ctx.closePath();
    ctx.fillStyle = lC;
    ctx.fill();
    for (let f = 1; f <= Math.min(5, s.floors); f++) {
      const fz = (f / (Math.min(5, s.floors) + 1)) * s.h;
      const fp = iso(s.gx, s.gy, fz);
      ctx.beginPath();
      ctx.ellipse(fp[0], fp[1], radX * 0.98, radY * 0.95, 0, 0.15, Math.PI - 0.15);
      ctx.strokeStyle = wC;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(top[0], top[1], radX, radY, 0, 0, Math.PI * 2);
    ctx.fillStyle = tC;
    ctx.fill();
    ctx.strokeStyle = sC;
    ctx.stroke();
    return;
  }

  if (s.kind === "gable" || s.kind === "cafe") {
    box(ctx, iso, s.gx, s.gy, hw, hd, 0, s.h * 0.68, isColor ? "#f5efe4" : lC, isColor ? "#dfd5c3" : rC, tC, sC);
    windows(ctx, iso, s.gx, s.gy, hw, hd, 3, s.h * 0.65, 2, 2, wC, false, litC, s.seed);
    const peak = iso(s.gx, s.gy, s.h + 8.5);
    const c1 = iso(s.gx - hw, s.gy + hd, s.h * 0.68);
    const c2 = iso(s.gx + hw, s.gy + hd, s.h * 0.68);
    const c3 = iso(s.gx + hw, s.gy - hd, s.h * 0.68);
    ctx.beginPath();
    ctx.moveTo(...c1);
    ctx.lineTo(...c2);
    ctx.lineTo(...peak);
    ctx.closePath();
    ctx.fillStyle = lC;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(...c2);
    ctx.lineTo(...c3);
    ctx.lineTo(...peak);
    ctx.closePath();
    ctx.fillStyle = rC;
    ctx.fill();
    if (s.kind === "cafe") {
      const a1 = iso(s.gx - hw * 0.8, s.gy + hd + 0.08, 7);
      const a2 = iso(s.gx + hw * 0.8, s.gy + hd + 0.08, 7);
      ctx.beginPath();
      ctx.moveTo(...a1);
      ctx.lineTo(...a2);
      ctx.strokeStyle = isColor ? "#d96b43" : "#94a3b8";
      ctx.lineWidth = 3.2;
      ctx.stroke();

      const umb = iso(s.gx + hw + 0.13, s.gy + hd - 0.12, 7.5);
      ctx.beginPath();
      ctx.arc(umb[0], umb[1], 4.8, 0, Math.PI * 2);
      ctx.fillStyle = isColor ? "#d9534f" : "#cbd5e1";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(umb[0], umb[1], 2, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }
    return;
  }

  if (s.kind === "terrace") {
    const h1 = s.h * 0.42;
    const h2 = s.h * 0.74;
    box(ctx, iso, s.gx, s.gy, hw, hd, 0, h1, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx, s.gy, hw, hd, 3, h1 - 2, 2, s.cols, wC, false, litC, s.seed);
    box(ctx, iso, s.gx - hw * 0.1, s.gy - hd * 0.1, hw * 0.78, hd * 0.78, h1, h2, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx - hw * 0.1, s.gy - hd * 0.1, hw * 0.78, hd * 0.78, h1 + 2, h2 - 2, 2, 3, wC, false, litC, s.seed);
    box(ctx, iso, s.gx - hw * 0.2, s.gy - hd * 0.2, hw * 0.54, hd * 0.54, h2, s.h, lC, rC, tC, sC, true);
  } else if (s.kind === "stepped" || s.kind === "penthouse") {
    const h1 = s.h * 0.72;
    box(ctx, iso, s.gx, s.gy, hw, hd, 0, h1, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx, s.gy, hw, hd, 3, h1 - 2, Math.max(2, s.floors - 1), s.cols, wC, s.kind === "penthouse", litC, s.seed);
    box(ctx, iso, s.gx, s.gy, hw * 0.64, hd * 0.64, h1, s.h, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx, s.gy, hw * 0.64, hd * 0.64, h1 + 2, s.h - 2, 2, 2, wC, false, litC, s.seed);
  } else if (s.kind === "lshape") {
    box(ctx, iso, s.gx - hw * 0.24, s.gy, hw * 0.56, hd, 0, s.h, lC, rC, tC, sC, true, lB, rB);
    box(ctx, iso, s.gx + hw * 0.26, s.gy + hd * 0.28, hw * 0.54, hd * 0.56, 0, s.h * 0.72, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx - hw * 0.24, s.gy, hw * 0.56, hd, 3, s.h - 2, s.floors, 2, wC, false, litC, s.seed);
  } else if (s.kind === "slim") {
    box(ctx, iso, s.gx, s.gy, hw * 0.74, hd * 0.74, 0, s.h, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx, s.gy, hw * 0.74, hd * 0.74, 4, s.h - 3, Math.max(4, s.floors), 3, wC, true);
  } else {
    box(ctx, iso, s.gx, s.gy, hw, hd, 0, s.h, lC, rC, tC, sC, true, lB, rB);
    windows(ctx, iso, s.gx, s.gy, hw, hd, 3, s.h - 3, s.floors || 3, s.cols || 3, wC, false, litC, s.seed);
  }

  // Rooftop micro-details (water towers, gardens, solar panels, HVAC, helipads, billboards, spires)
  if (s.hasRoofGarden) {
    box(
      ctx,
      iso,
      s.gx,
      s.gy,
      hw * 0.62,
      hd * 0.58,
      s.h + 0.3,
      s.h + 2.1,
      isColor ? "#2d7a50" : "#cfd6e0",
      isColor ? "#215c3c" : "#bcc4d0",
      isColor ? "#58b87d" : "#e7ebf1",
      sC,
    );
  } else if (s.hasWaterTower) {
    const wt = iso(s.gx - hw * 0.2, s.gy - hd * 0.2, s.h + 4);
    ctx.beginPath();
    ctx.moveTo(...iso(s.gx - hw * 0.2, s.gy - hd * 0.2, s.h));
    ctx.lineTo(wt[0], wt[1]);
    ctx.strokeStyle = isColor ? "#64748b" : "#94a3b8";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(wt[0], wt[1] - 3, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = isColor ? "#b07d52" : "#cbd5e1";
    ctx.fill();
  } else if (s.hasHvac) {
    box(ctx, iso, s.gx - hw * 0.18, s.gy - hd * 0.18, hw * 0.22, hd * 0.2, s.h, s.h + 4.2, "#64748b", "#475569", "#cbd5e1", sC);
  } else if (s.hasSolar) {
    box(
      ctx,
      iso,
      s.gx,
      s.gy,
      hw * 0.46,
      hd * 0.34,
      s.h + 0.4,
      s.h + 2.0,
      isColor ? "#1e3a5f" : "#94a3b8",
      isColor ? "#172554" : "#94a3b8",
      isColor ? "#2563eb" : "#cbd5e1",
      sC,
    );
  }
  if (s.hasBillboard) {
    const b0 = iso(s.gx - hw * 0.55, s.gy + hd * 0.6, s.h + 1);
    const b1 = iso(s.gx + hw * 0.45, s.gy + hd * 0.6, s.h + 1);
    const b2 = iso(s.gx + hw * 0.45, s.gy + hd * 0.6, s.h + 9);
    const b3 = iso(s.gx - hw * 0.55, s.gy + hd * 0.6, s.h + 9);
    ctx.beginPath();
    ctx.moveTo(...b0);
    ctx.lineTo(...b1);
    ctx.lineTo(...b2);
    ctx.lineTo(...b3);
    ctx.closePath();
    ctx.fillStyle = isColor ? (s.seed > 0.5 ? "#2d9d78" : "#d96b43") : "#dce2ea";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }
  if (s.hasHelipad) {
    const hc = iso(s.gx + hw * 0.14, s.gy + hd * 0.14, s.h + 0.6);
    ctx.beginPath();
    ctx.ellipse(hc[0], hc[1], tile * 0.14, tile * 0.075, 0, 0, Math.PI * 2);
    ctx.strokeStyle = isColor ? "#ffffff" : "#94a3b8";
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  if (s.hasSpire) {
    const sp0 = iso(s.gx, s.gy, s.h);
    const sp1 = iso(s.gx, s.gy, s.h + 17);
    ctx.beginPath();
    ctx.moveTo(...sp0);
    ctx.lineTo(...sp1);
    ctx.strokeStyle = isColor ? "#f8fafc" : "#94a3b8";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  if (s.trees) {
    drawTree(ctx, iso, s.gx + hw + 0.13, s.gy + hd, isColor, 0.8, s.seed > 0.6);
  }
}

/* --- Pre-rendered Static High-DPI Metropolis Cache (Ground + All 260+ Buildings) --- */
const staticMonoCache = document.createElement("canvas");
const staticColorCache = document.createElement("canvas");
let cachedW = 0;
let cachedH = 0;
let cachedDpr = 0;

function getIsoParams(W, H) {
  const tile = Math.max(40, Math.min(W, H) * 0.062);
  const cx = W * 0.5;
  const cy = H * 0.58;
  const iso = (x, y, z = 0) => [cx + (x - y) * tile * 0.88, cy + (x + y) * tile * 0.44 - z];
  return { tile, cx, cy, iso };
}

function buildStaticCityCache(canvas, W, H, dpr, isColor) {
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Warm travertine ground (color) vs architectural plaster (mono)
  ctx.fillStyle = isColor ? "#eae2d3" : "#f1f3f6";
  ctx.fillRect(0, 0, W, H);

  const { tile, iso } = getIsoParams(W, H);

  // Subtle architectural urban grid
  ctx.strokeStyle = isColor ? "rgba(148, 134, 114, 0.16)" : "rgba(130, 140, 155, 0.13)";
  ctx.lineWidth = 1;
  for (let i = -22; i <= 22; i++) {
    ctx.beginPath();
    ctx.moveTo(...iso(i, -22));
    ctx.lineTo(...iso(i, 22));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...iso(-22, i));
    ctx.lineTo(...iso(22, i));
    ctx.stroke();
  }

  // Waterfront Canal with stone embankments
  const c0 = iso(-24, CANAL_Y0, 0);
  const c1 = iso(24, CANAL_Y0, 0);
  const c2 = iso(24, CANAL_Y1, 0);
  const c3 = iso(-24, CANAL_Y1, 0);
  ctx.beginPath();
  ctx.moveTo(...c0);
  ctx.lineTo(...c1);
  ctx.lineTo(...c2);
  ctx.lineTo(...c3);
  ctx.closePath();
  ctx.fillStyle = isColor ? "#49a5cc" : "#dce3ec";
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(...c0);
  ctx.lineTo(...c1);
  ctx.strokeStyle = isColor ? "#c7bca9" : "#c5cdd9";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(...c3);
  ctx.lineTo(...c2);
  ctx.strokeStyle = isColor ? "#f5efe4" : "#ffffff";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Central Civic Plaza around Stadium
  const pl0 = iso(-1.45, -1.25, 0);
  const pl1 = iso(1.45, -1.25, 0);
  const pl2 = iso(1.45, 1.15, 0);
  const pl3 = iso(-1.45, 1.15, 0);
  ctx.beginPath();
  ctx.moveTo(...pl0);
  ctx.lineTo(...pl1);
  ctx.lineTo(...pl2);
  ctx.lineTo(...pl3);
  ctx.closePath();
  ctx.fillStyle = isColor ? "#f5efe4" : "#f7f9fb";
  ctx.fill();

  // Realistic Asphalt Avenues + Sidewalks + Centerlines
  const drawAvenue = (x1, y1, x2, y2) => {
    ctx.beginPath();
    ctx.moveTo(...iso(x1, y1));
    ctx.lineTo(...iso(x2, y2));
    ctx.strokeStyle = isColor ? "#f5efe4" : "#ffffff";
    ctx.lineWidth = tile * 0.54;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(...iso(x1, y1));
    ctx.lineTo(...iso(x2, y2));
    ctx.strokeStyle = isColor ? "#4b5563" : "#d4dae3";
    ctx.lineWidth = tile * 0.34;
    ctx.stroke();

    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(...iso(x1, y1));
    ctx.lineTo(...iso(x2, y2));
    ctx.strokeStyle = isColor ? "rgba(254, 240, 138, 0.72)" : "rgba(255, 255, 255, 0.75)";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.setLineDash([]);
  };

  for (const rx of ROAD_X) drawAvenue(rx, -22, rx, 22);
  for (const ry of ROAD_Y) drawAvenue(-22, ry, 22, ry);

  // Zebra Crosswalks at all 16 intersections
  ctx.strokeStyle = isColor ? "rgba(255, 255, 255, 0.8)" : "rgba(255, 255, 255, 0.9)";
  ctx.lineWidth = 2;
  ROAD_X.forEach((rx) => {
    ROAD_Y.forEach((ry) => {
      for (let s = -0.16; s <= 0.16; s += 0.08) {
        ctx.beginPath();
        ctx.moveTo(...iso(rx + s, ry - 0.38));
        ctx.lineTo(...iso(rx + s, ry - 0.24));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(...iso(rx + s, ry + 0.24));
        ctx.lineTo(...iso(rx + s, ry + 0.38));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(...iso(rx - 0.38, ry + s));
        ctx.lineTo(...iso(rx - 0.24, ry + s));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(...iso(rx + 0.24, ry + s));
        ctx.lineTo(...iso(rx + 0.38, ry + s));
        ctx.stroke();
      }
    });
  });

  // Canal Road Bridges
  ROAD_X.forEach((rx) => {
    box(
      ctx,
      iso,
      rx,
      (CANAL_Y0 + CANAL_Y1) * 0.5,
      0.3,
      (CANAL_Y1 - CANAL_Y0) * 0.56,
      0,
      4.2,
      isColor ? "#cbd5e1" : "#dde3ec",
      isColor ? "#94a3b8" : "#cbd5e1",
      isColor ? "#4b5563" : "#d4dae3",
      "rgba(255,255,255,0.5)",
    );
  });

  // Directional cast ground shadows for ALL 260+ buildings
  for (const s of STRUCTURES) {
    drawCastShadow(ctx, iso, s.gx, s.gy, s.w * 0.5, s.d * 0.5, s.h, isColor);
  }

  // Elevated Concrete Metro Viaduct Piers & Track Deck
  const mz = 24;
  for (let x = -18; x <= 18; x += 2.2) {
    box(
      ctx,
      iso,
      x,
      METRO_Y,
      0.09,
      0.09,
      0,
      mz,
      isColor ? "#cbd5e1" : "#dce2ea",
      isColor ? "#94a3b8" : "#c7d0dc",
      "#f8fafc",
      "rgba(255,255,255,0.4)",
    );
  }
  const mt1 = iso(-20, METRO_Y, mz);
  const mt2 = iso(20, METRO_Y, mz);
  ctx.beginPath();
  ctx.moveTo(...mt1);
  ctx.lineTo(...mt2);
  ctx.strokeStyle = isColor ? "#94a3b8" : "#cbd5e1";
  ctx.lineWidth = 9.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(...mt1);
  ctx.lineTo(...mt2);
  ctx.strokeStyle = isColor ? "#e2e8f0" : "#f1f5f9";
  ctx.lineWidth = 5.5;
  ctx.stroke();

  // Render ALL 260+ static buildings & streetlamps in Painter's depth order
  const staticList = [
    ...STRUCTURES.map((s) => ({ depth: s.gx + s.gy, type: "struct", data: s })),
    ...LAMPS.map((l) => ({ depth: l.gx + l.gy, type: "lamp", data: l })),
  ];
  staticList.sort((a, b) => a.depth - b.depth);

  for (const item of staticList) {
    if (item.type === "struct") {
      drawStaticStructure(ctx, iso, tile, item.data, isColor);
    } else {
      const b = iso(item.data.gx, item.data.gy, 0);
      const t = iso(item.data.gx, item.data.gy, 10.5);
      ctx.beginPath();
      ctx.moveTo(...b);
      ctx.lineTo(...t);
      ctx.strokeStyle = isColor ? "#475569" : "#94a3b8";
      ctx.lineWidth = 1.05;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(t[0], t[1], 1.6, 0, Math.PI * 2);
      ctx.fillStyle = isColor ? "#fef08a" : "#e2e8f0";
      ctx.fill();
    }
  }

  // Subtle photographic aerial perspective (warm sunlit depth haze near horizon)
  const haze = ctx.createLinearGradient(0, 0, 0, H * 0.48);
  haze.addColorStop(0, isColor ? "rgba(255, 252, 245, 0.34)" : "rgba(248, 250, 252, 0.42)");
  haze.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, W, H * 0.48);
}

/* --- Live 60fps Animated Living-City Layer (Trains, Boats, Cars, People, Planes, Cranes, Clouds) --- */
function drawLivingLayer(ctx, W, H, isColor, time) {
  const { iso } = getIsoParams(W, H);

  // 1. Animated Canal Boats & Barges with soft white wakes
  for (const b of BOATS) {
    const bx = (((b.pos + time * 0.001 * b.speed * 14) % 28) + 28) % 28 - 14;
    const p = iso(bx, b.y, 1);
    const wake = iso(bx - Math.sign(b.speed) * 0.55, b.y, 0.5);
    ctx.beginPath();
    ctx.moveTo(...p);
    ctx.lineTo(...wake);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = b.isBarge ? 2.6 : 1.8;
    ctx.stroke();
    box(
      ctx,
      iso,
      bx,
      b.y,
      b.isBarge ? 0.24 : 0.17,
      0.08,
      0.5,
      b.isBarge ? 5.2 : 4.2,
      isColor ? b.hull : "#e2e8f0",
      isColor ? b.trim : "#cbd5e1",
      "#ffffff",
      "rgba(0,0,0,0.16)",
    );
  }

  // 2. Two Sleek 4-Car Elevated Metro Trains cruising in opposite directions
  const mz = 24;
  [
    { dir: 1, offset: 0, accent: "#2d9d78" },
    { dir: -1, offset: 14, accent: "#3b82f6" },
  ].forEach((tr) => {
    const headX = (((time * 0.0021 * tr.dir + tr.offset) % 34) + 34) % 34 - 17;
    for (let c = 0; c < 4; c++) {
      const cxPos = headX - c * 0.42 * tr.dir;
      box(
        ctx,
        iso,
        cxPos,
        METRO_Y + (tr.dir > 0 ? -0.04 : 0.04),
        0.17,
        0.09,
        mz + 2,
        mz + 9,
        isColor ? "#f8fafc" : "#e2e8f0",
        isColor ? tr.accent : "#cbd5e1",
        "#ffffff",
        "rgba(15,23,42,0.22)",
      );
    }
  });

  // 3. 36 Moving Vehicles
  for (const v of VEHICLES) {
    const p = (((v.pos + time * 0.001 * v.speed * 18) % 30) + 30) % 30 - 15;
    const vx = v.horizontal ? p : v.lane;
    const vy = v.horizontal ? v.lane : p;
    const hw = v.horizontal ? (v.isBus ? 0.16 : 0.1) : 0.07;
    const hd = v.horizontal ? 0.07 : v.isBus ? 0.16 : 0.1;
    box(
      ctx,
      iso,
      vx,
      vy,
      hw,
      hd,
      0.8,
      v.isBus ? 6.8 : 4.3,
      isColor ? v.color : "#cbd5e1",
      isColor ? v.color : "#94a3b8",
      isColor ? "#ffffff" : "#e2e8f0",
      "rgba(0,0,0,0.2)",
    );
  }

  // 4. 72 Walking Pedestrians
  for (const ch of PEOPLE) {
    const p = (((ch.pos + time * 0.001 * ch.speed * 12) % 28) + 28) % 28 - 14;
    const px = ch.horizontal ? p : ch.lane;
    const py = ch.horizontal ? ch.lane : p;
    const bob = Math.abs(Math.sin(time * 0.0095 + ch.phase)) * 2.0;
    const foot = iso(px, py, 0);
    const body = iso(px, py, 4.8 + bob);
    const head = iso(px, py, 8.0 + bob);

    ctx.beginPath();
    ctx.ellipse(foot[0], foot[1], 2.5, 1.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(15,23,42,0.16)";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(foot[0], foot[1]);
    ctx.lineTo(body[0], body[1]);
    ctx.strokeStyle = isColor ? ch.coat : "#94a3b8";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(head[0], head[1], 1.9, 0, Math.PI * 2);
    ctx.fillStyle = isColor ? (ch.hat ? "#1e293b" : "#fde68a") : "#cbd5e1";
    ctx.fill();

    if (ch.umbrella) {
      ctx.beginPath();
      ctx.arc(head[0], head[1] - 3, 4, Math.PI, 0);
      ctx.fillStyle = isColor ? ch.coat : "#cbd5e1";
      ctx.fill();
    }
  }

  // 5. Rotating Construction Tower Cranes
  for (const cr of CRANES) {
    const base = iso(cr.gx, cr.gy, cr.z);
    const top = iso(cr.gx, cr.gy, cr.z + 28);
    ctx.beginPath();
    ctx.moveTo(...base);
    ctx.lineTo(...top);
    ctx.strokeStyle = isColor ? "#d97706" : "#94a3b8";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    const ang = cr.phase + time * cr.speed;
    const jibEnd = [top[0] + Math.cos(ang) * 28, top[1] + Math.sin(ang) * 14];
    const counterEnd = [top[0] - Math.cos(ang) * 10, top[1] - Math.sin(ang) * 5];
    ctx.beginPath();
    ctx.moveTo(...counterEnd);
    ctx.lineTo(...jibEnd);
    ctx.strokeStyle = isColor ? "#f59e0b" : "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 6. Taking-Off Airport Jetliner with Swept Wings + Cast Ground Shadow
  const u = (time * 0.00016) % 1;
  const alt = u > 0.52 ? Math.pow((u - 0.52) / 0.48, 1.7) * 98 : 2;
  const ax = 2.5 + u * 4.4;
  const ay = -4.2;
  const ashadow = iso(ax, ay, 0);
  const apt = iso(ax, ay, alt);

  ctx.beginPath();
  ctx.ellipse(ashadow[0], ashadow[1], 10, 4, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(15,23,42,0.16)";
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(apt[0] - 11, apt[1] + 5);
  ctx.lineTo(apt[0] + 12, apt[1] - 6);
  ctx.lineTo(apt[0] + 4, apt[1] + 5);
  ctx.closePath();
  ctx.fillStyle = isColor ? "#ffffff" : "#94a3b8";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(apt[0] - 3, apt[1] + 1);
  ctx.lineTo(apt[0] - 10, apt[1] - 7);
  ctx.lineTo(apt[0] + 3, apt[1] - 2);
  ctx.closePath();
  ctx.fillStyle = isColor ? "#d96b43" : "#cbd5e1";
  ctx.fill();

  // 7. Pulsing Aviation Beacons on Tallest Spires & Control Tower
  const blink = Math.sin(time * 0.0055) > 0;
  [
    [-3.9, -3.1, 164],
    [7.2, -0.1, 144],
    [5.2, -2.5, 114],
  ].forEach(([bx, by, bz], idx) => {
    const bp = iso(bx, by, bz);
    ctx.beginPath();
    ctx.arc(bp[0], bp[1], 2.5, 0, Math.PI * 2);
    ctx.fillStyle = isColor ? (idx === 2 ? (blink ? "#34d399" : "#ef4444") : blink ? "#ef4444" : "#fca5a5") : "#cbd5e1";
    ctx.fill();
  });

  // 8. Soft Drifting Cloud Shadows gliding gently across the sunlit city
  for (let c = 0; c < 3; c++) {
    const cxCloud = (((time * 0.018 + c * W * 0.42) % (W + 420)) - 210);
    const cyCloud = H * (0.28 + c * 0.24);
    const cg = ctx.createRadialGradient(cxCloud, cyCloud, 10, cxCloud, cyCloud, 190);
    cg.addColorStop(0, isColor ? "rgba(30, 41, 59, 0.065)" : "rgba(100, 116, 139, 0.045)");
    cg.addColorStop(1, "rgba(30, 41, 59, 0)");
    ctx.fillStyle = cg;
    ctx.fillRect(cxCloud - 200, cyCloud - 200, 400, 400);
  }
}

/* --- Render Complete Frame onto Mono or Color Canvas --- */
function renderCityFrame(canvas, isColor, time) {
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
    canvas.width = W * dpr;
    canvas.height = H * dpr;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, W, H);

  if (cityPlateReady) {
    // Cover-fit photorealistic 3D metropolis plate pixel-for-pixel
    const imgRatio = cityPlateImg.naturalWidth / cityPlateImg.naturalHeight;
    const viewRatio = W / H;
    let dw = W;
    let dh = H;
    let dx = 0;
    let dy = 0;
    if (viewRatio > imgRatio) {
      dh = W / imgRatio;
      dy = (H - dh) * 0.5;
    } else {
      dw = H * imgRatio;
      dx = (W - dw) * 0.5;
    }
    ctx.save();
    if (!isColor) {
      ctx.filter = "grayscale(1) brightness(1.16) contrast(0.9)";
    }
    ctx.drawImage(cityPlateImg, dx, dy, dw, dh);
    ctx.restore();
  } else {
    if (cachedW !== W || cachedH !== H || cachedDpr !== dpr) {
      cachedW = W;
      cachedH = H;
      cachedDpr = dpr;
      buildStaticCityCache(staticMonoCache, W, H, dpr, false);
      buildStaticCityCache(staticColorCache, W, H, dpr, true);
    }
    ctx.drawImage(isColor ? staticColorCache : staticMonoCache, 0, 0, W, H);
  }

  drawLivingLayer(ctx, W, H, isColor, time);
}

/* ==============================================================
   1B. FEATHERED COLOR-WAVE MASK (COLOR LIVES INSIDE THE WAVE!)
   ============================================================== */
function applyColorWaveMask(time, irisP) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = colorCanvas.clientWidth;
  const H = colorCanvas.clientHeight;
  if (waveGlowCanvas.width !== W * dpr || waveGlowCanvas.height !== H * dpr) {
    waveGlowCanvas.width = W * dpr;
    waveGlowCanvas.height = H * dpr;
  }

  const cCtx = colorCanvas.getContext("2d");
  const gCtx = waveGlowCanvas.getContext("2d");
  gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  gCtx.clearRect(0, 0, W, H);

  const cx = W * 0.5;
  const cy = H * 0.58;
  const maxR = Math.hypot(W * 0.62, H * 0.68);

  colorCanvas.style.clipPath = "none";
  colorCanvas.style.webkitClipPath = "none";

  cCtx.save();
  cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cCtx.globalCompositeOperation = "destination-in";

  if (irisP < 0.015) {
    // IDLE MODE: Smooth traveling annular wave ring reveals color INSIDE the wave
    const cycle = (time * 0.000175) % 1;
    const eased = 1 - Math.pow(1 - cycle, 1.55);
    const bandW = Math.max(200, maxR * 0.26);
    const waveCenterR = -bandW * 0.4 + eased * (maxR + bandW * 1.15);
    const innerR = Math.max(0, waveCenterR - bandW * 0.55);
    const outerR = Math.max(1, waveCenterR + bandW * 0.55);
    const edgeFade = Math.min(1, cycle * 5.5) * Math.min(1, (1 - cycle) * 4.5);

    cCtx.save();
    cCtx.translate(cx, cy);
    cCtx.scale(1, 0.86);
    const maskGrad = cCtx.createRadialGradient(0, 0, innerR, 0, 0, outerR);
    maskGrad.addColorStop(0, "rgba(0,0,0,0)");
    maskGrad.addColorStop(0.24, `rgba(0,0,0,${(0.94 * edgeFade).toFixed(3)})`);
    maskGrad.addColorStop(0.62, `rgba(0,0,0,${(1.0 * edgeFade).toFixed(3)})`);
    maskGrad.addColorStop(0.86, `rgba(0,0,0,${(0.55 * edgeFade).toFixed(3)})`);
    maskGrad.addColorStop(1, "rgba(0,0,0,0)");
    cCtx.fillStyle = maskGrad;
    cCtx.fillRect(-W, -H, W * 2, H * 2);
    cCtx.restore();

    if (edgeFade > 0.02) {
      gCtx.save();
      gCtx.translate(cx, cy);
      gCtx.scale(1, 0.86);
      const crestInner = Math.max(0, waveCenterR - bandW * 0.28);
      const crestOuter = Math.max(1, waveCenterR + bandW * 0.42);
      const glowGrad = gCtx.createRadialGradient(0, 0, crestInner, 0, 0, crestOuter);
      glowGrad.addColorStop(0, "rgba(255,255,255,0)");
      glowGrad.addColorStop(0.45, `rgba(52, 211, 153, ${(0.11 * edgeFade).toFixed(3)})`);
      glowGrad.addColorStop(0.72, `rgba(255, 255, 255, ${(0.34 * edgeFade).toFixed(3)})`);
      glowGrad.addColorStop(0.86, `rgba(125, 211, 252, ${(0.14 * edgeFade).toFixed(3)})`);
      glowGrad.addColorStop(1, "rgba(255,255,255,0)");
      gCtx.fillStyle = glowGrad;
      gCtx.fillRect(-W, -H, W * 2, H * 2);
      gCtx.restore();
    }
  } else {
    // SCROLL MODE: Full soft-feathered radial color bloom expanding from center to edge
    const r = Math.max(12, irisP * maxR * 1.18);
    const feather = Math.max(115, maxR * 0.16);
    const innerR = Math.max(0, r - feather);

    cCtx.save();
    cCtx.translate(cx, cy);
    cCtx.scale(1, 0.88);
    const maskGrad = cCtx.createRadialGradient(0, 0, innerR, 0, 0, r);
    maskGrad.addColorStop(0, "rgba(0,0,0,1)");
    maskGrad.addColorStop(0.65, "rgba(0,0,0,0.95)");
    maskGrad.addColorStop(1, "rgba(0,0,0,0)");
    cCtx.fillStyle = maskGrad;
    cCtx.fillRect(-W, -H, W * 2, H * 2);
    cCtx.restore();

    const fadeOut = 1 - Math.max(0, (irisP - 0.82) / 0.18);
    if (fadeOut > 0.01) {
      gCtx.save();
      gCtx.translate(cx, cy);
      gCtx.scale(1, 0.88);
      const glowGrad = gCtx.createRadialGradient(0, 0, Math.max(0, r - feather * 1.1), 0, 0, r + feather * 0.25);
      glowGrad.addColorStop(0, "rgba(255,255,255,0)");
      glowGrad.addColorStop(0.42, `rgba(52, 211, 153, ${(0.14 * fadeOut).toFixed(3)})`);
      glowGrad.addColorStop(0.7, `rgba(255, 255, 255, ${(0.38 * fadeOut).toFixed(3)})`);
      glowGrad.addColorStop(0.86, `rgba(125, 211, 252, ${(0.14 * fadeOut).toFixed(3)})`);
      glowGrad.addColorStop(1, "rgba(255,255,255,0)");
      gCtx.fillStyle = glowGrad;
      gCtx.fillRect(-W, -H, W * 2, H * 2);
      gCtx.restore();
    }
  }

  cCtx.restore();
}

/* ==============================================================
   2. PORTFOLIO CHANGING-LOGO HEADLINE
   ============================================================== */
const SKILL_ROTATION = [
  { name: "Azure Databricks", file: "azure-databricks.svg" },
  { name: "Apache Spark / PySpark", file: "apache-spark.svg" },
  { name: "Delta Lake", file: "delta-lake.svg" },
  { name: "Unity Catalog", file: "unity-catalog.png" },
  { name: "Azure Data Factory", file: "azure-data-factory-adf.svg" },
  { name: "Apache Kafka", file: "apache-kafka.svg" },
  { name: "Azure Event Hubs", file: "azure-event-hubs.svg" },
  { name: "ADLS Gen2", file: "adls-gen2.svg" },
  { name: "Python", file: "python.svg" },
  { name: "SQL / T-SQL", file: "sql-t-sql.svg" },
  { name: "FastAPI", file: "fastapi.svg" },
  { name: "Docker", file: "docker.svg" },
  { name: "Redis Cache", file: "redis-cache.svg" },
  { name: "Power BI", file: "power-bi.svg" },
  { name: "Apache Airflow", file: "apache-airflow.svg" },
  { name: "Azure DevOps", file: "azure-devops.svg" },
  { name: "Google Cloud Platform", file: "google-cloud-platform-gcp.svg" },
  { name: "Google Gemini", file: "google-gemini.svg" },
];

const logoSlot = document.getElementById("skill-logo-slot");
const logoImg = document.getElementById("skill-logo-img");
const logoPill = document.getElementById("skill-active-pill");
let skillIdx = 0;

setInterval(() => {
  skillIdx = (skillIdx + 1) % SKILL_ROTATION.length;
  const next = SKILL_ROTATION[skillIdx];
  logoSlot.classList.add("is-leaving");
  setTimeout(() => {
    logoImg.src = `./assets/skills/${next.file}`;
    logoSlot.setAttribute("aria-label", next.name);
    logoPill.textContent = next.name;
    logoSlot.classList.remove("is-leaving");
    logoSlot.classList.add("is-entering");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => logoSlot.classList.remove("is-entering"));
    });
  }, 210);
}, 1400);

/* ==============================================================
   3. ONLY 2 CURVED ORBITAL ARCS — ALL SKILL ICONS, TOP PRIORITY FIRST
   ============================================================== */
const ARC_ROWS = [
  {
    baseSpeed: 0.000018,
    yOffset: 62,
    curve: 112,
    items: [
      { label: "Azure Databricks", icon: "azure-databricks.svg" },
      { label: "PySpark", icon: "apache-spark.svg" },
      { label: "Delta Lake", icon: "delta-lake.svg" },
      { label: "Unity Catalog", icon: "unity-catalog.png" },
      { label: "Azure Data Factory", icon: "azure-data-factory-adf.svg" },
      { label: "Apache Kafka", icon: "apache-kafka.svg" },
      { label: "Event Hubs", icon: "azure-event-hubs.svg" },
      { label: "ADLS Gen2", icon: "adls-gen2.svg" },
      { label: "Azure Portal", icon: "azure-portal.svg" },
      { label: "Apache Airflow", icon: "apache-airflow.svg" },
      { label: "Medallion", icon: "medallion-architecture.svg" },
      { label: "SCD Type 2", icon: "scd-type-2.svg" },
      { label: "Spark Tuning", icon: "spark-performance-tuning.svg" },
      { label: "Data Lineage", icon: "data-lineage.svg" },
    ],
  },
  {
    baseSpeed: -0.000016,
    yOffset: 186,
    curve: 132,
    items: [
      { label: "Python", icon: "python.svg" },
      { label: "SQL / T-SQL", icon: "sql-t-sql.svg" },
      { label: "FastAPI", icon: "fastapi.svg" },
      { label: "Docker", icon: "docker.svg" },
      { label: "Redis Cache", icon: "redis-cache.svg" },
      { label: "Azure DevOps", icon: "azure-devops.svg" },
      { label: "Power BI", icon: "power-bi.svg" },
      { label: "PostgreSQL", icon: "postgresql.svg" },
      { label: "MySQL", icon: "mysql.svg" },
      { label: "MS SQL Server", icon: "ms-sql-server.svg" },
      { label: "Google Cloud", icon: "google-cloud-platform-gcp.svg" },
      { label: "Google Gemini", icon: "google-gemini.svg" },
      { label: "Claude", icon: "claude.svg" },
      { label: "Pytest", icon: "pytest.svg" },
      { label: "SonarQube", icon: "sonarqube.svg" },
      { label: "Git & YAML", icon: "git.svg" },
    ],
  },
];

const arcStage = document.getElementById("arc-stage");
const arcNodes = [];
const rowPhase = [0, 0];

ARC_ROWS.forEach((row, rIdx) => {
  const count = row.items.length;
  row.items.forEach((item, i) => {
    const el = document.createElement("div");
    el.className = "arc-item";

    const badge = document.createElement("span");
    badge.className = "arc-icon-badge";
    const img = document.createElement("img");
    img.src = `./assets/skills/${item.icon}`;
    img.alt = "";
    img.loading = "lazy";
    badge.appendChild(img);

    const span = document.createElement("span");
    span.textContent = item.label;

    el.append(badge, span);
    arcStage.appendChild(el);
    const basePhase = ((i - 2) / count + 0.5 + 1) % 1;
    arcNodes.push({ el, row, rIdx, basePhase });
  });
});

let lastScrollY = window.scrollY;
let rawScrollVel = 0;
let smoothScrollVel = 0;
let lastFrame = performance.now();

window.addEventListener(
  "scroll",
  () => {
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    rawScrollVel = Math.max(-60, Math.min(60, dy));
  },
  { passive: true },
);

/* ==============================================================
   4. SILKY-SMOOTH INTERPOLATED RENDER LOOP
   ============================================================== */
const master = document.getElementById("scroll-master");
const heroLayer = document.getElementById("hero-layer");
const heroContent = document.getElementById("hero-content");
const statBlock = document.getElementById("stat-block");
const progressLine = document.getElementById("scroll-progress-line");

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
let smoothP = 0;
let mouseX = 0;
let mouseY = 0;
let smoothMX = 0;
let smoothMY = 0;

window.addEventListener(
  "pointermove",
  (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  },
  { passive: true },
);

function renderFrame(now) {
  const dt = Math.min(48, now - lastFrame);
  lastFrame = now;

  smoothScrollVel += (rawScrollVel - smoothScrollVel) * 0.12;
  rawScrollVel *= 0.86;

  const rect = master.getBoundingClientRect();
  const total = rect.height - window.innerHeight;
  const targetP = total > 0 ? clamp(-rect.top / total) : 0;
  smoothP += (targetP - smoothP) * 0.14;

  const docMax = document.documentElement.scrollHeight - window.innerHeight;
  const docPct = docMax > 0 ? clamp(window.scrollY / docMax) : 0;
  progressLine.style.transform = `scaleX(${docPct.toFixed(4)})`;

  smoothMX += (mouseX - smoothMX) * 0.06;
  smoothMY += (mouseY - smoothMY) * 0.06;

  const fadeOutHero = clamp((smoothP - 0.36) / 0.14);
  const irisP = clamp((smoothP - 0.01) / 0.34);
  if (fadeOutHero < 0.98) {
    renderCityFrame(monoCanvas, false, now);
    renderCityFrame(colorCanvas, true, now);
    applyColorWaveMask(now, irisP);
  }

  const cityScale = 1 + irisP * 0.065;
  cityWrap.style.transform = `translate3d(${(-smoothMX * 14).toFixed(1)}px, ${(-smoothMY * 10).toFixed(1)}px, 0) scale(${cityScale.toFixed(4)})`;

  heroLayer.style.opacity = String(1 - fadeOutHero);
  heroLayer.style.pointerEvents = fadeOutHero > 0.85 ? "none" : "auto";
  heroContent.style.transform = `translate3d(0, ${(-fadeOutHero * 44).toFixed(1)}px, 0) scale(${(1 - fadeOutHero * 0.05).toFixed(4)})`;

  const headIn = clamp((smoothP - 0.44) / 0.16);
  const liftOut = clamp((smoothP - 0.82) / 0.18);
  statBlock.style.opacity = String(headIn * (1 - liftOut * 0.85));
  statBlock.style.transform = `translate3d(0, ${((1 - headIn) * 44 - liftOut * 110).toFixed(1)}px, 0)`;

  const arcIn = clamp((smoothP - 0.52) / 0.16);
  arcStage.style.opacity = String(arcIn * (1 - liftOut * 0.35));
  arcStage.style.transform = `translate3d(0, ${((1 - arcIn) * 52 - liftOut * 125).toFixed(1)}px, 0)`;

  const W = arcStage.clientWidth || window.innerWidth;
  const span = Math.max(W * 2.45, 3150);

  for (let r = 0; r < ARC_ROWS.length; r++) {
    const dir = ARC_ROWS[r].baseSpeed >= 0 ? 1 : -1;
    const velBoost = smoothScrollVel * 0.000012 * dir;
    rowPhase[r] = (rowPhase[r] + (ARC_ROWS[r].baseSpeed + velBoost) * dt) % 1;
  }

  for (const n of arcNodes) {
    let u = (n.basePhase + rowPhase[n.rIdx]) % 1;
    if (u < 0) u += 1;
    const norm = (u - 0.5) * 2;
    const x = W * 0.5 + norm * (span * 0.5);
    const y = n.row.yOffset + (1 - norm * norm) * n.row.curve;
    const dyDx = (-2 * norm * n.row.curve) / (span * 0.5);
    const deg = Math.atan(dyDx) * (180 / Math.PI);
    n.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${deg.toFixed(2)}deg)`;
  }

  requestAnimationFrame(renderFrame);
}
requestAnimationFrame(renderFrame);

/* ==============================================================
   5. CHAPTER 2 CARDS + STAGGERED REVEAL + VIDEO MODAL
   ============================================================== */
const ITEMS = [
  {
    cat: "lakehouse",
    badge: "PRODUCTION · -73% RUNTIME",
    title: "Rolls-Royce Lakehouse",
    desc: "Bronze/Silver/Gold Medallion Lakehouse on Azure Databricks & Delta Lake with 50–60 Star Schema tables and Unity Catalog.",
    img: "./assets/experience-engine-history.jpg",
    video: "./assets/videos/intro.mp4",
    link: "./Aditya_Malviya_Senior_Data_Engineer.pdf",
    tools: ["Databricks", "PySpark", "Delta Lake", "Unity Catalog"],
  },
  {
    cat: "streaming",
    badge: "EVENT PIPELINES",
    title: "behaviorlab",
    desc: "Transactional outbox, real-broker Apache Kafka routing, and replayable Bronze/Silver/Gold client profiles.",
    img: "./assets/projects/behaviorlab.webp",
    video: "./assets/videos/behaviorlab.mp4",
    link: "./documents/behaviorlab-case-study.pdf",
    tools: ["Apache Kafka", "Python", "Flask", "Docker"],
  },
  {
    cat: "ai",
    badge: "1.00 MRR · WEBGPU",
    title: "Corpus — RAG + DuckDB",
    desc: "Browser-native RAG across PDFs with sentence citations + natural-language DuckDB-WASM SQL running Gemma 4 locally.",
    img: "./assets/projects/corpus.webp",
    video: "./assets/videos/corpus.mp4",
    link: "./documents/corpus-case-study.pdf",
    tools: ["Gemma 4", "WebGPU", "DuckDB-WASM", "React"],
  },
  {
    cat: "streaming",
    badge: "AIRFLOW 2 SCHEDULER",
    title: "Orchestra",
    desc: "Watch a deterministic DAG scheduler run live with cron, retries, backfills, pools, and root-cause run doctor.",
    img: "./assets/projects/orchestra.webp",
    video: "./assets/videos/orchestra.mp4",
    link: "./documents/orchestra-case-study.pdf",
    tools: ["TypeScript", "Airflow 2", "YAML", "React"],
  },
  {
    cat: "lakehouse",
    badge: "17 SPARK RULES",
    title: "PipeScope",
    desc: "Browser-based Spark event-log doctor and 10-dialect SQL/dbt column-level lineage explorer.",
    img: "./assets/projects/pipescope.webp",
    video: "./assets/videos/pipescope.mp4",
    link: "./documents/pipescope-case-study.pdf",
    tools: ["Apache Spark", "Pyodide", "sqlglot", "ECharts"],
  },
  {
    cat: "backend",
    badge: "21-DAY SOLO LAUNCH",
    title: "Moriveda D2C Storefront",
    desc: "Pan-India wellness commerce platform built solo with Razorpay, Phone OTP, Google OAuth, and iThink Logistics.",
    img: "./assets/moriveda-live-1.webp",
    video: "",
    link: "./Aditya_Malviya_Senior_Data_Engineer.pdf",
    tools: ["PHP", "MySQL", "Razorpay", "OAuth 2.0"],
  },
];

const rolesGrid = document.getElementById("roles-grid");
const rolesTabs = document.getElementById("roles-tabs");
const modal = document.getElementById("z-modal");
const modalTitle = document.getElementById("modal-title");
const modalVideo = document.getElementById("modal-video");
const modalSub = document.getElementById("modal-sub");
const modalLink = document.getElementById("modal-link");

function openVideo(title, sub, videoSrc, href) {
  modalTitle.textContent = title;
  modalSub.textContent = sub;
  modalLink.href = href || "#";
  modalVideo.src = videoSrc;
  modal.showModal();
  modalVideo.play().catch(() => {});
}

document.getElementById("modal-close").addEventListener("click", () => {
  modalVideo.pause();
  modal.close();
});
modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    modalVideo.pause();
    modal.close();
  }
});

const cardObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("is-shown");
        cardObserver.unobserve(e.target);
      }
    });
  },
  { threshold: 0.1 },
);

function renderCards(cat) {
  const list = cat === "all" ? ITEMS : ITEMS.filter((x) => x.cat === cat);
  rolesGrid.textContent = "";
  list.forEach((item, idx) => {
    const card = document.createElement("article");
    card.className = "role-card";
    card.style.transitionDelay = `${idx * 70}ms`;

    const media = document.createElement(item.video ? "button" : "a");
    media.className = "role-card-media";
    if (item.video) {
      media.type = "button";
      media.addEventListener("click", () => openVideo(item.title, item.desc, item.video, item.link));
    } else {
      media.href = item.link;
      media.target = "_blank";
      media.rel = "noreferrer";
    }

    const img = document.createElement("img");
    img.src = item.img;
    img.alt = item.title;
    img.loading = "lazy";
    media.appendChild(img);

    const badge = document.createElement("span");
    badge.className = "role-card-badge";
    badge.textContent = item.badge;
    media.appendChild(badge);

    const play = document.createElement("span");
    play.className = "role-card-play";
    play.textContent = item.video ? "▶ Watch film" : "↗ Case Study";
    media.appendChild(play);

    const body = document.createElement("div");
    body.className = "role-card-body";
    const h3 = document.createElement("h3");
    h3.textContent = item.title;
    const p = document.createElement("p");
    p.textContent = item.desc;
    const tools = document.createElement("div");
    tools.className = "role-card-tools";
    item.tools.forEach((t) => {
      const s = document.createElement("span");
      s.textContent = t;
      tools.appendChild(s);
    });

    body.append(h3, p, tools);
    card.append(media, body);
    rolesGrid.appendChild(card);
    cardObserver.observe(card);
  });
}

rolesTabs.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-cat]");
  if (!btn) return;
  rolesTabs.querySelectorAll("button").forEach((b) => b.classList.toggle("is-active", b === btn));
  renderCards(btn.dataset.cat);
});
renderCards("all");
