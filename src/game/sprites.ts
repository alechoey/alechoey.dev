/**
 * Hand-crafted pixel art sprite matrices (1 char = 1 logical pixel).
 * - Minimalist pixel traveler (14x22) — crisp silhouette, blinking eyes, smooth 4-frame run, no floating scarf/leash.
 * - Brindle Cardigan Welsh Corgi (24x14) — unmistakable big rounded upright ears, foxy snout with eye shine,
 *   plush white chest ruff & socks, dark espresso coat with warm amber-gold brindle stripes,
 *   and a long fluffy white-tipped Cardigan fox tail.
 */

export type Palette = Record<string, string>;

export const PLAYER_W = 14;
export const PLAYER_H = 22;

export const PLAYER_PALETTE: Palette = {
  o: "#120f17", // crisp dark outline
  h: "#3b2922", // hair base
  H: "#5c4135", // hair highlight
  s: "#f4cfb4", // skin
  S: "#dba98a", // skin shadow
  e: "#18141f", // eyes
  c: "#2d3748", // charcoal hoodie
  C: "#425066", // hoodie shoulder highlight
  d: "#1e2431", // hoodie shadow
  a: "#d97746", // warm terracotta hoodie drawstring / collar accent
  p: "#2c384d", // dark indigo jeans
  P: "#3f506e", // jeans highlight
  b: "#f0eae0", // cream sneakers
  B: "#c9bfb0", // sneaker sole
};

export type PlayerFrameKey =
  | "idle0"
  | "idle1"
  | "idleBlink"
  | "run0"
  | "run1"
  | "run2"
  | "run3"
  | "jump"
  | "fall";

// 14 x 22 minimalist pixel traveler (facing right)
export const PLAYER_FRAMES: Record<PlayerFrameKey, string[]> = {
  idle0: [
    "...oooooooo...",
    "..oHHhHhhhho..",
    "..ohhhhhhhho..",
    "..ohssssssso..",
    "..osssssssso..",
    "..ossesessso..",
    "..osssssssso..",
    "...ooSSssSo...",
    "...oCaaaCCo...",
    "..oCCccccCCo..",
    "..oCccccccdo..",
    "..oCccccccdo..",
    "..osccccccdo..",
    "..oSddccdddo..",
    "...oPPppPPo...",
    "...oPpppppo...",
    "...oPp..ppo...",
    "...oPp..ppo...",
    "...oPp..ppo...",
    "...obb..bbo...",
    "...oBB..BBo...",
    "....oo..oo....",
  ],
  idle1: [
    "..............",
    "...oooooooo...",
    "..oHHhHhhhho..",
    "..ohhhhhhhho..",
    "..ohssssssso..",
    "..osssssssso..",
    "..ossesessso..",
    "..osssssssso..",
    "...ooSSssSo...",
    "...oCaaaCCo...",
    "..oCCccccCCo..",
    "..oCccccccdo..",
    "..osccccccdo..",
    "..oSddccdddo..",
    "...oPPppPPo...",
    "...oPpppppo...",
    "...oPp..ppo...",
    "...oPp..ppo...",
    "...oPp..ppo...",
    "...obb..bbo...",
    "...oBB..BBo...",
    "....oo..oo....",
  ],
  idleBlink: [
    "...oooooooo...",
    "..oHHhHhhhho..",
    "..ohhhhhhhho..",
    "..ohssssssso..",
    "..osssssssso..",
    "..osSooSosso..",
    "..osssssssso..",
    "...ooSSssSo...",
    "...oCaaaCCo...",
    "..oCCccccCCo..",
    "..oCccccccdo..",
    "..oCccccccdo..",
    "..osccccccdo..",
    "..oSddccdddo..",
    "...oPPppPPo...",
    "...oPpppppo...",
    "...oPp..ppo...",
    "...oPp..ppo...",
    "...oPp..ppo...",
    "...obb..bbo...",
    "...oBB..BBo...",
    "....oo..oo....",
  ],
  run0: [
    "...oooooooo...",
    "..oHHhHhhhho..",
    "..ohhhhhhhho..",
    "..ohssssssso..",
    "..osssssssso..",
    "..ossesessso..",
    "..osssssssso..",
    "...ooSSssSo...",
    "...oCaaaCCo...",
    "..oCCccccCCo..",
    ".oCCccccccdso.",
    ".oScccccccdo..",
    "..ooddccddo...",
    "...oPPppPPo...",
    "..oPPp..ppPo..",
    ".oPpp....pppo.",
    ".obb......bbo.",
    ".oBB......BBo.",
    "..oo......oo..",
    "..............",
    "..............",
    "..............",
  ],
  run1: [
    "..............",
    "...oooooooo...",
    "..oHHhHhhhho..",
    "..ohhhhhhhho..",
    "..ohssssssso..",
    "..osssssssso..",
    "..ossesessso..",
    "..osssssssso..",
    "...ooSSssSo...",
    "...oCaaaCCo...",
    "..oCCccccCCo..",
    "..oCccccccdo..",
    "..osccccccdo..",
    "...oddccddo...",
    "...oPPppPPo...",
    "....oPpppo....",
    "....oPp.po....",
    "....oPp.po....",
    "....obb.bo....",
    "....oBB.Bo....",
    ".....oo.o.....",
    "..............",
  ],
  run2: [
    "...oooooooo...",
    "..oHHhHhhhho..",
    "..ohhhhhhhho..",
    "..ohssssssso..",
    "..osssssssso..",
    "..ossesessso..",
    "..osssssssso..",
    "...ooSSssSo...",
    "...oCaaaCCo...",
    "..oCCccccCCo..",
    "..oCccccccdso.",
    "..osccccccdo..",
    "...oddccddo...",
    "...oPPppPPo...",
    "..oPPp..ppPo..",
    "..oPpp...ppo..",
    "..obb....bbo..",
    "..oBB....BBo..",
    "...oo.....oo..",
    "..............",
    "..............",
    "..............",
  ],
  run3: [
    "..............",
    "...oooooooo...",
    "..oHHhHhhhho..",
    "..ohhhhhhhho..",
    "..ohssssssso..",
    "..osssssssso..",
    "..ossesessso..",
    "..osssssssso..",
    "...ooSSssSo...",
    "...oCaaaCCo...",
    "..oCCccccCCo..",
    "..oCccccccdo..",
    "..osccccccdo..",
    "...oddccddo...",
    "...oPPppPPo...",
    "...oPppppo....",
    "...oPp..po....",
    "...oPp..po....",
    "...obb..bo....",
    "...oBB..Bo....",
    "....oo..o.....",
    "..............",
  ],
  jump: [
    "...oooooooo...",
    "..oHHhHhhhho..",
    "..ohhhhhhhho..",
    "..ohssssssso..",
    "..osssssssso..",
    "..ossesessso..",
    "..osssssssso..",
    "...ooSSssSo...",
    "..oCCaaaCCCo..",
    ".oSCccccccCSo.",
    "..ooCccccdoo..",
    "...odccccdo...",
    "...oddccddo...",
    "..oPPppppPPo..",
    ".oPpp....pppo.",
    ".obb......bbo.",
    ".oBB......BBo.",
    "..oo......oo..",
    "..............",
    "..............",
    "..............",
    "..............",
  ],
  fall: [
    "...oooooooo...",
    "..oHHhHhhhho..",
    "..ohhhhhhhho..",
    "..ohssssssso..",
    "..osssssssso..",
    "..ossesessso..",
    "..osssssssso..",
    "...ooSSssSo...",
    ".oSoCaaaCCoSo.",
    "..oCCccccCCo..",
    "...oCccccdo...",
    "...oCccccdo...",
    "...oddccddo...",
    "...oPPppPPo...",
    "..oPPp..ppPo..",
    "..oPp....ppo..",
    "..oPp....ppo..",
    "..obb....bbo..",
    "..oBB....BBo..",
    "...oo....oo...",
    "..............",
    "..............",
  ],
};

// ============================================================================
// Brindle Cardigan Welsh Corgi — 24 x 14 pixel-art companion
// ============================================================================
// Anatomically faithful Cardigan traits:
// - Broad, slightly rounded upright ears (dark outer rim + warm peach-tan interior)
// - Expressive foxy snout with white muzzle blaze, black nose, and bright eye sparkle
// - Plush snow-white chest bib/ruff separating head from dark coat
// - Long, low-slung body in rich dark mahogany/espresso with clean diagonal
//   caramel-gold tiger brindle stripes (clustered, never noisy checkerboard)
// - Four short white-socked legs (front + shaded far-side legs)
// - Lush, long fox-like tail with dark brindle top & snowy white underside/tip
// ============================================================================

export const CORGI_W = 28;
export const CORGI_H = 16;

export const CORGI_PALETTE: Palette = {
  o: "#110d12", // crisp dark silhouette outline
  k: "#211917", // deep black-espresso brindle base
  b: "#3e291f", // dark chocolate-mahogany coat
  t: "#8f5528", // warm mahogany-tan tiger brindle streak
  g: "#c7803c", // golden-amber brindle highlight
  r: "#d99b70", // warm inner ear
  R: "#f0c29e", // soft inner ear highlight
  w: "#faf5eb", // bright white chest ruff, white socks, muzzle tip, tail plume
  u: "#d4cab8", // warm cream shadow (far-side legs, under-ruff, belly shadow)
  n: "#0a080c", // glossy black eye & nose
  W: "#ffffff", // 1px eye sparkle
  p: "#eb7c8a", // happy pink tongue
};

export type CorgiFrameKey =
  | "idle0"
  | "idle1"
  | "idle2"
  | "run0"
  | "run1"
  | "sit0"
  | "sit1"
  | "jump"
  | "bark";

// 28 x 16 Brindle Cardigan Welsh Corgi (facing right)
export const CORGI_FRAMES: Record<CorgiFrameKey, string[]> = {
  // Standing alert: long sweeping Cardigan fox tail, big rounded ears, distinct rounded dog snout & chin notch
  idle0: [
    "..............ooo....ooo....",
    ".............obRro..obRro...",
    ".............obrrbo.obrrbo..",
    ".............okbrbo.okbrbo..",
    "..............okbkooobkbko..",
    "..............oktbbkbkbbkoo.",
    "...............okbbWnbbkbbko",
    "........ooooooo.oktbnnkbktno",
    "....ooookgttbkbookbbkbbwwwo.",
    "..oobbkkbbtgbkkbkbkbbwwooo..",
    ".owwkbkbbttkkbbtgbkbwwwuo...",
    "owwuokbttkbkkbbkbkkbwwwuo...",
    ".ooo.okbkbkbbtgbkkbuwwwo....",
    "......okbbuuuuuuuuukwwo.....",
    "......ouowwo.....ouowwo.....",
    ".......o.oo.......o.oo......",
  ],
  // Tail wag mid-lift
  idle1: [
    "..............ooo....ooo....",
    ".............obRro..obRro...",
    ".............obrrbo.obrrbo..",
    ".............okbrbo.okbrbo..",
    "..............okbkooobkbko..",
    "..ooo.........oktbbkbkbbkoo.",
    ".owwbo.........okbbWnbbkbbko",
    "owwubkooooooooo.oktbnnkbktno",
    ".ooobbkgttbkbbbookbbkbbwwwo.",
    "....okkkbbtgbkkbkbkbbwwooo..",
    "....okbkbbttkkbbtgbkbwwwuo..",
    "....okbttkbkkbbkbkkbwwwuo...",
    ".....okbkbkbbtgbkkbuwwwo....",
    "......okbbuuuuuuuuukwwo.....",
    "......ouowwo.....ouowwo.....",
    ".......o.oo.......o.oo......",
  ],
  // Tail wag high & happy
  idle2: [
    "..............ooo....ooo....",
    "..............obRro..obRro..",
    "..ooo........obrrbo.obrrbo..",
    ".owwbo.......okbrbo.okbrbo..",
    ".owbbko.......okbkooobkbko..",
    "..oobkko......oktbbkbkbbkoo.",
    "....ookko......okbbWnbbkbbko",
    ".....ookooooooo.oktbnnkbktno",
    ".....obkgttbkbbbookbbkbwwwo.",
    "....okkkbbtgbkkbkbkbbwwooo..",
    "....okbkbbttkkbbtgbkbwwwuo..",
    "....okbttkbkkbbkbkkbwwwuo...",
    ".....okbkbkbbtgbkkbuwwwo....",
    "......okbbuuuuuuuuukwwo.....",
    "......ouowwo.....ouowwo.....",
    ".......o.oo.......o.oo......",
  ],
  // Running stretched: long fox tail streaming horizontally, stubby white paws extended!
  run0: [
    "..............ooo....ooo....",
    ".............obRro..obRro...",
    ".............obrrbo.obrrbo..",
    ".............okbrbo.okbrbo..",
    "..............okbkooobkbko..",
    "..............oktbbkbkbbkoo.",
    "...............okbbWnbbkbbko",
    ".oooo...ooooooo.oktbnnkbktno",
    "owwwbookgttbkbbbookbbkbwwwo.",
    "owwubkkkbbtgbkkbkbkbbwwooo..",
    ".oooookbkbbttkkbbtgbwwwuo...",
    ".....okbttkbkkbbkbkbuwwuo...",
    "....okbkbuuuuuuuuuukwwwo....",
    "...owwo...............owwo..",
    "..owwo.................owwo.",
    "...oo...................oo..",
  ],
  // Running gathered: adorable bouncy mid-stride!
  run1: [
    "............................",
    "..............ooo....ooo....",
    ".............obRro..obRro...",
    ".............obrrbo.obrrbo..",
    ".............okbrbo.okbrbo..",
    "..............okbkooobkbko..",
    "..............oktbbkbkbbkoo.",
    "..ooo..ooooooo.okbbWnbbkbbko",
    ".owwbookgttbkbbboktbnnkbktno",
    "owwubkkkbbtgbkkbkbkbbwwwwoo.",
    ".oooookbkbbttkkbbtgbwwwooo..",
    ".....okbttkbkkbbkbkbwwwuo...",
    "......okbbuuuuuuuuuwwwo.....",
    "........owwo...owwo.........",
    ".........owwo.owwo..........",
    "..........oo...oo...........",
  ],
  // Sitting cozily beside Alec (long fluffy Cardigan fox tail swept out behind on the ground)
  sit0: [
    ".............ooo....ooo.....",
    "............obRro..obRro....",
    "............obrrbo.obrrbo...",
    "............okbrbo.okbrbo...",
    ".............okbkooobkbko...",
    ".............oktbbkbkbbkoo..",
    "..............okbbWnbbkbbko.",
    "..............oktbnnkbktno..",
    ".............okbbkbbwwwww...",
    "............oktgbkbbwwooo...",
    "...........okbbtkbkbwwwuo...",
    "..........okbtkbkkbbwwwuo...",
    "...oooo..okbbtgbkkbuwwwuo...",
    ".oowwwbookkbkbkkbuuuwwwuo...",
    "owwuubbkokbbuuuuuuuoowwo....",
    ".ooooooo.oooooooooo..oo.....",
  ],
  // Sitting with gentle tail plume lift
  sit1: [
    ".............ooo....ooo.....",
    "............obRro..obRro....",
    "............obrrbo.obrrbo...",
    "............okbrbo.okbrbo...",
    ".............okbkooobkbko...",
    ".............oktbbkbkbbkoo..",
    "..............okbbWnbbkbbko.",
    "..............oktbnnkbktno..",
    ".............okbbkbbwwwww...",
    "............oktgbkbbwwooo...",
    "...........okbbtkbkbwwwuo...",
    "..ooo.....okbtkbkkbbwwwuo...",
    ".owwbo...okbbtgbkkbuwwwuo...",
    "owwubkoookbkbkkbuuuwwwuo....",
    ".ooooubkokbbuuuuuuuoowwo....",
    "......ooooooooooooo..oo.....",
  ],
  // Happy mid-air jump! Ears tall, long tail trailing, white paws tucked/extended
  jump: [
    "..............ooo....ooo....",
    ".............obRro..obRro...",
    ".............obrrbo.obrrbo..",
    ".............okbrbo.okbrbo..",
    "..............okbkooobkbko..",
    "..............oktbbkbkbbkoo.",
    "...............okbbWnbbkbbko",
    "..ooo...ooooooo.oktbnnkbktno",
    ".owwbookgttbkbbbookbbkbwwwo.",
    "owwubkkkbbtgbkkbkbkbbwwooo..",
    ".oooookbkbbttkkbbtgbwwwuo...",
    "....okbttkbkkbbkbkbuwwuo....",
    "...owwobbuuuuuuuuuukwwwo....",
    "..owwo................owwo..",
    "...oo..................oo...",
    "............................",
  ],
  // Barking enthusiastically! Tail high, muzzle open with cute pink tongue!
  bark: [
    "..............ooo....ooo....",
    "..............obRro..obRro..",
    "..ooo........obrrbo.obrrbo..",
    ".owwbo.......okbrbo.okbrbo..",
    ".owbbko.......okbkooobkbko..",
    "..oobkko......oktbbkbkbbkoo.",
    "....ookko......okbbWnbbkbbko",
    ".....ookooooooo.oktbnnkbktno",
    ".....obkgttbkbbbookbbkbwwwo.",
    "....okkkbbtgbkkbkbkbbwppoo..",
    "....okbkbbttkkbbtgbkbwwwuo..",
    "....okbttkbkkbbkbkkbwwwuo...",
    ".....okbkbkbbtgbkkbuwwwo....",
    "......okbbuuuuuuuuukwwo.....",
    "......ouowwo.....ouowwo.....",
    ".......o.oo.......o.oo......",
  ],
};

// Tiny 5x5 pixel heart for cozy summit campfire moments
export const HEART_SPRITE: string[] = [
  ".p.p.",
  "pPhPp",
  "ppppp",
  ".ppp.",
  "..p..",
];

export const HEART_PALETTE: Palette = {
  p: "#eb6f80",
  P: "#ff9aa8",
  h: "#ffd6dc",
};

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  palette: Palette,
  x: number,
  y: number,
  facingLeft = false,
): void {
  const w = grid[0]?.length ?? 0;
  const rx = Math.round(x);
  const ry = Math.round(y);
  for (let row = 0; row < grid.length; row++) {
    const line = grid[row]!;
    for (let col = 0; col < line.length; col++) {
      const ch = line[col]!;
      if (ch === ".") continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      const px = facingLeft ? rx + (w - 1 - col) : rx + col;
      ctx.fillRect(px, ry + row, 1, 1);
    }
  }
}

// Crisp 3x5 pixel bitmap font (zero anti-aliasing blur on logical canvas)
const PIXEL_FONT: Record<string, string[]> = {
  A: [".#.", "#.#", "###", "#.#", "#.#"],
  B: ["##.", "#.#", "##.", "#.#", "##."],
  C: [".##", "#..", "#..", "#..", ".##"],
  D: ["##.", "#.#", "#.#", "#.#", "##."],
  E: ["###", "#..", "##.", "#..", "###"],
  F: ["###", "#..", "##.", "#..", "#.."],
  G: [".##", "#..", "#.#", "#.#", ".##"],
  H: ["#.#", "#.#", "###", "#.#", "#.#"],
  I: ["###", ".#.", ".#.", ".#.", "###"],
  J: ["..#", "..#", "..#", "#.#", ".#."],
  K: ["#.#", "#.#", "##.", "#.#", "#.#"],
  L: ["#..", "#..", "#..", "#..", "###"],
  M: ["#.#", "###", "###", "#.#", "#.#"],
  N: ["###", "#.#", "#.#", "#.#", "#.#"],
  O: [".#.", "#.#", "#.#", "#.#", ".#."],
  P: ["##.", "#.#", "##.", "#..", "#.."],
  Q: [".#.", "#.#", "#.#", ".##", "..#"],
  R: ["##.", "#.#", "##.", "#.#", "#.#"],
  S: [".##", "#..", ".#.", "..#", "##."],
  T: ["###", ".#.", ".#.", ".#.", ".#."],
  U: ["#.#", "#.#", "#.#", "#.#", "###"],
  V: ["#.#", "#.#", "#.#", "#.#", ".#."],
  W: ["#.#", "#.#", "###", "###", "#.#"],
  X: ["#.#", "#.#", ".#.", "#.#", "#.#"],
  Y: ["#.#", "#.#", ".#.", ".#.", ".#."],
  Z: ["###", "..#", ".#.", "#..", "###"],
  "0": ["###", "#.#", "#.#", "#.#", "###"],
  "1": [".#.", "##.", ".#.", ".#.", "###"],
  "2": ["##.", "..#", ".#.", "#..", "###"],
  "3": ["##.", "..#", ".##", "..#", "##."],
  "4": ["#.#", "#.#", "###", "..#", "..#"],
  "5": ["###", "#..", "##.", "..#", "##."],
  "6": [".##", "#..", "###", "#.#", "###"],
  "7": ["###", "..#", ".#.", ".#.", ".#."],
  "8": ["###", "#.#", "###", "#.#", "###"],
  "9": ["###", "#.#", "###", "..#", "##."],
  "!": [".#.", ".#.", ".#.", "...", ".#."],
  ".": ["...", "...", "...", "...", ".#."],
  "-": ["...", "...", "###", "...", "..."],
  " ": ["...", "...", "...", "...", "..."],
};

export function measurePixelText(text: string): number {
  if (!text.length) return 0;
  return text.length * 4 - 1;
}

export function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  shadowColor?: string,
): void {
  const upper = text.toUpperCase();
  let cursor = Math.round(x);
  const ry = Math.round(y);
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i]!;
    const glyph = PIXEL_FONT[ch] ?? PIXEL_FONT[" "]!;
    if (shadowColor) {
      ctx.fillStyle = shadowColor;
      for (let r = 0; r < glyph.length; r++) {
        const row = glyph[r]!;
        for (let c = 0; c < row.length; c++) {
          if (row[c] === "#") ctx.fillRect(cursor + c, ry + r + 1, 1, 1);
        }
      }
    }
    ctx.fillStyle = color;
    for (let r = 0; r < glyph.length; r++) {
      const row = glyph[r]!;
      for (let c = 0; c < row.length; c++) {
        if (row[c] === "#") ctx.fillRect(cursor + c, ry + r, 1, 1);
      }
    }
    cursor += 4;
  }
}

/** Crisp indie pixel-art "WOOF!" speech bubble drawn above the Cardigan Corgi. */
export function drawWoofBubble(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  popOffset = 0,
): void {
  const label = "WOOF!";
  const textW = measurePixelText(label);
  const bw = textW + 6;
  const bh = 9;
  const bx = Math.round(anchorX - bw / 2);
  const by = Math.round(anchorY - bh - 5 - popOffset);

  ctx.fillStyle = "#141012";
  ctx.fillRect(bx + 1, by - 1, bw - 2, 1);
  ctx.fillRect(bx + 1, by + bh, bw - 2, 1);
  ctx.fillRect(bx - 1, by + 1, 1, bh - 2);
  ctx.fillRect(bx + bw, by + 1, 1, bh - 2);
  ctx.fillRect(bx, by, 1, 1);
  ctx.fillRect(bx + bw - 1, by, 1, 1);
  ctx.fillRect(bx, by + bh - 1, 1, 1);
  ctx.fillRect(bx + bw - 1, by + bh - 1, 1, 1);

  ctx.fillStyle = "#faf5eb";
  ctx.fillRect(bx, by + 1, bw, bh - 2);
  ctx.fillRect(bx + 1, by, bw - 2, bh);

  const tx = Math.round(anchorX) - 1;
  ctx.fillStyle = "#141012";
  ctx.fillRect(tx - 1, by + bh, 4, 2);
  ctx.fillRect(tx, by + bh + 2, 2, 1);
  ctx.fillStyle = "#faf5eb";
  ctx.fillRect(tx, by + bh, 2, 1);
  ctx.fillRect(tx, by + bh + 1, 1, 1);

  drawPixelText(ctx, label, bx + 3, by + 2, "#1c1620");
}
