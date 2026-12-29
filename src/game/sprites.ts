/**
 * Hand-crafted indie pixel art sprites & bitmap font (1 char = 1 logical pixel).
 * - Minimalist pixel traveler (12x16): dark outline, charcoal hoodie, terracotta scarf,
 *   idle breathing + eye blink, 4-frame snappy run cycle, distinct jump/fall frames.
 * - Brindle Cardigan Welsh Corgi (18x12): large upright rounded Cardigan ears with warm
 *   tan inner ear, long low body with deep charcoal-espresso coat & warm amber-tan
 *   vertical tiger-brindle stripes, crisp white chest ruff/belly/paws/muzzle blaze,
 *   and a long fluffy fox-like tail with white tip (wag, stream, sit, jump, bark).
 * - Crisp 3x5 pixel bitmap font, "WOOF!" speech bubble, and pixel heart sprites.
 */

export type Palette = Record<string, string>;

export const PLAYER_W = 12;
export const PLAYER_H = 16;

export const PLAYER_PALETTE: Palette = {
  o: "#120f17", // crisp dark outline
  h: "#3b2922", // rich dark hair
  H: "#593e33", // hair top highlight
  s: "#f4cfb4", // warm skin
  S: "#dba98a", // skin chin shadow
  e: "#14101a", // eyes
  c: "#323b4d", // charcoal hoodie mid
  C: "#47536b", // hoodie highlight
  d: "#212734", // hoodie shade
  a: "#d96b43", // terracotta scarf main
  A: "#f08c5c", // scarf highlight
  r: "#a34729", // scarf fold shadow
  p: "#3b485e", // dark denim jeans
  P: "#263042", // jeans shade
  b: "#f0e8d8", // cream sneakers
  B: "#bfb4a1", // sneaker sole shade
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

// 12 x 16 minimalist pixel traveler (facing right)
export const PLAYER_FRAMES: Record<PlayerFrameKey, string[]> = {
  idle0: [
    "....oooo....",
    "...oHHhho...",
    "..oHhhhhho..",
    "..ohssssso..",
    "..ohseseso..",
    "..ohssSsso..",
    "..oAaaaaAo..",
    ".oracCCcaro.",
    ".odcCCCCcdo.",
    ".odcCccCcdo.",
    "..odccccdo..",
    "..oPppppPo..",
    "...opp.pp...",
    "...oPp.Pp...",
    "...obb.bb...",
    "...oBB.BB...",
  ],
  idle1: [
    "............",
    "....oooo....",
    "...oHHhho...",
    "..oHhhhhho..",
    "..ohssssso..",
    "..ohseseso..",
    "..ohssSsso..",
    "..oAaaaaAo..",
    ".oracCCcaro.",
    ".odcCCCCcdo.",
    "..odccccdo..",
    "..oPppppPo..",
    "...opp.pp...",
    "...oPp.Pp...",
    "...obb.bb...",
    "...oBB.BB...",
  ],
  idleBlink: [
    "....oooo....",
    "...oHHhho...",
    "..oHhhhhho..",
    "..ohssssso..",
    "..ohshshso..",
    "..ohssSsso..",
    "..oAaaaaAo..",
    ".oracCCcaro.",
    ".odcCCCCcdo.",
    ".odcCccCcdo.",
    "..odccccdo..",
    "..oPppppPo..",
    "...opp.pp...",
    "...oPp.Pp...",
    "...obb.bb...",
    "...oBB.BB...",
  ],
  // 4-frame Celeste-style snappy run cycle
  run0: [
    "....oooo....",
    "...oHHhho...",
    "..oHhhhhho..",
    "..ohssssso..",
    "..ohseseso..",
    "..ohssSsso..",
    "..oAaaaaAo..",
    ".roacCCcaoo.",
    "..odCCCCcdo.",
    "..odcCccCdo.",
    "...oPppppo..",
    "..opp...ppo.",
    ".oPp.....Ppo",
    ".obb.....bbo",
    ".oBB......BB",
    "............",
  ],
  run1: [
    "............",
    "....oooo....",
    "...oHHhho...",
    "..oHhhhhho..",
    "..ohssssso..",
    "..ohseseso..",
    "..ohssSsso..",
    "..oAaaaaAo..",
    "..oacCCcaro.",
    "..odCCCCcdo.",
    "...odcccdo..",
    "...oPpppPo..",
    "....oppPo...",
    "....op.po...",
    "....ob.bo...",
    "....oB.Bo...",
  ],
  run2: [
    "....oooo....",
    "...oHHhho...",
    "..oHhhhhho..",
    "..ohssssso..",
    "..ohseseso..",
    "..ohssSsso..",
    "..oAaaaaAo..",
    ".roacCCcaoo.",
    "..odCCCCcdo.",
    "..odcCccCdo.",
    "...oPppppo..",
    "...opp.ppo..",
    "..oPp...Ppo.",
    "..obb...bbo.",
    "..oBB...BBo.",
    "............",
  ],
  run3: [
    "............",
    "....oooo....",
    "...oHHhho...",
    "..oHhhhhho..",
    "..ohssssso..",
    "..ohseseso..",
    "..ohssSsso..",
    "..oAaaaaAo..",
    "..oacCCcaro.",
    "..odCCCCcdo.",
    "...odcccdo..",
    "...oPpppPo..",
    "...oPpppo...",
    "...op..po...",
    "...ob..bo...",
    "...oB..Bo...",
  ],
  jump: [
    "....oooo....",
    "...oHHhho...",
    "..oHhhhhho..",
    "..ohssssso..",
    "..ohseseso..",
    "..ohssSsso..",
    "..oAaaaaAo..",
    ".oracCCcaoo.",
    ".odcCCCCcdo.",
    "..odccccdo..",
    "..oPp..pPo..",
    ".oPp....pPo.",
    ".obb....bbo.",
    ".oBB....BBo.",
    "............",
    "............",
  ],
  fall: [
    "....oooo....",
    "...oHHhho...",
    "..oHhhhhho..",
    "..ohssssso..",
    "..ohseseso..",
    ".AohssSsso..",
    "a.oAaaaaAo..",
    ".odacCCcado.",
    "o.odCCCCcdo.",
    "..odcCccdo..",
    "...oPppPo...",
    "..opp..ppo..",
    "..oPp..Ppo..",
    "..obb..bbo..",
    "..oBB..BBo..",
    "............",
  ],
};

export const CORGI_W = 18;
export const CORGI_H = 12;

// Brindle Cardigan Welsh Corgi palette
export const CORGI_PALETTE: Palette = {
  o: "#141012", // crisp dark outline
  k: "#281e1b", // deep charcoal-espresso coat
  b: "#523828", // espresso-brown brindle mid
  t: "#b06e32", // warm amber-tan tiger-brindle stripe
  g: "#d69249", // bright amber-tan brindle highlight
  r: "#dfa26d", // warm tan inner ear
  w: "#f8f3e8", // crisp white chest ruff, belly, socks, muzzle blaze, tail tip
  u: "#dcd2c0", // warm cream shadow (belly/far-side socks/ruff depth)
  n: "#0f0c10", // shiny dark eye & nose
  p: "#eb7c88", // tiny pink tongue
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

// 18 x 12 Brindle Cardigan Welsh Corgi (facing right)
export const CORGI_FRAMES: Record<CorgiFrameKey, string[]> = {
  // Tail resting gracefully with crisp white tip
  idle0: [
    ".........oo...oo..",
    "........orbo.orbo.",
    "........oktkbktko.",
    "........okbgtwkbo.",
    "....ooooobktknwwwn",
    ".wwokgkbkgkbgwwww.",
    "wkbtktkbktkbtwwwu.",
    ".ookbtkbktkbuuww..",
    "...okbuuuuuuwwwo..",
    "....okwu...okwu...",
    "....owwu...owwu...",
    "....oww....oww....",
  ],
  // Tail wag mid-up
  idle1: [
    ".........oo...oo..",
    "........orbo.orbo.",
    "........oktkbktko.",
    ".ww.....okbgtwkbo.",
    "wkb.ooooobktknwwwn",
    ".oktkgkbkgkbgwwww.",
    "..okktkbktkbtwwwu.",
    "...oktkbktkbuuww..",
    "...okbuuuuuuwwwo..",
    "....okwu...okwu...",
    "....owwu...owwu...",
    "....oww....oww....",
  ],
  // Tail wag high & happy
  idle2: [
    ".........oo...oo..",
    "........orbo.orbo.",
    "..ww....oktkbktko.",
    "..wkb...okbgtwkbo.",
    "...okoooobktknwwwn",
    "...okgkbkgkbgwwww.",
    "...oktkbktkbtwwwu.",
    "...oktkbktkbuuww..",
    "...okbuuuuuuwwwo..",
    "....okwu...okwu...",
    "....owwu...owwu...",
    "....oww....oww....",
  ],
  // Running stretched: long fluffy fox tail streaming horizontally!
  run0: [
    ".........oo...oo..",
    "........orbo.orbo.",
    "........oktkbktko.",
    "........okbgtwkbo.",
    "wwk.ooooobktknwwwn",
    "wkbokgkbkgkbgwwww.",
    ".oooktkbktkbtwwwu.",
    "...okbtkbktkbuww..",
    "..okbuuuuuuuwwwo..",
    ".oww........oww...",
    "oww..........oww..",
    "..................",
  ],
  // Running gathered: playful bounce, tail streaming
  run1: [
    "..................",
    ".........oo...oo..",
    "........orbo.orbo.",
    "........oktkbktko.",
    "........okbgtwkbo.",
    "wwk.ooooobktknwwwn",
    "wkbokgkbkgkbgwwww.",
    ".oooktkbktkbtwwwu.",
    "...okbuuuuuuwwwo..",
    ".....okwu.okwu....",
    ".....owwu.owwu....",
    "......ow...ow.....",
  ],
  // Sitting adorably beside Alec (tail resting on ground)
  sit0: [
    "........oo...oo...",
    ".......orbo.orbo..",
    ".......oktkbktko..",
    ".......okbgtwkbo..",
    ".......obktknwwwn.",
    "......okgkbkwwww..",
    ".....oktkbktwwwu..",
    "....okbtkbtbuwww..",
    "....oktkbtkbuwww..",
    ".wwokbtkbuuuoww...",
    "wkbtkbuuuuuuoww...",
    ".ooouuuuuuuuoww...",
  ],
  // Sitting with gentle tail tip wag
  sit1: [
    "........oo...oo...",
    ".......orbo.orbo..",
    ".......oktkbktko..",
    ".......okbgtwkbo..",
    ".......obktknwwwn.",
    "......okgkbkwwww..",
    ".....oktkbktwwwu..",
    "....okbtkbtbuwww..",
    ".ww.oktkbtkbuwww..",
    "wkbokbtkbuuuoww...",
    ".oookbuuuuuuoww...",
    "...ouuuuuuuuoww...",
  ],
  // Happy ears-up mid-air jump frame!
  jump: [
    ".........oo...oo..",
    "........orbo.orbo.",
    "........oktkbktko.",
    "........okbgtwkbo.",
    "w...ooooobktknwwwn",
    "wkbokgkbkgkbgwwww.",
    ".oooktkbktkbtwwwu.",
    "..okbtkbktkbuuww..",
    ".owkbuuuuuuuwwwo..",
    "oww..........oww..",
    "..............ow..",
    "..................",
  ],
  // Barking enthusiastically with tiny pink tongue!
  bark: [
    ".........oo...oo..",
    "........orbo.orbo.",
    "..ww....oktkbktko.",
    "..wkb...okbgtwkbo.",
    "...okoooobktknwwwn",
    "...okgkbkgkbgwwpo.",
    "...oktkbktkbtwww..",
    "...oktkbktkbuuww..",
    "...okbuuuuuuwwwo..",
    "....okwu...okwu...",
    "....owwu...owwu...",
    "....oww....oww....",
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
  "/": ["..#", "..#", ".#.", "#..", "#.."],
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
): void {
  const upper = text.toUpperCase();
  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.fillStyle = color;
  for (let i = 0; i < upper.length; i++) {
    const ch = upper[i]!;
    const glyph = PIXEL_FONT[ch];
    if (!glyph) continue;
    const gx = rx + i * 4;
    for (let row = 0; row < glyph.length; row++) {
      const line = glyph[row]!;
      for (let col = 0; col < line.length; col++) {
        if (line[col] === "#") {
          ctx.fillRect(gx + col, ry + row, 1, 1);
        }
      }
    }
  }
}

/** Crisp pixel "WOOF!" speech bubble above the corgi when barking. */
export function drawWoofBubble(
  ctx: CanvasRenderingContext2D,
  anchorX: number,
  anchorY: number,
  popOffset = 0,
): void {
  const text = "WOOF!";
  const textW = measurePixelText(text); // 19px
  const padX = 3;
  const padY = 2;
  const boxW = textW + padX * 2; // 25px
  const boxH = 5 + padY * 2; // 9px
  const bx = Math.round(anchorX - boxW / 2);
  const by = Math.round(anchorY - boxH - 4 - popOffset);

  // Dark crisp 1px outer frame (rounded corners)
  ctx.fillStyle = "#141012";
  ctx.fillRect(bx + 1, by - 1, boxW - 2, boxH + 2);
  ctx.fillRect(bx - 1, by + 1, boxW + 2, boxH - 2);
  ctx.fillRect(bx, by, boxW, boxH);

  // Warm cream speech bubble interior
  ctx.fillStyle = "#f8f3e8";
  ctx.fillRect(bx + 1, by, boxW - 2, boxH);
  ctx.fillRect(bx, by + 1, boxW, boxH - 2);

  // Subtle bottom shading inside bubble
  ctx.fillStyle = "#e3d9c6";
  ctx.fillRect(bx + 1, by + boxH - 1, boxW - 2, 1);

  // Little downward speech pointer tail
  const tx = Math.round(anchorX);
  ctx.fillStyle = "#141012";
  ctx.fillRect(tx - 2, by + boxH, 4, 2);
  ctx.fillRect(tx - 1, by + boxH + 2, 2, 1);
  ctx.fillStyle = "#f8f3e8";
  ctx.fillRect(tx - 1, by + boxH, 2, 1);
  ctx.fillRect(tx - 1, by + boxH + 1, 1, 1);

  // Crisp pixel text "WOOF!"
  drawPixelText(ctx, text, bx + padX, by + padY, "#261a18");
}
