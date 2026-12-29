/**
 * Level geometry, 4 distinct biome terrains, signature platformer mechanics
 * (Brooklyn steam vents, Redwood bounce mushrooms & moving canopy boughs,
 * Crystal Caverns crumbling stone & Celeste-style dash crystals, Aurora Summit
 * slippery ice ledges & alpine wind updrafts), animated landmark shrines,
 * and crisp in-world milestone signboards.
 *
 * World coordinate system: logical height = 240px, ground sits at y = 200px.
 */
import type { BiomeId } from "../data/site";
import {
  drawCavernLighting,
  drawWorldBackdrop,
  drawWorldForegroundProps,
} from "./scenery";
import { drawPixelText, measurePixelText } from "./sprites";

export { drawCavernLighting, drawWorldBackdrop, drawWorldForegroundProps };

export const WORLD_WIDTH = 3020;
export const VIEW_H = 240;
export const GROUND_Y = 200;

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  style:
    | "brick"
    | "moss"
    | "wood"
    | "cavern"
    | "mat"
    | "brass"
    | "ice"
    | "snow"
    | "stone"
    | "steel"
    | "earth";
  oneWay?: boolean;
  ice?: boolean;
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

export interface SteamVent {
  x: number;
  y: number;
  w: number;
  h: number;
  strength: number;
}

export interface MushroomPad {
  id: string;
  x: number;
  y: number;
  w: number;
  power: number;
  color: string;
}

export interface MovingPlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  axis: "x" | "y";
  range: number;
  speed: number;
  phase: number;
  style: "wood" | "brass";
}

export interface CrumblePlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DashCrystalDef {
  id: string;
  x: number;
  y: number;
  color: string;
}

export interface WindZone {
  x: number;
  y: number;
  w: number;
  h: number;
  fx: number;
  fy: number;
}

export const PLATFORMS: Platform[] = [
  // Continuous biome ground segments (zero frustrating bottomless pits)
  { x: 0, y: GROUND_Y, w: 640, h: 50, style: "brick" },
  { x: 640, y: GROUND_Y, w: 940, h: 50, style: "moss" },
  { x: 1580, y: GROUND_Y, w: 840, h: 50, style: "cavern" },
  { x: 2420, y: GROUND_Y, w: 620, h: 50, style: "snow" },

  // Biome 1 — Brooklyn Rooftops (0..640)
  { x: 230, y: 174, w: 72, h: 10, style: "brick", oneWay: true, fireEscape: true },
  // About brownstone roof (lm.about at x: 455, y: 146) — reached via steam vent at x: 332!
  { x: 375, y: 146, w: 152, h: 12, style: "brick", oneWay: true, fireEscape: true },
  { x: 548, y: 168, w: 54, h: 10, style: "steel", oneWay: true, fireEscape: true },

  // Biome 2 — Redwood Forest (640..1580)
  // BrightRoll mossy log terrace (lm.brightroll at x: 790, y: 162) — reached via mush-1!
  { x: 730, y: 162, w: 124, h: 12, style: "moss", oneWay: true, accent: "#7ae3a8" },
  // Swiftype sunlit canopy deck (lm.swiftype at x: 1020, y: 138) — reached via mush-2!
  { x: 960, y: 138, w: 124, h: 12, style: "wood", oneWay: true, accent: "#6bb5f0" },
  // Mutiny high redwood treehouse (lm.mutiny at x: 1250, y: 126) — reached via bough-1!
  { x: 1190, y: 126, w: 124, h: 12, style: "wood", oneWay: true, accent: "#c792ea" },
  // Komodo tallest sunlit redwood citadel (lm.komodo at x: 1465, y: 112) — reached via bough-2 / mush-3!
  { x: 1400, y: 112, w: 142, h: 14, style: "wood", oneWay: true, accent: "#f0b26a" },

  // Biome 3 — Crystal Caverns (1580..2420)
  { x: 1626, y: 174, w: 54, h: 11, style: "cavern", oneWay: true, accent: "#6be8f0" },
  // Pintboard cellar grotto two-plate beermat terrace (lm.pintboard at x: 1850, y: 152)
  {
    x: 1780,
    y: 152,
    w: 148,
    h: 13,
    style: "mat",
    oneWay: true,
    tint: "#f2e7d5",
    accent: "#241d20",
    plate2: "#d96b43",
  },
  // Secondary two-plate beermat coaster stepping into horology shaft
  {
    x: 1948,
    y: 168,
    w: 50,
    h: 11,
    style: "mat",
    oneWay: true,
    tint: "#dde4d6",
    accent: "#212924",
    plate2: "#457a54",
  },
  // Lotbook subterranean horology brass vault (lm.lotbook at x: 2210, y: 138)
  { x: 2140, y: 138, w: 144, h: 13, style: "brass", oneWay: true, accent: "#f0cc7a" },
  // Cave exit ledge toward Aurora Summit
  { x: 2354, y: 168, w: 54, h: 11, style: "cavern", oneWay: true, accent: "#6be8f0" },

  // Biome 4 — Aurora Summit (2420..3020)
  // Snowy approach ledge near spawnX (2475)
  { x: 2454, y: 176, w: 66, h: 11, style: "snow", oneWay: true },
  // Slippery crystalline ice slide ledge launching into alpine wind updraft!
  { x: 2542, y: 164, w: 92, h: 10, style: "ice", oneWay: true, ice: true },
  // Snowy summit campfire deck (lm.contact at x: 2770, y: 146)
  { x: 2690, y: 146, w: 186, h: 13, style: "snow", oneWay: true, accent: "#f7d070" },
  // Eastern icy aurora overlook
  { x: 2906, y: 164, w: 72, h: 10, style: "ice", oneWay: true, ice: true },
];

export const BOUNCE_PADS: BouncePad[] = [
  // Cave exit spring pad launching up toward the snowy Aurora Summit approach
  { x: 2394, y: GROUND_Y - 6, w: 22, power: -245, biome: "projects" },
];

// Biome 1 — Brooklyn street steam vents (rising column rect [x, y, w, h], base at GROUND_Y)
export const STEAM_VENTS: SteamVent[] = [
  // Lifts from Brooklyn street right onto the `about` brownstone rooftop (y = 146)
  { x: 332, y: 128, w: 26, h: 72, strength: 780 },
  // Lifts near Brooklyn exit toward the Redwood Forest canopy entrance
  { x: 575, y: 132, w: 26, h: 68, strength: 780 },
];

// Biome 2 — Redwood Forest bouncy glowing mushrooms
export const MUSHROOM_PADS: MushroomPad[] = [
  { id: "mush-1", x: 688, y: GROUND_Y - 10, w: 26, power: -260, color: "#ff6b7a" },
  { id: "mush-2", x: 896, y: GROUND_Y - 10, w: 26, power: -285, color: "#7ae3a8" },
  { id: "mush-3", x: 1352, y: GROUND_Y - 10, w: 26, power: -315, color: "#f7c86a" },
];

// Moving canopy boughs (Redwood Forest) & brass horology lift (Crystal Caverns)
export const MOVING_PLATFORMS: MovingPlatformDef[] = [
  // Horizontal canopy bough ferrying Swiftype (1084) <-> Mutiny (1190)
  {
    id: "bough-1",
    x: 1114,
    y: 132,
    w: 44,
    h: 10,
    axis: "x",
    range: 22,
    speed: 1.35,
    phase: 0,
    style: "wood",
  },
  // Vertical canopy lift connecting Mutiny (126) <-> Komodo citadel (112)
  {
    id: "bough-2",
    x: 1335,
    y: 124,
    w: 44,
    h: 10,
    axis: "y",
    range: 14,
    speed: 1.5,
    phase: 1.4,
    style: "wood",
  },
  // Subterranean horology brass lift between Pintboard coaster & Lotbook vault
  {
    id: "brass-lift",
    x: 2012,
    y: 158,
    w: 44,
    h: 10,
    axis: "y",
    range: 16,
    speed: 1.4,
    phase: 0.7,
    style: "brass",
  },
];

// Biome 3 — Crystal Caverns fragile crumbling stone ledges
export const CRUMBLE_PLATFORMS: CrumblePlatformDef[] = [
  { id: "crumble-1", x: 1702, y: 164, w: 52, h: 10 },
  { id: "crumble-2", x: 2068, y: 150, w: 50, h: 10 },
  { id: "crumble-3", x: 2296, y: 154, w: 44, h: 10 },
];

// Biome 3 — Crystal Caverns Celeste-style floating dash crystals
export const DASH_CRYSTALS: DashCrystalDef[] = [
  { id: "crystal-1", x: 1756, y: 140, color: "#6be8f0" },
  { id: "crystal-2", x: 1938, y: 138, color: "#72f5c8" },
  { id: "crystal-3", x: 2124, y: 126, color: "#f5c869" },
  { id: "crystal-4", x: 2340, y: 136, color: "#6be8f0" },
];

// Biome 4 — Aurora Summit alpine wind updraft zones
export const WIND_ZONES: WindZone[] = [
  // Sweeps upward & rightward from the ice slide chasm onto the Summit campfire deck
  { x: 2634, y: 108, w: 56, h: 92, fx: 95, fy: -720 },
  // Swirling aurora thermal between the campfire deck & eastern icy overlook
  { x: 2876, y: 112, w: 56, h: 88, fx: 75, fy: -680 },
];

export function getMovingPlatformPos(
  def: MovingPlatformDef,
  time: number,
): { x: number; y: number } {
  const offset = Math.sin(time * def.speed + def.phase) * def.range;
  return {
    x: def.axis === "x" ? def.x + offset : def.x,
    y: def.axis === "y" ? def.y + offset : def.y,
  };
}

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
  brightroll: "#7ae3a8",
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
        ctx.fillStyle = "#3a4054";
        ctx.fillRect(x + 2, y - 8, p.w - 4, 1);
      }

      ctx.fillStyle = "#4d2f35";
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = "#915d5a";
      ctx.fillRect(x, y, p.w, 2);
      ctx.fillStyle = "#734648";
      ctx.fillRect(x, y + 2, p.w, 1);
      ctx.fillStyle = "#331e24";
      for (let by = y + 5; by < y + Math.min(p.h, 28); by += 5) {
        ctx.fillRect(x, by, p.w, 1);
        const shift = ((by - y) / 5) % 2 === 0 ? 0 : 6;
        for (let bx = x + shift; bx < x + p.w; bx += 12) {
          ctx.fillRect(bx, by - 4, 1, 4);
        }
      }
      if (p.oneWay) {
        ctx.fillStyle = "#1f1318";
        ctx.fillRect(x, y + p.h - 2, p.w, 2);
      }
    } else if (p.style === "moss") {
      // Lush Redwood Forest floor & mossy log terraces: rich earth + emerald turf + wildflowers!
      ctx.fillStyle = "#382419";
      ctx.fillRect(x, y, p.w, p.h);
      // Warm woodland earth grain & small stones
      ctx.fillStyle = "#261810";
      for (let bx = x + 6; bx < x + p.w - 4; bx += 14) {
        const seed = Math.abs(Math.round(p.x) + bx - x);
        ctx.fillRect(bx, y + 7 + (seed % 5), 4, 2);
        if (p.h > 20) {
          ctx.fillRect(bx + 5, y + 15 + (seed % 7), 3, 2);
        }
      }
      ctx.fillStyle = "#4f3424";
      for (let bx = x + 11; bx < x + p.w - 6; bx += 22) {
        ctx.fillRect(bx, y + 9, 3, 1);
      }
      // Lush multi-tone moss & emerald grass cap
      ctx.fillStyle = "#20593a";
      ctx.fillRect(x, y + 3, p.w, 3);
      ctx.fillStyle = "#368a55";
      ctx.fillRect(x, y + 1, p.w, 3);
      ctx.fillStyle = p.accent ?? "#7ae3a8";
      ctx.fillRect(x, y, p.w, 2);
      // Scalloped moss fringe drips hanging over earth
      for (let bx = x + 2; bx < x + p.w - 3; bx += 6) {
        const worldBx = Math.round(p.x) + (bx - x);
        const drip = 1 + (worldBx % 3);
        ctx.fillStyle = worldBx % 2 === 0 ? "#2c7347" : "#1c4d32";
        ctx.fillRect(bx, y + 5, 3, drip);
      }
      // Crisp grass blades & tiny sunlit forest wildflowers
      for (let bx = x + 4; bx < x + p.w - 4; bx += 8) {
        const worldBx = Math.round(p.x) + (bx - x);
        ctx.fillStyle = worldBx % 3 === 0 ? "#9cf2bd" : "#52b876";
        ctx.fillRect(bx, y - 2, 1, 2);
        ctx.fillRect(bx + 1, y - 1, 1, 1);
        // Tiny wildflowers scattered across the meadow
        if (worldBx % 24 === 0) {
          ctx.fillStyle = "#2d7a4d";
          ctx.fillRect(bx + 3, y - 2, 1, 2);
          ctx.fillStyle =
            worldBx % 72 === 0 ? "#fff3b8" : worldBx % 48 === 0 ? "#ff9e9e" : "#ffe07d";
          ctx.fillRect(bx + 3, y - 3, 2, 1);
        }
      }
      if (p.oneWay) {
        ctx.fillStyle = "#1f130d";
        ctx.fillRect(x + 1, y + p.h - 2, p.w - 2, 2);
      }
    } else if (p.style === "cavern") {
      // Craggy subterranean dark slate rock with glowing crystal chips!
      ctx.fillStyle = "#171b2b";
      ctx.fillRect(x, y, p.w, p.h);
      // Chiseled slate top crust
      ctx.fillStyle = "#2b334d";
      ctx.fillRect(x, y + 2, p.w, 3);
      ctx.fillStyle = "#455275";
      ctx.fillRect(x, y, p.w, 2);
      // Subtle cyan/accent mineral rim glint
      ctx.fillStyle = "rgba(107, 232, 240, 0.25)";
      ctx.fillRect(x + 2, y, p.w - 4, 1);
      // Angular basalt fracture lines
      ctx.fillStyle = "#0d101c";
      for (let bx = x + 8; bx < x + p.w - 6; bx += 16) {
        const worldBx = Math.round(p.x) + (bx - x);
        const hSeg = Math.min(p.h - 4, 8 + (worldBx % 7));
        ctx.fillRect(bx, y + 4, 1, hSeg);
        ctx.fillRect(bx + 1, y + 6 + (worldBx % 4), 5, 1);
      }
      // Embedded glowing cyan & amber cavern crystal flecks
      for (let bx = x + 5; bx < x + p.w - 5; bx += 18) {
        const worldBx = Math.round(p.x) + (bx - x);
        const cy = y + 5 + (worldBx % Math.max(3, Math.min(p.h - 7, 14)));
        const isAmber = worldBx % 54 === 0;
        ctx.fillStyle = isAmber ? "#f2b05a" : "#6be8f0";
        ctx.fillRect(bx, cy, 2, 2);
        ctx.fillStyle = isAmber ? "#ffe7b3" : "#d6fdff";
        ctx.fillRect(bx, cy, 1, 1);
      }
      // Craggy rocky teeth along underside of floating cavern ledges
      if (p.oneWay) {
        ctx.fillStyle = "#0e111d";
        ctx.fillRect(x + 1, y + p.h - 2, p.w - 2, 2);
        ctx.fillStyle = "#171b2b";
        for (let bx = x + 4; bx < x + p.w - 6; bx += 10) {
          ctx.fillRect(bx, y + p.h, 4, 2);
        }
      }
    } else if (p.style === "snow") {
      // Aurora Summit snow-blanketed alpine stone with hanging icicles!
      ctx.fillStyle = "#202e47";
      ctx.fillRect(x, y, p.w, p.h);
      // Chiseled alpine granite facets
      ctx.fillStyle = "#141d30";
      for (let bx = x + 10; bx < x + p.w - 4; bx += 16) {
        ctx.fillRect(bx, y + 6, 1, Math.min(p.h - 6, 18));
      }
      ctx.fillStyle = "#2f4363";
      for (let bx = x + 4; bx < x + p.w - 8; bx += 20) {
        ctx.fillRect(bx, y + 8, 6, 2);
      }
      // Thick snowdrift cap (soft blue shadow + crisp bright snow crust)
      ctx.fillStyle = "#9fc5e3";
      ctx.fillRect(x, y + 3, p.w, 3);
      ctx.fillStyle = "#e3f2fc";
      ctx.fillRect(x, y + 1, p.w, 3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x, y, p.w, 2);
      // Scalloped overhanging snowdrifts
      for (let bx = x + 2; bx < x + p.w - 3; bx += 7) {
        const worldBx = Math.round(p.x) + (bx - x);
        const drop = 1 + (worldBx % 3);
        ctx.fillStyle = "#d3eaf8";
        ctx.fillRect(bx, y + 4, 4, drop);
        ctx.fillStyle = "#95bddb";
        ctx.fillRect(bx + 1, y + 4 + drop, 2, 1);
      }
      // Warm campfire deck accent trim if specified
      if (p.accent) {
        ctx.fillStyle = p.accent;
        ctx.fillRect(x + 2, y + p.h - 3, p.w - 4, 1);
      }
      // Crisp translucent icicles hanging beneath floating snow ledges!
      if (p.oneWay) {
        ctx.fillStyle = "#111a2b";
        ctx.fillRect(x, y + p.h - 1, p.w, 1);
        for (let bx = x + 5; bx < x + p.w - 5; bx += 11) {
          const worldBx = Math.round(p.x) + (bx - x);
          const icicleH = 3 + (worldBx % 4);
          ctx.fillStyle = "#7cc7e8";
          ctx.fillRect(bx, y + p.h, 2, icicleH);
          ctx.fillStyle = "#e0f7ff";
          ctx.fillRect(bx, y + p.h, 1, Math.max(2, icicleH - 1));
          ctx.fillRect(bx, y + p.h + icicleH, 1, 1);
        }
      }
    } else if (p.style === "ice") {
      // Translucent shimmering crystalline ice with diagonal specular gleam!
      // Deep glacial outline
      ctx.fillStyle = "#1c4a6b";
      ctx.fillRect(x, y, p.w, p.h);
      // Translucent sky-blue crystal body
      ctx.fillStyle = "rgba(94, 198, 240, 0.86)";
      ctx.fillRect(x + 1, y + 1, p.w - 2, p.h - 2);
      // Bright icy top frost sheen
      ctx.fillStyle = "#d9f8ff";
      ctx.fillRect(x + 1, y + 1, p.w - 2, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + 2, y, p.w - 4, 1);
      // Crisp diagonal specular crystal gleam bands!
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      for (let sx = x + 6; sx < x + p.w - 6; sx += 16) {
        for (let step = 0; step < Math.min(6, p.h - 3); step++) {
          ctx.fillRect(sx - step, y + 2 + step, 2, 1);
        }
      }
      // Secondary pale-aqua internal facet lines
      ctx.fillStyle = "rgba(196, 244, 255, 0.45)";
      for (let sx = x + 13; sx < x + p.w - 6; sx += 16) {
        for (let step = 0; step < Math.min(4, p.h - 3); step++) {
          ctx.fillRect(sx - step, y + 3 + step, 1, 1);
        }
      }
      // Subtle frost crystals hanging underneath
      for (let bx = x + 4; bx < x + p.w - 4; bx += 9) {
        const len = 2 + ((Math.round(p.x) + bx) % 3);
        ctx.fillStyle = "#8ce0fc";
        ctx.fillRect(bx, y + p.h, 2, len);
        ctx.fillStyle = "#eefcff";
        ctx.fillRect(bx, y + p.h, 1, len - 1);
      }
    } else if (p.style === "stone") {
      ctx.fillStyle = "#223442";
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = p.accent ?? "#5a7f94";
      ctx.fillRect(x, y, p.w, 2);
      ctx.fillStyle = "#365063";
      ctx.fillRect(x, y + 2, p.w, 2);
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
      ctx.fillStyle = p.accent ?? "#86a8bf";
      ctx.fillRect(x, y, p.w, 2);
      ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
      ctx.fillRect(x + 2, y, p.w - 4, 1);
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

      ctx.fillStyle = "#1a1315";
      ctx.fillRect(x + 2, y - 1, p.w - 4, p.h + 2);
      ctx.fillRect(x, y + 1, p.w, p.h - 2);
      ctx.fillRect(x + 1, y, p.w - 2, p.h);

      ctx.fillStyle = card;
      ctx.fillRect(x + 2, y, p.w - 4, p.h);
      ctx.fillRect(x + 1, y + 1, p.w - 2, p.h - 2);
      ctx.fillStyle = "#fff9ef";
      ctx.fillRect(x + 3, y, p.w - 6, 1);

      // Second plate (offset +1px right, +1px down)
      ctx.fillStyle = ink2;
      ctx.fillRect(x + 6, y + 4, p.w - 11, 2);
      ctx.fillRect(x + 6, y + 3, 5, 5);
      if (p.w > 90) {
        ctx.fillRect(x + p.w - 11, y + 3, 5, 5);
        const mid = x + Math.floor(p.w / 2);
        ctx.fillRect(mid + 1, y + 3, 4, 5);
      }

      // First plate (dark stout ink overprint)
      ctx.fillStyle = ink1;
      ctx.fillRect(x + 5, y + 3, p.w - 11, 1);
      ctx.fillRect(x + 5, y + 7, p.w - 11, 1);
      ctx.fillRect(x + 5, y + 3, 4, 4);
      if (p.w > 90) {
        ctx.fillRect(x + p.w - 12, y + 3, 4, 4);
        const mid = x + Math.floor(p.w / 2);
        ctx.fillRect(mid - 3, y + 3, 4, 5);
      }

      ctx.fillStyle = "rgba(42, 30, 26, 0.24)";
      ctx.fillRect(x + 2, y + p.h - 2, p.w - 4, 2);
    } else if (p.style === "brass") {
      // Lotbook horology brass riveted escapement platform!
      ctx.fillStyle = "#1d160c";
      ctx.fillRect(x - 1, y, p.w + 2, p.h);
      ctx.fillStyle = "#594322";
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = p.accent ?? "#f0cc7a";
      ctx.fillRect(x, y, p.w, 3);
      ctx.fillStyle = "#fff1c2";
      ctx.fillRect(x + 2, y, p.w - 4, 1);
      ctx.fillStyle = "#3a2b15";
      ctx.fillRect(x + 3, y + 5, p.w - 6, 4);
      for (let bx = x + 6; bx < x + p.w - 6; bx += 12) {
        ctx.fillStyle = "#d9b15f";
        ctx.fillRect(bx, y + 6, 2, 2);
        ctx.fillStyle = "#261b0c";
        ctx.fillRect(bx + 1, y + 7, 1, 1);
      }
      if (p.oneWay) {
        ctx.fillStyle = "#8a6b35";
        for (let tx = x + 4; tx < x + p.w - 4; tx += 8) {
          ctx.fillRect(tx, y + p.h, 4, 2);
        }
      }
    } else if (p.style === "wood") {
      // Rich redwood canopy timber decks & boardwalk planks
      ctx.fillStyle = "#543222";
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = p.accent ?? "#a66c44";
      ctx.fillRect(x, y, p.w, 2);
      ctx.fillStyle = "#7a4a31";
      ctx.fillRect(x, y + 2, p.w, 2);
      ctx.fillStyle = "#2e1a12";
      for (let bx = x + 14; bx < x + p.w - 2; bx += 16) {
        ctx.fillRect(bx, y + 2, 1, Math.min(p.h - 2, 18));
        ctx.fillRect(bx - 3, y + 4, 1, 1);
        ctx.fillRect(bx + 2, y + 4, 1, 1);
      }
      // Subtle forest moss tufts clinging to Redwood Forest decks
      if (p.x >= 640 && p.x < 1580) {
        ctx.fillStyle = "#49a868";
        ctx.fillRect(x + 2, y + 2, 8, 2);
        ctx.fillRect(x + p.w - 12, y + 2, 9, 2);
        ctx.fillStyle = "#7ae3a8";
        ctx.fillRect(x + 3, y + 1, 5, 1);
        ctx.fillRect(x + p.w - 10, y + 1, 5, 1);
      }
      if (p.oneWay) {
        ctx.fillStyle = "#26150f";
        ctx.fillRect(x, y + p.h - 2, p.w, 2);
      }
    } else {
      // Fallback alpine earth
      ctx.fillStyle = "#162136";
      ctx.fillRect(x, y, p.w, p.h);
      ctx.fillStyle = "#2a4559";
      ctx.fillRect(x, y, p.w, 5);
      ctx.fillStyle = "#4f8c7a";
      ctx.fillRect(x, y, p.w, 2);
      ctx.fillStyle = "#243552";
      for (let bx = x + 8; bx < x + p.w - 6; bx += 19) {
        ctx.fillRect(bx, y + 9 + (bx % 5), 3, 2);
      }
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
    ctx.fillStyle = "#1a1f2e";
    ctx.fillRect(x, y + 3, pad.w, 3);
    ctx.fillStyle = "#7a8da3";
    ctx.fillRect(x + 5, y + 1, 2, 2);
    ctx.fillRect(x + pad.w - 7, y + 1, 2, 2);
    ctx.fillStyle = "#d98236";
    ctx.fillRect(x + 2, y - pulse, pad.w - 4, 3);
    ctx.fillStyle = "#ffe39c";
    ctx.fillRect(x + 3, y - pulse, pad.w - 6, 1);
    const mid = x + Math.floor(pad.w / 2);
    const cy = y - 6 - Math.round((time * 8) % 3);
    ctx.fillStyle = "rgba(255, 244, 212, 0.85)";
    ctx.fillRect(mid, cy, 1, 1);
    ctx.fillRect(mid - 1, cy + 1, 3, 1);
    ctx.fillRect(mid - 2, cy + 2, 1, 1);
    ctx.fillRect(mid + 2, cy + 2, 1, 1);
  }
}

/** Biome 1: Brooklyn cast-iron street steam grates + animated rising updraft plumes. */
export function drawSteamVents(
  ctx: CanvasRenderingContext2D,
  camX: number,
  time: number,
): void {
  for (const vent of STEAM_VENTS) {
    const x = Math.round(vent.x - camX);
    const y = Math.round(vent.y);
    const base = Math.round(vent.y + vent.h);

    // Subtle warm updraft air column shimmer
    ctx.fillStyle = "rgba(245, 232, 216, 0.06)";
    ctx.fillRect(x + 2, y, vent.w - 4, vent.h);

    // Cast-iron NYC sidewalk steam grate housing at base
    ctx.fillStyle = "#1a1c26";
    ctx.fillRect(x - 2, base - 3, vent.w + 4, 4);
    ctx.fillStyle = "#3f4559";
    ctx.fillRect(x - 1, base - 3, vent.w + 2, 1);
    // Warm subterranean glow beneath grate slats
    ctx.fillStyle = "rgba(240, 152, 86, 0.5)";
    ctx.fillRect(x + 1, base - 1, vent.w - 2, 1);
    // Iron grate bars
    ctx.fillStyle = "#242836";
    for (let gx = x + 1; gx < x + vent.w - 1; gx += 4) {
      ctx.fillRect(gx, base - 3, 2, 3);
    }

    // Rising billowing pixel steam wisps & updraft streaks
    const streamCount = 6;
    for (let i = 0; i < streamCount; i++) {
      const cycle = (time * 1.15 + i / streamCount) % 1;
      const py = Math.round(base - 4 - cycle * (vent.h - 4));
      const sway = Math.round(Math.sin(cycle * 6 + i * 1.9 + time * 2) * (2 + cycle * 2.5));
      const px = x + 3 + ((i * 5) % Math.max(4, vent.w - 10)) + sway;
      const alpha = (1 - cycle) * 0.58;
      const puffW = cycle > 0.55 ? 7 : 5;
      const puffH = cycle > 0.55 ? 4 : 3;

      ctx.fillStyle = `rgba(250, 240, 228, ${alpha.toFixed(2)})`;
      ctx.fillRect(px, py, puffW, puffH);
      ctx.fillStyle = `rgba(255, 252, 246, ${(alpha * 0.7).toFixed(2)})`;
      ctx.fillRect(px + 1, py, Math.max(2, puffW - 2), 1);
    }

    // Crisp upward airflow chevron streaks
    for (let c = 0; c < 2; c++) {
      const cyc = (time * 1.4 + c * 0.5) % 1;
      const cy = Math.round(base - 8 - cyc * (vent.h - 14));
      const mid = x + Math.floor(vent.w / 2);
      const a = Math.sin(cyc * Math.PI) * 0.65;
      ctx.fillStyle = `rgba(255, 244, 224, ${a.toFixed(2)})`;
      ctx.fillRect(mid, cy, 1, 1);
      ctx.fillRect(mid - 1, cy + 1, 3, 1);
      ctx.fillRect(mid - 2, cy + 2, 1, 1);
      ctx.fillRect(mid + 2, cy + 2, 1, 1);
    }
  }
}

/** Biome 2: Glowing bouncy Redwood Forest mushrooms with squish animation on bounce. */
export function drawMushroomPads(
  ctx: CanvasRenderingContext2D,
  camX: number,
  time: number,
  squishMap: Map<string, number>,
): void {
  for (const pad of MUSHROOM_PADS) {
    const x = Math.round(pad.x - camX);
    const squish = Math.max(0, Math.min(1, squishMap.get(pad.id) ?? 0));
    const sqY = Math.round(squish * 3);
    const sqW = Math.round(squish * 2);
    const y = Math.round(pad.y) + sqY;
    const w = pad.w + sqW * 2;
    const left = x - sqW;
    const mid = Math.round(x + pad.w / 2);
    const stemBottom = Math.max(y + 10, GROUND_Y);

    // Soft bioluminescent forest spore glow around cap
    const pulse = 0.78 + 0.22 * Math.sin(time * 3.6 + pad.x * 0.05);
    ctx.globalAlpha = 0.16 * pulse;
    ctx.fillStyle = pad.color;
    ctx.fillRect(left - 3, y - 2, w + 6, 11);
    ctx.globalAlpha = 1;

    // Cream mushroom stem anchored into the mossy earth
    const stemH = Math.max(4, stemBottom - (y + 5));
    ctx.fillStyle = "#8a7a63";
    ctx.fillRect(mid - 4, y + 5, 8, stemH);
    ctx.fillStyle = "#e8dcc4";
    ctx.fillRect(mid - 3, y + 5, 6, stemH);
    ctx.fillStyle = "#fff7e6";
    ctx.fillRect(mid - 2, y + 5, 2, stemH);

    // Underside pale mushroom gills
    ctx.fillStyle = "#2b1c22";
    ctx.fillRect(left + 1, y + 5, w - 2, 2);
    ctx.fillStyle = "#f2dec4";
    ctx.fillRect(left + 2, y + 5, w - 4, 1);

    // Plump rounded mushroom cap silhouette
    ctx.fillStyle = "#24161c";
    ctx.fillRect(left, y + 1, w, 5);
    ctx.fillRect(left + 2, y - 1, w - 4, 7);
    ctx.fillRect(left + 5, y - 2, w - 10, 2);

    // Vibrant colored cap fill
    ctx.fillStyle = pad.color;
    ctx.fillRect(left + 1, y + 1, w - 2, 4);
    ctx.fillRect(left + 3, y, w - 6, 5);
    ctx.fillRect(left + 6, y - 1, w - 12, 2);

    // Bright upper specular rim
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.fillRect(left + 6, y - 1, w - 12, 1);
    ctx.fillRect(left + 3, y, 4, 1);

    // Polka-dot cream cap spots
    ctx.fillStyle = "#fff8e8";
    ctx.fillRect(left + 4, y + 2, 3, 2);
    ctx.fillRect(mid - 1, y + 1, 3, 2);
    ctx.fillRect(left + w - 7, y + 2, 3, 2);

    // Rising spore sparkle above cap
    const spY = y - 5 - Math.round((time * 7 + pad.x) % 5);
    ctx.fillStyle = "#fff6d6";
    ctx.globalAlpha = 0.75 * pulse;
    ctx.fillRect(mid + Math.round(Math.sin(time * 2 + pad.x) * 4), spY, 1, 1);
    ctx.globalAlpha = 1;
  }
}

/** Redwood moving canopy boughs & Crystal Caverns horology brass lifts. */
export function drawMovingPlatforms(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  time: number,
): void {
  for (const def of MOVING_PLATFORMS) {
    // 1. Draw subtle dotted guide rail showing the travel track
    const cx = Math.round(def.x + def.w / 2 - camX);
    const cy = Math.round(def.y + def.h / 2);
    if (cx + def.range + def.w < -20 || cx - def.range - def.w > viewW + 20) continue;

    ctx.fillStyle =
      def.style === "brass" ? "rgba(240, 204, 122, 0.24)" : "rgba(122, 227, 168, 0.24)";
    if (def.axis === "x") {
      for (let dx = -def.range; dx <= def.range; dx += 6) {
        ctx.fillRect(cx + dx, cy, 2, 1);
      }
      ctx.fillRect(cx - def.range - 1, cy - 1, 2, 3);
      ctx.fillRect(cx + def.range - 1, cy - 1, 2, 3);
    } else {
      for (let dy = -def.range; dy <= def.range; dy += 6) {
        ctx.fillRect(cx, cy + dy, 1, 2);
      }
      ctx.fillRect(cx - 1, cy - def.range - 1, 3, 2);
      ctx.fillRect(cx - 1, cy + def.range - 1, 3, 2);
    }

    // 2. Render platform at its current animated position
    const pos = getMovingPlatformPos(def, time);
    const x = Math.round(pos.x - camX);
    const y = Math.round(pos.y);

    if (def.style === "wood") {
      // Living redwood canopy bough with bark, emerald moss top, and hanging leaves
      ctx.fillStyle = "#2b1710";
      ctx.fillRect(x, y, def.w, def.h);
      ctx.fillStyle = "#6e4029";
      ctx.fillRect(x + 1, y + 2, def.w - 2, def.h - 3);
      ctx.fillStyle = "#8c5638";
      ctx.fillRect(x + 2, y + 3, def.w - 4, 2);
      // Lush moss top carpet
      ctx.fillStyle = "#368a55";
      ctx.fillRect(x + 1, y + 1, def.w - 2, 2);
      ctx.fillStyle = "#7ae3a8";
      ctx.fillRect(x + 2, y, def.w - 4, 2);
      // Dangling pixel vine leaves underneath
      const sway = Math.round(Math.sin(time * 3 + def.phase));
      ctx.fillStyle = "#49a868";
      ctx.fillRect(x + 5, y + def.h, 2, 3);
      ctx.fillRect(x + 5 + sway, y + def.h + 3, 2, 2);
      ctx.fillRect(x + def.w - 8, y + def.h, 2, 3);
      ctx.fillRect(x + def.w - 8 - sway, y + def.h + 3, 2, 2);
    } else {
      // Precision horology brass moving lift with rivets & tiny spinning side cogs
      ctx.fillStyle = "#1d160c";
      ctx.fillRect(x - 1, y, def.w + 2, def.h);
      ctx.fillStyle = "#5c4523";
      ctx.fillRect(x, y + 1, def.w, def.h - 2);
      ctx.fillStyle = "#f0cc7a";
      ctx.fillRect(x, y, def.w, 2);
      ctx.fillStyle = "#fff2c9";
      ctx.fillRect(x + 2, y, def.w - 4, 1);
      // Recessed channel + rivets
      ctx.fillStyle = "#362712";
      ctx.fillRect(x + 3, y + 4, def.w - 6, 3);
      for (let rx = x + 6; rx < x + def.w - 5; rx += 10) {
        ctx.fillStyle = "#e0ba68";
        ctx.fillRect(rx, y + 5, 2, 1);
      }
      // Mini blinking brass gear teeth on left & right ends
      const tick = Math.floor(time * 6) % 2;
      ctx.fillStyle = "#d9b15f";
      ctx.fillRect(x - 2, y + 2 + tick, 1, 2);
      ctx.fillRect(x + def.w + 1, y + 3 - tick, 1, 2);
    }
  }
}

/** Biome 3: Crystal Caverns crumbling stone ledges (solid -> shaking -> gone). */
export function drawCrumblePlatforms(
  ctx: CanvasRenderingContext2D,
  camX: number,
  viewW: number,
  states: Map<string, { phase: "solid" | "shaking" | "gone"; timer: number }>,
  time: number,
): void {
  for (const def of CRUMBLE_PLATFORMS) {
    const baseX = Math.round(def.x - camX);
    if (baseX + def.w < -16 || baseX > viewW + 16) continue;
    const baseY = Math.round(def.y);
    const st = states.get(def.id);
    const phase = st?.phase ?? "solid";

    if (phase === "gone") {
      // Faint ghostly dotted outline signaling upcoming stone reformation
      ctx.fillStyle = "rgba(107, 232, 240, 0.28)";
      for (let gx = baseX; gx < baseX + def.w; gx += 4) {
        ctx.fillRect(gx, baseY, 2, 1);
        ctx.fillRect(gx, baseY + def.h - 1, 2, 1);
      }
      ctx.fillRect(baseX, baseY + 2, 1, def.h - 4);
      ctx.fillRect(baseX + def.w - 1, baseY + 2, 1, def.h - 4);
      // Tiny reforming dust speck rising into outline
      const sy = baseY + def.h - Math.round((time * 14 + def.x) % def.h);
      ctx.fillStyle = "rgba(180, 245, 255, 0.45)";
      ctx.fillRect(baseX + Math.floor(def.w / 2), sy, 2, 1);
      continue;
    }

    const jitterX = phase === "shaking" ? Math.round(Math.sin(time * 62) * 1.4) : 0;
    const jitterY = phase === "shaking" ? Math.round(Math.cos(time * 48) * 0.8) : 0;
    const x = baseX + jitterX;
    const y = baseY + jitterY;

    // Weathered cavern stone slab
    ctx.fillStyle = "#111421";
    ctx.fillRect(x, y, def.w, def.h);
    ctx.fillStyle = phase === "shaking" ? "#3b425c" : "#2b324a";
    ctx.fillRect(x + 1, y + 1, def.w - 2, def.h - 2);
    // Dusty top bevel
    ctx.fillStyle = phase === "shaking" ? "#8998bd" : "#566387";
    ctx.fillRect(x + 1, y, def.w - 2, 2);

    // Distinct zigzag fault cracks so players immediately read it as crumbling stone
    ctx.fillStyle = phase === "shaking" ? "#ffad66" : "#0b0d17";
    const c1 = x + Math.floor(def.w * 0.3);
    const c2 = x + Math.floor(def.w * 0.68);
    ctx.fillRect(c1, y + 1, 1, 3);
    ctx.fillRect(c1 + 1, y + 4, 2, 2);
    ctx.fillRect(c1, y + 6, 1, 3);
    ctx.fillRect(c2, y + 1, 1, 2);
    ctx.fillRect(c2 - 1, y + 3, 2, 3);
    ctx.fillRect(c2, y + 6, 1, 3);

    // Falling rubble crumbs while shaking!
    if (phase === "shaking") {
      const drop = Math.round((time * 28) % 10);
      ctx.fillStyle = "#6c799e";
      ctx.fillRect(c1 + 1, y + def.h + drop, 2, 2);
      ctx.fillRect(c2 - 2, y + def.h + ((drop + 5) % 10), 2, 2);
    }
  }
}

/** Biome 3: Celeste-style floating diamond dash crystals in Crystal Caverns. */
export function drawDashCrystals(
  ctx: CanvasRenderingContext2D,
  camX: number,
  time: number,
  cooldowns: Map<string, number>,
): void {
  for (const c of DASH_CRYSTALS) {
    const x = Math.round(c.x - camX);
    const bob = Math.round(Math.sin(time * 3.4 + c.x * 0.04) * 2);
    const y = Math.round(c.y) + bob;
    const cd = cooldowns.get(c.id) ?? 0;

    if (cd > 0) {
      // Consumed state: crisp hollow diamond outline + faint recharging center dot
      ctx.fillStyle = "rgba(180, 238, 250, 0.35)";
      ctx.fillRect(x, y - 5, 1, 1);
      ctx.fillRect(x - 2, y - 3, 1, 1);
      ctx.fillRect(x + 2, y - 3, 1, 1);
      ctx.fillRect(x - 4, y, 1, 1);
      ctx.fillRect(x + 4, y, 1, 1);
      ctx.fillRect(x - 2, y + 3, 1, 1);
      ctx.fillRect(x + 2, y + 3, 1, 1);
      ctx.fillRect(x, y + 5, 1, 1);
      if (Math.sin(time * 10) > 0) {
        ctx.fillStyle = c.color;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(x, y, 1, 1);
        ctx.globalAlpha = 1;
      }
      continue;
    }

    // Active glowing crystal halo
    const pulse = 0.8 + 0.2 * Math.sin(time * 4.5 + c.x * 0.03);
    ctx.fillStyle = c.color;
    ctx.globalAlpha = 0.16 * pulse;
    ctx.fillRect(x - 6, y - 7, 13, 15);
    ctx.globalAlpha = 0.28 * pulse;
    ctx.fillRect(x - 4, y - 5, 9, 11);
    ctx.globalAlpha = 1;

    // Dark crisp pixel diamond outline
    ctx.fillStyle = "#101626";
    ctx.fillRect(x, y - 6, 1, 13);
    ctx.fillRect(x - 1, y - 5, 3, 11);
    ctx.fillRect(x - 2, y - 4, 5, 9);
    ctx.fillRect(x - 3, y - 2, 7, 5);
    ctx.fillRect(x - 4, y - 1, 9, 3);

    // Vibrant crystal diamond body
    ctx.fillStyle = c.color;
    ctx.fillRect(x, y - 5, 1, 11);
    ctx.fillRect(x - 1, y - 4, 3, 9);
    ctx.fillRect(x - 2, y - 2, 5, 5);
    ctx.fillRect(x - 3, y - 1, 7, 3);

    // Bright upper-left white-tinted facet + gleaming core
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x - 1, y - 3, 1, 3);
    ctx.fillRect(x, y - 4, 1, 2);
    ctx.fillRect(x, y - 1, 1, 2);

    // Orbiting twin spark pixels
    const ang = time * 2.8 + c.x * 0.05;
    ctx.fillStyle = "#e8fdff";
    ctx.fillRect(Math.round(x + Math.cos(ang) * 7), Math.round(y + Math.sin(ang) * 4), 1, 1);
    ctx.fillRect(
      Math.round(x + Math.cos(ang + Math.PI) * 7),
      Math.round(y + Math.sin(ang + Math.PI) * 4),
      1,
      1,
    );
  }
}

/** Biome 4: Aurora Summit alpine wind updraft zones with animated pixel wind ribbons. */
export function drawWindZones(
  ctx: CanvasRenderingContext2D,
  camX: number,
  time: number,
): void {
  for (const z of WIND_ZONES) {
    const x = Math.round(z.x - camX);
    const y = Math.round(z.y);

    // Subtle crisp frost-blue thermal veil
    ctx.fillStyle = "rgba(148, 224, 255, 0.055)";
    ctx.fillRect(x, y, z.w, z.h);

    // Animated sweeping pixel wind-stream ribbons rising upward & tilting along fx
    const ribbonCount = 5;
    const tiltDir = Math.sign(z.fx);
    for (let r = 0; r < ribbonCount; r++) {
      const cycle = (time * 1.1 + r / ribbonCount) % 1;
      const headY = y + z.h - cycle * z.h;
      const baseRx = x + 6 + ((r * 13) % Math.max(8, z.w - 14));
      const alpha = Math.sin(cycle * Math.PI) * 0.72;
      if (alpha < 0.06) continue;

      const ribbonLen = 14;
      for (let seg = 0; seg < ribbonLen; seg++) {
        const sy = Math.round(headY + seg);
        if (sy < y || sy > y + z.h) continue;
        const wave = Math.round(Math.sin(sy * 0.16 + time * 4 + r) * 2.2);
        const drift = Math.round((1 - (sy - y) / z.h) * tiltDir * 6);
        const sx = baseRx + wave + drift;
        if (sx < x || sx >= x + z.w) continue;
        const fade = alpha * (1 - seg / ribbonLen);
        ctx.fillStyle =
          r % 2 === 0
            ? `rgba(218, 248, 255, ${fade.toFixed(2)})`
            : `rgba(148, 245, 224, ${fade.toFixed(2)})`;
        ctx.fillRect(sx, sy, seg < 3 ? 2 : 1, 1);
      }
    }

    // Tiny wind-swept snow motes spiralling upward
    for (let m = 0; m < 4; m++) {
      const cyc = (time * 0.85 + m * 0.25 + z.x * 0.01) % 1;
      const my = Math.round(y + z.h - cyc * z.h);
      const mx = Math.round(
        x + 4 + ((m * 17) % Math.max(6, z.w - 8)) + Math.sin(cyc * 8 + m) * 4,
      );
      const a = Math.sin(cyc * Math.PI) * 0.8;
      ctx.fillStyle = `rgba(240, 252, 255, ${a.toFixed(2)})`;
      ctx.fillRect(mx, my, 1, 1);
    }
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
    const base = Math.max(y, GROUND_Y);
    ctx.fillStyle = "#2b1d17";
    ctx.fillRect(x - 1, base - 22, 3, 22);
    ctx.fillStyle = "#5c3f2e";
    ctx.fillRect(x, base - 22, 1, 22);
    ctx.fillStyle = "#1f1612";
    ctx.fillRect(x - 10, base - 21, 21, 9);
    ctx.fillStyle = "#d4a977";
    ctx.fillRect(x - 9, base - 20, 18, 7);
    ctx.fillStyle = "#d4a977";
    ctx.fillRect(x + 9, base - 19, 2, 5);
    ctx.fillRect(x + 11, base - 18, 1, 3);
    ctx.fillStyle = "#3a251a";
    ctx.fillRect(x - 7, base - 18, 13, 1);
    ctx.fillRect(x - 7, base - 16, 10, 1);
    ctx.fillStyle = "#ffe299";
    ctx.fillRect(x - 1, base - 25, 3, 3);
  } else if (prop === "brownstone") {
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
    ctx.fillStyle = "#2c3e4f";
    ctx.fillRect(x - 4, y - 4, 9, 4);
    ctx.fillRect(x - 3, y - 10, 7, 6);
    ctx.fillRect(x - 2, y - 18, 5, 8);
    ctx.fillRect(x - 1, y - 26, 3, 8);
    ctx.fillStyle = "#628299";
    ctx.fillRect(x - 2, y - 9, 5, 1);
    ctx.fillRect(x - 1, y - 16, 3, 1);
    ctx.fillRect(x - 6, y - 20, 13, 2);
    ctx.fillRect(x - 4, y - 24, 9, 1);

    const emitY = y - 28;
    ctx.fillStyle = "#7ae3a8";
    ctx.fillRect(x - 1, emitY, 3, 3);
    ctx.fillStyle = "#e8fffa";
    ctx.fillRect(x, emitY + 1, 1, 1);

    for (let ring = 0; ring < 2; ring++) {
      const phase = (time * 0.9 + ring * 0.5) % 1;
      const r = Math.round(4 + phase * 14);
      const a = (1 - phase) * (active ? 0.9 : 0.55);
      ctx.fillStyle = `rgba(122, 227, 168, ${a.toFixed(2)})`;
      for (let seg = -3; seg <= 3; seg++) {
        const angL = Math.PI + seg * 0.22;
        const angR = seg * 0.22;
        ctx.fillRect(
          Math.round(x + Math.cos(angL) * r),
          Math.round(emitY + 1 + Math.sin(angL) * r),
          1,
          1,
        );
        ctx.fillRect(
          Math.round(x + Math.cos(angR) * r),
          Math.round(emitY + 1 + Math.sin(angR) * r),
          1,
          1,
        );
      }
    }
  } else if (prop === "search") {
    const aura = active ? 0.24 : 0.14;
    ctx.fillStyle = `rgba(107, 181, 240, ${aura})`;
    ctx.fillRect(x - 10, y - 30, 20, 18);

    ctx.fillStyle = "#364659";
    ctx.fillRect(x - 5, y - 3, 11, 3);
    ctx.fillRect(x - 1, y - 11, 3, 8);
    ctx.fillStyle = "#7d93ab";
    ctx.fillRect(x + 2, y - 14, 3, 4);
    ctx.fillRect(x + 4, y - 11, 3, 4);

    const lx = x - 1;
    const ly = y - 21;
    ctx.fillStyle = "#4888bd";
    ctx.fillRect(lx - 6, ly - 5, 13, 11);
    ctx.fillRect(lx - 5, ly - 6, 11, 13);
    ctx.fillStyle = "#99d4ff";
    ctx.fillRect(lx - 5, ly - 5, 11, 1);
    ctx.fillRect(lx - 6, ly - 4, 1, 7);
    ctx.fillStyle = "#122638";
    ctx.fillRect(lx - 4, ly - 4, 9, 9);
    ctx.fillStyle = "#1f4769";
    ctx.fillRect(lx - 3, ly - 3, 7, 7);
    const sweep = Math.floor((time * 4.5) % 7) - 3;
    ctx.fillStyle = "#d4f0ff";
    ctx.fillRect(lx + sweep - 1, ly - 2, 2, 2);
    ctx.fillRect(lx + sweep, ly, 2, 2);
  } else if (prop === "neural") {
    ctx.fillStyle = "#271f38";
    ctx.fillRect(x - 7, y - 4, 15, 4);
    ctx.fillStyle = "#9166c4";
    ctx.fillRect(x - 5, y - 4, 11, 1);

    const cy = y - 19 + bob;
    ctx.fillStyle = active ? "rgba(199, 146, 234, 0.25)" : "rgba(199, 146, 234, 0.14)";
    ctx.fillRect(x - 8, cy - 10, 17, 21);

    ctx.fillStyle = "#5c368a";
    ctx.fillRect(x - 4, cy - 6, 9, 12);
    ctx.fillRect(x - 3, cy - 9, 7, 3);
    ctx.fillRect(x - 3, cy + 6, 7, 3);
    ctx.fillRect(x - 1, cy - 11, 3, 2);
    ctx.fillRect(x - 1, cy + 9, 3, 2);
    ctx.fillStyle = "#b980ed";
    ctx.fillRect(x - 3, cy - 6, 4, 12);
    ctx.fillRect(x - 2, cy - 8, 3, 2);
    ctx.fillStyle = "#72f2eb";
    ctx.fillRect(x - 1, cy - 4, 3, 8);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x, cy - 2, 1, 4);

    for (let s = 0; s < 3; s++) {
      const ang = time * 2.4 + (s * Math.PI * 2) / 3;
      const ox = Math.round(x + Math.cos(ang) * 10);
      const oy = Math.round(cy + Math.sin(ang) * 5);
      ctx.fillStyle = s % 2 === 0 ? "#8cf7f0" : "#f0c4ff";
      ctx.fillRect(ox, oy, 2, 2);
    }
  } else if (prop === "komodo") {
    ctx.fillStyle = "#2b3845";
    ctx.fillRect(x - 16, y - 26, 4, 26);
    ctx.fillRect(x + 13, y - 26, 4, 26);
    ctx.fillStyle = "#485d70";
    ctx.fillRect(x - 16, y - 26, 1, 26);
    ctx.fillRect(x + 13, y - 26, 1, 26);
    ctx.fillStyle = "#3b4c5e";
    ctx.fillRect(x - 19, y - 29, 39, 4);
    ctx.fillStyle = "#f0b26a";
    ctx.fillRect(x - 18, y - 29, 37, 1);

    const flutter = Math.round(Math.sin(time * 4.2));
    ctx.fillStyle = "#d48b3b";
    ctx.fillRect(x - 6, y - 25, 13, 14);
    ctx.fillStyle = "#f7c46c";
    ctx.fillRect(x - 5, y - 25, 11, 13);
    ctx.fillRect(x - 5 + flutter, y - 12, 4, 3);
    ctx.fillRect(x + 2 + flutter, y - 12, 4, 3);
    ctx.fillStyle = "#241c1a";
    ctx.fillRect(x - 2, y - 22, 2, 7);
    ctx.fillRect(x, y - 19, 1, 2);
    ctx.fillRect(x + 1, y - 21, 2, 2);
    ctx.fillRect(x + 1, y - 17, 2, 2);

    const sway = Math.round(Math.sin(time * 2.1));
    for (const side of [-1, 1]) {
      const lx = x + side * 20 + sway;
      const ly = y - 22;
      ctx.fillStyle = "#242836";
      ctx.fillRect(x + side * 19, y - 26, 1, 4);
      ctx.fillStyle = "rgba(255, 204, 112, 0.24)";
      ctx.fillRect(lx - 4, ly - 1, 9, 9);
      ctx.fillStyle = "#5c3422";
      ctx.fillRect(lx - 2, ly, 5, 1);
      ctx.fillRect(lx - 2, ly + 6, 5, 1);
      ctx.fillStyle = "#f5ad49";
      ctx.fillRect(lx - 2, ly + 1, 5, 5);
      ctx.fillStyle = "#fff5cc";
      ctx.fillRect(lx - 1, ly + 2, 3, 3);
    }
  } else if (prop === "pintboard") {
    const sway = Math.round(Math.sin(time * 1.8));
    ctx.fillStyle = "#2e1c18";
    ctx.fillRect(x - 12, y - 32, 3, 32);
    ctx.fillStyle = "#54352c";
    ctx.fillRect(x - 11, y - 32, 1, 32);
    ctx.fillStyle = "#1c171c";
    ctx.fillRect(x - 10, y - 30, 22, 2);
    ctx.fillRect(x - 9, y - 28, 3, 3);
    ctx.fillRect(x - 3, y - 28, 1, 3);
    ctx.fillRect(x + 7, y - 28, 1, 3);

    const sx = x - 6 + sway;
    const sy = y - 25;
    ctx.fillStyle = "#2b1915";
    ctx.fillRect(sx - 1, sy - 1, 18, 18);
    ctx.fillStyle = "#7a4d36";
    ctx.fillRect(sx, sy, 16, 16);
    ctx.fillStyle = "#f5ecdc";
    ctx.fillRect(sx + 1, sy + 1, 14, 14);
    ctx.fillStyle = "#241d20";
    ctx.fillRect(sx + 3, sy + 4, 4, 9);
    ctx.fillRect(sx + 4, sy + 13, 3, 1);
    ctx.fillStyle = "#d96b43";
    ctx.fillRect(sx + 8, sy + 5, 4, 8);
    ctx.fillRect(sx + 8, sy + 13, 3, 1);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(sx + 3, sy + 2, 9, 2);
    ctx.fillRect(sx + 4, sy + 4, 3, 1);
    ctx.fillStyle = "rgba(255, 206, 128, 0.18)";
    ctx.fillRect(sx - 3, sy - 2, 22, 20);
  } else if (prop === "lotbook") {
    ctx.fillStyle = "#131829";
    ctx.fillRect(x - 8, y - 6, 17, 6);
    ctx.fillStyle = "#9c793e";
    ctx.fillRect(x - 8, y - 6, 17, 1);

    const wx = x;
    const wy = y - 16;
    ctx.fillStyle = "#a37d3b";
    ctx.fillRect(wx - 7, wy - 6, 15, 13);
    ctx.fillRect(wx - 6, wy - 7, 13, 15);
    ctx.fillStyle = "#f2cf7e";
    ctx.fillRect(wx - 6, wy - 6, 13, 1);
    ctx.fillRect(wx - 7, wy - 5, 1, 9);
    ctx.fillStyle = "#e8c474";
    ctx.fillRect(wx + 8, wy - 1, 2, 3);
    ctx.fillStyle = "#111829";
    ctx.fillRect(wx - 5, wy - 5, 11, 11);
    ctx.fillStyle = "#e8c474";
    ctx.fillRect(wx, wy - 4, 1, 1);
    ctx.fillRect(wx, wy + 4, 1, 1);
    ctx.fillRect(wx - 4, wy, 1, 1);
    ctx.fillRect(wx + 4, wy, 1, 1);
    const secAng = time * 1.1 - Math.PI / 2;
    const hrAng = time * 0.15 - Math.PI / 4;
    ctx.fillStyle = "#faf0d7";
    for (let r = 0; r <= 3; r++) {
      ctx.fillRect(
        Math.round(wx + Math.cos(hrAng) * r),
        Math.round(wy + Math.sin(hrAng) * r),
        1,
        1,
      );
    }
    ctx.fillStyle = "#f07c65";
    for (let r = 0; r <= 4; r++) {
      ctx.fillRect(
        Math.round(wx + Math.cos(secAng) * r),
        Math.round(wy + Math.sin(secAng) * r),
        1,
        1,
      );
    }

    const lx = x + 6;
    const ly = y - 27 + Math.round(Math.sin(time * 2.2) * 0.6);
    ctx.fillStyle = active ? "rgba(255, 224, 138, 0.22)" : "rgba(255, 224, 138, 0.13)";
    ctx.fillRect(wx - 4, wy - 5, 11, 11);
    ctx.fillRect(wx + 1, ly + 4, 6, 4);
    ctx.fillStyle = "#3a2a14";
    ctx.fillRect(lx - 4, ly - 2, 8, 6);
    ctx.fillStyle = "#e8c474";
    ctx.fillRect(lx - 3, ly - 1, 6, 4);
    ctx.fillStyle = "#8ce8dc";
    ctx.fillRect(lx - 2, ly + 3, 4, 2);
  } else if (prop === "campfire") {
    const flick1 = Math.floor(time * 9) % 3;
    const flick2 = Math.floor(time * 13 + 1) % 3;
    const pulse = 0.85 + 0.15 * Math.sin(time * 7.5);

    ctx.fillStyle = `rgba(255, 178, 76, ${(0.12 * pulse).toFixed(3)})`;
    ctx.fillRect(x - 22, y - 22, 44, 24);
    ctx.fillStyle = `rgba(255, 206, 108, ${(0.2 * pulse).toFixed(3)})`;
    ctx.fillRect(x - 13, y - 16, 26, 16);

    ctx.fillStyle = "#4d596b";
    ctx.fillRect(x - 9, y - 2, 4, 2);
    ctx.fillRect(x + 6, y - 2, 4, 2);
    ctx.fillStyle = "#3b2318";
    ctx.fillRect(x - 7, y - 3, 15, 3);
    ctx.fillStyle = "#663c27";
    ctx.fillRect(x - 5, y - 4, 11, 2);

    ctx.fillStyle = "#d94e34";
    ctx.fillRect(x - 5, y - 9 - (flick1 === 0 ? 1 : 0), 11, 6);
    ctx.fillRect(x - 3, y - 13 - (flick2 === 1 ? 2 : 0), 7, 5);
    ctx.fillRect(x - 1 + (flick1 - 1), y - 16 - (flick2 === 0 ? 1 : 0), 3, 4);

    ctx.fillStyle = "#f7a23b";
    ctx.fillRect(x - 3, y - 8 - (flick2 === 0 ? 1 : 0), 7, 5);
    ctx.fillRect(x - 2, y - 12 - (flick1 === 2 ? 1 : 0), 5, 4);
    ctx.fillRect(x + (flick2 - 1), y - 14, 2, 3);

    ctx.fillStyle = "#fff5bd";
    ctx.fillRect(x - 2, y - 6, 4, 3);
    ctx.fillRect(x - 1, y - 8, 2, 2);
  }

  // 2. In-world crisp milestone signboard pill + beacon diamond + discovered checkmark sparkle
  const label = LANDMARK_LABELS[id];
  if (label) {
    const labelBaseY = prop === "komodo" || prop === "pintboard" ? y - 46 : y - 42;
    const pillY = labelBaseY + bob;
    const textW = measurePixelText(label);
    const extraW = discovered ? 9 : 0;
    const pillW = textW + 8 + extraW;
    const pillX = Math.round(x - pillW / 2);

    const dY = pillY + 11;
    ctx.fillStyle = active ? "#fff2c2" : discovered ? "#7ef2c8" : accent;
    ctx.globalAlpha = active ? 1 : discovered ? 0.85 : 0.65;
    ctx.fillRect(x, dY - 2, 1, 5);
    ctx.fillRect(x - 1, dY - 1, 3, 3);
    ctx.fillRect(x - 2, dY, 5, 1);
    ctx.globalAlpha = 1;

    ctx.fillStyle = active ? "rgba(18, 16, 26, 0.92)" : "rgba(18, 16, 26, 0.72)";
    ctx.fillRect(pillX, pillY, pillW, 9);
    ctx.fillStyle = active
      ? accent
      : discovered
        ? "rgba(126, 242, 200, 0.65)"
        : "rgba(255, 248, 232, 0.28)";
    ctx.fillRect(pillX, pillY, pillW, 1);
    ctx.fillRect(pillX, pillY + 8, pillW, 1);

    drawPixelText(ctx, label, pillX + 4, pillY + 2, active ? "#fffaf0" : "#e6dfd3");

    if (discovered) {
      const cx = pillX + 4 + textW + 3;
      const cy = pillY + 2;
      ctx.fillStyle = "#7ef2c8";
      ctx.fillRect(cx, cy + 2, 1, 1);
      ctx.fillRect(cx + 1, cy + 3, 1, 1);
      ctx.fillRect(cx + 2, cy + 2, 1, 1);
      ctx.fillRect(cx + 3, cy + 1, 1, 1);
      ctx.fillRect(cx + 4, cy, 1, 1);

      if (Math.sin(time * 4.5 + worldX * 0.05) > 0.35) {
        ctx.fillStyle = "#ffe89e";
        ctx.fillRect(pillX + pillW + 1, pillY - 2, 1, 3);
        ctx.fillRect(pillX + pillW, pillY - 1, 3, 1);
      }
    }
  }
}
