/**
 * Level geometry, rich pixel-art platforms, bounce pads, animated landmark shrines,
 * and crisp in-world milestone signboards.
 * World coordinate system: logical height = 240px, ground sits at y = 200px.
 */
import type { BiomeId } from "../data/site";
import { drawWorldBackdrop, drawWorldForegroundProps } from "./scenery";
import { drawPixelText, measurePixelText } from "./sprites";

export { drawWorldBackdrop, drawWorldForegroundProps };

export const WORLD_WIDTH = 2880;
export const VIEW_H = 240;
export const GROUND_Y = 200;

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  style: "brick" | "stone" | "steel" | "mat" | "brass" | "wood" | "earth";
  oneWay?: boolean;
  tint?: string;
  accent?: string;
  plate2?: string;
  fireEscape?: boolean;
}

export interface BouncePad {
  x: number;
  y: number;
  w: number;
  power: number;
  biome: BiomeId;
}

export const PLATFORMS: Platform[] = [
  // Continuous ground segments across the whole world (no frustrating pits)
  { x: 0, y: GROUND_Y, w: 640, h: 50, style: "brick" },
  { x: 640, y: GROUND_Y, w: 940, h: 50, style: "stone" },
  { x: 1580, y: GROUND_Y, w: 780, h: 50, style: "wood" },
  { x: 2360, y: GROUND_Y, w: 540, h: 50, style: "earth" },

  // Biome 1 — Brooklyn rooftop & brick fire-escape ledges
  { x: 255, y: 174, w: 76, h: 10, style: "brick", oneWay: true, fireEscape: true },
  { x: 375, y: 152, w: 148, h: 12, style: "brick", oneWay: true, fireEscape: true },
  { x: 548, y: 172, w: 64, h: 10, style: "steel", oneWay: true, fireEscape: true },

  // Biome 2 — Company History stepped terraces (BrightRoll -> Swiftype -> Mutiny -> Komodo)
  { x: 725, y: 170, w: 120, h: 12, style: "steel", oneWay: true, accent: "#72d6c9" },
  { x: 878, y: 158, w: 46, h: 8, style: "stone", oneWay: true, accent: "#72d6c9" },
  { x: 945, y: 146, w: 120, h: 12, style: "steel", oneWay: true, accent: "#6bb5f0" },
  { x: 1098, y: 138, w: 44, h: 8, style: "stone", oneWay: true, accent: "#6bb5f0" },
  { x: 1165, y: 132, w: 120, h: 12, style: "steel", oneWay: true, accent: "#c792ea" },
  { x: 1318, y: 124, w: 44, h: 8, style: "stone", oneWay: true, accent: "#c792ea" },
  { x: 1378, y: 118, w: 138, h: 14, style: "stone", oneWay: true, accent: "#f0b26a" },

  // Biome 3 — Projects: genuine two-plate Pintboard beermats & Lotbook brass escapement terraces
  {
    x: 1685,
    y: 174,
    w: 56,
    h: 11,
    style: "mat",
    oneWay: true,
    tint: "#eee0ca",
    accent: "#241d20",
    plate2: "#c8553d",
  },
  {
    x: 1760,
    y: 152,
    w: 148,
    h: 13,
    style: "mat",
    oneWay: true,
    tint: "#f2e7d5",
    accent: "#241d20",
    plate2: "#d96b43",
  },
  {
    x: 1938,
    y: 170,
    w: 54,
    h: 11,
    style: "mat",
    oneWay: true,
    tint: "#dde4d6",
    accent: "#212924",
    plate2: "#457a54",
  },
  { x: 2016, y: 156, w: 54, h: 11, style: "brass", oneWay: true, accent: "#d9b15f" },
  { x: 2088, y: 140, w: 140, h: 13, style: "brass", oneWay: true, accent: "#f0cc7a" },
  { x: 2254, y: 168, w: 58, h: 10, style: "wood", oneWay: true },

  // Biome 4 — Summit timber lookout deck
  { x: 2450, y: 176, w: 72, h: 10, style: "wood", oneWay: true },
  { x: 2545, y: 156, w: 176, h: 12, style: "wood", oneWay: true, accent: "#f7d070" },
];

export const BOUNCE_PADS: BouncePad[] = [
  { x: 668, y: GROUND_Y - 6, w: 22, power: -245, biome: "career" },
  { x: 1625, y: GROUND_Y - 6, w: 22, power: -245, biome: "projects" },
  { x: 2402, y: GROUND_Y - 6, w: 22, power: -235, biome: "summit" },
];

const LANDMARK_LABELS: Record<string, string> = {
  intro: "START",
  about: "ABOUT",
  brightroll: "BRIGHTROLL",
  swiftype: "SWIFTYPE",
  mutiny: "MUTINY",
  komodo: "KOMODO",
  pintboard: "PINTBOARD",
  lotbook: "LOTBOOK",
  contact: "SUMMIT",
};

const LANDMARK_ACCENTS: Record<string, string> = {
  intro: "#f0b26a",
  about: "#f0b26a",
  brightroll: "#72d6c9",
  swiftype: "#6bb5f0",
  mutiny: "#c792ea",
  komodo: "#f0b26a",
  pintboard: "#f2a65a",
  lotbook: "#e8c474",
  contact: "#f7d070",
};

export function drawPlatforms(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
): void {
  for (const p of PLATFORMS) {
    const x = Math.round(p.x - camX);
    if (x + p.w < -16 || x > viewW + 16) continue;
    const y = Math.round(p.y);

    if (p.style === "brick") {
      // Optional Brooklyn iron fire-escape railing behind ledge
      if (p.fireEscape) {
        ctx.fillStyle = "#1c1f2b";
        ctx.fillRect(x + 2, y - 8, p.w - 4, 1);
        ctx.fillRect(x + 2, y - 4, p.w - 4, 1);
        for (let rx = x + 3; rx <= x + p.w - 4; rx += 9) {
          ctx.fillRect(rx, y - 8, 1, 8);
        }
        // Subtle steel highlight on top rail
        ctx.fillStyle = "#3a4054";
        ctx.fillRect(x + 2, y - 8, p.w - 4, 1);
      }

      ctx.fillStyle = "#4d2f35";
      ctx.fillRect(x, y, p.w, p.h);
      // Warm sandstone/brick coping top bevel
      ctx.fillStyle = "#915d5a";
      ctx.fillRect(x, y, p.w, 2);
      ctx.fillStyle = "#734648";
      ctx.fillRect(x, y + 2, p.w, 1);
      // Brick courses & staggered mortar joints
      ctx.fillStyle = "#331e24";
      for (let by = y + 5; by < y + Math.min(p.h, 28); by += 5) {
        ctx.fillRect(x, by, p.w, 1);
        const shift = ((by - y) / 5) % 2 === 0 ? 0 : 6;
        for (let bx = x + shift; bx < x + p.w; bx += 12) {
          ctx.fillRect(bx, by - 4, 1, 4);
        }
      }
      // Crisp underside shadow on floating ledges
      if (p.oneWay) {
        ctx.fillStyle = "#1f1318";
        ctx.fillRect(x, y + p.h - 2, p.w, 2);
      }
    } else if (p.style === "stone") {
      ctx.fillStyle = "#223442";
      ctx.fillRect(x, y, p.w, p.h);
      // Crisp colored top terrace trim
      ctx.fillStyle = p.accent ?? "#5a7f94";
      ctx.fillRect(x, y, p.w, 2);
      ctx.fillStyle = "#365063";
      ctx.fillRect(x, y + 2, p.w, 2);
      // Chiseled ashlar stone blocks
      ctx.fillStyle = "#16232e";
      for (let bx = x + 12; bx < x + p.w; bx += 18) {
        ctx.fillRect(bx, y + 4, 1, Math.min(p.h - 4, 18));
      }
      if (p.h > 10) {
        ctx.fillRect(x, y + 10, p.w, 1);
      }
      if (p.oneWay) {
        ctx.fillStyle = "#111b24";
        ctx.fillRect(x + 2, y + p.h - 2, p.w - 4, 2);
      }
    } else if (p.style === "steel") {
      if (p.fireEscape) {
        ctx.fillStyle = "#232a38";
        ctx.fillRect(x + 2, y - 7, p.w - 4, 1);
        for (let rx = x + 4; rx <= x + p.w - 5; rx += 10) {
          ctx.fillRect(rx, y - 7, 1, 7);
        }
      }
      ctx.fillStyle = "#243140";
      ctx.fillRect(x, y, p.w, p.h);
      // Glowing career terrace accent rail
      ctx.fillStyle = p.accent ?? "#86a8bf";
      ctx.fillRect(x, y, p.w, 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      ctx.fillRect(x + 2, y, p.w - 4, 1);
      // Industrial steel truss cutouts
      ctx.fillStyle = "#151d26";
      for (let bx = x + 5; bx < x + p.w - 6; bx += 10) {
        ctx.fillRect(bx, y + 4, 5, Math.max(3, p.h - 6));
      }
      ctx.fillStyle = "#111820";
      ctx.fillRect(x, y + p.h - 1, p.w, 1);
    } else if (p.style === "mat") {
      // Genuine Pintboard printed two-plate letterpress beermat platform!
      const card = p.tint ?? "#f2e7d5";
      const ink1 = p.accent ?? "#241d20";
      const ink2 = p.plate2 ?? "#d96b43";

      // Rounded-corner dark outline
      ctx.fillStyle = "#1a1315";
      ctx.fillRect(x + 2, y - 1, p.w - 4, p.h + 2);
      ctx.fillRect(x, y + 1, p.w, p.h - 2);
      ctx.fillRect(x + 1, y, p.w - 2, p.h);

      // Warm heavy letterpress pulp-board card body
      ctx.fillStyle = card;
      ctx.fillRect(x + 2, y, p.w - 4, p.h);
      ctx.fillRect(x + 1, y + 1, p.w - 2, p.h - 2);
      // Crisp light upper deckle edge
      ctx.fillStyle = "#fff9ef";
      ctx.fillRect(x + 3, y, p.w - 6, 1);

      // Second plate (offset +1px right, +1px down — authentic two-plate print!)
      ctx.fillStyle = ink2;
      ctx.fillRect(x + 6, y + 4, p.w - 11, 2);
      // Printed emblem block on left & right of mat
      ctx.fillRect(x + 6, y + 3, 5, 5);
      if (p.w > 90) {
        ctx.fillRect(x + p.w - 11, y + 3, 5, 5);
        // Center cut-pint mini crest on wide Pintboard terrace mat
        const mid = x + Math.floor(p.w / 2);
        ctx.fillRect(mid + 1, y + 3, 4, 5);
      }

      // First plate (dark stout ink overprint!)
      ctx.fillStyle = ink1;
      ctx.fillRect(x + 5, y + 3, p.w - 11, 1);
      ctx.fillRect(x + 5, y + 7, p.w - 11, 1);
      ctx.fillRect(x + 5, y + 3, 4, 4);
      if (p.w > 90) {
        ctx.fillRect(x + p.w - 12, y + 3, 4, 4);
        const mid = x + Math.floor(p.w / 2);
        ctx.fillRect(mid - 3, y + 3, 4, 5);
      }

      // Soft warm card bevel underside
      ctx.fillStyle = "rgba(42, 30, 26, 0.24)";
      ctx.fillRect(x + 2, y + p.h - 2, p.w - 4, 2);
    } else if (p.style === "brass") {
      // Lotbook horology brass riveted escapement platform!
      ctx.fillStyle = "#1d160c";
      ctx.fillRect(x - 1, y, p.w + 2, p.h);
      // Dark bronze body
      ctx.fillStyle = "#594322";
      ctx.fillRect(x, y, p.w, p.h);
      // Burnished brass top plate & specular sheen
      ctx.fillStyle = p.accent ?? "#f0cc7a";
      ctx.fillRect(x, y, p.w, 3);
      ctx.fillStyle = "#fff1c2";
      ctx.fillRect(x + 2, y, p.w - 4, 1);
      // Recessed channel + brass rivets
      ctx.fillStyle = "#3a2b15";
      ctx.fillRect(x + 3, y + 5, p.w - 6, 4);
      for (let bx = x + 6; bx < x + p.w - 6; bx += 12) {
        ctx.fillStyle = "#d9b15f";
        ctx.fillRect(bx, y + 6, 2, 2);
        ctx.fillStyle = "#261b0c";
        ctx.fillRect(bx + 1, y + 7, 1, 1);
      }
      // Subtle escapement gear teeth along the underside!
      if (p.oneWay) {
        ctx.fillStyle = "#8a6b35";
        for (let tx = x + 4; tx < x + p.w - 4; tx += 8) {
          ctx.fillRect(tx, y + p.h, 4, 2);
        }
      }
    } else if (p.style === "wood") {
      ctx.fillStyle = "#4d3324";
      ctx.fillRect(x, y, p.w, p.h);
      // Warm timber top plank highlight
      ctx.fillStyle = p.accent ?? "#9c6d49";
      ctx.fillRect(x, y, p.w, 2);
      ctx.fillStyle = "#734e35";
      ctx.fillRect(x, y + 2, p.w, 2);
      // Plank seams & iron nail heads
      ctx.fillStyle = "#2e1d14";
      for (let bx = x + 14; bx < x + p.w - 2; bx += 16) {
        ctx.fillRect(bx, y + 2, 1, Math.min(p.h - 2, 18));
        ctx.fillRect(bx - 3, y + 4, 1, 1);
        ctx.fillRect(bx + 2, y + 4, 1, 1);
      }
      if (p.oneWay) {
        ctx.fillStyle = "#261710";
        ctx.fillRect(x, y + p.h - 2, p.w, 2);
      }
    } else {
      // Summit starry alpine earth + pine moss + grass blades
      ctx.fillStyle = "#162136";
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = "#2a4559";
      ctx.fillRect(x, y, p.w, 5);
      ctx.fillStyle = "#4f8c7a";
      ctx.fillRect(x, y, p.w, 2);
      // Tiny pebbles in soil
      ctx.fillStyle = "#243552";
      for (let bx = x + 8; bx < x + p.w - 6; bx += 19) {
        ctx.fillRect(bx, y + 9 + (bx % 5), 3, 2);
      }
      // Crisp pine-meadow grass tufts
      for (let bx = x + 3; bx < x + p.w - 3; bx += 7) {
        ctx.fillStyle = bx % 2 === 0 ? "#70b89e" : "#4f8c7a";
        ctx.fillRect(bx, y - 2, 1, 2);
        ctx.fillRect(bx + 1, y - 1, 1, 1);
      }
    }
  }
}

export function drawBouncePads(
  ctx: CanvasRenderingContext2D,
  camX: number,
  time: number,
): void {
  const pulse = Math.sin(time * 5.2) > 0 ? 1 : 0;
  for (const pad of BOUNCE_PADS) {
    const x = Math.round(pad.x - camX);
    const y = Math.round(pad.y);
    // Metal housing base
    ctx.fillStyle = "#1a1f2e";
    ctx.fillRect(x, y + 3, pad.w, 3);
    // Coiled spring
    ctx.fillStyle = "#7a8da3";
    ctx.fillRect(x + 5, y + 1, 2, 2);
    ctx.fillRect(x + pad.w - 7, y + 1, 2, 2);
    // Glowing amber spring cap
    ctx.fillStyle = "#d98236";
    ctx.fillRect(x + 2, y - pulse, pad.w - 4, 3);
    ctx.fillStyle = "#ffe39c";
    ctx.fillRect(x + 3, y - pulse, pad.w - 6, 1);
    // Animated upward chevron indicator
    const mid = x + Math.floor(pad.w / 2);
    const cy = y - 6 - Math.round((time * 8) % 3);
    ctx.fillStyle = "rgba(255, 244, 212, 0.85)";
    ctx.fillRect(mid, cy, 1, 1);
    ctx.fillRect(mid - 1, cy + 1, 3, 1);
    ctx.fillRect(mid - 2, cy + 2, 1, 1);
    ctx.fillRect(mid + 2, cy + 2, 1, 1);
  }
}

export function drawLandmarkProp(
  ctx: CanvasRenderingContext2D,
  prop: string,
  worldX: number,
  worldY: number,
  camX: number,
  active: boolean,
  discovered: boolean,
  time: number,
  landmarkId?: string,
): void {
  const x = Math.round(worldX - camX);
  const y = Math.round(worldY);
  const bob = Math.round(Math.sin(time * 3.2 + worldX * 0.02));
  const id = landmarkId ?? prop;
  const accent = LANDMARK_ACCENTS[id] ?? "#ffe39c";

  // 1. Render the custom pixel-art shrine / landmark prop
  if (prop === "signpost") {
    // Brooklyn start signpost planted solidly into GROUND_Y
    const base = Math.max(y, GROUND_Y);
    ctx.fillStyle = "#2b1d17";
    ctx.fillRect(x - 1, base - 22, 3, 22);
    ctx.fillStyle = "#5c3f2e";
    ctx.fillRect(x, base - 22, 1, 22);
    // Pointing directional arrow sign board (pointing right!)
    ctx.fillStyle = "#1f1612";
    ctx.fillRect(x - 10, base - 21, 21, 9);
    ctx.fillStyle = "#d4a977";
    ctx.fillRect(x - 9, base - 20, 18, 7);
    // Arrow tip
    ctx.fillStyle = "#d4a977";
    ctx.fillRect(x + 9, base - 19, 2, 5);
    ctx.fillRect(x + 11, base - 18, 1, 3);
    // Carved lettering lines
    ctx.fillStyle = "#3a251a";
    ctx.fillRect(x - 7, base - 18, 13, 1);
    ctx.fillRect(x - 7, base - 16, 10, 1);
    // Warm tiny lantern perched on top
    ctx.fillStyle = "#ffe299";
    ctx.fillRect(x - 1, base - 25, 3, 3);
  } else if (prop === "brownstone") {
    // Greenpoint stoop lamp & wrought-iron stoop pillar
    const glow = active ? 0.32 : discovered ? 0.22 : 0.14;
    ctx.fillStyle = `rgba(247, 198, 112, ${glow})`;
    ctx.fillRect(x - 9, y - 31, 19, 17);
    ctx.fillStyle = "#262836";
    ctx.fillRect(x - 2, y - 4, 5, 4);
    ctx.fillRect(x - 1, y - 22, 3, 18);
    ctx.fillStyle = "#3e4257";
    ctx.fillRect(x - 4, y - 27, 9, 1);
    ctx.fillRect(x - 3, y - 28, 7, 1);
    ctx.fillStyle = "#f5b85b";
    ctx.fillRect(x - 3, y - 26, 7, 6);
    ctx.fillStyle = "#fff5d1";
    ctx.fillRect(x - 1, y - 25, 3, 4);
  } else if (prop === "broadcast") {
    // BrightRoll: pixel broadcast antenna tower with animated pulsing cyan signal rings!
    // Lattice mast
    ctx.fillStyle = "#2c3e4f";
    ctx.fillRect(x - 4, y - 4, 9, 4);
    ctx.fillRect(x - 3, y - 10, 7, 6);
    ctx.fillRect(x - 2, y - 18, 5, 8);
    ctx.fillRect(x - 1, y - 26, 3, 8);
    // Cross-braces highlight
    ctx.fillStyle = "#628299";
    ctx.fillRect(x - 2, y - 9, 5, 1);
    ctx.fillRect(x - 1, y - 16, 3, 1);
    ctx.fillRect(x - 6, y - 20, 13, 2);
    ctx.fillRect(x - 4, y - 24, 9, 1);

    // Pulsing emitter bulb
    const emitY = y - 28;
    ctx.fillStyle = "#72d6c9";
    ctx.fillRect(x - 1, emitY, 3, 3);
    ctx.fillStyle = "#e8fffa";
    ctx.fillRect(x, emitY + 1, 1, 1);

    // Animated expanding pixel cyan signal rings!
    for (let ring = 0; ring < 2; ring++) {
      const phase = (time * 0.9 + ring * 0.5) % 1;
      const r = Math.round(4 + phase * 14);
      const a = (1 - phase) * (active ? 0.9 : 0.55);
      ctx.fillStyle = `rgba(114, 214, 201, ${a.toFixed(2)})`;
      // Draw crisp pixel arc brackets left & right + top
      for (let seg = -3; seg <= 3; seg++) {
        const angL = Math.PI + seg * 0.22;
        const angR = seg * 0.22;
        ctx.fillRect(Math.round(x + Math.cos(angL) * r), Math.round(emitY + 1 + Math.sin(angL) * r), 1, 1);
        ctx.fillRect(Math.round(x + Math.cos(angR) * r), Math.round(emitY + 1 + Math.sin(angR) * r), 1, 1);
      }
    }
  } else if (prop === "search") {
    // Swiftype: glowing pixel magnifying-lens beacon!
    // Soft cyan search aura
    const aura = active ? 0.24 : 0.14;
    ctx.fillStyle = `rgba(107, 181, 240, ${aura})`;
    ctx.fillRect(x - 10, y - 30, 20, 18);

    // Sleek steel pedestal & angled handle
    ctx.fillStyle = "#364659";
    ctx.fillRect(x - 5, y - 3, 11, 3);
    ctx.fillRect(x - 1, y - 11, 3, 8);
    ctx.fillStyle = "#7d93ab";
    ctx.fillRect(x + 2, y - 14, 3, 4);
    ctx.fillRect(x + 4, y - 11, 3, 4);

    // Circular pixel magnifying bezel
    const lx = x - 1;
    const ly = y - 21;
    ctx.fillStyle = "#4888bd";
    ctx.fillRect(lx - 6, ly - 5, 13, 11);
    ctx.fillRect(lx - 5, ly - 6, 11, 13);
    ctx.fillStyle = "#99d4ff";
    ctx.fillRect(lx - 5, ly - 5, 11, 1);
    ctx.fillRect(lx - 6, ly - 4, 1, 7);
    // Deep glass lens interior
    ctx.fillStyle = "#122638";
    ctx.fillRect(lx - 4, ly - 4, 9, 9);
    ctx.fillStyle = "#1f4769";
    ctx.fillRect(lx - 3, ly - 3, 7, 7);
    // Animated sweeping specular lens glint!
    const sweep = Math.floor((time * 4.5) % 7) - 3;
    ctx.fillStyle = "#d4f0ff";
    ctx.fillRect(lx + sweep - 1, ly - 2, 2, 2);
    ctx.fillRect(lx + sweep, ly, 2, 2);
  } else if (prop === "neural") {
    // Mutiny: levitating purple-cyan AI crystal monolith with orbiting spark pixels!
    // Rune-lit stone plinth
    ctx.fillStyle = "#271f38";
    ctx.fillRect(x - 7, y - 4, 15, 4);
    ctx.fillStyle = "#9166c4";
    ctx.fillRect(x - 5, y - 4, 11, 1);

    // Levitating faceted crystal (hovering gently!)
    const cy = y - 19 + bob;
    // Soft violet-cyan halo
    ctx.fillStyle = active ? "rgba(199, 146, 234, 0.25)" : "rgba(199, 146, 234, 0.14)";
    ctx.fillRect(x - 8, cy - 10, 17, 21);

    // Crystal facets
    ctx.fillStyle = "#5c368a";
    ctx.fillRect(x - 4, cy - 6, 9, 12);
    ctx.fillRect(x - 3, cy - 9, 7, 3);
    ctx.fillRect(x - 3, cy + 6, 7, 3);
    ctx.fillRect(x - 1, cy - 11, 3, 2);
    ctx.fillRect(x - 1, cy + 9, 3, 2);
    // Bright lilac left facet
    ctx.fillStyle = "#b980ed";
    ctx.fillRect(x - 3, cy - 6, 4, 12);
    ctx.fillRect(x - 2, cy - 8, 3, 2);
    // Glowing cyan AI core
    ctx.fillStyle = "#72f2eb";
    ctx.fillRect(x - 1, cy - 4, 3, 8);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, cy - 2, 1, 4);

    // Orbiting spark pixels (3 sparks circling in elliptical pixel paths!)
    for (let s = 0; s < 3; s++) {
      const ang = time * 2.4 + (s * Math.PI * 2) / 3;
      const ox = Math.round(x + Math.cos(ang) * 10);
      const oy = Math.round(cy + Math.sin(ang) * 5);
      ctx.fillStyle = s % 2 === 0 ? "#8cf7f0" : "#f0c4ff";
      ctx.fillRect(ox, oy, 2, 2);
    }
  } else if (prop === "komodo") {
    // Komodo: elevated golden-bannered citadel terrace with warm swaying hanging lanterns!
    // Twin stone citadel pillars & lintel beam
    ctx.fillStyle = "#2b3845";
    ctx.fillRect(x - 16, y - 26, 4, 26);
    ctx.fillRect(x + 13, y - 26, 4, 26);
    ctx.fillStyle = "#485d70";
    ctx.fillRect(x - 16, y - 26, 1, 26);
    ctx.fillRect(x + 13, y - 26, 1, 26);
    // Golden-trimmed lintel arch
    ctx.fillStyle = "#3b4c5e";
    ctx.fillRect(x - 19, y - 29, 39, 4);
    ctx.fillStyle = "#f0b26a";
    ctx.fillRect(x - 18, y - 29, 37, 1);

    // Fluttering golden citadel banner in center
    const flutter = Math.round(Math.sin(time * 4.2));
    ctx.fillStyle = "#d48b3b";
    ctx.fillRect(x - 6, y - 25, 13, 14);
    ctx.fillStyle = "#f7c46c";
    ctx.fillRect(x - 5, y - 25, 11, 13);
    // Swallowtail pennant tip
    ctx.fillRect(x - 5 + flutter, y - 12, 4, 3);
    ctx.fillRect(x + 2 + flutter, y - 12, 4, 3);
    // Crisp dark "K" emblem on golden banner
    ctx.fillStyle = "#241c1a";
    ctx.fillRect(x - 2, y - 22, 2, 7);
    ctx.fillRect(x, y - 19, 1, 2);
    ctx.fillRect(x + 1, y - 21, 2, 2);
    ctx.fillRect(x + 1, y - 17, 2, 2);

    // Warm swaying hanging lanterns flanking the pillars!
    const sway = Math.round(Math.sin(time * 2.1));
    for (const side of [-1, 1]) {
      const lx = x + side * 20 + sway;
      const ly = y - 22;
      // Chain
      ctx.fillStyle = "#242836";
      ctx.fillRect(x + side * 19, y - 26, 1, 4);
      // Warm glow halo
      ctx.fillStyle = "rgba(255, 204, 112, 0.24)";
      ctx.fillRect(lx - 4, ly - 1, 9, 9);
      // Lantern body
      ctx.fillStyle = "#5c3422";
      ctx.fillRect(lx - 2, ly, 5, 1);
      ctx.fillRect(lx - 2, ly + 6, 5, 1);
      ctx.fillStyle = "#f5ad49";
      ctx.fillRect(lx - 2, ly + 1, 5, 5);
      ctx.fillStyle = "#fff5cc";
      ctx.fillRect(lx - 1, ly + 2, 3, 3);
    }
  } else if (prop === "pintboard") {
    // Pintboard: hanging cut-pint wooden pub sign on ornate iron bracket!
    const sway = Math.round(Math.sin(time * 1.8));
    // Timber pub post
    ctx.fillStyle = "#2e1c18";
    ctx.fillRect(x - 12, y - 32, 3, 32);
    ctx.fillStyle = "#54352c";
    ctx.fillRect(x - 11, y - 32, 1, 32);
    // Ornate wrought-iron hanging bracket arm
    ctx.fillStyle = "#1c171c";
    ctx.fillRect(x - 10, y - 30, 22, 2);
    ctx.fillRect(x - 9, y - 28, 3, 3);
    // Hanging chains
    ctx.fillRect(x - 3, y - 28, 1, 3);
    ctx.fillRect(x + 7, y - 28, 1, 3);

    // Gently swaying framed wooden pub sign (warm letterpress beermat panel!)
    const sx = x - 6 + sway;
    const sy = y - 25;
    ctx.fillStyle = "#2b1915";
    ctx.fillRect(sx - 1, sy - 1, 18, 18);
    ctx.fillStyle = "#7a4d36";
    ctx.fillRect(sx, sy, 16, 16);
    // Warm cream beermat face
    ctx.fillStyle = "#f5ecdc";
    ctx.fillRect(sx + 1, sy + 1, 14, 14);
    // Pintboard signature cut-pint icon (dark stout left + offset terracotta right + crisp foam)
    ctx.fillStyle = "#241d20";
    ctx.fillRect(sx + 3, sy + 4, 4, 9);
    ctx.fillRect(sx + 4, sy + 13, 3, 1);
    ctx.fillStyle = "#d96b43";
    ctx.fillRect(sx + 8, sy + 5, 4, 8);
    ctx.fillRect(sx + 8, sy + 13, 3, 1);
    // White frothy pint head collar
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(sx + 3, sy + 2, 9, 2);
    ctx.fillRect(sx + 4, sy + 4, 3, 1);
    // Warm overhead lamp glint
    ctx.fillStyle = "rgba(255, 206, 128, 0.18)";
    ctx.fillRect(sx - 3, sy - 2, 22, 20);
  } else if (prop === "lotbook") {
    // Lotbook: glowing jeweler's watch-loupe shrine with live moving watch hands!
    // Dark velvet horology display plinth
    ctx.fillStyle = "#131829";
    ctx.fillRect(x - 8, y - 6, 17, 6);
    ctx.fillStyle = "#9c793e";
    ctx.fillRect(x - 8, y - 6, 17, 1);

    // Gleaming brass watch case & midnight-navy dial
    const wx = x;
    const wy = y - 16;
    ctx.fillStyle = "#a37d3b";
    ctx.fillRect(wx - 7, wy - 6, 15, 13);
    ctx.fillRect(wx - 6, wy - 7, 13, 15);
    ctx.fillStyle = "#f2cf7e";
    ctx.fillRect(wx - 6, wy - 6, 13, 1);
    ctx.fillRect(wx - 7, wy - 5, 1, 9);
    // Crown knob on right of watch
    ctx.fillStyle = "#e8c474";
    ctx.fillRect(wx + 8, wy - 1, 2, 3);
    // Midnight dial + gold hour pips
    ctx.fillStyle = "#111829";
    ctx.fillRect(wx - 5, wy - 5, 11, 11);
    ctx.fillStyle = "#e8c474";
    ctx.fillRect(wx, wy - 4, 1, 1);
    ctx.fillRect(wx, wy + 4, 1, 1);
    ctx.fillRect(wx - 4, wy, 1, 1);
    ctx.fillRect(wx + 4, wy, 1, 1);
    // Live rotating pixel watch hands!
    const secAng = time * 1.1 - Math.PI / 2;
    const hrAng = time * 0.15 - Math.PI / 4;
    ctx.fillStyle = "#faf0d7";
    for (let r = 0; r <= 3; r++) {
      ctx.fillRect(Math.round(wx + Math.cos(hrAng) * r), Math.round(wy + Math.sin(hrAng) * r), 1, 1);
    }
    ctx.fillStyle = "#f07c65";
    for (let r = 0; r <= 4; r++) {
      ctx.fillRect(Math.round(wx + Math.cos(secAng) * r), Math.round(wy + Math.sin(secAng) * r), 1, 1);
    }

    // Glowing brass jeweler's watch-loupe hovering/mounted above-right, casting golden inspection glow!
    const lx = x + 6;
    const ly = y - 27 + Math.round(Math.sin(time * 2.2) * 0.6);
    // Soft warm inspection beam cone down onto the dial
    ctx.fillStyle = active ? "rgba(255, 224, 138, 0.22)" : "rgba(255, 224, 138, 0.13)";
    ctx.fillRect(wx - 4, wy - 5, 11, 11);
    ctx.fillRect(wx + 1, ly + 4, 6, 4);
    // Loupe brass barrel
    ctx.fillStyle = "#3a2a14";
    ctx.fillRect(lx - 4, ly - 2, 8, 6);
    ctx.fillStyle = "#e8c474";
    ctx.fillRect(lx - 3, ly - 1, 6, 4);
    ctx.fillStyle = "#8ce8dc";
    ctx.fillRect(lx - 2, ly + 3, 4, 2);
  } else if (prop === "campfire") {
    // Summit: animated crackling pixel campfire!
    const flick1 = Math.floor(time * 9) % 3;
    const flick2 = Math.floor(time * 13 + 1) % 3;
    const pulse = 0.85 + 0.15 * Math.sin(time * 7.5);

    // Warm golden campfire light pool on the lookout deck & air
    ctx.fillStyle = `rgba(255, 178, 76, ${(0.12 * pulse).toFixed(3)})`;
    ctx.fillRect(x - 22, y - 22, 44, 24);
    ctx.fillStyle = `rgba(255, 206, 108, ${(0.2 * pulse).toFixed(3)})`;
    ctx.fillRect(x - 13, y - 16, 26, 16);

    // Stone fire ring & crossed charred logs
    ctx.fillStyle = "#4d596b";
    ctx.fillRect(x - 9, y - 2, 4, 2);
    ctx.fillRect(x + 6, y - 2, 4, 2);
    ctx.fillStyle = "#3b2318";
    ctx.fillRect(x - 7, y - 3, 15, 3);
    ctx.fillStyle = "#663c27";
    ctx.fillRect(x - 5, y - 4, 11, 2);

    // Outer crimson-orange flame tongue
    ctx.fillStyle = "#d94e34";
    ctx.fillRect(x - 5, y - 9 - (flick1 === 0 ? 1 : 0), 11, 6);
    ctx.fillRect(x - 3, y - 13 - (flick2 === 1 ? 2 : 0), 7, 5);
    ctx.fillRect(x - 1 + (flick1 - 1), y - 16 - (flick2 === 0 ? 1 : 0), 3, 4);

    // Mid bright amber flame
    ctx.fillStyle = "#f7a23b";
    ctx.fillRect(x - 3, y - 8 - (flick2 === 0 ? 1 : 0), 7, 5);
    ctx.fillRect(x - 2, y - 12 - (flick1 === 2 ? 1 : 0), 5, 4);
    ctx.fillRect(x + (flick2 - 1), y - 14, 2, 3);

    // Hot white-gold core
    ctx.fillStyle = "#fff5bd";
    ctx.fillRect(x - 2, y - 6, 4, 3);
    ctx.fillRect(x - 1, y - 8, 2, 2);
  }

  // 2. In-world crisp milestone signboard pill + beacon diamond + discovered checkmark sparkle!
  const label = LANDMARK_LABELS[id];
  if (label) {
    const labelBaseY = prop === "komodo" || prop === "pintboard" ? y - 46 : y - 42;
    const pillY = labelBaseY + bob;
    const textW = measurePixelText(label);
    const extraW = discovered ? 9 : 0; // room for crisp pixel checkmark!
    const pillW = textW + 8 + extraW;
    const pillX = Math.round(x - pillW / 2);

    // Subtle glowing beacon diamond beneath the pill
    const dY = pillY + 11;
    ctx.fillStyle = active ? "#fff2c2" : discovered ? "#7ef2c8" : accent;
    ctx.globalAlpha = active ? 1 : discovered ? 0.85 : 0.65;
    ctx.fillRect(x, dY - 2, 1, 5);
    ctx.fillRect(x - 1, dY - 1, 3, 3);
    ctx.fillRect(x - 2, dY, 5, 1);
    ctx.globalAlpha = 1;

    // Crisp translucent pixel milestone signboard pill
    ctx.fillStyle = active ? "rgba(18, 16, 26, 0.92)" : "rgba(18, 16, 26, 0.72)";
    ctx.fillRect(pillX, pillY, pillW, 9);
    // 1px accent top/border highlight when active or discovered
    ctx.fillStyle = active ? accent : discovered ? "rgba(126, 242, 200, 0.65)" : "rgba(255, 248, 232, 0.28)";
    ctx.fillRect(pillX, pillY, pillW, 1);
    ctx.fillRect(pillX, pillY + 8, pillW, 1);

    // Crisp pixel text
    drawPixelText(ctx, label, pillX + 4, pillY + 2, active ? "#fffaf0" : "#e6dfd3");

    // Crisp pixel checkmark + gentle sparkle once discovered!
    if (discovered) {
      const cx = pillX + 4 + textW + 3;
      const cy = pillY + 2;
      ctx.fillStyle = "#7ef2c8";
      ctx.fillRect(cx, cy + 2, 1, 1);
      ctx.fillRect(cx + 1, cy + 3, 1, 1);
      ctx.fillRect(cx + 2, cy + 2, 1, 1);
      ctx.fillRect(cx + 3, cy + 1, 1, 1);
      ctx.fillRect(cx + 4, cy, 1, 1);

      // Tiny twinkling discovery sparkle corner
      if (Math.sin(time * 4.5 + worldX * 0.05) > 0.35) {
        ctx.fillStyle = "#ffe89e";
        ctx.fillRect(pillX + pillW + 1, pillY - 2, 1, 3);
        ctx.fillRect(pillX + pillW, pillY - 1, 3, 1);
      }
    }
  }
}
