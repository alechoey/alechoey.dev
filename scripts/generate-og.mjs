#!/usr/bin/env node
/**
 * Zero-dependency pixel-art Open Graph image generator for alechoey.dev.
 * Renders a 240x126 logical pixel-art scene and scales cleanly 5x to 1200x630
 * using a pure Node.js PNG encoder (node:zlib).
 *
 * Usage: node scripts/generate-og.mjs
 */

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_PATH = resolve(__dirname, "../public/og.png");

// Exact integer scale: 240 * 5 = 1200, 126 * 5 = 630
const LW = 240;
const LH = 126;
const SCALE = 5;
const W = LW * SCALE;
const H = LH * SCALE;

// RGB framebuffer at logical resolution (240 x 126)
const buf = new Uint8Array(LW * LH * 3);

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function setPx(x, y, rgb) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= LW || iy < 0 || iy >= LH) return;
  const idx = (iy * LW + ix) * 3;
  buf[idx] = rgb[0];
  buf[idx + 1] = rgb[1];
  buf[idx + 2] = rgb[2];
}

function blendPx(x, y, rgb, alpha) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= LW || iy < 0 || iy >= LH) return;
  const idx = (iy * LW + ix) * 3;
  const inv = 1 - alpha;
  buf[idx] = Math.round(buf[idx] * inv + rgb[0] * alpha);
  buf[idx + 1] = Math.round(buf[idx + 1] * inv + rgb[1] * alpha);
  buf[idx + 2] = Math.round(buf[idx + 2] * inv + rgb[2] * alpha);
}

function fillRect(x, y, w, h, hex) {
  const rgb = typeof hex === "string" ? hexToRgb(hex) : hex;
  for (let py = y; py < y + h; py++) {
    for (let px = x; px < x + w; px++) {
      setPx(px, py, rgb);
    }
  }
}

function drawLine(x0, y0, x1, y1, hex) {
  const rgb = typeof hex === "string" ? hexToRgb(hex) : hex;
  let dx = Math.abs(x1 - x0);
  let dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let cx = x0;
  let cy = y0;
  while (true) {
    setPx(cx, cy, rgb);
    if (cx === x1 && cy === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      cx += sx;
    }
    if (e2 <= dx) {
      err += dx;
      cy += sy;
    }
  }
}

// Deterministic PRNG for stars, windows, brick weathering
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(11222);

// -----------------------------------------------------------------------------
// 1. BROOKLYN TWILIGHT SKY BANDS (with crisp pixel dithering transitions)
// -----------------------------------------------------------------------------
const SKY_BANDS = [
  { y: 0, hex: "#0c1021" },
  { y: 15, hex: "#13172b" },
  { y: 29, hex: "#1e1d38" },
  { y: 42, hex: "#2c2847" },
  { y: 53, hex: "#493252" },
  { y: 63, hex: "#764354" },
  { y: 71, hex: "#a25b54" },
  { y: 78, hex: "#cd7b58" },
  { y: 84, hex: "#e8a263" },
  { y: 88, hex: "#f2ba74" },
].map((b) => ({ y: b.y, rgb: hexToRgb(b.hex) }));

const BAYER2 = [
  [0, 2],
  [3, 1],
];

for (let y = 0; y < 92; y++) {
  let bi = 0;
  while (bi + 1 < SKY_BANDS.length && y >= SKY_BANDS[bi + 1].y) bi++;
  const cur = SKY_BANDS[bi];
  const next = SKY_BANDS[bi + 1];
  for (let x = 0; x < LW; x++) {
    let rgb = cur.rgb;
    if (next) {
      const distToNext = next.y - y;
      if (distToNext <= 3) {
        const threshold = BAYER2[y & 1][x & 1];
        if (distToNext === 1 && threshold < 3) rgb = next.rgb;
        else if (distToNext === 2 && threshold < 2) rgb = next.rgb;
        else if (distToNext === 3 && threshold < 1) rgb = next.rgb;
      }
    }
    setPx(x, y, rgb);
  }
}

// Warm sunset radial glow on the horizon near Manhattan/bridge
const SUNSET_GLOW = hexToRgb("#f7c878");
for (let y = 52; y < 90; y++) {
  for (let x = 80; x < 210; x++) {
    const dx = (x - 146) / 60;
    const dy = (y - 86) / 28;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1) {
      const strength = (1 - d) * (1 - d) * 0.34;
      if (strength > 0.03) blendPx(x, y, SUNSET_GLOW, strength);
    }
  }
}

// -----------------------------------------------------------------------------
// 2. TWINKLING STARS & CRESCENT MOON
// -----------------------------------------------------------------------------
const STAR_COLORS = ["#fff5d6", "#e6eeff", "#b8c7f0", "#f7d070"].map(hexToRgb);

// Scatter subtle stars across upper sky (excluding text lockup & moon halo)
for (let i = 0; i < 68; i++) {
  const sx = Math.floor(rand() * LW);
  const sy = Math.floor(rand() * 50);
  // Skip text lockup area so typography stays razor sharp
  if (sx > 10 && sx < 174 && sy > 11 && sy < 44) continue;
  // Skip inside crescent moon area
  if (sx > 195 && sx < 226 && sy > 6 && sy < 36) continue;
  const col = STAR_COLORS[Math.floor(rand() * STAR_COLORS.length)];
  const bright = rand();
  if (bright > 0.82 && sy < 36) {
    // 3x3 twinkle sparkle
    setPx(sx, sy, STAR_COLORS[0]);
    blendPx(sx - 1, sy, col, 0.5);
    blendPx(sx + 1, sy, col, 0.5);
    blendPx(sx, sy - 1, col, 0.5);
    blendPx(sx, sy + 1, col, 0.5);
  } else {
    blendPx(sx, sy, col, 0.45 + bright * 0.55);
  }
}

// Crescent Moon (upper right)
const MOON_CX = 211;
const MOON_CY = 20;
const MOON_R = 9.5;
const MOON_BRIGHT = hexToRgb("#fdf4d7");
const MOON_SHADE = hexToRgb("#e9d29c");
const MOON_HALO = hexToRgb("#f0d394");

// Soft halo
for (let y = MOON_CY - 16; y <= MOON_CY + 16; y++) {
  for (let x = MOON_CX - 16; x <= MOON_CX + 16; x++) {
    const d = Math.hypot(x - MOON_CX, y - MOON_CY);
    if (d < 15.5 && d > MOON_R - 1) {
      const a = Math.max(0, (1 - (d - 8) / 8) * 0.16);
      if (a > 0.015) blendPx(x, y, MOON_HALO, a);
    }
  }
}
// Crisp pixel crescent
for (let y = MOON_CY - 11; y <= MOON_CY + 11; y++) {
  for (let x = MOON_CX - 11; x <= MOON_CX + 11; x++) {
    const dMain = Math.hypot(x - MOON_CX, y - MOON_CY);
    const dCut = Math.hypot(x - (MOON_CX + 4.3), y - (MOON_CY - 2.2));
    if (dMain <= MOON_R && dCut >= MOON_R - 1.2) {
      setPx(x, y, dMain > MOON_R - 1.4 ? MOON_SHADE : MOON_BRIGHT);
    }
  }
}

// Soft organic multi-puff pixel twilight clouds
function drawCloud(puffs, topHex, midHex, botHex) {
  const top = hexToRgb(topHex);
  const mid = hexToRgb(midHex);
  const bot = hexToRgb(botHex);
  const mask = new Map();
  for (const [cx, cy, rx, ry] of puffs) {
    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (d <= 1) {
          const px = Math.round(cx + dx);
          const py = Math.round(cy + dy);
          const key = `${px},${py}`;
          const prev = mask.get(key);
          if (prev === undefined || dy > prev) mask.set(key, dy);
        }
      }
    }
  }
  for (const [key] of mask) {
    const [px, py] = key.split(",").map(Number);
    const hasBelow = mask.has(`${px},${py + 1}`);
    const hasAbove = mask.has(`${px},${py - 1}`);
    if (!hasBelow) {
      blendPx(px, py, bot, 0.72);
    } else if (!hasAbove) {
      blendPx(px, py, top, 0.45);
    } else {
      blendPx(px, py, mid, 0.65);
    }
  }
}
drawCloud(
  [
    [136, 46, 12, 3],
    [146, 44, 14, 4],
    [159, 46, 11, 3],
  ],
  "#4c3354",
  "#68415a",
  "#d98b60",
);
drawCloud(
  [
    [208, 53, 10, 2],
    [219, 51, 13, 3],
    [230, 53, 9, 2],
  ],
  "#432e4d",
  "#5d3a55",
  "#c97a5a",
);

// -----------------------------------------------------------------------------
// 3. MANHATTAN SKYLINE & WILLIAMSBURG BRIDGE SILHOUETTE
// -----------------------------------------------------------------------------
const RIVER_Y = 89;

// Far background skyline silhouette (lighter dusky purple)
const FAR_BUILDINGS = [
  [0, 14, 20],
  [12, 10, 26],
  [21, 12, 18],
  [35, 11, 29],
  [45, 9, 22],
  [60, 13, 25],
  [74, 10, 32],
  [84, 14, 21],
  [97, 11, 28],
  [110, 13, 24],
  [122, 10, 19],
  [185, 12, 17],
  [196, 15, 22],
  [210, 13, 18],
  [224, 16, 20],
];
for (const [bx, bw, bh] of FAR_BUILDINGS) {
  fillRect(bx, RIVER_Y - bh, bw, bh, "#27213d");
}

// Main Manhattan skyline (atmospheric twilight indigo + glowing windows)
const MAIN_BUILDINGS = [
  { x: 0, w: 11, h: 25 },
  { x: 10, w: 13, h: 33, spire: true },
  { x: 22, w: 10, h: 22 },
  { x: 31, w: 12, h: 38, tier: true }, // Empire-inspired silhouette
  { x: 42, w: 9, h: 24 },
  { x: 50, w: 14, h: 27 },
  { x: 63, w: 10, h: 34, owtc: true }, // One WTC-inspired spire
  { x: 73, w: 11, h: 22 },
  { x: 83, w: 13, h: 29, tier: true },
  { x: 95, w: 10, h: 19 },
  { x: 104, w: 12, h: 25 },
  { x: 115, w: 10, h: 17 },
  { x: 124, w: 9, h: 13 },
  // Distant Queens/Lower East Side edge behind bridge
  { x: 194, w: 11, h: 16 },
  { x: 206, w: 12, h: 19 },
  { x: 218, w: 11, h: 14 },
  { x: 229, w: 11, h: 18 },
];

const BLDG_DARK = "#1a1932";
const BLDG_EDGE = "#2c294a";
const WIN_WARM = ["#f4c76b", "#e89f54", "#fce29d", "#7ec4cf"].map(hexToRgb);

for (const b of MAIN_BUILDINGS) {
  const top = RIVER_Y - b.h;
  fillRect(b.x, top, b.w, b.h, BLDG_DARK);
  // Rim highlight on sunlit right edge
  fillRect(b.x + b.w - 1, top, 1, b.h, BLDG_EDGE);

  if (b.tier) {
    fillRect(b.x + 2, top - 4, b.w - 4, 4, BLDG_DARK);
    fillRect(b.x + Math.floor(b.w / 2), top - 9, 1, 5, BLDG_EDGE);
  }
  if (b.spire) {
    fillRect(b.x + Math.floor(b.w / 2), top - 6, 1, 6, BLDG_EDGE);
  }
  if (b.owtc) {
    fillRect(b.x + 2, top - 3, b.w - 4, 3, BLDG_DARK);
    fillRect(b.x + Math.floor(b.w / 2), top - 11, 1, 8, "#393659");
    setPx(b.x + Math.floor(b.w / 2), top - 11, hexToRgb("#e85d5d"));
  }

  // Tiny warm lit windows
  for (let wy = top + 3; wy < RIVER_Y - 3; wy += 3) {
    for (let wx = b.x + 2; wx < b.x + b.w - 2; wx += 2) {
      if (rand() < 0.34) {
        const c = WIN_WARM[Math.floor(rand() * WIN_WARM.length)];
        blendPx(wx, wy, c, 0.72 + rand() * 0.28);
      }
    }
  }
}

// Williamsburg Bridge Silhouette (spanning x: 120 .. 240)
const BRIDGE_DARK = "#17172b";
const BRIDGE_STEEL = "#282744";
const BRIDGE_DECK_Y = 82;
const TOWER1_X = 148;
const TOWER2_X = 204;
const TOWER_TOP_Y = 53;

function drawBridgeTower(tx) {
  // Twin vertical legs with Brooklyn/Williamsburg lattice cross-bracing
  fillRect(tx - 3, TOWER_TOP_Y, 2, RIVER_Y - TOWER_TOP_Y, BRIDGE_DARK);
  fillRect(tx + 2, TOWER_TOP_Y, 2, RIVER_Y - TOWER_TOP_Y, BRIDGE_DARK);
  // Steel highlight
  fillRect(tx - 1, TOWER_TOP_Y + 1, 1, RIVER_Y - TOWER_TOP_Y - 1, BRIDGE_STEEL);
  // Horizontal portal beams
  fillRect(tx - 4, TOWER_TOP_Y, 9, 2, BRIDGE_DARK);
  fillRect(tx - 3, TOWER_TOP_Y + 9, 7, 2, BRIDGE_DARK);
  fillRect(tx - 3, TOWER_TOP_Y + 18, 7, 2, BRIDGE_DARK);
  fillRect(tx - 3, BRIDGE_DECK_Y - 2, 7, 2, BRIDGE_DARK);
  // Cross bracing X's
  drawLine(tx - 2, TOWER_TOP_Y + 2, tx + 2, TOWER_TOP_Y + 9, BRIDGE_STEEL);
  drawLine(tx + 2, TOWER_TOP_Y + 2, tx - 2, TOWER_TOP_Y + 9, BRIDGE_STEEL);
  drawLine(tx - 2, TOWER_TOP_Y + 11, tx + 2, TOWER_TOP_Y + 18, BRIDGE_STEEL);
  drawLine(tx + 2, TOWER_TOP_Y + 11, tx - 2, TOWER_TOP_Y + 18, BRIDGE_STEEL);
  // Tiny red aviation beacon at top
  setPx(tx, TOWER_TOP_Y - 1, hexToRgb("#ea5c5c"));
}

// Catenary suspension cables
const CABLE_COLOR = "#2f2c4a";
const SUSPENDER_COLOR = "#25233c";

// Main span between towers
for (let x = TOWER1_X; x <= TOWER2_X; x++) {
  const t = (x - TOWER1_X) / (TOWER2_X - TOWER1_X);
  const sag = 4 * t * (1 - t); // 0 at towers, 1 at center
  const cy = Math.round(TOWER_TOP_Y + 2 + sag * 24);
  setPx(x, cy, hexToRgb(CABLE_COLOR));
  setPx(x, cy + 1, hexToRgb(BRIDGE_DARK));
  if (x % 4 === 0 && cy < BRIDGE_DECK_Y - 2) {
    drawLine(x, cy + 1, x, BRIDGE_DECK_Y - 1, SUSPENDER_COLOR);
  }
}
// Left approach cable
for (let x = 118; x <= TOWER1_X; x++) {
  const t = (x - 118) / (TOWER1_X - 118);
  const cy = Math.round(BRIDGE_DECK_Y - Math.pow(t, 1.55) * (BRIDGE_DECK_Y - (TOWER_TOP_Y + 2)));
  setPx(x, cy, hexToRgb(CABLE_COLOR));
  if (x % 5 === 0 && cy < BRIDGE_DECK_Y - 2) {
    drawLine(x, cy + 1, x, BRIDGE_DECK_Y - 1, SUSPENDER_COLOR);
  }
}
// Right approach cable
for (let x = TOWER2_X; x < LW; x++) {
  const t = (x - TOWER2_X) / (LW - TOWER2_X);
  const cy = Math.round(TOWER_TOP_Y + 2 + Math.pow(t, 0.72) * (BRIDGE_DECK_Y - (TOWER_TOP_Y + 2)));
  setPx(x, cy, hexToRgb(CABLE_COLOR));
  if (x % 5 === 0 && cy < BRIDGE_DECK_Y - 2) {
    drawLine(x, cy + 1, x, BRIDGE_DECK_Y - 1, SUSPENDER_COLOR);
  }
}

drawBridgeTower(TOWER1_X);
drawBridgeTower(TOWER2_X);

// Bridge truss deck + warm deck lights
fillRect(114, BRIDGE_DECK_Y, LW - 114, 3, BRIDGE_DARK);
fillRect(114, BRIDGE_DECK_Y, LW - 114, 1, BRIDGE_STEEL);
for (let x = 118; x < LW; x += 6) {
  setPx(x, BRIDGE_DECK_Y - 1, hexToRgb("#f7d070"));
  blendPx(x, BRIDGE_DECK_Y - 2, hexToRgb("#f0b26a"), 0.35);
}

// -----------------------------------------------------------------------------
// 4. EAST RIVER WITH TWILIGHT REFLECTIONS
// -----------------------------------------------------------------------------
const ROOF_Y = 99;
for (let y = RIVER_Y; y < ROOF_Y; y++) {
  const depth = (y - RIVER_Y) / (ROOF_Y - RIVER_Y);
  const baseR = Math.round(20 - depth * 6);
  const baseG = Math.round(24 - depth * 6);
  const baseB = Math.round(48 - depth * 12);
  for (let x = 0; x < LW; x++) {
    setPx(x, y, [baseR, baseG, baseB]);
  }
}

// Calm horizontal sunset & bridge light shimmer streaks on East River
for (let y = RIVER_Y + 1; y < ROOF_Y - 1; y++) {
  const rowOffset = (y * 13) % 7;
  // Warm golden sunset path under the bridge
  for (let x = 112 + rowOffset; x < 214; x += 6) {
    if (rand() < 0.62) {
      const dist = Math.abs(x - 160) / 55;
      const len = 2 + Math.floor(rand() * 4);
      const alpha = Math.max(0.08, (1 - dist) * 0.44);
      for (let k = 0; k < len; k++) {
        blendPx(x + k, y, hexToRgb("#eca45f"), alpha);
      }
    }
  }
  // Subtle Manhattan light shimmers
  for (let x = 6 + rowOffset; x < 114; x += 9) {
    if (rand() < 0.34) {
      const len = 2 + Math.floor(rand() * 3);
      for (let k = 0; k < len; k++) {
        blendPx(x + k, y, hexToRgb("#d69b5c"), 0.24);
      }
    }
  }
}

// -----------------------------------------------------------------------------
// 5. BROOKLYN BRICK ROOFTOP LEDGE & ROOFTOP PROPS
// -----------------------------------------------------------------------------
// Classic NYC rooftop wooden water tower silhouette on far left (with warm dusk rim)
function drawWaterTower(x, baseY) {
  const dark = "#1a1626";
  const wood = "#3a2e45";
  const rim = "#695169";
  // Stilts
  fillRect(x + 2, baseY - 12, 1, 12, dark);
  fillRect(x + 11, baseY - 12, 1, 12, dark);
  fillRect(x + 6, baseY - 12, 1, 12, dark);
  drawLine(x + 2, baseY - 10, x + 11, baseY - 2, dark);
  drawLine(x + 11, baseY - 10, x + 2, baseY - 2, dark);
  // Tank barrel
  fillRect(x + 1, baseY - 24, 12, 12, wood);
  fillRect(x + 1, baseY - 24, 2, 12, dark);
  fillRect(x + 12, baseY - 24, 1, 12, rim);
  // Iron hoops
  fillRect(x + 1, baseY - 21, 12, 1, dark);
  fillRect(x + 1, baseY - 17, 12, 1, dark);
  fillRect(x + 1, baseY - 14, 12, 1, dark);
  // Conical roof
  for (let row = 0; row < 5; row++) {
    fillRect(x + 2 + row, baseY - 25 - row, 10 - row * 2, 1, wood);
    setPx(x + 11 - row, baseY - 25 - row, hexToRgb(rim));
  }
  setPx(x + 6, baseY - 30, hexToRgb(rim));
  setPx(x + 7, baseY - 30, hexToRgb(rim));
}
drawWaterTower(6, ROOF_Y);

// Cozy rooftop brass lantern post on the right side
const LANTERN_X = 216;
fillRect(LANTERN_X, ROOF_Y - 19, 2, 19, "#242130");
fillRect(LANTERN_X - 1, ROOF_Y - 20, 4, 2, "#353145");
fillRect(LANTERN_X - 2, ROOF_Y - 24, 6, 4, "#242130");
fillRect(LANTERN_X - 1, ROOF_Y - 23, 4, 3, "#f7d070");
fillRect(LANTERN_X, ROOF_Y - 23, 2, 2, "#fff7d6");
fillRect(LANTERN_X - 3, ROOF_Y - 25, 8, 1, "#242130");
fillRect(LANTERN_X - 1, ROOF_Y - 26, 4, 1, "#353145");
// Warm lantern radial glow
const LANTERN_GLOW = hexToRgb("#f7c86a");
for (let dy = -13; dy <= 13; dy++) {
  for (let dx = -13; dx <= 13; dx++) {
    const d = Math.hypot(dx, dy);
    if (d < 13 && d > 2) {
      const a = (1 - d / 13) * (1 - d / 13) * 0.34;
      blendPx(LANTERN_X + dx, ROOF_Y - 22 + dy, LANTERN_GLOW, a);
    }
  }
}

// Subtle wrought-iron rooftop railing along back edge
fillRect(0, ROOF_Y - 5, LW, 1, "#242030");
for (let rx = 2; rx < LW; rx += 7) {
  fillRect(rx, ROOF_Y - 5, 1, 5, "#1b1826");
}

// Stone parapet coping ledge (ROOF_Y .. ROOF_Y + 3)
fillRect(0, ROOF_Y, LW, 1, "#b4a99d"); // top sunlit highlight
fillRect(0, ROOF_Y + 1, LW, 2, "#7f766f"); // limestone face
fillRect(0, ROOF_Y + 3, LW, 1, "#4a4341"); // coping underside shadow
for (let sx = 0; sx < LW; sx += 18) {
  fillRect(sx, ROOF_Y, 1, 3, "#5e5652"); // coping slab joints
}
// Warm bounce light on coping under lantern
for (let dx = -18; dx <= 18; dx++) {
  const a = (1 - Math.abs(dx) / 18) * 0.38;
  blendPx(LANTERN_X + dx, ROOF_Y, LANTERN_GLOW, a);
}

// Running-bond Brooklyn brick facade (ROOF_Y + 4 .. LH)
const BRICK_MORTAR = "#2c171a";
const BRICK_SHADES = ["#6a302c", "#7c3932", "#5d2927", "#884137", "#73342e"];
fillRect(0, ROOF_Y + 4, LW, LH - (ROOF_Y + 4), BRICK_MORTAR);

const BRICK_W = 10;
const BRICK_H = 4;
for (let row = 0; ROOF_Y + 5 + row * (BRICK_H + 1) < LH; row++) {
  const by = ROOF_Y + 5 + row * (BRICK_H + 1);
  const offset = (row % 2) * 5;
  for (let bx = -offset; bx < LW; bx += BRICK_W + 1) {
    const shade = BRICK_SHADES[Math.floor(rand() * BRICK_SHADES.length)];
    fillRect(bx, by, BRICK_W, BRICK_H, shade);
    // Subtle top brick highlight
    blendPx(bx + 1, by, [235, 170, 130], 0.14);
    fillRect(bx, by + BRICK_H - 1, BRICK_W, 1, "#4a2020");
  }
}
// Subtle bottom vignette on brick wall
for (let y = LH - 8; y < LH; y++) {
  const a = ((y - (LH - 8)) / 8) * 0.42;
  for (let x = 0; x < LW; x++) {
    blendPx(x, y, [12, 10, 18], a);
  }
}

// -----------------------------------------------------------------------------
// 6. PIXEL AVATAR (ALEC) & BRINDLE CARDIGAN WELSH CORGI (hero 2x sprite scale)
// -----------------------------------------------------------------------------
const PLAYER_PALETTE = {
  o: "#121016", // outline
  h: "#3b2c26", // dark hair
  s: "#f3cdb0", // skin
  e: "#18141c", // eyes
  c: "#2d3545", // charcoal hoodie
  d: "#1f2532", // hoodie shade
  a: "#d96b43", // terracotta scarf
  p: "#3b4759", // jeans
  b: "#e8e2d5", // cream sneakers
};

// Matches src/game/sprites.ts PLAYER_FRAMES.idle0
const PLAYER_SPRITE = [
  "...hhhh...",
  "..hhhhhh..",
  "..hsssss..",
  "..hseses..",
  "..hsssss..",
  "..aaaaaa..",
  ".aacccca..",
  ".adccccd..",
  ".adccccd..",
  "..dccccd..",
  "..pp..pp..",
  "..pp..pp..",
  "..bb..bb..",
];

// Matches src/game/sprites.ts CORGI_PALETTE & CORGI_FRAMES (Brindle Cardigan Welsh Corgi!)
// Big upright rounded ears, tiger-brindle dark espresso & golden-tan stripes,
// bright white chest ruff & paws, happy pink tongue, and long fluffy white-tipped tail!
const CORGI_PALETTE = {
  k: "#28201d", // deep brindle espresso (slightly lifted so ears & stripes pop against night skyline)
  b: "#5c3d2c", // rich brindle mahogany brown
  t: "#c28044", // warm brindle tiger stripe (golden amber-tan)
  r: "#e5a66c", // inner ear / warm highlight
  w: "#faf5eb", // crisp white chest ruff, socks, blaze, tail tip
  n: "#121014", // nose & eye
  p: "#e88484", // happy pink tongue
};

const CORGI_SPRITE = [
  "..........kk..kk",
  ".........krb.krb",
  ".w.......kbtbkbt",
  ".wk......ktbbwkb",
  "..k.kbtbktbwwwnn",
  "..bktbkbtbtbwwp.",
  "..kkbtkbktbwww..",
  "..kbtbkbkbtww...",
  "...w.w...w.w....",
  "...w.w...w.w....",
];

function drawHeroSprite(grid, palette, x, y, spriteScale = 2, rimHighlight = false) {
  const outlineRgb = hexToRgb("#0d0b14");
  const rimRgb = hexToRgb("#f2ba74");
  const rows = grid.length;
  const cols = grid[0].length;

  // Pass 1: crisp 1px dark silhouette outline around the scaled sprite
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === ".") continue;
      const sx = x + c * spriteScale;
      const sy = y + r * spriteScale;
      for (let oy = -1; oy <= spriteScale; oy++) {
        for (let ox = -1; ox <= spriteScale; ox++) {
          if (
            (ox === -1 || ox === spriteScale || oy === -1 || oy === spriteScale) &&
            !((ox === -1 || ox === spriteScale) && (oy === -1 || oy === spriteScale))
          ) {
            blendPx(sx + ox, sy + oy, outlineRgb, 0.85);
          }
        }
      }
    }
  }

  // Optional subtle warm sunset rim along top/right silhouette edge for instant figure-ground pop
  if (rimHighlight) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] === ".") continue;
        const aboveEmpty = r === 0 || grid[r - 1][c] === ".";
        const rightEmpty = c === cols - 1 || grid[r][c + 1] === ".";
        const sx = x + c * spriteScale;
        const sy = y + r * spriteScale;
        if (aboveEmpty && r < rows - 2) {
          for (let ox = 0; ox < spriteScale; ox++) {
            blendPx(sx + ox, sy - 1, rimRgb, 0.28);
          }
        }
        if (rightEmpty && r < rows - 2) {
          for (let oy = 0; oy < spriteScale; oy++) {
            blendPx(sx + spriteScale, sy + oy, rimRgb, 0.22);
          }
        }
      }
    }
  }

  // Pass 2: crisp sprite pixels
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = grid[r][c];
      if (ch === ".") continue;
      const hex = palette[ch];
      if (!hex) continue;
      fillRect(x + c * spriteScale, y + r * spriteScale, spriteScale, spriteScale, hex);
    }
  }
}

// Ground contact shadow on the rooftop coping
function drawShadow(cx, y, rx) {
  for (let dx = -rx; dx <= rx; dx++) {
    const a = (1 - Math.abs(dx) / (rx + 1)) * 0.48;
    blendPx(cx + dx, y, [15, 12, 22], a);
    blendPx(cx + dx, y + 1, [15, 12, 22], a * 0.5);
  }
}

const ALEC_X = 46;
const ALEC_Y = ROOF_Y - PLAYER_SPRITE.length * 2; // stands right on ROOF_Y
const CORGI_X = 74;
const CORGI_Y = ROOF_Y - CORGI_SPRITE.length * 2;

// Soft warm twilight glow behind Alec & Corgi so their silhouette reads effortlessly
for (let dy = -16; dy <= 12; dy++) {
  for (let dx = -24; dx <= 34; dx++) {
    const d = Math.hypot(dx / 30, dy / 16);
    if (d < 1) {
      blendPx(ALEC_X + 26 + dx, ROOF_Y - 12 + dy, hexToRgb("#c87c5a"), (1 - d) * 0.14);
    }
  }
}

drawShadow(ALEC_X + 10, ROOF_Y, 10);
drawShadow(CORGI_X + 16, ROOF_Y, 14);

drawHeroSprite(PLAYER_SPRITE, PLAYER_PALETTE, ALEC_X, ALEC_Y, 2, true);
drawHeroSprite(CORGI_SPRITE, CORGI_PALETTE, CORGI_X, CORGI_Y, 2, true);

// Cute floating warm pixel fireflies around Alec, the corgi & rooftop
const FIREFLIES = [
  [36, 74],
  [71, 66],
  [114, 78],
  [184, 88],
  [202, 74],
];
for (const [fx, fy] of FIREFLIES) {
  setPx(fx, fy, hexToRgb("#fff5c2"));
  blendPx(fx - 1, fy, hexToRgb("#f0b26a"), 0.35);
  blendPx(fx + 1, fy, hexToRgb("#f0b26a"), 0.35);
  blendPx(fx, fy - 1, hexToRgb("#f0b26a"), 0.35);
  blendPx(fx, fy + 1, hexToRgb("#f0b26a"), 0.35);
}

// -----------------------------------------------------------------------------
// 7. CRISP PIXEL TYPOGRAPHY: "ALEC HOEY · alechoey.dev" + "BROOKLYN, NY"
// -----------------------------------------------------------------------------
// Custom handcrafted 5x7 uppercase + lowercase pixel bitmap font
const FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  c: ["00000", "00000", "01110", "10000", "10000", "10001", "01110"],
  d: ["00001", "00001", "01101", "10011", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  h: ["10000", "10000", "10110", "11001", "10001", "10001", "10001"],
  l: ["10", "10", "10", "10", "10", "10", "01"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  v: ["00000", "00000", "10001", "10001", "01010", "01010", "00100"],
  y: ["00000", "00000", "10001", "10001", "10001", "01111", "00001", "01110"],
  ".": ["00", "00", "00", "00", "00", "11", "11"],
  ",": ["00", "00", "00", "00", "00", "01", "10"],
  "·": ["00", "00", "11", "11", "00", "00", "00"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

// Bold 6x8 display font for the main headline ("ALEC HOEY · alechoey.dev")
function drawPixelText(text, x, y, hex, opts = {}) {
  const { scale = 1, tracking = 1, shadowHex = "#090b17", bold = false } = opts;
  const rgb = hexToRgb(hex);
  const shRgb = shadowHex ? hexToRgb(shadowHex) : null;
  let cx = x;

  for (const ch of text) {
    const glyph = FONT_5X7[ch] || FONT_5X7[" "];
    const gw = glyph[0].length;
    const gh = glyph.length;

    // Shadow pass
    if (shRgb) {
      for (let r = 0; r < gh; r++) {
        for (let c = 0; c < gw; c++) {
          if (glyph[r][c] === "1") {
            fillRect(cx + c * scale + 1, y + r * scale + 1, scale + (bold ? 1 : 0), scale, shRgb);
          }
        }
      }
    }
    // Foreground pass
    for (let r = 0; r < gh; r++) {
      for (let c = 0; c < gw; c++) {
        if (glyph[r][c] === "1") {
          fillRect(cx + c * scale, y + r * scale, scale + (bold ? 1 : 0), scale, rgb);
        }
      }
    }
    cx += (gw + (bold && ch !== " " ? 1 : 0)) * scale + tracking;
  }
  return cx - x;
}

function measurePixelText(text, opts = {}) {
  const { scale = 1, tracking = 1, bold = false } = opts;
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const glyph = FONT_5X7[ch] || FONT_5X7[" "];
    w += (glyph[0].length + (bold && ch !== " " ? 1 : 0)) * scale;
    if (i < text.length - 1) w += tracking;
  }
  return w;
}

// Soft dark sky scrim behind text lockup so every glyph pops at thumbnail sizes
for (let y = 11; y < 44; y++) {
  for (let x = 10; x < 188; x++) {
    const nx = (x - 96) / 92;
    const ny = (y - 27) / 18;
    const d = Math.hypot(nx, ny);
    if (d < 1) {
      blendPx(x, y, [10, 12, 26], (1 - d) * 0.35);
    }
  }
}

// Title lockup (upper-left, cleanly framed above skyline & left of moon)
const TITLE_X = 16;
const TITLE_Y = 17;

// Bold crisp "ALEC HOEY · alechoey.dev" with warm amber middot & soft gold URL
const wName = drawPixelText("ALEC HOEY", TITLE_X, TITLE_Y, "#faf4e8", {
  scale: 1,
  tracking: 2,
  bold: true,
  shadowHex: "#090b17",
});
const wDot = drawPixelText(" · ", TITLE_X + wName + 1, TITLE_Y, "#f0b26a", {
  scale: 1,
  tracking: 1,
  bold: false,
  shadowHex: "#090b17",
});
drawPixelText("alechoey.dev", TITLE_X + wName + wDot + 1, TITLE_Y, "#e7c999", {
  scale: 1,
  tracking: 1,
  bold: false,
  shadowHex: "#090b17",
});

// Subtle amber pixel rule below title
const totalTitleW =
  wName +
  wDot +
  1 +
  measurePixelText("alechoey.dev", { scale: 1, tracking: 1, bold: false });
fillRect(TITLE_X, TITLE_Y + 11, Math.min(totalTitleW, 148), 1, "#f0b26a");
// Fade end of rule slightly
blendPx(TITLE_X + Math.min(totalTitleW, 148), TITLE_Y + 11, hexToRgb("#f0b26a"), 0.5);

// Subtitle: "BROOKLYN, NY" in warm golden amber with crisp letterspacing
drawPixelText("BROOKLYN, NY", TITLE_X, TITLE_Y + 16, "#f0b26a", {
  scale: 1,
  tracking: 2,
  bold: false,
  shadowHex: "#090b17",
});

// Subtle crisp 1px inner border frame for polished OG card presentation
const BORDER_COL = hexToRgb("#f0b26a");
for (let x = 2; x < LW - 2; x++) {
  blendPx(x, 2, BORDER_COL, 0.18);
  blendPx(x, LH - 3, BORDER_COL, 0.18);
}
for (let y = 2; y < LH - 2; y++) {
  blendPx(2, y, BORDER_COL, 0.18);
  blendPx(LW - 3, y, BORDER_COL, 0.18);
}

// -----------------------------------------------------------------------------
// 8. PURE NODE.JS PNG ENCODER (5x NEAREST-NEIGHBOR UPSCALE -> 1200x630)
// -----------------------------------------------------------------------------
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(data) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(logicalRgb, lw, lh, scale) {
  const width = lw * scale;
  const height = lh * scale;
  const stride = width * 3 + 1; // +1 for PNG scanline filter byte (0)
  const raw = Buffer.alloc(stride * height);

  for (let ly = 0; ly < lh; ly++) {
    // Build one scaled scanline
    const line = Buffer.alloc(stride);
    line[0] = 0; // Filter type: None
    let outIdx = 1;
    for (let lx = 0; lx < lw; lx++) {
      const srcIdx = (ly * lw + lx) * 3;
      const r = logicalRgb[srcIdx];
      const g = logicalRgb[srcIdx + 1];
      const b = logicalRgb[srcIdx + 2];
      for (let s = 0; s < scale; s++) {
        line[outIdx++] = r;
        line[outIdx++] = g;
        line[outIdx++] = b;
      }
    }
    // Copy scaled scanline `scale` times vertically
    for (let sy = 0; sy < scale; sy++) {
      line.copy(raw, (ly * scale + sy) * stride);
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type: Truecolor (RGB)
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const idat = deflateSync(raw, { level: 9 });
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

const png = encodePng(buf, LW, LH, SCALE);
mkdirSync(dirname(OUT_PATH), { recursive: true });
writeFileSync(OUT_PATH, png);
console.log(`Generated ${OUT_PATH} (${W}x${H}, ${(png.length / 1024).toFixed(1)} KB)`);
