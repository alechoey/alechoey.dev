/**
 * 60fps indie pixel platformer engine for alechoey.dev.
 * Features coyote time, jump buffering, variable jump height, double jump,
 * subtle landing squash & dust puffs, dynamic trailing terracotta scarf physics,
 * idle blinking, smooth biome sky cross-fading, crackling summit campfire embers,
 * and a brindle Cardigan Welsh Corgi companion that trails, hops onto platforms,
 * sits beside Alec when idle (with cozy campfire pixel hearts!), and barks "WOOF!".
 */
import { BIOMES, LANDMARKS, type BiomeDef, type BiomeId, type LandmarkData } from "../data/site";
import { SoundFX } from "./audio";
import {
  CORGI_FRAMES,
  CORGI_H,
  CORGI_PALETTE,
  CORGI_W,
  drawSprite,
  drawWoofBubble,
  HEART_PALETTE,
  HEART_SPRITE,
  PLAYER_FRAMES,
  PLAYER_H,
  PLAYER_PALETTE,
  PLAYER_W,
  type CorgiFrameKey,
  type PlayerFrameKey,
} from "./sprites";
import {
  BOUNCE_PADS,
  drawBouncePads,
  drawLandmarkProp,
  drawPlatforms,
  drawWorldBackdrop,
  drawWorldForegroundProps,
  GROUND_Y,
  PLATFORMS,
  VIEW_H,
  WORLD_WIDTH,
} from "./world";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind?: "dot" | "heart";
}

interface Crumb {
  x: number;
  y: number;
  onGround: boolean;
}

export interface EngineCallbacks {
  onStateChange: (state: {
    biome: BiomeDef;
    landmark: LandmarkData | null;
    discoveredCount: number;
    discoveredIds: string[];
    totalLandmarks: number;
    progress: number;
  }) => void;
}

const GRAVITY = 560;
const MOVE_SPEED = 114;
const ACCEL = 940;
const JUMP_VEL = -206;
const DOUBLE_JUMP_VEL = -184;

const CAMPFIRE_X = 2630;
const CAMPFIRE_Y = 156;

export class PlatformerEngine {
  readonly sfx = new SoundFX();
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private rafId = 0;
  private lastTs = 0;
  private elapsed = 0;
  private viewW = 426;

  // Player state (top-left of 12x16 sprite)
  private px = 92;
  private py = GROUND_Y - PLAYER_H;
  private vx = 0;
  private vy = 0;
  private facingLeft = false;
  private onGround = true;
  private coyote = 0;
  private jumpBuffer = 0;
  private airJumps = 1;
  private runTimer = 0;
  private stepDustTimer = 0;
  private landSquashTimer = 0;
  private jumpStretchTimer = 0;
  private playerIdleTimer = 0;
  private blinkTimer = 2.6;
  private blinkDuration = 0;

  // Brindle Cardigan Corgi companion state (top-left of 28x16 sprite)
  private cx = 54;
  private cy = GROUND_Y - CORGI_H;
  private cvx = 0;
  private cvy = 0;
  private cFacingLeft = false;
  private cOnGround = true;
  private cAirJumps = 1;
  private cStrandedTimer = 0;
  private cBarkTimer = 0;
  private cRunTimer = 0;
  private cIdleTimer = 0;
  private cHeartTimer = 1.2;
  private crumbs: Crumb[] = [];

  // Camera & sky blending
  private camX = 0;
  private skyCur = { top: BIOMES[0]!.skyTop, mid: BIOMES[0]!.skyMid, bot: BIOMES[0]!.skyBot };

  // Input state
  private keys = new Set<string>();
  private touchLeft = false;
  private touchRight = false;

  // Discovery & UI throttling
  private discovered = new Set<string>(["intro"]);
  private activeLandmarkId: string | null = "intro";
  private activeBiomeId: BiomeId = "brooklyn";
  private lastProgressBucket = -1;
  private particles: Particle[] = [];
  private emberTimer = 0;

  // Bound event listeners for clean teardown on stop()
  private onResizeBound: () => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onBlurBound: () => void;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D context unavailable");
    this.ctx = ctx;
    this.callbacks = callbacks;

    this.onResizeBound = () => this.resize();
    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onKeyUpBound = (e) => this.handleKeyUp(e);
    this.onBlurBound = () => {
      this.keys.clear();
      this.touchLeft = false;
      this.touchRight = false;
    };

    this.resize();
    this.emitState();
    this.bindEvents();
  }

  start(): void {
    this.lastTs = performance.now();
    const loop = (ts: number) => {
      const dt = Math.max(0, Math.min(0.05, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.elapsed += dt;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener("resize", this.onResizeBound);
    window.removeEventListener("keydown", this.onKeyDownBound);
    window.removeEventListener("keyup", this.onKeyUpBound);
    window.removeEventListener("blur", this.onBlurBound);
  }

  warpToBiome(id: BiomeId): void {
    const biome = BIOMES.find((b) => b.id === id);
    if (!biome) return;
    this.px = biome.spawnX;
    this.py = Math.min(biome.spawnY, GROUND_Y - PLAYER_H);
    this.vx = 0;
    this.vy = 0;
    this.facingLeft = false;
    this.onGround = false;
    this.cx = Math.max(8, this.px - 34);
    this.cy = this.py + (PLAYER_H - CORGI_H);
    this.cvx = 0;
    this.cvy = 0;
    this.cIdleTimer = 0;
    this.crumbs = [];
    this.spawnBurst(this.px + PLAYER_W / 2, this.py + PLAYER_H / 2, biome.accent, 14);
    this.sfx.discover();
    this.checkLandmarks();
    this.emitState();
  }

  warpToLandmark(landmarkId: string): void {
    const lm = LANDMARKS.find((l) => l.id === landmarkId);
    if (!lm) return;
    const biome = BIOMES.find((b) => b.id === lm.biome) ?? BIOMES[0]!;
    const floorY = lm.id === "intro" ? GROUND_Y : lm.y;
    const targetX = Math.max(12, Math.min(WORLD_WIDTH - 24, lm.x - 22));

    this.px = targetX;
    this.py = floorY - PLAYER_H;
    this.vx = 0;
    this.vy = 0;
    this.facingLeft = false;
    this.onGround = true;
    this.cx = Math.max(8, this.px - 32);
    this.cy = floorY - CORGI_H;
    this.cvx = 0;
    this.cvy = 0;
    this.cOnGround = true;
    this.cIdleTimer = 0;
    this.crumbs = [];

    if (!this.discovered.has(lm.id)) {
      this.discovered.add(lm.id);
    }
    this.activeLandmarkId = lm.id;
    this.activeBiomeId = biome.id;

    this.spawnBurst(lm.x, floorY - 18, biome.accent, 16);
    this.sfx.discover();
    this.emitState();
  }

  bark(): void {
    this.cBarkTimer = 0.85;
    this.cIdleTimer = 0;
    if (this.cOnGround) {
      this.cvy = -118;
      this.cOnGround = false;
    }
    this.spawnBurst(this.cx + CORGI_W / 2, this.cy + 2, "#f8f3e8", 6);
    this.sfx.bark();
  }

  setTouch(dir: "left" | "right", pressed: boolean): void {
    if (dir === "left") this.touchLeft = pressed;
    else this.touchRight = pressed;
  }

  triggerJump(): void {
    this.jumpBuffer = 0.12;
  }

  releaseJump(): void {
    if (this.vy < -75) this.vy *= 0.55;
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const aspect = rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 16 / 9;
    this.viewW = Math.max(260, Math.min(540, Math.round(VIEW_H * aspect)));
    this.canvas.width = this.viewW;
    this.canvas.height = VIEW_H;
    this.ctx.imageSmoothingEnabled = false;
  }

  private bindEvents(): void {
    window.addEventListener("resize", this.onResizeBound);
    window.addEventListener("keydown", this.onKeyDownBound);
    window.addEventListener("keyup", this.onKeyUpBound);
    window.addEventListener("blur", this.onBlurBound);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (
      e.target instanceof HTMLElement &&
      (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")
    ) {
      return;
    }
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space", " "].includes(e.key)) {
      e.preventDefault();
    }
    const code = e.code;
    if ((code === "Space" || code === "ArrowUp" || code === "KeyW") && !this.keys.has(code)) {
      this.jumpBuffer = 0.12;
    }
    if (code === "KeyB" && !this.keys.has(code)) {
      this.bark();
    }
    this.keys.add(code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    const code = e.code;
    this.keys.delete(code);
    if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
      this.releaseJump();
    }
  }

  private update(dt: number): void {
    // 1. Horizontal player movement
    const left = this.keys.has("ArrowLeft") || this.keys.has("KeyA") || this.touchLeft;
    const right = this.keys.has("ArrowRight") || this.keys.has("KeyD") || this.touchRight;
    const targetVx = (right ? 1 : 0) * MOVE_SPEED - (left ? 1 : 0) * MOVE_SPEED;

    if (targetVx !== 0) {
      this.facingLeft = targetVx < 0;
      const diff = targetVx - this.vx;
      const step = ACCEL * dt;
      this.vx += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
      this.runTimer += dt * 11;
      this.playerIdleTimer = 0;
    } else {
      const friction = (this.onGround ? 1150 : 420) * dt;
      this.vx = Math.abs(this.vx) <= friction ? 0 : this.vx - Math.sign(this.vx) * friction;
      if (this.onGround && Math.abs(this.vx) < 4) {
        this.playerIdleTimer += dt;
      }
    }

    // Subtle running footstep dust puffs
    if (this.onGround && Math.abs(this.vx) > 55) {
      this.stepDustTimer -= dt;
      if (this.stepDustTimer <= 0) {
        this.stepDustTimer = 0.18;
        this.particles.push({
          x: this.px + (this.facingLeft ? PLAYER_W - 2 : 2),
          y: this.py + PLAYER_H - 1,
          vx: (this.facingLeft ? 1 : -1) * (10 + Math.random() * 12),
          vy: -8 - Math.random() * 10,
          life: 0.22,
          maxLife: 0.22,
          color: "#ded4c5",
          size: 1,
        });
      }
    }

    // Squash/stretch & idle blink timers
    this.landSquashTimer = Math.max(0, this.landSquashTimer - dt);
    this.jumpStretchTimer = Math.max(0, this.jumpStretchTimer - dt);

    if (this.blinkDuration > 0) {
      this.blinkDuration = Math.max(0, this.blinkDuration - dt);
    } else {
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkDuration = 0.13;
        this.blinkTimer = 2.8 + Math.random() * 2.2;
      }
    }

    // 2. Coyote time & jump buffer
    if (this.onGround) {
      this.coyote = 0.11;
      this.airJumps = 1;
    } else {
      this.coyote = Math.max(0, this.coyote - dt);
    }

    if (this.jumpBuffer > 0) {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
      if (this.coyote > 0) {
        this.vy = JUMP_VEL;
        this.onGround = false;
        this.coyote = 0;
        this.jumpBuffer = 0;
        this.jumpStretchTimer = 0.11;
        this.spawnDustPuff(this.px + PLAYER_W / 2, this.py + PLAYER_H, "#ebe2d3", 6);
        this.sfx.jump(false);
      } else if (this.airJumps > 0) {
        this.vy = DOUBLE_JUMP_VEL;
        this.airJumps--;
        this.jumpBuffer = 0;
        this.jumpStretchTimer = 0.11;
        this.spawnBurst(this.px + PLAYER_W / 2, this.py + PLAYER_H - 1, "#f7e6c4", 8);
        this.sfx.jump(true);
      }
    }

    // 3. Integrate & collide player (12x16)
    const prevBottom = this.py + PLAYER_H;
    const prevVy = this.vy;
    this.vy = Math.min(360, this.vy + GRAVITY * dt);
    this.px = Math.max(10, Math.min(WORLD_WIDTH - 24, this.px + this.vx * dt));
    this.py += this.vy * dt;

    const wasGround = this.onGround;
    this.onGround = false;

    for (const p of PLATFORMS) {
      const overlapX = this.px + PLAYER_W - 2 > p.x && this.px + 2 < p.x + p.w;
      if (!overlapX) continue;
      if (this.vy >= 0 && prevBottom <= p.y + 5 && this.py + PLAYER_H >= p.y) {
        this.py = p.y - PLAYER_H;
        this.vy = 0;
        this.onGround = true;
        if (!wasGround && prevVy > 65) {
          this.landSquashTimer = 0.09;
          this.spawnDustPuff(this.px + PLAYER_W / 2, this.py + PLAYER_H, "#ded4c5", 6);
        }
        break;
      }
    }

    // Bounce pads
    for (const pad of BOUNCE_PADS) {
      const overlapX = this.px + PLAYER_W - 2 > pad.x && this.px + 2 < pad.x + pad.w;
      if (
        overlapX &&
        this.vy >= 0 &&
        this.py + PLAYER_H >= pad.y - 2 &&
        this.py + PLAYER_H <= pad.y + 10
      ) {
        this.py = pad.y - PLAYER_H;
        this.vy = pad.power;
        this.onGround = false;
        this.airJumps = 1;
        this.jumpStretchTimer = 0.14;
        this.spawnBurst(pad.x + pad.w / 2, pad.y, "#ffe39c", 10);
        this.sfx.bounce();
      }
    }

    // Safety net
    if (this.py > VIEW_H + 40) {
      this.py = GROUND_Y - PLAYER_H;
      this.vy = 0;
      this.onGround = true;
    }

    // Drop breadcrumbs for the brindle Cardigan Corgi
    const last = this.crumbs[this.crumbs.length - 1];
    if (!last || Math.hypot(this.px - last.x, this.py - last.y) > 8) {
      this.crumbs.push({ x: this.px, y: this.py, onGround: this.onGround });
      if (this.crumbs.length > 40) this.crumbs.shift();
    }

    // 4. Update brindle Cardigan Corgi companion
    this.updateCorgi(dt);

    // 5. Smooth camera with gentle look-ahead
    const lookAhead = this.facingLeft ? -26 : 34;
    const targetCam = Math.max(
      0,
      Math.min(WORLD_WIDTH - this.viewW, this.px - this.viewW * 0.42 + lookAhead),
    );
    this.camX += (targetCam - this.camX) * Math.min(1, dt * 6.5);

    // 6. Biome sky blend & ambient particles + campfire embers
    const biome = this.biomeAt(this.px + PLAYER_W / 2);
    this.skyCur = {
      top: blendColor(this.skyCur.top, biome.skyTop, dt * 2.5),
      mid: blendColor(this.skyCur.mid, biome.skyMid, dt * 2.5),
      bot: blendColor(this.skyCur.bot, biome.skyBot, dt * 2.5),
    };

    if (Math.random() < dt * 7.5) {
      this.spawnAmbientParticle(biome);
    }

    // Crackling rising campfire embers whenever the summit campfire is in view!
    if (CAMPFIRE_X > this.camX - 40 && CAMPFIRE_X < this.camX + this.viewW + 40) {
      this.emberTimer -= dt;
      if (this.emberTimer <= 0) {
        this.emberTimer = 0.09 + Math.random() * 0.14;
        const colors = ["#ff683b", "#ffad42", "#fff2a6"];
        this.particles.push({
          x: CAMPFIRE_X - 3 + Math.random() * 7,
          y: CAMPFIRE_Y - 10,
          vx: -8 + Math.random() * 16,
          vy: -20 - Math.random() * 22,
          life: 0.75 + Math.random() * 0.7,
          maxLife: 1.45,
          color: colors[Math.floor(Math.random() * colors.length)]!,
          size: 1,
        });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i]!;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.kind === "heart") {
        pt.vx = Math.sin(this.elapsed * 4 + i) * 7;
      }
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    // 7. Landmark & HUD state check
    this.checkLandmarks();
  }

  private updateCorgi(dt: number): void {
    this.cBarkTimer = Math.max(0, this.cBarkTimer - dt);

    const nearCampfire =
      Math.hypot(this.px + PLAYER_W / 2 - CAMPFIRE_X, this.py + PLAYER_H - CAMPFIRE_Y) < 70;

    // Find the platform Alec is standing on (or directly above) so the corgi always aims safely onto it!
    const playerCenterX = this.px + PLAYER_W / 2;
    const playerBottom = this.py + PLAYER_H;
    const playerPlat =
      PLATFORMS.find(
        (p) =>
          playerCenterX >= p.x &&
          playerCenterX <= p.x + p.w &&
          Math.abs(playerBottom - p.y) <= 6,
      ) ?? null;

    // Preferred spot ~32px behind Alec, clamped inside Alec's platform so the corgi never walks off its edge!
    let targetX = this.px + (this.facingLeft ? 22 : -34);
    if (playerPlat && playerPlat.w >= CORGI_W + 8) {
      const minX = playerPlat.x + 2;
      const maxX = playerPlat.x + playerPlat.w - CORGI_W - 2;
      // If behind Alec is off the platform edge, sit on the other side of Alec instead!
      if (targetX < minX || targetX > maxX) {
        const altX = this.px + (this.facingLeft ? -34 : 22);
        targetX = Math.max(minX, Math.min(maxX, altX));
      } else {
        targetX = Math.max(minX, Math.min(maxX, targetX));
      }
    } else {
      targetX = Math.max(8, Math.min(WORLD_WIDTH - CORGI_W - 8, targetX));
    }

    const dx = targetX - this.cx;
    const dy = this.py + (PLAYER_H - CORGI_H) - this.cy;

    // Track if corgi is separated far from Alec; rescue with a joyful spring onto Alec's ledge
    if (Math.hypot(dx, dy) > 170) {
      this.cStrandedTimer += dt;
      if (this.cStrandedTimer > 1.2 || Math.abs(dx) > 220) {
        this.cx = targetX;
        this.cy = this.py + (PLAYER_H - CORGI_H) - 10;
        this.cvx = 0;
        this.cvy = -80;
        this.cOnGround = false;
        this.cStrandedTimer = 0;
        this.spawnBurst(this.cx + CORGI_W / 2, this.cy + CORGI_H / 2, "#faf5eb", 8);
        return;
      }
    } else {
      this.cStrandedTimer = 0;
    }

    if (Math.abs(dx) > 4) {
      const speed = Math.min(138, Math.max(58, Math.abs(dx) * 3.0));
      this.cvx = Math.sign(dx) * speed;
      this.cFacingLeft = dx < 0;
      this.cRunTimer += dt * 12;
      this.cIdleTimer = 0;
    } else {
      this.cvx *= Math.max(0, 1 - dt * 14);
      if (this.cOnGround && Math.abs(this.cvx) < 6) {
        this.cIdleTimer += dt;
        // Face Alec (or the crackling campfire!) when sitting cozily
        if (nearCampfire && this.playerIdleTimer > 0.5) {
          this.cFacingLeft = CAMPFIRE_X < this.cx + CORGI_W / 2;
        } else {
          this.cFacingLeft = this.px + PLAYER_W / 2 < this.cx + CORGI_W / 2;
        }
      }
    }

    // Dynamic super-corgi jump scaled to reach ANY platform Alec is on!
    if (this.cOnGround) {
      this.cAirJumps = 1;
      if (dy < -10 && Math.abs(dx) < 130) {
        const neededH = Math.abs(dy) + 18;
        const neededVel = -Math.min(350, Math.max(215, Math.sqrt(2 * GRAVITY * neededH)));
        this.cvy = neededVel;
        this.cOnGround = false;
        this.cIdleTimer = 0;
        this.spawnDustPuff(this.cx + CORGI_W / 2, this.cy + CORGI_H, "#e8dfd1", 5);
      }
    } else if (this.cAirJumps > 0 && this.cvy > -15 && dy < -10 && Math.abs(dx) < 120) {
      // Adorable mid-air double-hop so the corgi ALWAYS clears high platforms!
      const neededH = Math.abs(dy) + 16;
      this.cvy = -Math.min(280, Math.max(175, Math.sqrt(2 * GRAVITY * neededH)));
      this.cAirJumps = 0;
      this.spawnBurst(this.cx + CORGI_W / 2, this.cy + CORGI_H, "#f7e6c4", 5);
    }

    const prevBottom = this.cy + CORGI_H;
    this.cvy = Math.min(340, this.cvy + GRAVITY * dt);
    this.cx = Math.max(4, Math.min(WORLD_WIDTH - CORGI_W - 4, this.cx + this.cvx * dt));
    this.cy += this.cvy * dt;

    this.cOnGround = false;
    for (const p of PLATFORMS) {
      const overlapX = this.cx + CORGI_W - 4 > p.x && this.cx + 4 < p.x + p.w;
      if (!overlapX) continue;
      // Drop through one-way platforms if Alec is below us
      if (p.oneWay && dy > 18) continue;
      // If Alec is standing on a specific higher platform, don't get snagged on a lower one-way ledge while climbing
      if (p.oneWay && playerPlat && p.y > playerPlat.y + 8 && Math.abs(dx) < 85) continue;
      if (this.cvy >= 0 && prevBottom <= p.y + 6 && this.cy + CORGI_H >= p.y) {
        this.cy = p.y - CORGI_H;
        this.cvy = 0;
        this.cOnGround = true;
        break;
      }
    }

    if (this.cy > GROUND_Y - CORGI_H) {
      this.cy = GROUND_Y - CORGI_H;
      this.cvy = 0;
      this.cOnGround = true;
    }

    // Cozy campfire hearts when sitting warmly beside Alec near the campfire!
    if (nearCampfire && this.cOnGround && this.cIdleTimer > 0.7 && this.playerIdleTimer > 0.4) {
      this.cHeartTimer -= dt;
      if (this.cHeartTimer <= 0) {
        this.cHeartTimer = 1.7 + Math.random() * 1.1;
        this.particles.push({
          x: this.cx + CORGI_W / 2 - 2,
          y: this.cy - 6,
          vx: 0,
          vy: -13,
          life: 1.5,
          maxLife: 1.5,
          color: "#eb6f80",
          size: 5,
          kind: "heart",
        });
      }
    }
  }

  private biomeAt(x: number): BiomeDef {
    return BIOMES.find((b) => x >= b.xStart && x < b.xEnd) ?? BIOMES[BIOMES.length - 1]!;
  }

  private checkLandmarks(): void {
    const centerX = this.px + PLAYER_W / 2;
    const centerY = this.py + PLAYER_H / 2;
    let closest: LandmarkData | null = null;
    let bestDist = Infinity;

    for (const lm of LANDMARKS) {
      const d = Math.hypot(centerX - lm.x, (centerY - (lm.y - 12)) * 1.15);
      if (d < lm.radius && d < bestDist) {
        bestDist = d;
        closest = lm;
      }
    }

    const biome = this.biomeAt(centerX);
    let changed = false;

    if (closest && !this.discovered.has(closest.id)) {
      this.discovered.add(closest.id);
      this.spawnBurst(closest.x, closest.y - 18, biome.accent, 16);
      this.sfx.discover();
      changed = true;
    }

    const nextId = closest?.id ?? this.activeLandmarkId;
    if (nextId !== this.activeLandmarkId) {
      this.activeLandmarkId = nextId;
      changed = true;
    }

    if (biome.id !== this.activeBiomeId) {
      this.activeBiomeId = biome.id;
      changed = true;
    }

    const progressBucket = Math.round((centerX / WORLD_WIDTH) * 100);
    if (Math.abs(progressBucket - this.lastProgressBucket) >= 2) {
      this.lastProgressBucket = progressBucket;
      changed = true;
    }

    if (changed) this.emitState();
  }

  private emitState(): void {
    const biome = BIOMES.find((b) => b.id === this.activeBiomeId) ?? BIOMES[0]!;
    const landmark = LANDMARKS.find((l) => l.id === this.activeLandmarkId) ?? LANDMARKS[0]!;
    this.callbacks.onStateChange({
      biome,
      landmark,
      discoveredCount: this.discovered.size,
      discoveredIds: Array.from(this.discovered),
      totalLandmarks: LANDMARKS.length,
      progress: Math.max(0, Math.min(1, (this.px + PLAYER_W / 2) / WORLD_WIDTH)),
    });
  }

  private spawnDustPuff(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      this.particles.push({
        x: x + side * (1 + Math.random() * 3),
        y: y - 1,
        vx: side * (12 + Math.random() * 24),
        vy: -6 - Math.random() * 14,
        life: 0.24 + Math.random() * 0.14,
        maxLife: 0.38,
        color,
        size: Math.random() > 0.65 ? 2 : 1,
      });
    }
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const spd = 16 + Math.random() * 44;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        color,
        size: Math.random() > 0.6 ? 2 : 1,
      });
    }
  }

  private spawnAmbientParticle(biome: BiomeDef): void {
    const x = this.camX + Math.random() * this.viewW;
    const y = 26 + Math.random() * (GROUND_Y - 42);
    const color =
      biome.id === "summit"
        ? "#ffe98a"
        : biome.id === "projects"
          ? "#f2b063"
          : biome.id === "career"
            ? "#8ce8dc"
            : "#f5c28b";
    this.particles.push({
      x,
      y,
      vx: -5 + Math.random() * 10,
      vy: -6 - Math.random() * 10,
      life: 1.8 + Math.random() * 1.4,
      maxLife: 3.2,
      color,
      size: 1,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    // 1. Sky + multi-layer biome parallax backdrop
    drawWorldBackdrop(ctx, this.camX, this.viewW, this.elapsed, this.skyCur);

    // 2. Foreground biome atmosphere (streetlamps, swaying pub string lights, lookout deck railing, telescope, fireflies, biome signs)
    drawWorldForegroundProps(ctx, this.camX, this.viewW, this.elapsed);

    // 3. Platforms & bounce pads
    drawPlatforms(ctx, this.camX, this.viewW);
    drawBouncePads(ctx, this.camX, this.elapsed);

    // 4. Animated landmark shrines + in-world milestone signboards & discovery checkmarks
    for (const lm of LANDMARKS) {
      const screenX = lm.x - this.camX;
      if (screenX < -60 || screenX > this.viewW + 60) continue;
      drawLandmarkProp(
        ctx,
        lm.prop,
        lm.x,
        lm.y,
        this.camX,
        lm.id === this.activeLandmarkId,
        this.discovered.has(lm.id),
        this.elapsed,
        lm.id,
      );
    }

    // 5. Particles (dust, sparkles, embers, and cozy pixel hearts!)
    for (const pt of this.particles) {
      const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
      ctx.globalAlpha = alpha;
      if (pt.kind === "heart") {
        drawSprite(ctx, HEART_SPRITE, HEART_PALETTE, pt.x - this.camX, pt.y, false);
      } else {
        ctx.fillStyle = pt.color;
        ctx.fillRect(Math.round(pt.x - this.camX), Math.round(pt.y), pt.size, pt.size);
      }
    }
    ctx.globalAlpha = 1;

    // 6. Brindle Cardigan Welsh Corgi (18x12)
    const corgiFrame = this.pickCorgiFrame();
    const corgiScreenX = this.cx - this.camX;
    // Soft ground contact shadow under corgi
    if (this.cOnGround) {
      ctx.fillStyle = "rgba(10, 10, 18, 0.32)";
      ctx.fillRect(Math.round(corgiScreenX + 5), Math.round(this.cy + CORGI_H - 1), 17, 2);
    }
    drawSprite(ctx, CORGI_FRAMES[corgiFrame], CORGI_PALETTE, corgiScreenX, this.cy, this.cFacingLeft);

    // Crisp pixel "WOOF!" speech bubble above corgi when barking!
    if (this.cBarkTimer > 0) {
      const pop = this.cBarkTimer > 0.72 ? 2 : this.cBarkTimer > 0.64 ? 1 : 0;
      const bubbleX = corgiScreenX + (this.cFacingLeft ? 6 : CORGI_W - 6);
      drawWoofBubble(ctx, bubbleX, this.cy, pop);
    }

    // 7. Minimalist Pixel Traveler (14x22) with subtle landing settle / takeoff stretch
    const playerFrame = this.pickPlayerFrame();
    const playerScreenX = this.px - this.camX;
    const settleOffsetY = this.landSquashTimer > 0 ? 1 : this.jumpStretchTimer > 0 ? -1 : 0;
    if (this.onGround) {
      ctx.fillStyle = "rgba(10, 10, 18, 0.34)";
      ctx.fillRect(Math.round(playerScreenX + 2), Math.round(this.py + PLAYER_H - 1), 10, 2);
    }
    drawSprite(
      ctx,
      PLAYER_FRAMES[playerFrame],
      PLAYER_PALETTE,
      playerScreenX,
      this.py + settleOffsetY,
      this.facingLeft,
    );
  }

  private pickPlayerFrame(): PlayerFrameKey {
    if (!this.onGround) return this.vy < 0 ? "jump" : "fall";
    if (Math.abs(this.vx) > 12) {
      const idx = Math.floor(this.runTimer) % 4;
      return idx === 0 ? "run0" : idx === 1 ? "run1" : idx === 2 ? "run2" : "run3";
    }
    if (this.blinkDuration > 0) return "idleBlink";
    return Math.floor(this.elapsed * 2) % 2 === 0 ? "idle0" : "idle1";
  }

  private pickCorgiFrame(): CorgiFrameKey {
    if (this.cBarkTimer > 0.38) return "bark";
    if (!this.cOnGround) return "jump";
    if (Math.abs(this.cvx) > 10) {
      return Math.floor(this.cRunTimer) % 2 === 0 ? "run0" : "run1";
    }
    const nearCampfire =
      Math.hypot(this.px + PLAYER_W / 2 - CAMPFIRE_X, this.py + PLAYER_H - CAMPFIRE_Y) < 70;
    if (this.cIdleTimer > 2.5 || (nearCampfire && this.cIdleTimer > 0.7 && this.playerIdleTimer > 0.4)) {
      return Math.floor(this.elapsed * 2.4) % 2 === 0 ? "sit0" : "sit1";
    }
    // Smooth 3-frame tail wag cycle (0 -> 1 -> 2 -> 1)
    const wagSeq: CorgiFrameKey[] = ["idle0", "idle1", "idle2", "idle1"];
    return wagSeq[Math.abs(Math.floor(this.elapsed * 5.2)) % wagSeq.length]!;
  }
}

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

function blendColor(from: string, to: string, t: number): string {
  const k = Math.max(0, Math.min(1, t));
  const [r1, g1, b1] = parseRgb(from);
  const [r2, g2, b2] = parseRgb(to);
  return `rgb(${Math.round(r1 + (r2 - r1) * k)},${Math.round(g1 + (g2 - g1) * k)},${Math.round(b1 + (b2 - b1) * k)})`;
}
