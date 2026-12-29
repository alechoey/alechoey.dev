/**
 * Rich, multi-layer pixel-art biome scenery & parallax backdrops.
 * Every shape is drawn with integer pixel coordinates and zero anti-aliasing blur.
 *
 * Biomes:
 *   1. Brooklyn (0..640):     Manhattan skyline, Williamsburg Bridge, East River shimmer,
 *                             Greenpoint brick brownstones, rooftop water towers, streetlamps.
 *   2. Career (640..1580):    Coastal clouds, Golden Gate & Bay Bridge silhouettes, layered ridges,
 *                             SF-to-NYC terraced skyline silhouettes.
 *   3. Projects (1580..2360): Cozy Pintboard brick pub facade + swaying amber string lights,
 *                             Lotbook midnight-navy horology atelier + two counter-rotating
 *                             interlocking pixel clockwork gears.
 *   4. Summit (2360..2880):   Starry midnight sky, undulating pixel aurora borealis ribbon,
 *                             layered pine tree silhouettes, timber lookout railings, telescope,
 *                             drifting golden fireflies.
 */

import { drawPixelText, measurePixelText } from "./sprites";

const GROUND_Y = 200;

/** Anchor a parallax element to a world X coordinate so it stays centered on its biome at any aspect ratio. */
function parallaxX(worldAnchor: number, camX: number, viewW: number, factor: number): number {
  const camCenter = camX + viewW * 0.5;
  return Math.round((worldAnchor - camCenter) * factor + viewW * 0.5);
}

/** Smooth 0..1 visibility weight for a world range [start, end] with soft fade margin. */
function biomeWeight(camCenter: number, start: number, end: number, fade = 180): number {
  if (camCenter <= start - fade || camCenter >= end + fade) return 0;
  if (camCenter < start) return (camCenter - (start - fade)) / fade;
  if (camCenter > end) return 1 - (camCenter - end) / fade;
  return 1;
}

/** Draw sky bands, stars, moon, aurora, clouds, and far + mid parallax scenery. */
export function drawWorldBackdrop(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
  sky: { top: string; mid: string; bot: string },
): void {
  const camCenter = camX + viewW * 0.5;

  // 1. Stepped pixel-art sky gradient bands (10 crisp bands with subtle 2px dither seam!)
  const bands = 10;
  const bandH = Math.ceil(GROUND_Y / bands);
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const col =
      t < 0.5
        ? lerpColor(sky.top, sky.mid, t * 2)
        : lerpColor(sky.mid, sky.bot, (t - 0.5) * 2);
    const y0 = i * bandH;
    ctx.fillStyle = col;
    ctx.fillRect(0, y0, viewW, bandH + 1);

    // Subtle Celeste-style 1px checkerboard pixel dither along the upper transition
    if (i > 0) {
      ctx.fillStyle = col;
      for (let dx = (i % 2) * 2; dx < viewW; dx += 4) {
        ctx.fillRect(dx, y0 - 1, 2, 1);
      }
    }
  }

  // 2. Twinkling pixel stars (stronger in Brooklyn twilight, Projects pub-night, and Summit midnight)
  const summitW = biomeWeight(camCenter, 2340, 2900, 220);
  const careerW = biomeWeight(camCenter, 680, 1520, 180);
  const starAlphaScale = Math.max(0.28, 1 - careerW * 0.65 + summitW * 0.25);
  const starCount = summitW > 0.2 ? 68 : 48;

  for (let i = 0; i < starCount; i++) {
    const sx = ((i * 97 + 19) % (viewW + 140)) - ((camX * 0.06) % (viewW + 140));
    const x = Math.round(((sx % viewW) + viewW) % viewW);
    const y = 6 + ((i * 37 + (i % 5) * 7) % 106);
    const phase = Math.sin(time * (1.8 + (i % 4) * 0.55) + i * 1.9);
    const alpha = Math.min(1, (phase > 0.45 ? 0.92 : phase > -0.2 ? 0.45 : 0.18) * starAlphaScale);
    const tint =
      i % 7 === 0
        ? `rgba(182, 232, 255, ${alpha})`
        : i % 5 === 0
          ? `rgba(255, 226, 174, ${alpha})`
          : `rgba(255, 249, 236, ${alpha})`;
    ctx.fillStyle = tint;
    ctx.fillRect(x, y, 1, 1);
    // Bright cross-twinkle on select stars
    if (i % 9 === 0 && phase > 0.72 && alpha > 0.55) {
      ctx.fillStyle = `rgba(255, 250, 240, ${alpha * 0.55})`;
      ctx.fillRect(x - 1, y, 1, 1);
      ctx.fillRect(x + 1, y, 1, 1);
      ctx.fillRect(x, y - 1, 1, 1);
      ctx.fillRect(x, y + 1, 1, 1);
    }
  }

  // 3. Summit Undulating Pixel Aurora Borealis Ribbon
  if (summitW > 0.02) {
    drawAuroraBorealis(ctx, camX, viewW, time, summitW);
  }

  // 4. Crescent pixel moon with soft pixel halo
  const moonX = Math.round(viewW * 0.8 - (camX * 0.022));
  const moonY = 24;
  if (moonX > -24 && moonX < viewW + 24) {
    // Soft outer halo
    ctx.fillStyle = "rgba(247, 234, 208, 0.08)";
    ctx.fillRect(moonX - 4, moonY - 3, 18, 16);
    ctx.fillRect(moonX - 2, moonY - 5, 14, 20);
    // Crescent body
    ctx.fillStyle = "#faf0d7";
    ctx.fillRect(moonX, moonY, 10, 10);
    ctx.fillRect(moonX + 1, moonY - 1, 8, 12);
    ctx.fillRect(moonX - 1, moonY + 1, 12, 8);
    // Bright upper crescent rim
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(moonX, moonY + 1, 2, 6);
    ctx.fillRect(moonX + 1, moonY, 3, 2);
    // Sky cutout to form crisp crescent
    ctx.fillStyle = lerpColor(sky.top, sky.mid, 0.22);
    ctx.fillRect(moonX + 3, moonY - 1, 8, 9);
    ctx.fillRect(moonX + 4, moonY + 7, 6, 2);
  }

  // 5. Floating coastal pixel clouds (prominent in Career, subtle wisps in Brooklyn)
  drawPixelClouds(ctx, camX, viewW, time, camCenter);

  // 6. Far parallax layer (0.18 - 0.25x): Bridges, Skylines, Coastal Ridges, Mountain Peaks
  drawBrooklynFar(ctx, camX, viewW, time);
  drawCareerFar(ctx, camX, viewW, time);
  drawProjectsFar(ctx, camX, viewW, time);
  drawSummitFar(ctx, camX, viewW, time);

  // 7. Mid parallax layer (0.42 - 0.55x): Brownstones, Water Towers, Tech Terraces, Pub & Gears, Pines
  drawBrooklynMid(ctx, camX, viewW, time);
  drawCareerMid(ctx, camX, viewW, time);
  drawProjectsMid(ctx, camX, viewW, time);
  drawSummitMid(ctx, camX, viewW, time);
}

/** Foreground atmospheric props rendered behind the player/platforms at 1.0x world space. */
export function drawWorldForegroundProps(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  // Biome 1 — Glowing Brooklyn cast-iron streetlamps along the sidewalk
  const lampXs = [62, 212, 342, 526, 616];
  for (const lx of lampXs) {
    const sx = Math.round(lx - camX);
    if (sx < -24 || sx > viewW + 24) continue;
    drawBrooklynStreetlamp(ctx, sx, GROUND_Y, time + lx * 0.03);
  }

  // Biome 3 — Swaying overhead amber string lights over the Pintboard Terrace
  drawPubStringLights(ctx, camX, viewW, time);

  // Biome 3 — Lotbook subtle foreground brass arch frame posts
  drawLotbookAtelierPosts(ctx, camX, viewW);

  // Biome 4 — Summit timber lookout deck railing, stargazing telescope, and sentinel pines
  drawSummitDeckProps(ctx, camX, viewW, time);

  // Biome boundary crisp wooden/iron milepost signs
  drawBiomeSignposts(ctx, camX, viewW);
}

/* ============================================================================
 * SKY EXTRAS: AURORA BOREALIS & PIXEL CLOUDS
 * ========================================================================== */

function drawAuroraBorealis(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
  weight: number,
): void {
  const step = 3;
  for (let sx = 0; sx < viewW; sx += step) {
    const wx = sx + camX * 0.12;
    const wave1 = Math.sin(wx * 0.024 + time * 0.65) * 11;
    const wave2 = Math.cos(wx * 0.048 - time * 0.42) * 5;
    const ribbonY = Math.round(42 + wave1 + wave2);
    const shimmer = 0.55 + 0.45 * Math.sin(wx * 0.06 + time * 1.4);
    const curtainH = Math.round(14 + 10 * shimmer);

    // Upper soft violet-magenta veil
    ctx.fillStyle = `rgba(155, 110, 243, ${(0.22 * shimmer * weight).toFixed(3)})`;
    ctx.fillRect(sx, ribbonY - 9, step, 10);

    // Mid emerald-cyan curtain
    ctx.fillStyle = `rgba(74, 232, 184, ${(0.34 * shimmer * weight).toFixed(3)})`;
    ctx.fillRect(sx, ribbonY, step, curtainH);

    // Bright seafoam lower rim
    ctx.fillStyle = `rgba(156, 255, 224, ${(0.48 * shimmer * weight).toFixed(3)})`;
    ctx.fillRect(sx, ribbonY + curtainH - 3, step, 3);
  }
}

function drawPixelClouds(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
  camCenter: number,
): void {
  const wCareer = biomeWeight(camCenter, 580, 1620, 220);
  const wBk = biomeWeight(camCenter, 0, 620, 160);
  const alpha = Math.max(wCareer * 0.85, wBk * 0.42);
  if (alpha < 0.04) return;

  const clouds = [
    { anchor: 220, y: 54, w: 34, speed: 2.2 },
    { anchor: 510, y: 40, w: 28, speed: 1.8 },
    { anchor: 790, y: 38, w: 42, speed: 2.5 },
    { anchor: 1020, y: 58, w: 36, speed: 1.9 },
    { anchor: 1260, y: 34, w: 46, speed: 2.3 },
    { anchor: 1490, y: 52, w: 32, speed: 2.0 },
  ];

  const topCol = wCareer > wBk ? `rgba(244, 234, 214, ${(alpha * 0.55).toFixed(2)})` : `rgba(240, 178, 152, ${(alpha * 0.45).toFixed(2)})`;
  const botCol = wCareer > wBk ? `rgba(209, 152, 108, ${(alpha * 0.45).toFixed(2)})` : `rgba(148, 92, 108, ${(alpha * 0.4).toFixed(2)})`;

  for (const c of clouds) {
    const drift = ((time * c.speed) % 120) - 60;
    const sx = parallaxX(c.anchor, camX, viewW, 0.16) + Math.round(drift);
    if (sx + c.w < -20 || sx > viewW + 20) continue;
    const y = c.y;
    const w = c.w;
    // Layered flat-bottom pixel cloud silhouette
    ctx.fillStyle = topCol;
    ctx.fillRect(sx + 6, y, w - 14, 3);
    ctx.fillRect(sx + 2, y + 3, w - 4, 4);
    ctx.fillRect(sx + Math.floor(w * 0.3), y - 3, Math.floor(w * 0.35), 3);
    ctx.fillStyle = botCol;
    ctx.fillRect(sx, y + 7, w, 3);
    ctx.fillRect(sx + 3, y + 10, w - 6, 1);
  }
}

/* ============================================================================
 * BIOME 1 — BROOKLYN (0..640)
 * ========================================================================== */

function drawBrooklynFar(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  const base = parallaxX(300, camX, viewW, 0.22);
  if (base < -320 || base > viewW + 320) return;

  // Manhattan Skyline silhouette across the East River
  const skylineLeft = base - 190;
  const buildings: Array<[number, number, number, "spire" | "step" | "needle" | "flat"]> = [
    [0, 18, 46, "flat"],
    [20, 16, 62, "step"],
    [38, 14, 52, "flat"],
    [55, 22, 84, "spire"], // One WTC silhouette
    [80, 15, 58, "flat"],
    [98, 18, 70, "step"],
    [119, 14, 48, "flat"],
    [136, 20, 76, "needle"], // Empire State silhouette
    [159, 16, 54, "flat"],
    [178, 18, 64, "step"],
    [199, 14, 44, "flat"],
    [216, 16, 58, "flat"],
    [236, 18, 50, "step"],
  ];

  const horizonY = 180;
  for (const [bx, bw, bh, top] of buildings) {
    const x = skylineLeft + bx;
    if (x + bw < -10 || x > viewW + 10) continue;
    const y = horizonY - bh;
    ctx.fillStyle = "#19162b";
    ctx.fillRect(x, y, bw, bh);
    // Subtle twilight coral rim highlight on left edge
    ctx.fillStyle = "#332645";
    ctx.fillRect(x, y, 1, bh);

    if (top === "spire") {
      ctx.fillStyle = "#19162b";
      ctx.fillRect(x + 4, y - 8, bw - 8, 8);
      ctx.fillRect(x + Math.floor(bw / 2) - 1, y - 22, 2, 14);
      // Blinking aviation beacon
      ctx.fillStyle = Math.sin(time * 3.2) > 0 ? "#ff6b6b" : "#662834";
      ctx.fillRect(x + Math.floor(bw / 2) - 1, y - 23, 2, 1);
    } else if (top === "needle") {
      ctx.fillStyle = "#19162b";
      ctx.fillRect(x + 3, y - 7, bw - 6, 7);
      ctx.fillRect(x + 6, y - 13, bw - 12, 6);
      ctx.fillRect(x + Math.floor(bw / 2), y - 21, 1, 8);
    } else if (top === "step") {
      ctx.fillStyle = "#19162b";
      ctx.fillRect(x + 3, y - 5, bw - 6, 5);
    }

    // Tiny distant amber Manhattan window dots
    ctx.fillStyle = "rgba(245, 198, 122, 0.52)";
    for (let wy = y + 5; wy < horizonY - 8; wy += 6) {
      for (let wx = x + 3; wx < x + bw - 3; wx += 4) {
        if ((bx + wx * 3 + wy * 5) % 5 === 0) {
          ctx.fillRect(wx, wy, 1, 2);
        }
      }
    }
  }

  // Williamsburg Bridge spanning right of Manhattan into Brooklyn!
  const bridgeLeft = base + 42;
  const tower1X = bridgeLeft + 30;
  const tower2X = bridgeLeft + 148;
  const deckY = 160;
  const towerTopY = 114;

  // Suspension towers (steel grey-indigo lattice)
  for (const tx of [tower1X, tower2X]) {
    if (tx < -24 || tx > viewW + 24) continue;
    ctx.fillStyle = "#1e1c30";
    ctx.fillRect(tx, towerTopY, 3, horizonY - towerTopY);
    ctx.fillRect(tx + 9, towerTopY, 3, horizonY - towerTopY);
    // Cross-braces & coral rim
    ctx.fillStyle = "#2f2a45";
    ctx.fillRect(tx + 3, towerTopY + 4, 6, 3);
    ctx.fillRect(tx + 3, towerTopY + 18, 6, 3);
    ctx.fillRect(tx + 3, towerTopY + 32, 6, 3);
    ctx.fillRect(tx + 3, deckY - 3, 6, 3);
    // Tiny top tower lights
    ctx.fillStyle = "#f2b272";
    ctx.fillRect(tx + 1, towerTopY - 1, 1, 1);
    ctx.fillRect(tx + 10, towerTopY - 1, 1, 1);
  }

  // Bridge deck truss
  ctx.fillStyle = "#1c192b";
  ctx.fillRect(bridgeLeft - 36, deckY, 240, 4);
  ctx.fillStyle = "#342d47";
  ctx.fillRect(bridgeLeft - 36, deckY, 240, 1);

  // Pixel catenary main suspension cables + vertical suspender wires
  ctx.fillStyle = "#2b2740";
  const span = tower2X - (tower1X + 11);
  for (let i = 0; i <= span; i += 2) {
    const u = i / span; // 0..1
    const sag = Math.round(4 * u * (1 - u) * (deckY - towerTopY - 6));
    const cy = towerTopY + 3 + sag;
    const px = tower1X + 11 + i;
    ctx.fillRect(px, cy, 2, 1);
    if (i % 8 === 0) {
      ctx.fillStyle = "rgba(43, 39, 64, 0.65)";
      ctx.fillRect(px, cy + 1, 1, Math.max(0, deckY - cy - 1));
      ctx.fillStyle = "#2b2740";
    }
  }
  // Outer anchor cables
  for (let i = 0; i <= 52; i += 2) {
    const u = i / 52;
    const cy = Math.round(towerTopY + 4 + u * (deckY - towerTopY - 4));
    ctx.fillRect(tower1X - i, cy, 2, 1);
    ctx.fillRect(tower2X + 11 + i, cy, 2, 1);
  }

  // Tiny moving pixel train / car lights gliding across the bridge deck
  const trainX = bridgeLeft - 30 + Math.floor((time * 18) % 220);
  ctx.fillStyle = "#ffd98c";
  ctx.fillRect(trainX, deckY - 1, 4, 1);
  ctx.fillRect(trainX + 6, deckY - 1, 4, 1);
  const carX = bridgeLeft + 185 - Math.floor((time * 13 + 70) % 210);
  ctx.fillStyle = "#ff7c7c";
  ctx.fillRect(carX, deckY - 1, 2, 1);

  // East River pixel shimmer strip (between skyline & brownstones)
  const riverStart = Math.max(0, skylineLeft - 20);
  const riverEnd = Math.min(viewW, bridgeLeft + 210);
  if (riverEnd > riverStart) {
    ctx.fillStyle = "#161b33";
    ctx.fillRect(riverStart, horizonY, riverEnd - riverStart, GROUND_Y - horizonY);
    ctx.fillStyle = "#21294a";
    ctx.fillRect(riverStart, horizonY, riverEnd - riverStart, 2);

    // Animated coral & amber water shimmer pixels
    for (let ry = horizonY + 2; ry < GROUND_Y - 2; ry += 3) {
      for (let rx = riverStart + 4; rx < riverEnd - 6; rx += 11) {
        const wave = Math.sin(time * 2.8 + rx * 0.14 + ry * 0.7);
        if (wave > 0.18) {
          const w = wave > 0.7 ? 5 : 3;
          ctx.fillStyle = ry < horizonY + 8 ? "rgba(232, 148, 114, 0.45)" : "rgba(245, 198, 120, 0.34)";
          ctx.fillRect(rx + Math.round(Math.sin(time + ry) * 1.5), ry, w, 1);
        }
      }
    }
  }
}

function drawBrooklynMid(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  // Greenpoint brick brownstones + classic NYC wooden rooftop water towers
  const buildings = [
    { anchor: 40, w: 44, h: 64, wall: "#332232", trim: "#4d3345", waterTower: false },
    { anchor: 118, w: 48, h: 76, wall: "#3c2530", trim: "#593841", waterTower: true },
    { anchor: 204, w: 42, h: 56, wall: "#2b2033", trim: "#43324d", waterTower: false },
    { anchor: 288, w: 50, h: 70, wall: "#3d2832", trim: "#5e3d46", waterTower: false },
    { anchor: 378, w: 46, h: 82, wall: "#33202d", trim: "#4f3142", waterTower: true },
    { anchor: 466, w: 48, h: 62, wall: "#3a2634", trim: "#57394c", waterTower: false },
    { anchor: 554, w: 44, h: 72, wall: "#2f2134", trim: "#4a3450", waterTower: true },
  ];

  for (let idx = 0; idx < buildings.length; idx++) {
    const b = buildings[idx]!;
    const bx = parallaxX(b.anchor, camX, viewW, 0.48) - Math.floor(b.w / 2);
    if (bx + b.w < -16 || bx > viewW + 16) continue;
    const by = GROUND_Y - b.h;

    // Main brick facade
    ctx.fillStyle = b.wall;
    ctx.fillRect(bx, by, b.w, b.h);
    // Decorative roof cornice & left rim light
    ctx.fillStyle = b.trim;
    ctx.fillRect(bx - 1, by, b.w + 2, 4);
    ctx.fillRect(bx, by + 5, b.w, 1);
    ctx.fillStyle = "rgba(240, 165, 118, 0.16)";
    ctx.fillRect(bx, by + 4, 1, b.h - 4);

    // Multi-pane glowing amber brownstone windows
    for (let wy = by + 10; wy < GROUND_Y - 12; wy += 13) {
      for (let wx = bx + 6; wx < bx + b.w - 9; wx += 11) {
        const seed = idx * 17 + wx * 3 + wy * 7;
        const lit = seed % 5 !== 0;
        // Stone lintel & sill
        ctx.fillStyle = "#1d1421";
        ctx.fillRect(wx - 1, wy - 1, 7, 1);
        ctx.fillRect(wx - 1, wy + 8, 7, 1);
        if (lit) {
          const warm = seed % 3 === 0 ? "#f5c573" : "#e59a55";
          ctx.fillStyle = warm;
          ctx.fillRect(wx, wy, 5, 8);
          // Bright top pane reflection
          ctx.fillStyle = "#fff1c7";
          ctx.fillRect(wx + 1, wy + 1, 2, 2);
          // Window sash bar
          ctx.fillStyle = "#3a252e";
          ctx.fillRect(wx, wy + 4, 5, 1);
        } else {
          ctx.fillStyle = "#1c1729";
          ctx.fillRect(wx, wy, 5, 8);
        }
      }
    }

    // Classic NYC wooden rooftop water tower
    if (b.waterTower) {
      const tx = bx + Math.floor(b.w / 2) - 7;
      // Steel trestle legs
      ctx.fillStyle = "#201724";
      ctx.fillRect(tx + 2, by - 7, 2, 7);
      ctx.fillRect(tx + 10, by - 7, 2, 7);
      ctx.fillRect(tx + 6, by - 6, 1, 6);
      ctx.fillRect(tx + 3, by - 4, 8, 1);
      // Cedar barrel body
      ctx.fillStyle = "#5c3d36";
      ctx.fillRect(tx + 1, by - 18, 12, 11);
      ctx.fillStyle = "#7a5146";
      ctx.fillRect(tx + 2, by - 18, 3, 11);
      // Iron hoops
      ctx.fillStyle = "#2b1d24";
      ctx.fillRect(tx + 1, by - 15, 12, 1);
      ctx.fillRect(tx + 1, by - 11, 12, 1);
      ctx.fillRect(tx + 1, by - 8, 12, 1);
      // Conical roof
      ctx.fillStyle = "#452e2d";
      ctx.fillRect(tx, by - 20, 14, 2);
      ctx.fillRect(tx + 2, by - 22, 10, 2);
      ctx.fillRect(tx + 5, by - 24, 4, 2);
      ctx.fillRect(tx + 6, by - 26, 2, 2);
    }

    // Subtle animated rooftop warm chimney glint on one building
    if (idx === 2) {
      const drift = Math.round(Math.sin(time * 1.6) * 1.5);
      ctx.fillStyle = "rgba(245, 224, 200, 0.25)";
      ctx.fillRect(bx + 10 + drift, by - 6, 2, 2);
      ctx.fillRect(bx + 11 - drift, by - 11, 3, 2);
    }
  }
}

function drawBrooklynStreetlamp(
  ctx: CanvasRenderingContext2D,
  sx: number,
  groundY: number,
  phase: number,
): void {
  const pulse = 0.85 + 0.15 * Math.sin(phase * 2.4);
  // Soft amber light pool
  ctx.fillStyle = `rgba(247, 194, 108, ${(0.12 * pulse).toFixed(3)})`;
  ctx.fillRect(sx - 9, groundY - 38, 19, 16);
  ctx.fillStyle = `rgba(247, 194, 108, ${(0.2 * pulse).toFixed(3)})`;
  ctx.fillRect(sx - 5, groundY - 35, 11, 10);

  // Cast iron base & slender post
  ctx.fillStyle = "#1c1c29";
  ctx.fillRect(sx - 2, groundY - 4, 5, 4);
  ctx.fillRect(sx - 1, groundY - 8, 3, 4);
  ctx.fillRect(sx, groundY - 30, 1, 22);
  ctx.fillStyle = "#36384d";
  ctx.fillRect(sx - 1, groundY - 30, 3, 2);

  // Lantern housing & warm glow
  ctx.fillStyle = "#262838";
  ctx.fillRect(sx - 3, groundY - 36, 7, 1);
  ctx.fillRect(sx - 2, groundY - 37, 5, 1);
  ctx.fillStyle = "#f7c46c";
  ctx.fillRect(sx - 2, groundY - 35, 5, 5);
  ctx.fillStyle = "#fff6d6";
  ctx.fillRect(sx - 1, groundY - 34, 3, 3);
}

/* ============================================================================
 * BIOME 2 — CAREER (640..1580)
 * ========================================================================== */

function drawCareerFar(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  const base = parallaxX(1100, camX, viewW, 0.2);
  if (base < -360 || base > viewW + 360) return;

  // Distant coastal Marin / Bay layered ridges
  const ridgeLeft = base - 260;
  ctx.fillStyle = "#132c38";
  for (let i = 0; i < 480; i += 4) {
    const x = ridgeLeft + i;
    if (x < -8 || x > viewW + 8) continue;
    const h =
      28 +
      Math.round(Math.sin(i * 0.022) * 16 + Math.cos(i * 0.049) * 10 + Math.sin(i * 0.01) * 14);
    ctx.fillRect(x, GROUND_Y - Math.max(16, h), 4, Math.max(16, h));
  }

  // Iconic Golden Gate Bridge silhouette (left side of Career biome — SF!)
  const ggLeft = base - 165;
  const ggT1 = ggLeft + 24;
  const ggT2 = ggLeft + 126;
  const ggDeck = 162;
  const ggTop = 108;

  for (const tx of [ggT1, ggT2]) {
    if (tx < -24 || tx > viewW + 24) continue;
    // Art Deco stepped vermilion-shadow tower
    ctx.fillStyle = "#5c2e31";
    ctx.fillRect(tx, ggTop, 3, GROUND_Y - ggTop);
    ctx.fillRect(tx + 8, ggTop, 3, GROUND_Y - ggTop);
    // Warm sunlit edge highlight
    ctx.fillStyle = "#8a423e";
    ctx.fillRect(tx, ggTop, 1, GROUND_Y - ggTop);
    // Stepped cross-beams
    ctx.fillStyle = "#6e3637";
    ctx.fillRect(tx + 3, ggTop + 4, 5, 3);
    ctx.fillRect(tx + 3, ggTop + 16, 5, 3);
    ctx.fillRect(tx + 3, ggTop + 30, 5, 3);
    ctx.fillRect(tx + 3, ggTop + 44, 5, 3);
    // Top aviation blink
    ctx.fillStyle = Math.sin(time * 2.5 + tx) > 0.2 ? "#ffaa7a" : "#733636";
    ctx.fillRect(tx + 1, ggTop - 1, 1, 1);
    ctx.fillRect(tx + 9, ggTop - 1, 1, 1);
  }
  // Bridge road deck
  ctx.fillStyle = "#4d272b";
  ctx.fillRect(ggLeft - 24, ggDeck, 200, 3);

  // Sweeping pixel suspension cables
  ctx.fillStyle = "#7a3b3b";
  const ggSpan = ggT2 - (ggT1 + 10);
  for (let i = 0; i <= ggSpan; i += 2) {
    const u = i / ggSpan;
    const sag = Math.round(4 * u * (1 - u) * (ggDeck - ggTop - 4));
    const cy = ggTop + 2 + sag;
    const px = ggT1 + 10 + i;
    ctx.fillRect(px, cy, 2, 1);
    if (i % 10 === 0) {
      ctx.fillStyle = "rgba(122, 59, 59, 0.55)";
      ctx.fillRect(px, cy + 1, 1, Math.max(0, ggDeck - cy - 1));
      ctx.fillStyle = "#7a3b3b";
    }
  }
  for (let i = 0; i <= 42; i += 2) {
    const u = i / 42;
    const cy = Math.round(ggTop + 3 + u * (ggDeck - ggTop - 3));
    ctx.fillRect(ggT1 - i, cy, 2, 1);
    ctx.fillRect(ggT2 + 10 + i, cy, 2, 1);
  }

  // Distant Bay Bridge / NYC transition towers on the right half
  const bayX = base + 88;
  for (const bx of [bayX, bayX + 86]) {
    if (bx < -20 || bx > viewW + 20) continue;
    ctx.fillStyle = "#1b3a4a";
    ctx.fillRect(bx, 122, 3, GROUND_Y - 122);
    ctx.fillRect(bx + 7, 122, 3, GROUND_Y - 122);
    ctx.fillRect(bx + 3, 128, 4, 2);
    ctx.fillRect(bx + 3, 142, 4, 2);
    ctx.fillRect(bx + 3, 156, 4, 2);
  }
  ctx.fillStyle = "#1b3a4a";
  ctx.fillRect(bayX - 24, 166, 145, 3);
  ctx.fillStyle = "#2b566b";
  const baySpan = 76;
  for (let i = 0; i <= baySpan; i += 2) {
    const u = i / baySpan;
    const sag = Math.round(4 * u * (1 - u) * 38);
    ctx.fillRect(bayX + 9 + i, 124 + sag, 2, 1);
  }
}

function drawCareerMid(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  // Coastal terraced ridges & sleek SF-to-NYC skyline towers
  const towers = [
    { anchor: 710, w: 38, h: 48, accent: "#72d6c9" },
    { anchor: 820, w: 46, h: 64, accent: "#72d6c9" },
    { anchor: 940, w: 42, h: 56, accent: "#6bb5f0" },
    { anchor: 1055, w: 50, h: 74, accent: "#6bb5f0" },
    { anchor: 1175, w: 44, h: 68, accent: "#c792ea" },
    { anchor: 1295, w: 52, h: 82, accent: "#c792ea" },
    { anchor: 1415, w: 48, h: 76, accent: "#f0b26a" },
    { anchor: 1525, w: 40, h: 60, accent: "#f0b26a" },
  ];

  for (let i = 0; i < towers.length; i++) {
    const t = towers[i]!;
    const x = parallaxX(t.anchor, camX, viewW, 0.45) - Math.floor(t.w / 2);
    if (x + t.w < -16 || x > viewW + 16) continue;
    const y = GROUND_Y - t.h;

    ctx.fillStyle = "#162f3d";
    ctx.fillRect(x, y, t.w, t.h);
    ctx.fillStyle = "#1f4154";
    ctx.fillRect(x + 4, y - 6, t.w - 8, 6);
    // Crisp rooftop accent light trim
    ctx.fillStyle = t.accent;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(x + 6, y - 6, t.w - 12, 1);
    ctx.globalAlpha = 1;

    // Horizontal glass-office window strips
    for (let wy = y + 6; wy < GROUND_Y - 10; wy += 8) {
      for (let wx = x + 5; wx < x + t.w - 8; wx += 9) {
        const on = (i * 11 + wx + wy) % 4 !== 0;
        if (!on) continue;
        const pulse = (i + wx + wy) % 9 === 0 && Math.sin(time * 2 + i) > 0.4;
        ctx.fillStyle = pulse ? t.accent : "rgba(130, 212, 206, 0.36)";
        ctx.fillRect(wx, wy, 5, 2);
      }
    }
  }
}

/* ============================================================================
 * BIOME 3 — PROJECTS: PINTBOARD PUB & LOTBOOK HOROLOGY ATELIER (1580..2360)
 * ========================================================================== */

function drawProjectsFar(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  _time: number,
): void {
  const base = parallaxX(1970, camX, viewW, 0.22);
  if (base < -300 || base > viewW + 300) return;

  // Warm silhouetted rooftops & pitched pub gables on left, horology domes on right
  const leftStart = base - 170;
  for (let i = 0; i < 6; i++) {
    const x = leftStart + i * 38;
    const h = 44 + (i % 3) * 10;
    ctx.fillStyle = "#23151c";
    ctx.fillRect(x, GROUND_Y - h, 34, h);
    // Pitched roof gable
    for (let r = 0; r < 8; r++) {
      ctx.fillRect(x + r * 2, GROUND_Y - h - r - 1, 34 - r * 4, 1);
    }
  }

  // Horology atelier midnight-navy silhouette domes on right
  const rightStart = base + 50;
  for (let i = 0; i < 4; i++) {
    const x = rightStart + i * 44;
    const h = 52 + (i % 2) * 14;
    ctx.fillStyle = "#14192b";
    ctx.fillRect(x, GROUND_Y - h, 38, h);
    // Rounded clocktower dome
    ctx.fillRect(x + 4, GROUND_Y - h - 5, 30, 5);
    ctx.fillRect(x + 9, GROUND_Y - h - 9, 20, 4);
    ctx.fillRect(x + 15, GROUND_Y - h - 12, 8, 3);
  }
}

function drawProjectsMid(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  // --- PINTBOARD COZY BRICK PUB FACADE (centered around world x = 1835) ---
  const pubCenter = parallaxX(1820, camX, viewW, 0.52);
  if (pubCenter > -160 && pubCenter < viewW + 160) {
    const px = pubCenter - 78;
    const pw = 156;
    const ph = 78;
    const py = GROUND_Y - ph;

    // Warm dark brick facade
    ctx.fillStyle = "#361e24";
    ctx.fillRect(px, py, pw, ph);
    // Subtle brick texture dashes
    ctx.fillStyle = "#47272e";
    for (let by = py + 6; by < GROUND_Y - 6; by += 6) {
      for (let bx = px + ((by % 12) === 0 ? 4 : 10); bx < px + pw - 8; bx += 14) {
        ctx.fillRect(bx, by, 5, 2);
      }
    }

    // Timber eaves & twin cozy pub gables
    ctx.fillStyle = "#261519";
    ctx.fillRect(px - 3, py, pw + 6, 4);
    for (const gx of [px + 20, px + 92]) {
      for (let r = 0; r < 12; r++) {
        ctx.fillStyle = "#2e191e";
        ctx.fillRect(gx + r * 2, py - r - 1, 44 - r * 4, 1);
      }
      // Gable timber trim
      ctx.fillStyle = "#6e4234";
      ctx.fillRect(gx + 18, py - 11, 8, 2);
    }

    // Brick chimney with gently rising pixel smoke puffs
    const chimX = px + 14;
    ctx.fillStyle = "#42242a";
    ctx.fillRect(chimX, py - 18, 8, 18);
    ctx.fillStyle = "#5c3338";
    ctx.fillRect(chimX - 1, py - 19, 10, 2);
    for (let s = 0; s < 3; s++) {
      const cycle = (time * 0.55 + s * 0.33) % 1;
      const sx = chimX + 3 + Math.round(Math.sin(cycle * 5 + s) * 2.5 + cycle * 6);
      const sy = py - 21 - Math.round(cycle * 22);
      ctx.fillStyle = `rgba(232, 206, 188, ${((1 - cycle) * 0.34).toFixed(2)})`;
      ctx.fillRect(sx, sy, 3, 2);
    }

    // Warm glowing mullioned pub bay windows
    const winXs = [px + 12, px + 58, px + 108];
    for (let wi = 0; wi < winXs.length; wi++) {
      const wx = winXs[wi]!;
      const wy = GROUND_Y - 46;
      const ww = 34;
      const wh = 24;
      // Soft exterior amber light glow
      ctx.fillStyle = "rgba(242, 166, 90, 0.14)";
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
      // Dark timber frame
      ctx.fillStyle = "#211216";
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      // Warm amber glass
      const flicker = 0.92 + 0.08 * Math.sin(time * 3.1 + wi * 2.1);
      ctx.fillStyle = flicker > 0.96 ? "#f7be6d" : "#e8a054";
      ctx.fillRect(wx, wy, ww, wh);
      // Upper cozy inner glow
      ctx.fillStyle = "#ffe2a6";
      ctx.fillRect(wx + 3, wy + 3, ww - 6, 7);
      // Window mullions (pub panes)
      ctx.fillStyle = "#361e24";
      ctx.fillRect(wx + 11, wy, 2, wh);
      ctx.fillRect(wx + 22, wy, 2, wh);
      ctx.fillRect(wx, wy + 11, ww, 2);
      // Sill
      ctx.fillStyle = "#5c3932";
      ctx.fillRect(wx - 3, wy + wh + 1, ww + 6, 3);
    }
  }

  // --- LOTBOOK HOROLOGY ATELIER & INTERLOCKING PIXEL CLOCKWORK GEARS (world x = 2155) ---
  const atelierCenter = parallaxX(2155, camX, viewW, 0.52);
  if (atelierCenter > -160 && atelierCenter < viewW + 160) {
    const ax = atelierCenter - 74;
    const aw = 148;
    const ah = 84;
    const ay = GROUND_Y - ah;

    // Midnight-navy horology workshop wall with brass trim
    ctx.fillStyle = "#141c2e";
    ctx.fillRect(ax, ay, aw, ah);
    ctx.fillStyle = "#1f2b45";
    ctx.fillRect(ax + 3, ay + 4, aw - 6, ah - 4);
    // Burnished brass cornice & pillars
    ctx.fillStyle = "#9c793e";
    ctx.fillRect(ax - 2, ay, aw + 4, 3);
    ctx.fillStyle = "#d9b462";
    ctx.fillRect(ax - 2, ay, aw + 4, 1);
    ctx.fillStyle = "#5c4724";
    ctx.fillRect(ax + 2, ay + 3, 3, ah - 3);
    ctx.fillRect(ax + aw - 5, ay + 3, 3, ah - 3);

    // Arched atelier windows with warm watchmaker bench glow
    for (const wx of [ax + 14, ax + 110]) {
      const wy = GROUND_Y - 48;
      ctx.fillStyle = "#0e1321";
      ctx.fillRect(wx, wy + 4, 24, 28);
      ctx.fillRect(wx + 3, wy + 1, 18, 3);
      ctx.fillRect(wx + 7, wy - 1, 10, 2);
      // Warm desk lamp light inside window
      ctx.fillStyle = "rgba(235, 196, 114, 0.42)";
      ctx.fillRect(wx + 2, wy + 10, 20, 20);
      ctx.fillStyle = "rgba(255, 232, 168, 0.65)";
      ctx.fillRect(wx + 6, wy + 16, 12, 12);
      // Brass mullion cross
      ctx.fillStyle = "#8a6b35";
      ctx.fillRect(wx + 11, wy + 2, 2, 30);
      ctx.fillRect(wx + 1, wy + 16, 22, 2);
    }

    // TWO COUNTER-ROTATING INTERLOCKING PIXEL CLOCKWORK GEARS!
    // Large primary brass gear (14 teeth, R=22, clockwise)
    const g1x = atelierCenter - 12;
    const g1y = 128;
    const g1Teeth = 14;
    const g1Angle = time * 0.42;

    // Secondary meshing copper-gold gear (10 teeth, R=16, counter-clockwise at exact ratio 14/10)
    // Center distance = 22 + 16 + 2 = 40px along slight diagonal
    const g2x = g1x + 34;
    const g2y = g1y - 18;
    const g2Teeth = 10;
    const g2Angle = -g1Angle * (g1Teeth / g2Teeth) + Math.PI / g2Teeth;

    drawPixelGear(ctx, g1x, g1y, 21, 14, g1Teeth, g1Angle, "#b89046", "#e8c474", "#4a361a", "#c94a59");
    drawPixelGear(ctx, g2x, g2y, 15, 9, g2Teeth, g2Angle, "#9c6d3b", "#d9a262", "#3b2716", "#c94a59");
  }
}

/** Crisp pixel-by-pixel clockwork gear with teeth, rim, spokes, and ruby jewel bearing. */
function drawPixelGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  teeth: number,
  angle: number,
  bodyCol: string,
  hiCol: string,
  shadeCol: string,
  jewelCol: string,
): void {
  // 1. Gear teeth around circumference
  for (let i = 0; i < teeth; i++) {
    const a = angle + (i / teeth) * Math.PI * 2;
    const tx = Math.round(cx + Math.cos(a) * (outerR + 2));
    const ty = Math.round(cy + Math.sin(a) * (outerR + 2));
    ctx.fillStyle = shadeCol;
    ctx.fillRect(tx - 2, ty - 1, 5, 4);
    ctx.fillStyle = Math.sin(a) < 0 ? hiCol : bodyCol;
    ctx.fillRect(tx - 1, ty - 2, 3, 3);
  }

  // 2. Pixel ring (outerR down to innerR)
  const rOut2 = outerR * outerR;
  const rIn2 = innerR * innerR;
  for (let dy = -outerR; dy <= outerR; dy++) {
    for (let dx = -outerR; dx <= outerR; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 <= rOut2 && d2 >= rIn2) {
        ctx.fillStyle = dy < -outerR * 0.35 ? hiCol : dy > outerR * 0.4 ? shadeCol : bodyCol;
        ctx.fillRect(cx + dx, cy + dy, 1, 1);
      }
    }
  }

  // 3. 4 rotating spokes
  for (let s = 0; s < 4; s++) {
    const a = angle + (s * Math.PI) / 2;
    for (let r = 3; r <= innerR; r++) {
      const px = Math.round(cx + Math.cos(a) * r);
      const py = Math.round(cy + Math.sin(a) * r);
      ctx.fillStyle = s % 2 === 0 ? bodyCol : shadeCol;
      ctx.fillRect(px, py, 2, 2);
    }
  }

  // 4. Center hub & ruby horology jewel bearing
  ctx.fillStyle = shadeCol;
  ctx.fillRect(cx - 4, cy - 4, 9, 9);
  ctx.fillStyle = hiCol;
  ctx.fillRect(cx - 3, cy - 3, 7, 7);
  ctx.fillStyle = jewelCol;
  ctx.fillRect(cx - 1, cy - 1, 3, 3);
  ctx.fillStyle = "#ffadb8";
  ctx.fillRect(cx - 1, cy - 1, 1, 1);
}

function drawPubStringLights(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  // Strung between three wrought-iron pub posts spanning Pintboard Terrace (1685..1960)
  const posts = [
    { x: 1682, topY: 112 },
    { x: 1835, topY: 102 },
    { x: 1966, topY: 114 },
  ];

  // Posts
  for (const p of posts) {
    const sx = Math.round(p.x - camX);
    if (sx < -20 || sx > viewW + 20) continue;
    ctx.fillStyle = "#24191d";
    ctx.fillRect(sx, p.topY, 2, GROUND_Y - p.topY);
    ctx.fillStyle = "#4d3538";
    ctx.fillRect(sx - 1, p.topY, 4, 2);
  }

  // Swaying catenary string wire + glowing warm amber bulbs
  for (let seg = 0; seg < posts.length - 1; seg++) {
    const p1 = posts[seg]!;
    const p2 = posts[seg + 1]!;
    const x1 = Math.round(p1.x - camX);
    const x2 = Math.round(p2.x - camX);
    if (x2 < -16 || x1 > viewW + 16) continue;
    const span = x2 - x1;
    const sway = Math.sin(time * 1.4 + seg * 1.3) * 2.2;

    for (let i = 0; i <= span; i += 2) {
      const u = i / span;
      const baseY = p1.topY + (p2.topY - p1.topY) * u;
      const sag = 4 * u * (1 - u) * (15 + sway);
      const wy = Math.round(baseY + sag);
      ctx.fillStyle = "#2b1d21";
      ctx.fillRect(x1 + i, wy, 2, 1);

      // Glowing amber bulb every 16px
      if (i > 6 && i < span - 6 && i % 16 === 0) {
        const twinkle = 0.78 + 0.22 * Math.sin(time * 3.5 + i * 0.4 + seg);
        ctx.fillStyle = `rgba(255, 198, 102, ${(0.22 * twinkle).toFixed(2)})`;
        ctx.fillRect(x1 + i - 2, wy, 6, 6);
        ctx.fillStyle = "#f5b04c";
        ctx.fillRect(x1 + i, wy + 1, 2, 2);
        ctx.fillStyle = "#fff5cc";
        ctx.fillRect(x1 + i, wy + 1, 1, 1);
      }
    }
  }
}

function drawLotbookAtelierPosts(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
): void {
  const postXs = [2084, 2232];
  for (const px of postXs) {
    const sx = Math.round(px - camX);
    if (sx < -16 || sx > viewW + 16) continue;
    ctx.fillStyle = "#3a2e1d";
    ctx.fillRect(sx, 140, 2, GROUND_Y - 140);
    ctx.fillStyle = "#c9a555";
    ctx.fillRect(sx, 140, 1, GROUND_Y - 140);
  }
}

/* ============================================================================
 * BIOME 4 — SUMMIT (2360..2880)
 * ========================================================================== */

function drawSummitFar(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  _time: number,
): void {
  const base = parallaxX(2620, camX, viewW, 0.22);
  if (base < -340 || base > viewW + 340) return;

  // Starlit alpine mountain peaks behind the summit
  const peaks: Array<[number, number, number]> = [
    [-190, 74, 86],
    [-110, 96, 112],
    [-20, 82, 92],
    [65, 108, 120],
    [155, 84, 96],
  ];

  for (const [offset, w, h] of peaks) {
    const peakX = base + offset;
    if (peakX + w < -20 || peakX - w > viewW + 20) continue;
    const half = Math.floor(w / 2);
    for (let row = 0; row < h; row += 2) {
      const span = Math.round((row / h) * w);
      const y = GROUND_Y - h + row;
      ctx.fillStyle = "#0e1930";
      ctx.fillRect(peakX - Math.floor(span / 2), y, span, 2);
      // Aurora-tinted snow rim on upper left slope
      if (row < 24) {
        ctx.fillStyle = "rgba(130, 232, 206, 0.28)";
        ctx.fillRect(peakX - Math.floor(span / 2), y, Math.max(2, Math.floor(span * 0.28)), 2);
      }
    }
    // Slight ridge shadow line
    ctx.fillStyle = "#0a1224";
    ctx.fillRect(peakX, GROUND_Y - h + 6, 2, Math.min(half, h - 6));
  }
}

function drawSummitMid(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  _time: number,
): void {
  // Layered pine tree silhouettes across the summit ridge
  const pines = [
    { anchor: 2370, h: 40 },
    { anchor: 2418, h: 52 },
    { anchor: 2462, h: 36 },
    { anchor: 2510, h: 58 },
    { anchor: 2560, h: 46 },
    { anchor: 2610, h: 38 },
    { anchor: 2665, h: 54 },
    { anchor: 2722, h: 62 },
    { anchor: 2778, h: 48 },
    { anchor: 2834, h: 56 },
  ];

  for (let i = 0; i < pines.length; i++) {
    const p = pines[i]!;
    const px = parallaxX(p.anchor, camX, viewW, 0.52);
    if (px < -30 || px > viewW + 30) continue;
    drawPixelPine(ctx, px, GROUND_Y, p.h, i % 2 === 0 ? "#112038" : "#152942", "#2b596e");
  }
}

function drawPixelPine(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  height: number,
  bodyCol: string,
  rimCol: string,
): void {
  // Trunk
  ctx.fillStyle = "#1a1726";
  ctx.fillRect(cx - 2, baseY - 8, 4, 8);
  // Tiered pixel evergreen boughs
  const tiers = Math.max(4, Math.floor(height / 8));
  for (let t = 0; t < tiers; t++) {
    const u = t / tiers;
    const w = 4 + Math.round(u * 22);
    const ty = baseY - height + Math.round(u * (height - 10));
    const th = 7;
    ctx.fillStyle = bodyCol;
    ctx.fillRect(cx - Math.floor(w / 2), ty, w, th);
    // Subtle aurora rim highlight on top-left needles
    ctx.fillStyle = rimCol;
    ctx.fillRect(cx - Math.floor(w / 2), ty, Math.max(2, Math.floor(w * 0.35)), 1);
  }
  // Tip
  ctx.fillStyle = rimCol;
  ctx.fillRect(cx - 1, baseY - height - 2, 2, 2);
}

function drawSummitDeckProps(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  // Timber lookout deck support stilts & railing at x=2545..2721, y=156
  const deckLeft = Math.round(2545 - camX);
  const deckW = 176;
  const deckY = 156;

  if (deckLeft + deckW >= -20 && deckLeft <= viewW + 20) {
    // Support timber stilts down to ground
    ctx.fillStyle = "#332219";
    for (const off of [8, 56, 118, 164]) {
      ctx.fillRect(deckLeft + off, deckY + 12, 4, GROUND_Y - (deckY + 12));
      ctx.fillStyle = "#4d3324";
      ctx.fillRect(deckLeft + off, deckY + 12, 1, GROUND_Y - (deckY + 12));
      ctx.fillStyle = "#332219";
    }
    // Cross-brace timber beams
    ctx.fillStyle = "#3d291e";
    ctx.fillRect(deckLeft + 10, deckY + 24, 156, 2);

    // Back lookout wooden railing behind Alec & campfire
    ctx.fillStyle = "#5c3d29";
    ctx.fillRect(deckLeft + 4, deckY - 11, deckW - 8, 2);
    ctx.fillStyle = "#7a5338";
    ctx.fillRect(deckLeft + 4, deckY - 11, deckW - 8, 1);
    for (let rx = deckLeft + 6; rx <= deckLeft + deckW - 8; rx += 16) {
      ctx.fillStyle = "#4a3121";
      ctx.fillRect(rx, deckY - 12, 2, 12);
    }

    // Brass stargazing telescope on the right end of the lookout deck!
    const tx = Math.round(2686 - camX);
    const ty = deckY;
    // Wooden tripod legs
    ctx.fillStyle = "#4d3221";
    ctx.fillRect(tx - 5, ty - 6, 2, 6);
    ctx.fillRect(tx - 3, ty - 11, 2, 6);
    ctx.fillRect(tx + 3, ty - 6, 2, 6);
    ctx.fillRect(tx + 1, ty - 11, 2, 6);
    ctx.fillRect(tx - 1, ty - 13, 2, 13);
    // Brass angled optical tube pointing up-right at the aurora & stars
    ctx.fillStyle = "#c99e4b";
    ctx.fillRect(tx - 4, ty - 14, 5, 3);
    ctx.fillRect(tx, ty - 16, 6, 3);
    ctx.fillRect(tx + 5, ty - 18, 6, 4);
    // Gleaming brass top highlight & glass objective lens
    ctx.fillStyle = "#fae094";
    ctx.fillRect(tx - 3, ty - 14, 4, 1);
    ctx.fillRect(tx + 1, ty - 16, 5, 1);
    ctx.fillRect(tx + 6, ty - 18, 4, 1);
    ctx.fillStyle = "#8ce8dc";
    ctx.fillRect(tx + 11, ty - 18, 1, 3);
  }

  // Sentinel foreground pine silhouettes flanking the lookout
  for (const px of [2392, 2758, 2816]) {
    const sx = Math.round(px - camX);
    if (sx < -26 || sx > viewW + 26) continue;
    drawPixelPine(ctx, sx, GROUND_Y, px === 2758 ? 52 : 42, "#0d1a2e", "#22465c");
  }

  // Drifting golden fireflies gently bobbing around the summit pines & deck!
  const fireflyAnchors = [
    [2435, 178],
    [2486, 158],
    [2532, 174],
    [2575, 138],
    [2615, 128],
    [2665, 134],
    [2712, 146],
    [2752, 164],
    [2796, 152],
  ];
  for (let i = 0; i < fireflyAnchors.length; i++) {
    const [fx, fy] = fireflyAnchors[i]!;
    const sx = Math.round(fx - camX + Math.sin(time * 1.1 + i * 2.1) * 9);
    const sy = Math.round(fy + Math.cos(time * 1.5 + i * 1.7) * 6);
    if (sx < -8 || sx > viewW + 8) continue;
    const glow = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2.8 + i * 1.9));
    ctx.fillStyle = `rgba(255, 224, 112, ${(glow * 0.25).toFixed(2)})`;
    ctx.fillRect(sx - 1, sy - 1, 3, 3);
    ctx.fillStyle = `rgba(255, 244, 176, ${glow.toFixed(2)})`;
    ctx.fillRect(sx, sy, 1, 1);
  }
}

/* ============================================================================
 * BIOME BOUNDARY MILEPOST SIGNS
 * ========================================================================== */

function drawBiomeSignposts(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
): void {
  const signs: Array<{ x: number; label: string; accent: string }> = [
    { x: 46, label: "BROOKLYN", accent: "#f0b26a" },
    { x: 650, label: "CAREER", accent: "#72d6c9" },
    { x: 1592, label: "PROJECTS", accent: "#f2a65a" },
    { x: 2374, label: "SUMMIT", accent: "#f7d070" },
  ];

  for (const s of signs) {
    const sx = Math.round(s.x - camX);
    if (sx < -50 || sx > viewW + 50) continue;
    const tw = measurePixelText(s.label);
    const bw = tw + 8;
    const bx = sx - Math.floor(bw / 2);
    const by = GROUND_Y - 22;

    // Post
    ctx.fillStyle = "#2b1d17";
    ctx.fillRect(sx - 1, GROUND_Y - 13, 3, 13);
    ctx.fillStyle = "#5c3f2e";
    ctx.fillRect(sx, GROUND_Y - 13, 1, 13);

    // Crisp dark wooden signboard with biome accent bar
    ctx.fillStyle = "#16131c";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 11);
    ctx.fillStyle = "#2a2333";
    ctx.fillRect(bx, by, bw, 9);
    ctx.fillStyle = s.accent;
    ctx.fillRect(bx, by, bw, 1);

    drawPixelText(ctx, s.label, bx + 4, by + 2, "#f7f0e2");
  }
}

/* ============================================================================
 * COLOR UTILITIES
 * ========================================================================== */

function parseRgb(c: string): [number, number, number] {
  if (c.startsWith("#")) {
    return [
      parseInt(c.slice(1, 3), 16),
      parseInt(c.slice(3, 5), 16),
      parseInt(c.slice(5, 7), 16),
    ];
  }
  const m = c.match(/\d+/g);
  return [Number(m?.[0] ?? 0), Number(m?.[1] ?? 0), Number(m?.[2] ?? 0)];
}

function lerpColor(a: string, b: string, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const [ar, ag, ab] = parseRgb(a);
  const [br, bg, bb] = parseRgb(b);
  const r = Math.round(ar + (br - ar) * k);
  const g = Math.round(ag + (bg - ag) * k);
  const bl = Math.round(ab + (bb - ab) * k);
  return `rgb(${r},${g},${bl})`;
}
