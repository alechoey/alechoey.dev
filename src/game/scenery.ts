/**
 * Rich, multi-layer pixel-art biome scenery, parallax backdrops, cave ceiling,
 * and dynamic Celeste/Spelunky-style cavern lighting.
 * Every shape is drawn with integer pixel coordinates and zero anti-aliasing blur.
 *
 * World: WORLD_WIDTH = 3020, VIEW_H = 240, GROUND_Y = 200.
 * Biomes:
 *   1. Brooklyn Rooftops (0..640):     Twilight indigo-to-coral sky, stars + crescent moon,
 *                                      Manhattan skyline, Williamsburg Bridge + moving lights,
 *                                      East River shimmer, brick brownstones, wooden water towers,
 *                                      cast-iron streetlamps.
 *   2. Redwood Forest (640..1580):     Sunlit Pacific Northwest golden-hour sky (stars hidden),
 *                                      diagonal golden sunbeams/god-rays, misty mountain ridges,
 *                                      massive fluted redwood trunks (18-26px) + emerald/sage
 *                                      canopy arches, woodland creek, lush ferns, hanging vines,
 *                                      woodland fireflies/pollen.
 *   3. Crystal Caverns (1580..2420):   Subterranean underground cave (zero sky/clouds/moon),
 *                                      jagged rocky ceiling with hanging stalactites & crystals,
 *                                      bioluminescent cyan/violet/amber crystal clusters,
 *                                      Pintboard cellar grotto w/ oak barrels (x ~ 1850),
 *                                      Lotbook watchmaker vault w/ brass gears (x ~ 2210),
 *                                      animated dripping stalactite droplets & ripples,
 *                                      dynamic offscreen stepped pixel radial lighting.
 *   4. Aurora Summit (2420..3020):     Deep starry alpine midnight sky, vivid multi-band
 *                                      undulating emerald/teal/violet aurora borealis, crisp moon,
 *                                      snow-capped jagged alpine peaks, frost-dusted snow-laden
 *                                      pines, gentle continuous falling snowflakes, timber lookout
 *                                      deck railings, brass stargazing telescope (x=2835, y=146).
 */

import { drawPixelText, measurePixelText } from "./sprites";

const VIEW_H = 240;
const GROUND_Y = 200;

// Exact biome X boundaries (matched with world.ts / site.ts)
const REDWOOD_START = 640;
const CAVERN_START = 1580;
const CAVERN_END = 2420;
const SUMMIT_END = 3020;

// Cached tiny offscreen canvas for dynamic cavern lighting (viewW x 240)
let lightCanvas: HTMLCanvasElement | null = null;
let lightCtx: CanvasRenderingContext2D | null = null;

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

/** Cubic smoothstep helper clamped to [0, 1]. */
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Deterministic integer hash -> [0, 1). */
function hash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Draw sky bands, stars, aurora, moons, clouds, golden sunbeams, far + mid parallax scenery,
 * and the enclosed subterranean cavern walls/crystals/grotto/vault.
 */
export function drawWorldBackdrop(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
  sky: { top: string; mid: string; bot: string },
): void {
  const camCenter = camX + viewW * 0.5;
  const caveScreenLeft = Math.round(CAVERN_START - camX);
  const caveScreenRight = Math.round(CAVERN_END - camX);
  const fullyInCave = caveScreenLeft <= -24 && caveScreenRight >= viewW + 24;

  // Compute biome visibility weights
  const brooklynW = biomeWeight(camCenter, 0, REDWOOD_START, 160);
  const redwoodW = biomeWeight(camCenter, REDWOOD_START + 20, CAVERN_START - 20, 150);
  const cavernW = biomeWeight(camCenter, CAVERN_START, CAVERN_END, 120);
  const summitW = biomeWeight(camCenter, CAVERN_END + 20, SUMMIT_END + 100, 180);

  // Only draw outdoor sky / celestial / outdoor parallax when any part of viewport is outside the cavern
  if (!fullyInCave) {
    // 1. Stepped pixel-art sky gradient bands (10 crisp bands with subtle 2px dither seam)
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

      // Subtle Celeste-style 1px checkerboard pixel dither along upper seam
      if (i > 0) {
        ctx.fillStyle = col;
        for (let dx = (i % 2) * 2; dx < viewW; dx += 4) {
          ctx.fillRect(dx, y0 - 1, 2, 1);
        }
      }
    }

    // 2. Twinkling pixel stars — visible in twilight Brooklyn & alpine Aurora Summit,
    //    cleanly faded out inside sunlit Redwood Forest (640..1580) and Crystal Caverns (1580..2420).
    const hideStarsInForest = smoothstep(560, 740, camCenter) * (1 - smoothstep(1480, 1660, camCenter));
    const hideStarsInCave = smoothstep(1500, 1640, camCenter) * (1 - smoothstep(2360, 2480, camCenter));
    const starAlphaScale = Math.max(
      0,
      (1 - Math.max(hideStarsInForest, hideStarsInCave)) * (0.85 + summitW * 0.35),
    );

    if (starAlphaScale > 0.02) {
      const starCount = summitW > 0.15 ? 78 : 50;
      for (let i = 0; i < starCount; i++) {
        const sx = ((i * 97 + 19) % (viewW + 140)) - ((camX * 0.055) % (viewW + 140));
        const x = Math.round(((sx % viewW) + viewW) % viewW);
        const y = 5 + ((i * 37 + (i % 5) * 7) % 108);
        const phase = Math.sin(time * (1.7 + (i % 4) * 0.55) + i * 1.9);
        const baseA = phase > 0.42 ? 0.95 : phase > -0.2 ? 0.5 : 0.2;
        const alpha = Math.min(1, baseA * starAlphaScale);
        if (alpha < 0.03) continue;
        const tint =
          i % 7 === 0
            ? `rgba(176, 232, 255, ${alpha.toFixed(2)})`
            : i % 5 === 0
              ? `rgba(255, 228, 178, ${alpha.toFixed(2)})`
              : `rgba(255, 250, 240, ${alpha.toFixed(2)})`;
        ctx.fillStyle = tint;
        ctx.fillRect(x, y, 1, 1);

        // Bright cross-twinkle on select stars (especially luminous at Aurora Summit)
        const twinkleMod = summitW > 0.3 ? 6 : 9;
        if (i % twinkleMod === 0 && phase > 0.66 && alpha > 0.5) {
          ctx.fillStyle = `rgba(255, 252, 244, ${(alpha * 0.55).toFixed(2)})`;
          ctx.fillRect(x - 1, y, 1, 1);
          ctx.fillRect(x + 1, y, 1, 1);
          ctx.fillRect(x, y - 1, 1, 1);
          ctx.fillRect(x, y + 1, 1, 1);
        }
      }
    }

    // 3. Summit Vivid Multi-Band Undulating Pixel Aurora Borealis
    if (summitW > 0.02) {
      drawAuroraBorealis(ctx, camX, viewW, time, summitW);
    }

    // 4. Crescent pixel moons (Brooklyn twilight moon + crisp alpine Summit moon; hidden in sunlit Redwoods & Caverns)
    if (brooklynW > 0.05 && hideStarsInForest < 0.95) {
      const bkMoonX = parallaxX(380, camX, viewW, 0.14) + Math.round(viewW * 0.22);
      const bkMoonAlpha = brooklynW * (1 - hideStarsInForest);
      drawCrescentMoon(ctx, bkMoonX, 24, viewW, sky, bkMoonAlpha, "#faf0d7", "rgba(247, 234, 208, 0.09)");
    }
    if (summitW > 0.05) {
      const smMoonX = parallaxX(2820, camX, viewW, 0.12) + Math.round(viewW * 0.14);
      drawCrescentMoon(ctx, smMoonX, 20, viewW, sky, summitW, "#f2f8ff", "rgba(182, 232, 255, 0.11)");
    }

    // 5. Warm golden-hour sun glow high above the Redwood Forest canopy
    if (redwoodW > 0.02) {
      drawRedwoodSunGlow(ctx, camX, viewW, time, redwoodW);
    }

    // 6. Floating pixel clouds (twilight rose in Brooklyn, golden-hour wisps in Redwoods; never in Caverns)
    drawPixelClouds(ctx, camX, viewW, time, brooklynW, redwoodW);

    // 7. Outdoor Far Parallax
    if (brooklynW > 0.01) drawBrooklynFar(ctx, camX, viewW, time);
    if (redwoodW > 0.01) drawRedwoodFar(ctx, camX, viewW, time);
    if (summitW > 0.01) drawSummitFar(ctx, camX, viewW, time);

    // 8. Redwood diagonal golden sunbeams / god-rays behind hero trunks
    if (redwoodW > 0.02) {
      drawRedwoodSunbeams(ctx, camX, viewW, time, redwoodW, 0.14);
    }

    // 9. Outdoor Mid Parallax
    if (brooklynW > 0.01) drawBrooklynMid(ctx, camX, viewW, time);
    if (redwoodW > 0.01) drawRedwoodMid(ctx, camX, viewW, time);
    if (summitW > 0.01) drawSummitMid(ctx, camX, viewW, time);

    // 10. Subtle foreground-dappled sunbeams slanting across the redwood trunks
    if (redwoodW > 0.02) {
      drawRedwoodSunbeams(ctx, camX, viewW, time, redwoodW, 0.07);
    }
  }

  // 11. Biome 3 — Crystal Caverns complete subterranean enclosure (1580..2420)
  // Drawn after outdoor layers and clipped tightly to the cavern interior so ZERO sky/clouds/moon leak inside!
  if (cavernW > 0.01 || (caveScreenRight > -40 && caveScreenLeft < viewW + 40)) {
    drawCrystalCavernBackdrop(ctx, camX, viewW, time);
  }
}

/**
 * Solid dark rocky cave ceiling with jagged hanging pixel stalactites and embedded glowing crystals.
 * Smoothly slopes down entering x=1580 and opens back up exiting x=2420 into the Aurora Summit.
 * Kept strictly in y = 0..38 so gameplay platforms remain completely unobstructed.
 */
export function drawCaveCeiling(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  const startX = CAVERN_START - 20;
  const endX = CAVERN_END + 20;
  const leftScreen = Math.floor(startX - camX);
  const rightScreen = Math.ceil(endX - camX);
  if (rightScreen < 0 || leftScreen > viewW) return;

  const x0 = Math.max(0, leftScreen);
  const x1 = Math.min(viewW, rightScreen);
  const step = 2;

  for (let sx = x0 - (x0 % step); sx < x1; sx += step) {
    const wx = sx + camX;
    if (wx < startX || wx > endX) continue;

    // Smooth entry/exit arch taper
    const enterT = smoothstep(startX, CAVERN_START + 38, wx);
    const exitT = 1 - smoothstep(CAVERN_END - 38, endX, wx);
    const env = enterT * exitT;
    if (env <= 0.02) continue;

    // Base rocky ceiling depth (10..18px) + deterministic jagged hanging stalactite spikes (up to 38px max!)
    const baseDepth =
      10 +
      Math.sin(wx * 0.045) * 3.5 +
      Math.cos(wx * 0.11) * 2.5;

    // Triangular jagged stalactite peaks spaced every ~22..34px
    const cell = Math.floor(wx / 26);
    const cellCenter = cell * 26 + 8 + Math.floor(hash01(cell * 13.7) * 12);
    const dist = Math.abs(wx - cellCenter);
    const spikeH = 9 + Math.floor(hash01(cell * 29.3 + 4) * 14);
    const spikeW = 5 + Math.floor(hash01(cell * 7.1 + 9) * 5);
    const stalactite = dist < spikeW ? (1 - dist / spikeW) * spikeH : 0;

    // Secondary micro-teeth for rugged pixel cave roof silhouette
    const microTooth = ((Math.floor(wx / 4) * 17) % 5 === 0) ? 3 : 0;

    const totalH = Math.min(38, Math.round((baseDepth + stalactite + microTooth) * env));
    if (totalH <= 0) continue;

    // Deep pitch-rock core
    ctx.fillStyle = "#080912";
    ctx.fillRect(sx, 0, step, Math.max(1, totalH - 5));

    // Mid dark cavern slate rock strata
    ctx.fillStyle = "#15172b";
    ctx.fillRect(sx, Math.max(0, totalH - 6), step, Math.min(4, totalH));

    // Chiseled underside rock rim & faint cave mineral sheen
    const isFaceted = (Math.floor(wx / 4) + cell) % 3 === 0;
    ctx.fillStyle = isFaceted ? "#2d3254" : "#21243d";
    ctx.fillRect(sx, Math.max(0, totalH - 2), step, 2);

    // Subtle cool cyan/violet rim highlight on stalactite tips inside the cave
    if (stalactite > 8 && dist <= 2 && env > 0.7) {
      ctx.fillStyle = cell % 3 === 0 ? "#4a8fa8" : cell % 3 === 1 ? "#6e529c" : "#8f6a3c";
      ctx.fillRect(sx, Math.max(0, totalH - 2), 1, 2);
    }
  }

  // Embedded glowing ceiling crystal clusters nestled into the cavern roof
  const ceilingCrystals: Array<{ x: number; y: number; color: "cyan" | "violet" | "amber"; size: number }> = [
    { x: 1664, y: 15, color: "cyan", size: 2 },
    { x: 1742, y: 14, color: "violet", size: 2 },
    { x: 1836, y: 13, color: "amber", size: 2 },
    { x: 1922, y: 15, color: "cyan", size: 3 },
    { x: 2018, y: 14, color: "violet", size: 2 },
    { x: 2106, y: 15, color: "cyan", size: 2 },
    { x: 2198, y: 13, color: "amber", size: 2 },
    { x: 2286, y: 15, color: "violet", size: 3 },
    { x: 2354, y: 14, color: "cyan", size: 2 },
  ];

  for (let i = 0; i < ceilingCrystals.length; i++) {
    const c = ceilingCrystals[i]!;
    const sx = Math.round(c.x - camX);
    if (sx < -16 || sx > viewW + 16) continue;
    drawHangingCrystalCluster(ctx, sx, c.y, c.color, c.size, time + i * 1.1);
  }
}

/**
 * Foreground atmospheric props rendered in 1.0x world space behind player/platforms:
 * - Brooklyn cast-iron streetlamps
 * - Redwood hanging mossy vines, forest floor ferns, mossy logs, floating fireflies/pollen
 * - Crystal Cavern ceiling stalactites, animated dripping water droplets + ripples, cavern sconces
 * - Aurora Summit lookout deck railings, brass stargazing telescope (x=2835, y=146),
 *   frost-dusted pines, gentle continuous falling snowflakes
 * - Rustic biome milepost signs (BROOKLYN, REDWOODS, CAVERNS, SUMMIT)
 */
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

  // Biome 2 — Redwood Forest hanging mossy vines, floor ferns, & drifting golden fireflies/pollen
  drawRedwoodForeground(ctx, camX, viewW, time);

  // Biome 3 — Crystal Caverns ceiling stalactites, dripping water droplets + ripples, cellar sconces
  drawCaveCeiling(ctx, camX, viewW, time);
  drawCavernForeground(ctx, camX, viewW, time);

  // Biome 4 — Summit lookout deck railings, telescope (x=2835, y=146), snowy pines & falling snow
  drawSummitDeckProps(ctx, camX, viewW, time);
  drawSummitSnowfall(ctx, camX, viewW, time);

  // Biome boundary crisp wooden/stone milepost signs
  drawBiomeSignposts(ctx, camX, viewW);
}

/**
 * Dynamic atmospheric cavern lighting overlay (Celeste / Spelunky style).
 * Smoothly ramps cave darkness from 0 outside (x < 1540 or x > 2460) up to 0.58 inside (1640..2360).
 * Uses a cached tiny offscreen canvas (viewW x 240) filled with deep indigo-black,
 * punches soft stepped pixel-art radial light pools (`destination-out`) around each light source,
 * and adds a subtle warm/cyan glow tint so crystals, lanterns, and platforms pop magically.
 */
export function drawCavernLighting(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  lights: Array<{ x: number; y: number; r: number; color?: string }>,
): void {
  const camCenter = camX + viewW * 0.5;
  const enter = smoothstep(1540, 1640, camCenter);
  const exit = 1 - smoothstep(2360, 2460, camCenter);
  const caveIntensity = enter * exit;
  const caveAlpha = caveIntensity * 0.58;

  if (caveAlpha <= 0.005) return;
  if (typeof document === "undefined") return;

  // Initialize or resize cached offscreen light-mask canvas
  if (!lightCanvas) {
    lightCanvas = document.createElement("canvas");
    lightCtx = lightCanvas.getContext("2d");
  }
  if (!lightCanvas || !lightCtx) return;

  const w = Math.max(1, Math.round(viewW));
  if (lightCanvas.width !== w || lightCanvas.height !== VIEW_H) {
    lightCanvas.width = w;
    lightCanvas.height = VIEW_H;
  }

  const lctx = lightCtx;
  lctx.imageSmoothingEnabled = false;
  lctx.globalCompositeOperation = "source-over";
  lctx.clearRect(0, 0, w, VIEW_H);

  // Fill subterranean darkness across the cavern interior, feathering cleanly at cave entrance/exit mouths
  const caveLeftPx = Math.round(CAVERN_START - camX);
  const caveRightPx = Math.round(CAVERN_END - camX);
  const feather = 28;
  const solidLeft = Math.max(0, caveLeftPx + feather);
  const solidRight = Math.min(w, caveRightPx - feather);

  if (solidRight > solidLeft) {
    lctx.fillStyle = `rgba(6, 7, 16, ${caveAlpha.toFixed(3)})`;
    lctx.fillRect(solidLeft, 0, solidRight - solidLeft, VIEW_H);
  }

  // Stepped 2px pixel feather at cave entrance mouth (if on screen)
  if (caveLeftPx + feather > 0 && caveLeftPx - 16 < w) {
    const fStart = Math.max(0, caveLeftPx - 16);
    const fEnd = Math.min(w, caveLeftPx + feather);
    for (let sx = fStart; sx < fEnd; sx += 2) {
      const t = smoothstep(caveLeftPx - 16, caveLeftPx + feather, sx);
      const a = caveAlpha * t;
      if (a > 0.005) {
        lctx.fillStyle = `rgba(6, 7, 16, ${a.toFixed(3)})`;
        lctx.fillRect(sx, 0, 2, VIEW_H);
      }
    }
  }

  // Stepped 2px pixel feather at cave exit mouth (if on screen)
  if (caveRightPx + 16 > 0 && caveRightPx - feather < w) {
    const fStart = Math.max(0, caveRightPx - feather);
    const fEnd = Math.min(w, caveRightPx + 16);
    for (let sx = fStart; sx < fEnd; sx += 2) {
      const t = 1 - smoothstep(caveRightPx - feather, caveRightPx + 16, sx);
      const a = caveAlpha * t;
      if (a > 0.005) {
        lctx.fillStyle = `rgba(6, 7, 16, ${a.toFixed(3)})`;
        lctx.fillRect(sx, 0, 2, VIEW_H);
      }
    }
  }

  // Built-in ambient subterranean light sources (Pintboard cellar sconces, Lotbook vault glow, crystal pockets)
  const ambientCavernLights: Array<{ x: number; y: number; r: number; color: string }> = [
    { x: 1664, y: 24, r: 28, color: "#6be8f0" },
    { x: 1796, y: 158, r: 34, color: "#f5a642" },
    { x: 1850, y: 146, r: 46, color: "#ffbd5c" },
    { x: 1906, y: 158, r: 34, color: "#f5a642" },
    { x: 2018, y: 28, r: 30, color: "#b88cff" },
    { x: 2158, y: 156, r: 34, color: "#f2c972" },
    { x: 2210, y: 136, r: 50, color: "#ffd984" },
    { x: 2262, y: 156, r: 34, color: "#f2c972" },
    { x: 2354, y: 26, r: 28, color: "#6be8f0" },
  ];

  // Punch soft stepped pixel-art radial light pools using destination-out
  lctx.globalCompositeOperation = "destination-out";

  const punchSteppedLight = (lx: number, ly: number, r: number, strength: number) => {
    if (lx + r < -4 || lx - r > w + 4 || ly + r < -4 || ly - r > VIEW_H + 4) return;
    // 4 crisp stepped concentric pixel circles -> soft pixelated falloff!
    lctx.fillStyle = `rgba(0, 0, 0, ${(0.28 * strength).toFixed(3)})`;
    fillPixelCircle(lctx, lx, ly, Math.round(r), 2);
    lctx.fillStyle = `rgba(0, 0, 0, ${(0.40 * strength).toFixed(3)})`;
    fillPixelCircle(lctx, lx, ly, Math.round(r * 0.75), 2);
    lctx.fillStyle = `rgba(0, 0, 0, ${(0.58 * strength).toFixed(3)})`;
    fillPixelCircle(lctx, lx, ly, Math.round(r * 0.50), 1);
    lctx.fillStyle = `rgba(0, 0, 0, ${(0.92 * strength).toFixed(3)})`;
    fillPixelCircle(lctx, lx, ly, Math.round(r * 0.28), 1);
  };

  for (const al of ambientCavernLights) {
    punchSteppedLight(Math.round(al.x - camX), Math.round(al.y), al.r, 0.72);
  }

  for (const lt of lights) {
    const r = Math.max(8, lt.r);
    punchSteppedLight(Math.round(lt.x - camX), Math.round(lt.y), r, 1.0);
  }

  lctx.globalCompositeOperation = "source-over";

  // Composite darkness mask onto main scene
  ctx.save();
  ctx.drawImage(lightCanvas, 0, 0);

  // Subtle warm / cyan / violet atmospheric bloom tint around each light source
  ctx.globalCompositeOperation = "lighter";
  for (const lt of lights) {
    const lx = Math.round(lt.x - camX);
    const ly = Math.round(lt.y);
    const r = Math.max(8, lt.r);
    if (lx + r < -4 || lx - r > w + 4 || ly + r < -4 || ly - r > VIEW_H + 4) continue;
    const [cr, cg, cb] = parseRgb(lt.color ?? "#ffcf7d");
    ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(0.065 * caveIntensity).toFixed(3)})`;
    fillPixelCircle(ctx, lx, ly, Math.round(r * 0.68), 2);
    ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(0.095 * caveIntensity).toFixed(3)})`;
    fillPixelCircle(ctx, lx, ly, Math.round(r * 0.34), 1);
  }
  ctx.restore();
}

/** Fast integer pixel-art filled circle (crisp scanlines, optional 2px vertical step for retro falloff). */
function fillPixelCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  yStep = 1,
): void {
  if (radius <= 0) return;
  const r2 = radius * radius;
  const step = radius <= 12 ? 1 : yStep;
  for (let dy = -radius; dy <= radius; dy += step) {
    const sampleY = dy + (step > 1 ? 0.5 : 0);
    const rem = r2 - sampleY * sampleY;
    if (rem <= 0) continue;
    const hw = Math.round(Math.sqrt(rem));
    if (hw <= 0) continue;
    ctx.fillRect(cx - hw, cy + dy, hw * 2, step);
  }
}

/* ============================================================================
 * SKY EXTRAS: AURORA BOREALIS, MOONS, REDWOOD SUN GLOW & PIXEL CLOUDS
 * ========================================================================== */

function drawCrescentMoon(
  ctx: CanvasRenderingContext2D,
  moonX: number,
  moonY: number,
  viewW: number,
  sky: { top: string; mid: string; bot: string },
  alpha: number,
  bodyCol: string,
  haloCol: string,
): void {
  if (alpha < 0.04 || moonX < -24 || moonX > viewW + 24) return;
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  // Soft outer pixel halo
  ctx.fillStyle = haloCol;
  ctx.fillRect(moonX - 4, moonY - 3, 18, 16);
  ctx.fillRect(moonX - 2, moonY - 5, 14, 20);
  // Crescent body
  ctx.fillStyle = bodyCol;
  ctx.fillRect(moonX, moonY, 10, 10);
  ctx.fillRect(moonX + 1, moonY - 1, 8, 12);
  ctx.fillRect(moonX - 1, moonY + 1, 12, 8);
  // Bright upper-left rim
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(moonX, moonY + 1, 2, 6);
  ctx.fillRect(moonX + 1, moonY, 3, 2);
  // Sky cutout to form crisp crescent
  ctx.fillStyle = lerpColor(sky.top, sky.mid, 0.2);
  ctx.fillRect(moonX + 3, moonY - 1, 8, 9);
  ctx.fillRect(moonX + 4, moonY + 7, 6, 2);
  ctx.restore();
}

function drawAuroraBorealis(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
  weight: number,
): void {
  const step = 3;
  // Secondary high violet-teal ribbon (slower drift, higher altitude)
  for (let sx = 0; sx < viewW; sx += step) {
    const wx = sx + camX * 0.08;
    const waveA = Math.sin(wx * 0.018 - time * 0.42) * 9;
    const waveB = Math.cos(wx * 0.041 + time * 0.28) * 4;
    const ry = Math.round(24 + waveA + waveB);
    const shimmer = 0.5 + 0.5 * Math.sin(wx * 0.05 - time * 1.1);
    const h = Math.round(12 + 8 * shimmer);

    ctx.fillStyle = `rgba(148, 96, 245, ${(0.24 * shimmer * weight).toFixed(3)})`;
    ctx.fillRect(sx, ry - 6, step, 8);
    ctx.fillStyle = `rgba(92, 198, 240, ${(0.22 * shimmer * weight).toFixed(3)})`;
    ctx.fillRect(sx, ry + 2, step, h);
  }

  // Primary vivid emerald-teal-violet aurora curtain
  for (let sx = 0; sx < viewW; sx += step) {
    const wx = sx + camX * 0.13;
    const wave1 = Math.sin(wx * 0.024 + time * 0.68) * 12;
    const wave2 = Math.cos(wx * 0.052 - time * 0.45) * 5;
    const ribbonY = Math.round(46 + wave1 + wave2);
    const shimmer = 0.52 + 0.48 * Math.sin(wx * 0.065 + time * 1.55);
    const curtainH = Math.round(15 + 11 * shimmer);

    // Tall violet-magenta upper aura
    ctx.fillStyle = `rgba(168, 112, 248, ${(0.26 * shimmer * weight).toFixed(3)})`;
    ctx.fillRect(sx, ribbonY - 12, step, 12);

    // Mid emerald-teal luminous curtain
    ctx.fillStyle = `rgba(64, 232, 186, ${(0.38 * shimmer * weight).toFixed(3)})`;
    ctx.fillRect(sx, ribbonY, step, curtainH);

    // Bright seafoam-mint lower fold
    ctx.fillStyle = `rgba(168, 255, 226, ${(0.54 * shimmer * weight).toFixed(3)})`;
    ctx.fillRect(sx, ribbonY + curtainH - 3, step, 3);

    // Vertical pixel shimmer rays rising off the aurora peaks
    if (((sx / step) | 0) % 4 === 0 && shimmer > 0.72) {
      ctx.fillStyle = `rgba(130, 248, 212, ${(0.22 * shimmer * weight).toFixed(3)})`;
      ctx.fillRect(sx, ribbonY - 18, 1, 14);
    }
  }
}

function drawRedwoodSunGlow(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
  weight: number,
): void {
  const sunX = parallaxX(980, camX, viewW, 0.12);
  const sunY = 34;
  if (sunX < -90 || sunX > viewW + 90) return;

  const pulse = 0.92 + 0.08 * Math.sin(time * 1.1);
  // Warm golden-hour atmospheric halo
  ctx.fillStyle = `rgba(255, 212, 128, ${(0.12 * weight * pulse).toFixed(3)})`;
  fillPixelCircle(ctx, sunX, sunY, 44, 2);
  ctx.fillStyle = `rgba(255, 226, 152, ${(0.18 * weight * pulse).toFixed(3)})`;
  fillPixelCircle(ctx, sunX, sunY, 24, 2);
  ctx.fillStyle = `rgba(255, 244, 206, ${(0.32 * weight * pulse).toFixed(3)})`;
  fillPixelCircle(ctx, sunX, sunY, 11, 1);

  // Subtle golden horizon warmth band across the Redwood sky
  ctx.fillStyle = `rgba(250, 198, 118, ${(0.14 * weight).toFixed(3)})`;
  ctx.fillRect(0, 118, viewW, 38);
  ctx.fillStyle = `rgba(255, 216, 140, ${(0.18 * weight).toFixed(3)})`;
  ctx.fillRect(0, 154, viewW, 46);
}

function drawPixelClouds(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
  brooklynW: number,
  redwoodW: number,
): void {
  const alpha = Math.max(redwoodW * 0.72, brooklynW * 0.44);
  if (alpha < 0.04) return;

  const clouds = [
    { anchor: 180, y: 54, w: 34, speed: 2.1, biome: "bk" as const },
    { anchor: 470, y: 40, w: 28, speed: 1.7, biome: "bk" as const },
    { anchor: 780, y: 34, w: 46, speed: 2.3, biome: "rw" as const },
    { anchor: 1030, y: 52, w: 38, speed: 1.8, biome: "rw" as const },
    { anchor: 1270, y: 30, w: 50, speed: 2.1, biome: "rw" as const },
    { anchor: 1475, y: 46, w: 36, speed: 1.9, biome: "rw" as const },
  ];

  for (const c of clouds) {
    const wgt = c.biome === "rw" ? redwoodW : brooklynW;
    if (wgt < 0.04) continue;
    const drift = ((time * c.speed) % 120) - 60;
    const sx = parallaxX(c.anchor, camX, viewW, 0.16) + Math.round(drift);
    if (sx + c.w < -20 || sx > viewW + 20) continue;

    const topCol =
      c.biome === "rw"
        ? `rgba(255, 240, 206, ${(wgt * 0.56).toFixed(2)})`
        : `rgba(240, 178, 152, ${(wgt * 0.42).toFixed(2)})`;
    const botCol =
      c.biome === "rw"
        ? `rgba(232, 176, 114, ${(wgt * 0.42).toFixed(2)})`
        : `rgba(148, 92, 108, ${(wgt * 0.38).toFixed(2)})`;

    ctx.fillStyle = topCol;
    ctx.fillRect(sx + 6, c.y, c.w - 14, 3);
    ctx.fillRect(sx + 2, c.y + 3, c.w - 4, 4);
    ctx.fillRect(sx + Math.floor(c.w * 0.3), c.y - 3, Math.floor(c.w * 0.35), 3);
    ctx.fillStyle = botCol;
    ctx.fillRect(sx, c.y + 7, c.w, 3);
    ctx.fillRect(sx + 3, c.y + 10, c.w - 6, 1);
  }
}

/* ============================================================================
 * BIOME 1 — BROOKLYN ROOFTOPS (0..640)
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

  // Williamsburg Bridge spanning right of Manhattan into Brooklyn
  const bridgeLeft = base + 42;
  const tower1X = bridgeLeft + 30;
  const tower2X = bridgeLeft + 148;
  const deckY = 160;
  const towerTopY = 114;

  for (const tx of [tower1X, tower2X]) {
    if (tx < -24 || tx > viewW + 24) continue;
    ctx.fillStyle = "#1e1c30";
    ctx.fillRect(tx, towerTopY, 3, horizonY - towerTopY);
    ctx.fillRect(tx + 9, towerTopY, 3, horizonY - towerTopY);
    ctx.fillStyle = "#2f2a45";
    ctx.fillRect(tx + 3, towerTopY + 4, 6, 3);
    ctx.fillRect(tx + 3, towerTopY + 18, 6, 3);
    ctx.fillRect(tx + 3, towerTopY + 32, 6, 3);
    ctx.fillRect(tx + 3, deckY - 3, 6, 3);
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
    const u = i / span;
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
  for (let i = 0; i <= 52; i += 2) {
    const u = i / 52;
    const cy = Math.round(towerTopY + 4 + u * (deckY - towerTopY - 4));
    ctx.fillRect(tower1X - i, cy, 2, 1);
    ctx.fillRect(tower2X + 11 + i, cy, 2, 1);
  }

  // Tiny moving pixel train & car lights gliding across the bridge deck
  const trainX = bridgeLeft - 30 + Math.floor((time * 18) % 220);
  ctx.fillStyle = "#ffd98c";
  ctx.fillRect(trainX, deckY - 1, 4, 1);
  ctx.fillRect(trainX + 6, deckY - 1, 4, 1);
  const carX = bridgeLeft + 185 - Math.floor((time * 13 + 70) % 210);
  ctx.fillStyle = "#ff7c7c";
  ctx.fillRect(carX, deckY - 1, 2, 1);

  // Shimmering East River strip
  const riverStart = Math.max(0, skylineLeft - 20);
  const riverEnd = Math.min(viewW, bridgeLeft + 210);
  if (riverEnd > riverStart) {
    ctx.fillStyle = "#161b33";
    ctx.fillRect(riverStart, horizonY, riverEnd - riverStart, GROUND_Y - horizonY);
    ctx.fillStyle = "#21294a";
    ctx.fillRect(riverStart, horizonY, riverEnd - riverStart, 2);

    for (let ry = horizonY + 2; ry < GROUND_Y - 2; ry += 3) {
      for (let rx = riverStart + 4; rx < riverEnd - 6; rx += 11) {
        const wave = Math.sin(time * 2.8 + rx * 0.14 + ry * 0.7);
        if (wave > 0.18) {
          const w = wave > 0.7 ? 5 : 3;
          ctx.fillStyle =
            ry < horizonY + 8 ? "rgba(232, 148, 114, 0.45)" : "rgba(245, 198, 120, 0.34)";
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
    { anchor: 548, w: 44, h: 72, wall: "#2f2134", trim: "#4a3450", waterTower: true },
  ];

  for (let idx = 0; idx < buildings.length; idx++) {
    const b = buildings[idx]!;
    const bx = parallaxX(b.anchor, camX, viewW, 0.48) - Math.floor(b.w / 2);
    if (bx + b.w < -16 || bx > viewW + 16) continue;
    const by = GROUND_Y - b.h;

    ctx.fillStyle = b.wall;
    ctx.fillRect(bx, by, b.w, b.h);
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
        ctx.fillStyle = "#1d1421";
        ctx.fillRect(wx - 1, wy - 1, 7, 1);
        ctx.fillRect(wx - 1, wy + 8, 7, 1);
        if (lit) {
          ctx.fillStyle = seed % 3 === 0 ? "#f5c573" : "#e59a55";
          ctx.fillRect(wx, wy, 5, 8);
          ctx.fillStyle = "#fff1c7";
          ctx.fillRect(wx + 1, wy + 1, 2, 2);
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
      ctx.fillStyle = "#201724";
      ctx.fillRect(tx + 2, by - 7, 2, 7);
      ctx.fillRect(tx + 10, by - 7, 2, 7);
      ctx.fillRect(tx + 6, by - 6, 1, 6);
      ctx.fillRect(tx + 3, by - 4, 8, 1);
      ctx.fillStyle = "#5c3d36";
      ctx.fillRect(tx + 1, by - 18, 12, 11);
      ctx.fillStyle = "#7a5146";
      ctx.fillRect(tx + 2, by - 18, 3, 11);
      ctx.fillStyle = "#2b1d24";
      ctx.fillRect(tx + 1, by - 15, 12, 1);
      ctx.fillRect(tx + 1, by - 11, 12, 1);
      ctx.fillRect(tx + 1, by - 8, 12, 1);
      ctx.fillStyle = "#452e2d";
      ctx.fillRect(tx, by - 20, 14, 2);
      ctx.fillRect(tx + 2, by - 22, 10, 2);
      ctx.fillRect(tx + 5, by - 24, 4, 2);
      ctx.fillRect(tx + 6, by - 26, 2, 2);
    }

    // Subtle rooftop chimney wisp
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
  ctx.fillStyle = `rgba(247, 194, 108, ${(0.12 * pulse).toFixed(3)})`;
  ctx.fillRect(sx - 9, groundY - 38, 19, 16);
  ctx.fillStyle = `rgba(247, 194, 108, ${(0.2 * pulse).toFixed(3)})`;
  ctx.fillRect(sx - 5, groundY - 35, 11, 10);

  ctx.fillStyle = "#1c1c29";
  ctx.fillRect(sx - 2, groundY - 4, 5, 4);
  ctx.fillRect(sx - 1, groundY - 8, 3, 4);
  ctx.fillRect(sx, groundY - 30, 1, 22);
  ctx.fillStyle = "#36384d";
  ctx.fillRect(sx - 1, groundY - 30, 3, 2);

  ctx.fillStyle = "#262838";
  ctx.fillRect(sx - 3, groundY - 36, 7, 1);
  ctx.fillRect(sx - 2, groundY - 37, 5, 1);
  ctx.fillStyle = "#f7c46c";
  ctx.fillRect(sx - 2, groundY - 35, 5, 5);
  ctx.fillStyle = "#fff6d6";
  ctx.fillRect(sx - 1, groundY - 34, 3, 3);
}

/* ============================================================================
 * BIOME 2 — REDWOOD FOREST (640..1580)
 * Sunlit Pacific Northwest / California Redwood Grove!
 * ========================================================================== */

function drawRedwoodFar(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  _time: number,
): void {
  const base = parallaxX(1120, camX, viewW, 0.19);
  if (base < -420 || base > viewW + 420) return;

  // 1. Distant sunlit misty mountain ridges (warm teal-slate silhouette, naturally tapered at left/right edges)
  const ridgeLeft = base - 290;
  const ridgeSpan = 580;
  for (let i = 0; i < ridgeSpan; i += 4) {
    const x = ridgeLeft + i;
    if (x < -4 || x > viewW + 4) continue;
    const edgeTaper = smoothstep(0, 72, i) * (1 - smoothstep(ridgeSpan - 64, ridgeSpan, i));
    if (edgeTaper <= 0.02) continue;
    const rawH =
      52 +
      Math.round(
        Math.sin(i * 0.017) * 20 + Math.cos(i * 0.039) * 12 + Math.sin(i * 0.008) * 16,
      );
    const h = Math.max(2, Math.round(Math.max(28, rawH) * edgeTaper));
    const y = GROUND_Y - h;
    ctx.fillStyle = "#2b5962";
    ctx.fillRect(x, y, 4, h);
    // Warm sunlit ridge crest highlight
    ctx.fillStyle = "rgba(246, 212, 146, 0.25)";
    ctx.fillRect(x, y, 4, 2);
  }

  // Soft golden valley mist band between far mountains and closer treetop ridge
  const mistLeft = Math.max(0, ridgeLeft + 36);
  const mistRight = Math.min(viewW, ridgeLeft + ridgeSpan - 36);
  if (mistRight > mistLeft) {
    ctx.fillStyle = "rgba(240, 212, 158, 0.14)";
    ctx.fillRect(mistLeft, 134, mistRight - mistLeft, 28);
  }

  // 2. Dense misty pine & redwood treetop horizon ridge (tapered naturally into the biome edges)
  const treeLineSpan = 600;
  const treeLineBase = parallaxX(1120, camX, viewW, 0.28) - Math.floor(treeLineSpan / 2);
  for (let i = 0; i < treeLineSpan; i += 6) {
    const x = treeLineBase + i;
    if (x < -10 || x > viewW + 10) continue;
    const taper = smoothstep(0, 54, i) * (1 - smoothstep(treeLineSpan - 54, treeLineSpan, i));
    if (taper <= 0.05) continue;
    const rawH = 34 + Math.round(Math.sin(i * 0.035) * 12 + ((i * 19) % 15));
    const spireH = Math.max(6, Math.round(rawH * taper));
    const topY = GROUND_Y - spireH;
    // Serrated evergreen treetop silhouette
    ctx.fillStyle = "#1b4540";
    ctx.fillRect(x, topY + 4, 6, Math.max(2, spireH - 4));
    ctx.fillRect(x + 1, topY + 2, 4, 3);
    ctx.fillRect(x + 2, topY, 2, 2);
    // Sun-kissed left edge of distant treetop
    ctx.fillStyle = "#2c6b58";
    ctx.fillRect(x + 1, topY + 2, 1, Math.min(6, spireH - 2));
  }

  // 3. Deep forest background redwood trunks (0.34x parallax, receding into golden mist)
  const farTrunks = [745, 835, 925, 1020, 1115, 1210, 1305, 1400, 1495];
  for (let i = 0; i < farTrunks.length; i++) {
    const tx = parallaxX(farTrunks[i]!, camX, viewW, 0.34);
    const tw = 11 + (i % 3) * 3;
    if (tx + tw < -18 || tx > viewW + 18) continue;
    ctx.fillStyle = "#243b39";
    ctx.fillRect(tx, 0, tw, GROUND_Y);
    ctx.fillStyle = "#34544c";
    ctx.fillRect(tx, 0, 2, GROUND_Y);
    // Subtle dappled boughs high up
    ctx.fillStyle = "#1a3c36";
    ctx.fillRect(tx - 10, 8 + (i % 3) * 8, tw + 20, 10);
  }
}

function drawRedwoodSunbeams(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
  weight: number,
  maxAlpha: number,
): void {
  const beams = [
    { anchor: 765, w: 22, slant: 0.42 },
    { anchor: 905, w: 30, slant: 0.44 },
    { anchor: 1060, w: 26, slant: 0.41 },
    { anchor: 1215, w: 34, slant: 0.43 },
    { anchor: 1375, w: 24, slant: 0.42 },
    { anchor: 1495, w: 20, slant: 0.40 },
  ];

  // Draw crisp stepped diagonal pixel bands slanting down from upper-left canopy gaps
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i]!;
    const topX = parallaxX(b.anchor, camX, viewW, 0.42);
    if (topX + b.w + 95 < -8 || topX - 30 > viewW + 8) continue;
    const pulse = 0.72 + 0.28 * Math.sin(time * 0.85 + i * 1.7);

    for (let y = 0; y < GROUND_Y; y += 4) {
      const fadeV = y < 24 ? y / 24 : y > 165 ? (GROUND_Y - y) / 35 : 1;
      const a = maxAlpha * weight * pulse * fadeV;
      if (a < 0.008) continue;
      const xShift = Math.round(y * b.slant);
      const bx = topX + xShift;
      const bw = b.w + Math.round(y * 0.08);
      ctx.fillStyle = `rgba(255, 224, 146, ${a.toFixed(3)})`;
      ctx.fillRect(bx, y, bw, 4);
      // Brighter golden center streak inside each god-ray
      ctx.fillStyle = `rgba(255, 244, 198, ${(a * 0.75).toFixed(3)})`;
      ctx.fillRect(bx + Math.floor(bw * 0.3), y, Math.max(3, Math.floor(bw * 0.35)), 4);
    }
  }
}

function drawRedwoodMid(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  // 1. Massive towering ancient redwood trunks (18..26px wide!) with fluted bark & buttress roots
  const trunks = [
    { anchor: 725, w: 20 },
    { anchor: 855, w: 24 },
    { anchor: 985, w: 26 },
    { anchor: 1120, w: 22 },
    { anchor: 1260, w: 26 },
    { anchor: 1395, w: 20 },
    { anchor: 1518, w: 24 },
  ];

  for (let i = 0; i < trunks.length; i++) {
    const t = trunks[i]!;
    const tx = parallaxX(t.anchor, camX, viewW, 0.50) - Math.floor(t.w / 2);
    if (tx + t.w < -36 || tx > viewW + 36) continue;

    // Base massive redwood trunk body
    ctx.fillStyle = "#3b221a";
    ctx.fillRect(tx, 0, t.w, GROUND_Y);

    // Flared buttress roots gripping the forest floor
    ctx.fillStyle = "#3b221a";
    ctx.fillRect(tx - 4, GROUND_Y - 18, t.w + 8, 18);
    ctx.fillRect(tx - 7, GROUND_Y - 9, t.w + 14, 9);

    // Sunlit warm redwood bark highlight on left side (facing sunbeams!)
    ctx.fillStyle = "#573324";
    ctx.fillRect(tx, 0, Math.floor(t.w * 0.42), GROUND_Y);
    ctx.fillStyle = "#78462f";
    ctx.fillRect(tx, 0, 3, GROUND_Y);
    ctx.fillStyle = "#9c623d";
    ctx.fillRect(tx, 24, 1, GROUND_Y - 34);

    // Deep dark shadow on right side of trunk
    ctx.fillStyle = "#241410";
    ctx.fillRect(tx + t.w - 4, 0, 4, GROUND_Y);

    // Vertical fluted pixel bark furrows
    ctx.fillStyle = "#291712";
    for (let gx = tx + 4; gx < tx + t.w - 5; gx += 4) {
      for (let gy = (gx * 7 + i * 11) % 18; gy < GROUND_Y - 6; gy += 16) {
        const segH = 8 + ((gx + gy) % 6);
        ctx.fillRect(gx, gy, 1, segH);
      }
    }
    // Warm sunlit bark ridges
    ctx.fillStyle = "#6e3f2b";
    for (let gx = tx + 3; gx < tx + Math.floor(t.w * 0.55); gx += 5) {
      for (let gy = (gx * 5 + i * 9) % 20; gy < GROUND_Y - 12; gy += 19) {
        ctx.fillRect(gx, gy, 1, 7);
      }
    }

    // Lush emerald moss patches clinging to the lower trunk & roots
    ctx.fillStyle = "#2c6e54";
    ctx.fillRect(tx - 3, GROUND_Y - 14, 6, 6);
    ctx.fillRect(tx + t.w - 5, GROUND_Y - 22, 5, 8);
    ctx.fillStyle = "#47946e";
    ctx.fillRect(tx - 2, GROUND_Y - 14, 4, 2);
    ctx.fillRect(tx + t.w - 4, GROUND_Y - 22, 3, 2);
  }

  // 2. Lush layered emerald & sage leafy canopy arches overhead (y = 0..48)
  for (let i = 0; i < trunks.length; i++) {
    const t = trunks[i]!;
    const cx = parallaxX(t.anchor, camX, viewW, 0.50);
    if (cx < -90 || cx > viewW + 90) continue;

    // Sweeping bough cluster spreading left & right from each giant redwood crown
    const archW = 112 + (i % 2) * 24;
    const leftX = cx - Math.floor(archW / 2);

    // Deep shadow canopy base
    ctx.fillStyle = "#14362d";
    ctx.fillRect(leftX, 0, archW, 20);
    ctx.fillRect(leftX + 10, 20, archW - 20, 10);
    ctx.fillRect(leftX + 24, 30, archW - 48, 7);

    // Mid emerald leafy boughs (scalloped pixel tufts)
    ctx.fillStyle = "#1c4a3c";
    for (let bx = leftX + 4; bx < leftX + archW - 14; bx += 14) {
      const drop = 16 + Math.round(Math.sin(bx * 0.08 + i) * 7);
      ctx.fillRect(bx, 0, 16, drop);
      ctx.fillRect(bx + 2, drop, 12, 6);
    }

    // Bright sage-emerald foliage highlights
    ctx.fillStyle = "#2c6e54";
    for (let bx = leftX + 8; bx < leftX + archW - 16; bx += 16) {
      const drop = 12 + Math.round(Math.cos(bx * 0.09 + i) * 6);
      ctx.fillRect(bx, drop - 4, 12, 6);
      ctx.fillRect(bx + 2, drop + 2, 8, 3);
    }

    // Sun-dappled warm-green leaf tips catching the golden hour light
    ctx.fillStyle = "#47946e";
    for (let bx = leftX + 10; bx < leftX + archW - 18; bx += 18) {
      const drop = 10 + Math.round(Math.sin(bx * 0.11 + i) * 5);
      ctx.fillRect(bx, drop, 7, 3);
      if ((bx + i) % 3 === 0) {
        ctx.fillStyle = "#8bc276";
        ctx.fillRect(bx + 1, drop, 3, 2);
        ctx.fillStyle = "#47946e";
      }
    }
  }

  // 3. Sparkling woodland creek strip along the forest floor (y = 188..200)
  const creekLeft = Math.max(0, Math.round(668 - camX));
  const creekRight = Math.min(viewW, Math.round(1564 - camX));
  if (creekRight > creekLeft) {
    // Mossy creek bank lip
    ctx.fillStyle = "#1c4a3c";
    ctx.fillRect(creekLeft, 186, creekRight - creekLeft, 3);
    ctx.fillStyle = "#2c6e54";
    ctx.fillRect(creekLeft, 187, creekRight - creekLeft, 1);

    // Clear turquoise-teal woodland stream water
    ctx.fillStyle = "#174854";
    ctx.fillRect(creekLeft, 189, creekRight - creekLeft, GROUND_Y - 189);
    ctx.fillStyle = "#236b78";
    ctx.fillRect(creekLeft, 190, creekRight - creekLeft, 5);

    // Animated sparkling sunlight ripples on the creek
    for (let rx = creekLeft + 3; rx < creekRight - 6; rx += 11) {
      const wx = rx + Math.round(camX);
      const shimmer = Math.sin(time * 3.4 + wx * 0.18);
      if (shimmer > 0.15) {
        const rw = shimmer > 0.7 ? 5 : 3;
        const ry = 191 + (wx % 3) * 2;
        ctx.fillStyle = shimmer > 0.75 ? "#fff4c7" : "#7ad9d6";
        ctx.fillRect(rx + Math.round(Math.sin(time * 2 + wx) * 1.5), ry, rw, 1);
      }
    }
  }

  // 4. Mid-layer lush forest ferns lining the creek banks
  for (let wx = 672; wx < 1554; wx += 26) {
    const fx = Math.round(wx - camX);
    if (fx < -14 || fx > viewW + 14) continue;
    drawForestFern(ctx, fx, 188, (wx % 52 === 0) ? 1 : 0);
  }
}

function drawForestFern(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  variant: number,
): void {
  // Arching feathery pixel fern cluster
  ctx.fillStyle = "#1c4a3c";
  ctx.fillRect(x - 6, baseY - 3, 13, 3);
  ctx.fillRect(x - 4, baseY - 6, 9, 3);
  ctx.fillStyle = "#2c6e54";
  // Left arching frond
  ctx.fillRect(x - 7, baseY - 5, 4, 2);
  ctx.fillRect(x - 9, baseY - 4, 3, 2);
  // Center tall frond
  ctx.fillRect(x - 1, baseY - 9 - variant, 3, 5 + variant);
  // Right arching frond
  ctx.fillRect(x + 4, baseY - 6, 4, 2);
  ctx.fillRect(x + 7, baseY - 5, 3, 2);
  // Sunlit sage frond tips
  ctx.fillStyle = "#47946e";
  ctx.fillRect(x - 8, baseY - 5, 2, 1);
  ctx.fillRect(x, baseY - 10 - variant, 2, 2);
  ctx.fillRect(x + 6, baseY - 6, 2, 1);
}

function drawRedwoodForeground(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  // 1. Hanging mossy vines gently swaying from the upper redwood canopy (kept high, y = 0..32)
  const vines = [
    { x: 715, len: 24 },
    { x: 798, len: 18 },
    { x: 882, len: 28 },
    { x: 974, len: 22 },
    { x: 1068, len: 26 },
    { x: 1162, len: 19 },
    { x: 1258, len: 29 },
    { x: 1356, len: 21 },
    { x: 1458, len: 25 },
    { x: 1532, len: 20 },
  ];

  for (let i = 0; i < vines.length; i++) {
    const v = vines[i]!;
    const baseSx = Math.round(v.x - camX);
    if (baseSx < -12 || baseSx > viewW + 12) continue;

    for (let y = 0; y < v.len; y += 2) {
      const sway = Math.round(Math.sin(time * 1.3 + i * 1.4 + y * 0.14) * (y / v.len) * 2.2);
      const vx = baseSx + sway;
      ctx.fillStyle = y % 4 === 0 ? "#2c6e54" : "#1c4a3c";
      ctx.fillRect(vx, y, 2, 2);
      // Tiny alternating pixel vine leaves
      if (y > 4 && y % 6 === 0) {
        ctx.fillStyle = "#47946e";
        ctx.fillRect(vx + (y % 12 === 0 ? 2 : -2), y, 2, 1);
      }
    }
  }

  // 2. Lush foreground forest ferns & mossy stones along GROUND_Y
  for (let wx = 684; wx < 1548; wx += 42) {
    const sx = Math.round(wx - camX);
    if (sx < -16 || sx > viewW + 16) continue;
    drawForestFern(ctx, sx, GROUND_Y, (wx / 42) % 2);
  }

  // 3. Tiny glowing woodland fireflies / golden drifting pollen motes
  for (let i = 0; i < 24; i++) {
    const baseWx = 670 + i * 37 + Math.round(hash01(i * 19.3) * 24);
    const baseY = 48 + Math.round(hash01(i * 31.7) * 132);
    const sx = Math.round(baseWx - camX + Math.sin(time * (0.7 + (i % 3) * 0.25) + i * 2.3) * 14);
    const sy = Math.round(baseY + Math.cos(time * (0.9 + (i % 4) * 0.2) + i * 1.6) * 9);
    if (sx < -8 || sx > viewW + 8) continue;

    const glow = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2.2 + i * 1.8));
    const isFirefly = i % 2 === 0;
    if (isFirefly) {
      ctx.fillStyle = `rgba(218, 255, 138, ${(glow * 0.26).toFixed(2)})`;
      ctx.fillRect(sx - 1, sy - 1, 3, 3);
      ctx.fillStyle = `rgba(244, 255, 186, ${glow.toFixed(2)})`;
      ctx.fillRect(sx, sy, 1, 1);
    } else {
      ctx.fillStyle = `rgba(255, 232, 162, ${(glow * 0.72).toFixed(2)})`;
      ctx.fillRect(sx, sy, 1, 1);
    }
  }
}

/* ============================================================================
 * BIOME 3 — CRYSTAL CAVERNS (1580..2420)
 * Subterranean Underground Cave: zero sky, glowing crystal clusters,
 * Pintboard cellar barrel grotto (x ~ 1850), Lotbook watchmaker vault (x ~ 2210).
 * ========================================================================== */

function drawCrystalCavernBackdrop(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  const caveLeft = Math.round(CAVERN_START - camX);
  const caveRight = Math.round(CAVERN_END - camX);
  const clipLeft = Math.max(0, caveLeft);
  const clipRight = Math.min(viewW, caveRight);

  // Rugged rocky hillside entrance mouth (x = 1554..1582) & snow-dusted exit mouth (x = 2418..2446)
  drawCavernMouthCliff(ctx, caveLeft, viewW, "left");
  drawCavernMouthCliff(ctx, caveRight, viewW, "right");

  if (clipRight <= clipLeft) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(clipLeft, 0, clipRight - clipLeft, GROUND_Y);
  ctx.clip();

  // 1. Solid subterranean abyss backdrop (ZERO sky, clouds, stars, or moon!)
  ctx.fillStyle = "#090a14";
  ctx.fillRect(clipLeft, 0, clipRight - clipLeft, GROUND_Y);
  // Subtle deep cavern vertical strata bands
  ctx.fillStyle = "#0d0f1d";
  ctx.fillRect(clipLeft, 28, clipRight - clipLeft, 58);
  ctx.fillStyle = "#111324";
  ctx.fillRect(clipLeft, 120, clipRight - clipLeft, 80);

  // 2. Far Cavern Parallax (0.26x): towering subterranean stalagmite columns & distant crystal veins
  const farBase = parallaxX(2000, camX, viewW, 0.26);
  for (let i = -5; i <= 5; i++) {
    const px = farBase + i * 74;
    if (px < clipLeft - 44 || px > clipRight + 44) continue;
    const colW = 14 + (Math.abs(i) % 3) * 5;
    // Hourglass-shaped natural limestone cavern pillar
    ctx.fillStyle = "#141629";
    ctx.fillRect(px - Math.floor(colW / 2), 0, colW, GROUND_Y);
    ctx.fillRect(px - Math.floor(colW / 2) - 5, 0, colW + 10, 34);
    ctx.fillRect(px - Math.floor(colW / 2) - 6, GROUND_Y - 32, colW + 12, 32);
    // Faint mineral highlight edge
    ctx.fillStyle = "#1d213b";
    ctx.fillRect(px - Math.floor(colW / 2), 0, 2, GROUND_Y);

    // Distant tiny glowing bioluminescent crystal veins in the deep rock
    const veinY = 66 + ((Math.abs(i) * 37) % 86);
    const pulse = 0.55 + 0.45 * Math.sin(time * 1.9 + i * 1.4);
    const veinCol =
      Math.abs(i) % 3 === 0
        ? `rgba(107, 232, 240, ${(0.45 * pulse).toFixed(2)})`
        : Math.abs(i) % 3 === 1
          ? `rgba(184, 140, 255, ${(0.45 * pulse).toFixed(2)})`
          : `rgba(245, 166, 66, ${(0.42 * pulse).toFixed(2)})`;
    ctx.fillStyle = veinCol;
    ctx.fillRect(px - 2, veinY, 2, 5);
    ctx.fillRect(px + 1, veinY + 2, 2, 4);
  }

  // 3. Mid Cavern Parallax (0.52x): layered jagged cavern walls & glowing bioluminescent crystal clusters
  const wallAnchors = [1645, 1735, 1965, 2065, 2315, 2385];
  for (let i = 0; i < wallAnchors.length; i++) {
    const wx = wallAnchors[i]!;
    const cx = parallaxX(wx, camX, viewW, 0.52);
    if (cx < clipLeft - 60 || cx > clipRight + 60) continue;

    // Stepped jagged cavern buttress rock wall
    const rw = 44 + (i % 2) * 14;
    const rh = 115 + (i % 3) * 26;
    const ry = GROUND_Y - rh;
    ctx.fillStyle = "#17192e";
    ctx.fillRect(cx - Math.floor(rw / 2), ry, rw, rh);
    ctx.fillRect(cx - Math.floor(rw / 2) + 6, ry - 14, rw - 12, 14);
    // Faceted rock highlight planes
    ctx.fillStyle = "#242845";
    ctx.fillRect(cx - Math.floor(rw / 2), ry, 4, rh);
    ctx.fillRect(cx - Math.floor(rw / 2) + 6, ry - 14, 3, 14);
    ctx.fillStyle = "#101221";
    ctx.fillRect(cx + Math.floor(rw / 2) - 4, ry, 4, rh);

    // Embedded bioluminescent crystal clusters (cyan, violet, amber)
    const palette: "cyan" | "violet" | "amber" =
      i % 3 === 0 ? "cyan" : i % 3 === 1 ? "violet" : "amber";
    drawWallCrystalCluster(ctx, cx - 6, ry + 26, palette, time + i * 1.3);
    drawWallCrystalCluster(
      ctx,
      cx + 10,
      GROUND_Y - 26,
      i % 2 === 0 ? "violet" : "cyan",
      time + i * 2.1,
    );
  }

  // 4. Pintboard Subterranean Stone Cellar Grotto & Oak Barrels (centered around x = 1850)
  drawPintboardCellarGrotto(ctx, camX, viewW, time);

  // 5. Lotbook Subterranean Watchmaker Vault & Interlocking Brass Gears (centered around x = 2210)
  drawLotbookVaultGrotto(ctx, camX, viewW, time);

  ctx.restore();
}

function drawCavernMouthCliff(
  ctx: CanvasRenderingContext2D,
  edgeScreenX: number,
  viewW: number,
  side: "left" | "right",
): void {
  if (edgeScreenX < -40 || edgeScreenX > viewW + 40) return;

  // Rugged stepped rock entrance framing the cave mouth
  for (let row = 0; row < GROUND_Y; row += 4) {
    const archFactor = row < 38 ? 1 : row < 80 ? 0.65 : 0.35;
    const jut = Math.round((12 + Math.sin(row * 0.14) * 5) * archFactor);
    if (side === "left") {
      // Rocky mountainside transitioning from Redwoods into Caverns
      ctx.fillStyle = "#181a2b";
      ctx.fillRect(edgeScreenX - jut, row, jut + 2, 4);
      // Mossy forest edge on upper-left lip
      ctx.fillStyle = row < 70 ? "#2c6e54" : "#2d3047";
      ctx.fillRect(edgeScreenX - jut, row, 2, 4);
    } else {
      // Rocky mountainside exiting Caverns into snowy Aurora Summit
      ctx.fillStyle = "#181a2b";
      ctx.fillRect(edgeScreenX - 2, row, jut + 2, 4);
      // Snow-dusted alpine rock rim on right lip!
      ctx.fillStyle = row < 90 ? "#cfe8fa" : "#2f3d59";
      ctx.fillRect(edgeScreenX + jut - 2, row, 2, 4);
    }
  }
}

function drawWallCrystalCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  kind: "cyan" | "violet" | "amber",
  phase: number,
): void {
  const pulse = 0.78 + 0.22 * Math.sin(phase * 2.4);
  const colors =
    kind === "cyan"
      ? { glow: "rgba(107, 232, 240,", dark: "#22758f", mid: "#6be8f0", tip: "#e2feff" }
      : kind === "violet"
        ? { glow: "rgba(184, 140, 255,", dark: "#5b3a99", mid: "#b88cff", tip: "#f2e6ff" }
        : { glow: "rgba(245, 166, 66,", dark: "#96541c", mid: "#f5a642", tip: "#fff0c4" };

  // Soft pixel bioluminescent halo
  ctx.fillStyle = `${colors.glow} ${(0.14 * pulse).toFixed(3)})`;
  ctx.fillRect(cx - 10, cy - 12, 21, 18);
  ctx.fillStyle = `${colors.glow} ${(0.22 * pulse).toFixed(3)})`;
  ctx.fillRect(cx - 6, cy - 9, 13, 12);

  // Center tall pointed crystal shard
  ctx.fillStyle = colors.dark;
  ctx.fillRect(cx - 2, cy - 9, 5, 11);
  ctx.fillStyle = colors.mid;
  ctx.fillRect(cx - 1, cy - 11, 3, 12);
  ctx.fillStyle = colors.tip;
  ctx.fillRect(cx, cy - 12, 1, 5);

  // Left angled shard
  ctx.fillStyle = colors.dark;
  ctx.fillRect(cx - 6, cy - 5, 4, 7);
  ctx.fillStyle = colors.mid;
  ctx.fillRect(cx - 6, cy - 7, 2, 7);
  ctx.fillStyle = colors.tip;
  ctx.fillRect(cx - 6, cy - 7, 1, 2);

  // Right angled shard
  ctx.fillStyle = colors.dark;
  ctx.fillRect(cx + 3, cy - 4, 4, 6);
  ctx.fillStyle = colors.mid;
  ctx.fillRect(cx + 4, cy - 6, 2, 6);
  ctx.fillStyle = colors.tip;
  ctx.fillRect(cx + 5, cy - 6, 1, 2);
}

function drawHangingCrystalCluster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  kind: "cyan" | "violet" | "amber",
  size: number,
  phase: number,
): void {
  const bright = Math.sin(phase * 2.2) > 0.1;
  const dark = kind === "cyan" ? "#216e87" : kind === "violet" ? "#563891" : "#8f4f1a";
  const mid = kind === "cyan" ? "#6be8f0" : kind === "violet" ? "#b88cff" : "#f5a642";
  const tip = kind === "cyan" ? "#e5feff" : kind === "violet" ? "#f4e8ff" : "#fff1c7";
  const h = 6 + size * 2;

  // Opaque downward-pointing crystal shards (zero alpha stacking if drawCaveCeiling is invoked twice)
  ctx.fillStyle = dark;
  ctx.fillRect(cx - 2, cy, 5, h - 1);
  ctx.fillRect(cx - 5, cy, 3, Math.max(4, h - 4));
  ctx.fillRect(cx + 3, cy, 3, Math.max(4, h - 3));

  ctx.fillStyle = mid;
  ctx.fillRect(cx - 1, cy, 3, h);
  ctx.fillRect(cx - 4, cy, 2, Math.max(3, h - 4));
  ctx.fillRect(cx + 3, cy, 2, Math.max(3, h - 3));

  ctx.fillStyle = bright ? tip : mid;
  ctx.fillRect(cx, cy + h - 3, 1, 4);
  ctx.fillRect(cx - 4, cy + Math.max(2, h - 5), 1, 2);
}

/** Pintboard Subterranean Stone Cellar Grotto & Stacked Oak Barrels (around x = 1850). */
function drawPintboardCellarGrotto(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  const center = parallaxX(1850, camX, viewW, 0.56);
  if (center < -150 || center > viewW + 150) return;

  const gx = center - 74;
  const gw = 148;
  const gh = 92;
  const gy = GROUND_Y - gh;

  // Subterranean dressed stone cellar masonry wall
  ctx.fillStyle = "#1c1522";
  ctx.fillRect(gx, gy, gw, gh);
  // Subtle brick/stone course seams
  ctx.fillStyle = "#291f30";
  for (let by = gy + 6; by < GROUND_Y - 4; by += 8) {
    for (let bx = gx + ((by % 16 === 0) ? 4 : 11); bx < gx + gw - 10; bx += 16) {
      ctx.fillRect(bx, by, 7, 3);
    }
  }

  // Three vaulted subterranean stone cellar arches!
  const archXs = [gx + 10, gx + 54, gx + 98];
  for (let ai = 0; ai < archXs.length; ai++) {
    const ax = archXs[ai]!;
    const aw = 38;
    const ay = GROUND_Y - 62;

    // Deep recessed cellar alcove
    ctx.fillStyle = "#0e0a14";
    ctx.fillRect(ax + 2, ay + 8, aw - 4, 54);
    ctx.fillRect(ax + 5, ay + 3, aw - 10, 6);
    ctx.fillRect(ax + 10, ay, aw - 20, 4);

    // Stone arch voussoir rim
    ctx.fillStyle = "#3f3045";
    ctx.fillRect(ax, ay + 8, 2, 54);
    ctx.fillRect(ax + aw - 2, ay + 8, 2, 54);
    ctx.fillRect(ax + 3, ay + 2, aw - 6, 2);
    ctx.fillRect(ax + 8, ay - 1, aw - 16, 2);
    // Warm keystone highlight
    ctx.fillStyle = "#694a4f";
    ctx.fillRect(ax + Math.floor(aw / 2) - 2, ay - 2, 4, 3);

    // Stacked oak beer barrels inside the stone cellar arches!
    drawOakBarrel(ctx, ax + 5, GROUND_Y - 16);
    drawOakBarrel(ctx, ax + 19, GROUND_Y - 16);
    drawOakBarrel(ctx, ax + 12, GROUND_Y - 30);

    // Flickering warm cellar wall candle glow inside upper arch
    const flick = 0.85 + 0.15 * Math.sin(time * 5.2 + ai * 2.4);
    const lx = ax + Math.floor(aw / 2);
    const ly = ay + 14;
    ctx.fillStyle = `rgba(245, 166, 66, ${(0.18 * flick).toFixed(2)})`;
    ctx.fillRect(lx - 9, ly - 5, 19, 15);
    ctx.fillStyle = "#4d3832";
    ctx.fillRect(lx - 1, ly + 4, 3, 2);
    ctx.fillStyle = "#f5a642";
    ctx.fillRect(lx - 1, ly + 1, 3, 3);
    ctx.fillStyle = "#fff4c7";
    ctx.fillRect(lx, ly + 1, 1, 2);
  }

  // Carved timber cellar beam & warm iron lantern trim along top
  ctx.fillStyle = "#382422";
  ctx.fillRect(gx - 2, gy, gw + 4, 4);
  ctx.fillStyle = "#5c3b30";
  ctx.fillRect(gx - 2, gy, gw + 4, 1);
}

function drawOakBarrel(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  // 13x15 rounded oak beer cask (end-on & stave shading)
  ctx.fillStyle = "#261614";
  ctx.fillRect(x, y + 2, 13, 12);
  ctx.fillRect(x + 2, y, 9, 15);
  // Warm oak wood face
  ctx.fillStyle = "#613926";
  ctx.fillRect(x + 1, y + 2, 11, 11);
  ctx.fillRect(x + 2, y + 1, 9, 13);
  ctx.fillStyle = "#855236";
  ctx.fillRect(x + 2, y + 2, 4, 10);
  // Dark iron barrel hoops
  ctx.fillStyle = "#1d1a26";
  ctx.fillRect(x + 1, y + 3, 11, 1);
  ctx.fillRect(x + 1, y + 11, 11, 1);
  // Gleaming brass tap spigot
  ctx.fillStyle = "#e3b254";
  ctx.fillRect(x + 6, y + 8, 2, 2);
}

/** Lotbook Subterranean Watchmaker Vault & Interlocking Brass Gears (around x = 2210). */
function drawLotbookVaultGrotto(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  const center = parallaxX(2210, camX, viewW, 0.56);
  if (center < -160 || center > viewW + 160) return;

  const ax = center - 76;
  const aw = 152;
  const ah = 96;
  const ay = GROUND_Y - ah;

  // Subterranean midnight-slate & bronze vault facade
  ctx.fillStyle = "#111729";
  ctx.fillRect(ax, ay, aw, ah);
  ctx.fillStyle = "#19233d";
  ctx.fillRect(ax + 4, ay + 4, aw - 8, ah - 4);

  // Burnished brass vault arch cornice & riveted columns
  ctx.fillStyle = "#8c6a32";
  ctx.fillRect(ax - 2, ay, aw + 4, 3);
  ctx.fillStyle = "#e8c474";
  ctx.fillRect(ax - 2, ay, aw + 4, 1);
  ctx.fillStyle = "#543f1e";
  ctx.fillRect(ax + 2, ay + 3, 4, ah - 3);
  ctx.fillRect(ax + aw - 6, ay + 3, 4, ah - 3);
  ctx.fillStyle = "#c9a050";
  ctx.fillRect(ax + 3, ay + 3, 1, ah - 3);
  ctx.fillRect(ax + aw - 5, ay + 3, 1, ah - 3);

  // Glowing vaulted watchmaker alcoves flanking the clockwork centerpiece
  for (const wx of [ax + 12, ax + aw - 36]) {
    const wy = GROUND_Y - 56;
    ctx.fillStyle = "#0b1020";
    ctx.fillRect(wx, wy + 6, 24, 36);
    ctx.fillRect(wx + 3, wy + 2, 18, 4);
    ctx.fillRect(wx + 7, wy, 10, 2);
    // Warm golden horology lamp glow inside vault arch
    ctx.fillStyle = "rgba(245, 200, 108, 0.28)";
    ctx.fillRect(wx + 2, wy + 12, 20, 28);
    ctx.fillStyle = "rgba(255, 234, 166, 0.55)";
    ctx.fillRect(wx + 6, wy + 18, 12, 16);
    // Brass arched mullion lattice
    ctx.fillStyle = "#9c793e";
    ctx.fillRect(wx + 11, wy + 2, 2, 40);
    ctx.fillRect(wx + 1, wy + 20, 22, 2);
  }

  // Soft warm golden glow behind the interlocking vault gears
  const g1x = center - 10;
  const g1y = 132;
  ctx.fillStyle = "rgba(245, 198, 98, 0.12)";
  fillPixelCircle(ctx, g1x + 12, g1y - 6, 36, 2);

  // TWO COUNTER-ROTATING INTERLOCKING GLOWING BRASS CLOCKWORK GEARS
  const g1Teeth = 14;
  const g1Angle = time * 0.44;
  const g2x = g1x + 33;
  const g2y = g1y - 17;
  const g2Teeth = 10;
  const g2Angle = -g1Angle * (g1Teeth / g2Teeth) + Math.PI / g2Teeth;

  drawPixelGear(ctx, g1x, g1y, 21, 14, g1Teeth, g1Angle, "#c49a47", "#fae094", "#4a361a", "#6be8f0");
  drawPixelGear(ctx, g2x, g2y, 15, 9, g2Teeth, g2Angle, "#a8763e", "#f0ba6e", "#3b2716", "#c94a59");
}

/** Crisp pixel-by-pixel clockwork gear with teeth, rim, spokes, and glowing jewel bearing. */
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

  // 2. Pixel ring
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

  // 4. Center hub & glowing jewel bearing
  ctx.fillStyle = shadeCol;
  ctx.fillRect(cx - 4, cy - 4, 9, 9);
  ctx.fillStyle = hiCol;
  ctx.fillRect(cx - 3, cy - 3, 7, 7);
  ctx.fillStyle = jewelCol;
  ctx.fillRect(cx - 1, cy - 1, 3, 3);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(cx - 1, cy - 1, 1, 1);
}

/** Cavern foreground props: animated dripping water droplets + ripples, crystal floor clusters, sconces. */
function drawCavernForeground(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  // 1. Animated dripping cave water droplets falling from stalactites into tiny ground ripples!
  const drips = [
    { x: 1648, tipY: 28, period: 2.9, offset: 0.2 },
    { x: 1756, tipY: 31, period: 3.4, offset: 1.5 },
    { x: 1938, tipY: 29, period: 2.7, offset: 0.8 },
    { x: 2046, tipY: 33, period: 3.2, offset: 2.1 },
    { x: 2138, tipY: 27, period: 3.6, offset: 0.4 },
    { x: 2304, tipY: 30, period: 2.8, offset: 1.9 },
    { x: 2368, tipY: 26, period: 3.1, offset: 1.1 },
  ];

  for (const d of drips) {
    const sx = Math.round(d.x - camX);
    if (sx < -16 || sx > viewW + 16) continue;
    const cycle = (time + d.offset) % d.period;
    const swellTime = 0.55;
    const fallTime = 0.92;
    const rippleTime = 0.45;

    if (cycle < swellTime) {
      // Growing water droplet clinging to the stalactite tip
      const t = cycle / swellTime;
      const h = t > 0.55 ? 2 : 1;
      ctx.fillStyle = "#8eeeff";
      ctx.fillRect(sx, d.tipY, 1, h);
    } else if (cycle < swellTime + fallTime) {
      // Accelerating falling droplet (u^2 gravity curve)
      const u = (cycle - swellTime) / fallTime;
      const dy = Math.round(d.tipY + u * u * (GROUND_Y - d.tipY - 2));
      ctx.fillStyle = "#c8f8ff";
      ctx.fillRect(sx, dy, 1, 3);
      ctx.fillStyle = "rgba(107, 232, 240, 0.45)";
      ctx.fillRect(sx, dy - 2, 1, 2);
    } else if (cycle < swellTime + fallTime + rippleTime) {
      // Expanding tiny ground water ripple + 2 pixel splash flecks!
      const u = (cycle - swellTime - fallTime) / rippleTime;
      const r = Math.round(2 + u * 7);
      const a = (1 - u) * 0.78;
      ctx.fillStyle = `rgba(138, 242, 255, ${a.toFixed(2)})`;
      ctx.fillRect(sx - r, GROUND_Y - 1, 2, 1);
      ctx.fillRect(sx + r - 1, GROUND_Y - 1, 2, 1);
      if (u < 0.45) {
        const hop = Math.round(Math.sin((u / 0.45) * Math.PI) * 4);
        ctx.fillRect(sx - 2 - Math.round(u * 6), GROUND_Y - 2 - hop, 1, 1);
        ctx.fillRect(sx + 2 + Math.round(u * 6), GROUND_Y - 2 - hop, 1, 1);
      }
    }
  }

  // 2. Ground-level glowing cavern crystal clusters & stalagmite accents
  const floorCrystals: Array<{ x: number; kind: "cyan" | "violet" | "amber" }> = [
    { x: 1628, kind: "cyan" },
    { x: 1712, kind: "violet" },
    { x: 1968, kind: "cyan" },
    { x: 2076, kind: "violet" },
    { x: 2334, kind: "amber" },
    { x: 2386, kind: "cyan" },
  ];
  for (let i = 0; i < floorCrystals.length; i++) {
    const fc = floorCrystals[i]!;
    const sx = Math.round(fc.x - camX);
    if (sx < -20 || sx > viewW + 20) continue;
    drawWallCrystalCluster(ctx, sx, GROUND_Y - 2, fc.kind, time + i * 1.5);
  }

  // 3. Pintboard cellar warm iron candle sconces & Lotbook brass vault floor lanterns
  const warmSconces = [1796, 1906, 2158, 2262];
  for (let i = 0; i < warmSconces.length; i++) {
    const sx = Math.round(warmSconces[i]! - camX);
    if (sx < -16 || sx > viewW + 16) continue;
    const isBrass = i >= 2;
    const pulse = 0.85 + 0.15 * Math.sin(time * 4.2 + i * 1.9);
    // Stand
    ctx.fillStyle = isBrass ? "#4a381b" : "#221a21";
    ctx.fillRect(sx - 2, GROUND_Y - 3, 5, 3);
    ctx.fillRect(sx, GROUND_Y - 22, 1, 19);
    ctx.fillStyle = isBrass ? "#c9a050" : "#4d3838";
    ctx.fillRect(sx - 2, GROUND_Y - 22, 5, 2);
    // Lantern / candle flame
    ctx.fillStyle = `rgba(255, 196, 98, ${(0.22 * pulse).toFixed(2)})`;
    ctx.fillRect(sx - 5, GROUND_Y - 30, 11, 10);
    ctx.fillStyle = isBrass ? "#ffd97d" : "#f5a642";
    ctx.fillRect(sx - 2, GROUND_Y - 27, 5, 5);
    ctx.fillStyle = "#fff8d6";
    ctx.fillRect(sx - 1, GROUND_Y - 26, 3, 3);
  }
}

/* ============================================================================
 * BIOME 4 — AURORA SUMMIT (2420..3020)
 * Snowy High-Altitude Alpine Peak!
 * ========================================================================== */

function drawSummitFar(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  _time: number,
): void {
  const base = parallaxX(2720, camX, viewW, 0.20);
  if (base < -380 || base > viewW + 380) return;

  // Towering snow-capped jagged alpine mountain peaks!
  const peaks: Array<[number, number, number, number]> = [
    [-210, 86, 104, 0.34],
    [-125, 112, 134, 0.38],
    [-32, 92, 108, 0.32],
    [58, 124, 144, 0.40],
    [154, 102, 118, 0.36],
    [238, 88, 96, 0.30],
  ];

  for (const [offset, w, h, snowRatio] of peaks) {
    const peakX = base + offset;
    if (peakX + w < -20 || peakX - w > viewW + 20) continue;
    const snowRows = Math.round(h * snowRatio);

    for (let row = 0; row < h; row += 2) {
      // Jagged alpine crag wobble along the slopes
      const wobble = Math.round(Math.sin(row * 0.22 + offset) * 2.5);
      const span = Math.max(2, Math.round((row / h) * w) + wobble);
      const leftEdge = peakX - Math.floor(span / 2);
      const y = GROUND_Y - h + row;

      // Shadowed alpine rock slope (right side deeper navy)
      ctx.fillStyle = "#0e1a33";
      ctx.fillRect(leftEdge, y, span, 2);
      ctx.fillStyle = "#162a4d";
      ctx.fillRect(leftEdge, y, Math.max(2, Math.floor(span * 0.48)), 2);

      // Crisp jagged snowcaps crowning the upper mountain!
      const snowCut = snowRows + Math.round(Math.sin(leftEdge * 0.35 + row * 0.1) * 5);
      if (row < snowCut) {
        const snowW = Math.max(2, Math.floor(span * 0.62));
        // Shaded ice-blue snow on right face
        ctx.fillStyle = "#8cb8db";
        ctx.fillRect(leftEdge, y, span, 2);
        // Bright crisp moonlit snow on left face
        ctx.fillStyle = "#e8f6ff";
        ctx.fillRect(leftEdge, y, snowW, 2);
        // Subtle emerald aurora sheen on very top ridge
        if (row < 14) {
          ctx.fillStyle = "rgba(136, 250, 218, 0.42)";
          ctx.fillRect(leftEdge, y, Math.max(2, Math.floor(snowW * 0.55)), 2);
        }
      }
    }
  }
}

function drawSummitMid(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  _time: number,
): void {
  // Closer snow-dusted rocky ridge behind the alpine pines
  const ridgeBase = parallaxX(2720, camX, viewW, 0.34) - 240;
  for (let i = 0; i < 480; i += 6) {
    const x = ridgeBase + i;
    if (x < -10 || x > viewW + 10) continue;
    const h = 30 + Math.round(Math.sin(i * 0.032) * 14 + Math.cos(i * 0.07) * 6);
    const y = GROUND_Y - h;
    ctx.fillStyle = "#12223d";
    ctx.fillRect(x, y, 6, h);
    ctx.fillStyle = "#9ec7e3";
    ctx.fillRect(x, y, 6, 2);
  }

  // Frost-dusted snow-laden pine trees across the summit ridge
  const pines = [
    { anchor: 2435, h: 42 },
    { anchor: 2486, h: 54 },
    { anchor: 2538, h: 38 },
    { anchor: 2592, h: 60 },
    { anchor: 2648, h: 48 },
    { anchor: 2704, h: 40 },
    { anchor: 2762, h: 56 },
    { anchor: 2820, h: 64 },
    { anchor: 2882, h: 50 },
    { anchor: 2942, h: 58 },
    { anchor: 2995, h: 46 },
  ];

  for (let i = 0; i < pines.length; i++) {
    const p = pines[i]!;
    const px = parallaxX(p.anchor, camX, viewW, 0.48);
    if (px < -30 || px > viewW + 30) continue;
    drawSnowyPixelPine(
      ctx,
      px,
      GROUND_Y,
      p.h,
      i % 2 === 0 ? "#10243d" : "#16304d",
      "#d8eefc",
      "#7bb5cf",
    );
  }
}

function drawSnowyPixelPine(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  height: number,
  bodyCol: string,
  snowCol: string,
  shadeSnowCol: string,
): void {
  // Trunk
  ctx.fillStyle = "#1a1a2b";
  ctx.fillRect(cx - 2, baseY - 8, 4, 8);

  // Tiered frost-dusted snow-laden evergreen boughs
  const tiers = Math.max(4, Math.floor(height / 8));
  for (let t = 0; t < tiers; t++) {
    const u = t / tiers;
    const w = 5 + Math.round(u * 22);
    const ty = baseY - height + Math.round(u * (height - 10));
    const th = 7;
    const lx = cx - Math.floor(w / 2);

    ctx.fillStyle = bodyCol;
    ctx.fillRect(lx, ty, w, th);

    // Thick crisp snow blanket resting on each pine bough!
    ctx.fillStyle = shadeSnowCol;
    ctx.fillRect(lx, ty, w, 2);
    ctx.fillStyle = snowCol;
    ctx.fillRect(lx, ty, Math.max(3, Math.floor(w * 0.65)), 2);
    // Little snowy drips on bough corners
    ctx.fillRect(lx, ty + 2, 2, 1);
    ctx.fillRect(lx + w - 2, ty + 2, 2, 1);
  }

  // Snow-capped evergreen spire tip
  ctx.fillStyle = snowCol;
  ctx.fillRect(cx - 1, baseY - height - 2, 2, 3);
}

function drawSummitDeckProps(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  _time: number,
): void {
  // Timber lookout deck support stilts & railing aligned to y = 146 (framing the summit platform & telescope!)
  const deckWorldLeft = 2700;
  const deckW = 160;
  const deckY = 146;
  const deckLeft = Math.round(deckWorldLeft - camX);

  if (deckLeft + deckW >= -24 && deckLeft <= viewW + 24) {
    // Support timber stilts down to alpine ground
    for (const off of [10, 56, 104, 148]) {
      ctx.fillStyle = "#33221a";
      ctx.fillRect(deckLeft + off, deckY + 10, 4, GROUND_Y - (deckY + 10));
      ctx.fillStyle = "#543828";
      ctx.fillRect(deckLeft + off, deckY + 10, 1, GROUND_Y - (deckY + 10));
    }
    // Cross-brace timber beam
    ctx.fillStyle = "#3d291e";
    ctx.fillRect(deckLeft + 12, deckY + 26, deckW - 24, 2);

    // Back lookout wooden railing with frost-dusted top rail
    ctx.fillStyle = "#5c3d29";
    ctx.fillRect(deckLeft + 4, deckY - 11, deckW - 8, 2);
    ctx.fillStyle = "#d4ecfc"; // subtle frost on top of wooden rail!
    ctx.fillRect(deckLeft + 5, deckY - 12, deckW - 10, 1);
    for (let rx = deckLeft + 6; rx <= deckLeft + deckW - 8; rx += 16) {
      ctx.fillStyle = "#4a3121";
      ctx.fillRect(rx, deckY - 11, 2, 11);
    }
  }

  // Brass stargazing telescope at exact world coordinates (x = 2835, y = 146)
  const tx = Math.round(2835 - camX);
  const ty = 146;
  if (tx >= -24 && tx <= viewW + 24) {
    // Wooden tripod legs planted cleanly on y = 146
    ctx.fillStyle = "#4d3221";
    ctx.fillRect(tx - 5, ty - 6, 2, 6);
    ctx.fillRect(tx - 3, ty - 11, 2, 6);
    ctx.fillRect(tx + 3, ty - 6, 2, 6);
    ctx.fillRect(tx + 1, ty - 11, 2, 6);
    ctx.fillRect(tx - 1, ty - 13, 2, 13);
    // Brass yoke mount
    ctx.fillStyle = "#9c7532";
    ctx.fillRect(tx - 2, ty - 14, 4, 2);
    // Gleaming brass optical tube angled up-right toward the aurora & stars
    ctx.fillStyle = "#c99e4b";
    ctx.fillRect(tx - 4, ty - 15, 5, 3);
    ctx.fillRect(tx, ty - 17, 6, 3);
    ctx.fillRect(tx + 5, ty - 19, 6, 4);
    // Specular gold top highlight & cyan objective lens glint
    ctx.fillStyle = "#fae094";
    ctx.fillRect(tx - 3, ty - 15, 4, 1);
    ctx.fillRect(tx + 1, ty - 17, 5, 1);
    ctx.fillRect(tx + 6, ty - 19, 4, 1);
    ctx.fillStyle = "#8ce8dc";
    ctx.fillRect(tx + 11, ty - 19, 1, 3);
  }

  // Sentinel foreground frost-dusted pines flanking the summit
  for (const [px, h] of [
    [2472, 44],
    [2558, 38],
    [2916, 54],
    [2972, 46],
  ] as const) {
    const sx = Math.round(px - camX);
    if (sx < -26 || sx > viewW + 26) continue;
    drawSnowyPixelPine(ctx, sx, GROUND_Y, h, "#0d1d33", "#e2f3ff", "#7daec9");
  }
}

/** Gentle continuous falling pixel snowflakes across the Aurora Summit (2420..3020). */
function drawSummitSnowfall(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  const snowStart = Math.max(0, Math.round(CAVERN_END - 12 - camX));
  if (snowStart >= viewW) return;

  const spanW = SUMMIT_END - CAVERN_END + 40;
  const flakeCount = 72;

  for (let i = 0; i < flakeCount; i++) {
    const speedY = 14 + (i % 5) * 4.5;
    const driftX = -6 - (i % 3) * 2.5;
    const startWx = CAVERN_END + hash01(i * 41.3) * spanW;
    const startY = hash01(i * 17.9) * GROUND_Y;

    const rawWx = startWx + time * driftX + Math.sin(time * 1.4 + i * 2.1) * 5;
    const wx = CAVERN_END + ((((rawWx - CAVERN_END) % spanW) + spanW) % spanW);
    const sx = Math.round(wx - camX);
    if (sx < snowStart || sx > viewW + 2) continue;

    const sy = Math.round((startY + time * speedY) % (GROUND_Y - 1));
    // Soft fade right at cavern mouth exit
    const edgeFade = smoothstep(CAVERN_END - 6, CAVERN_END + 36, wx);
    const big = i % 7 === 0;
    const alpha = (big ? 0.9 : 0.65) * edgeFade;
    if (alpha < 0.05) continue;

    ctx.fillStyle = `rgba(235, 248, 255, ${alpha.toFixed(2)})`;
    ctx.fillRect(sx, sy, big ? 2 : 1, big ? 2 : 1);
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
  const signs: Array<{
    x: number;
    label: string;
    accent: string;
    boardBg: string;
    postCol: string;
    frost?: boolean;
  }> = [
    { x: 46, label: "BROOKLYN", accent: "#f0b26a", boardBg: "#2a2333", postCol: "#5c3f2e" },
    { x: 658, label: "REDWOODS", accent: "#52b882", boardBg: "#2d1d17", postCol: "#6b3e2b" },
    { x: 1598, label: "CAVERNS", accent: "#6be8f0", boardBg: "#1b1e33", postCol: "#434866" },
    {
      x: 2442,
      label: "SUMMIT",
      accent: "#7ef2c8",
      boardBg: "#18243b",
      postCol: "#594030",
      frost: true,
    },
  ];

  for (const s of signs) {
    const sx = Math.round(s.x - camX);
    if (sx < -50 || sx > viewW + 50) continue;
    const tw = measurePixelText(s.label);
    const bw = tw + 8;
    const bx = sx - Math.floor(bw / 2);
    const by = GROUND_Y - 22;

    // Sign post
    ctx.fillStyle = "#1a1418";
    ctx.fillRect(sx - 1, GROUND_Y - 13, 3, 13);
    ctx.fillStyle = s.postCol;
    ctx.fillRect(sx, GROUND_Y - 13, 1, 13);

    // Crisp pixel signboard with biome accent bar
    ctx.fillStyle = "#121018";
    ctx.fillRect(bx - 1, by - 1, bw + 2, 11);
    ctx.fillStyle = s.boardBg;
    ctx.fillRect(bx, by, bw, 9);
    ctx.fillStyle = s.accent;
    ctx.fillRect(bx, by, bw, 1);

    // Subtle snow dusting on top of the SUMMIT sign
    if (s.frost) {
      ctx.fillStyle = "#e8f6ff";
      ctx.fillRect(bx, by - 2, bw - 3, 1);
      ctx.fillRect(bx + 2, by - 3, 5, 1);
    }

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
