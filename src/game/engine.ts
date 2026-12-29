/**
 * 60fps multi-biome indie pixel platformer engine for alechoey.dev.
 *
 * Four distinct worlds with signature mechanics:
 * 1. Brooklyn Rooftops — classic parkour + warm steam vent updrafts
 * 2. Redwood Forest    — squishy glowing bounce mushrooms + moving canopy boughs
 * 3. Crystal Caverns   — dynamic lantern glow + Celeste-style dash crystals + crumbling stone ledges
 * 4. Aurora Summit     — slippery ice ledges + swirling alpine wind updrafts + cozy summit campfire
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
  CRUMBLE_PLATFORMS,
  DASH_CRYSTALS,
  drawBouncePads,
  drawCavernLighting,
  drawCrumblePlatforms,
  drawDashCrystals,
  drawLandmarkProp,
  drawMovingPlatforms,
  drawMushroomPads,
  drawPlatforms,
  drawSteamVents,
  drawWindZones,
  drawWorldBackdrop,
  drawWorldForegroundProps,
  getMovingPlatformPos,
  GROUND_Y,
  MOVING_PLATFORMS,
  MUSHROOM_PADS,
  PLATFORMS,
  STEAM_VENTS,
  VIEW_H,
  WIND_ZONES,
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

interface CrumbleState {
  phase: "solid" | "shaking" | "gone";
  timer: number;
}

interface SurfaceRect {
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay?: boolean;
  ice?: boolean;
  movingId?: string;
  crumbleId?: string;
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
const MOVE_SPEED = 116;
const ACCEL = 940;
const ICE_ACCEL = 360;
const ICE_FRICTION = 145;
const JUMP_VEL = -206;
const DOUBLE_JUMP_VEL = -184;

const CAMPFIRE_X = 2770;
const CAMPFIRE_Y = 146;

export class PlatformerEngine {
  readonly sfx = new SoundFX();
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private rafId = 0;
  private lastTs = 0;
  private elapsed = 0;
  private viewW = 426;

  // Player state (top-left of 14x22 sprite)
  private px = 92;
  private py = GROUND_Y - PLAYER_H;
  private vx = 0;
  private vy = 0;
  private facingLeft = false;
  private onGround = true;
  private onIce = false;
  private standingMovingId: string | null = null;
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
  private cStandingMovingId: string | null = null;
  private cAirJumps = 1;
  private cStrandedTimer = 0;
  private cBarkTimer = 0;
  private cRunTimer = 0;
  private cIdleTimer = 0;
  private cHeartTimer = 1.2;

  // Biome mechanic runtime states
  private mushroomSquish = new Map<string, number>();
  private crumbleStates = new Map<string, CrumbleState>();
  private crystalCooldowns = new Map<string, number>();
  private movingPos = new Map<string, { x: number; y: number }>();
  private movingDelta = new Map<string, { dx: number; dy: number }>();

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
  private resizeObserver: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D context unavailable");
    this.ctx = ctx;
    this.callbacks = callbacks;

    for (const m of MOVING_PLATFORMS) {
      this.movingPos.set(m.id, getMovingPlatformPos(m, 0));
      this.movingDelta.set(m.id, { dx: 0, dy: 0 });
    }
    for (const c of CRUMBLE_PLATFORMS) {
      this.crumbleStates.set(c.id, { phase: "solid", timer: 0 });
    }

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
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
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
    this.standingMovingId = null;
    this.cx = Math.max(8, this.px - 34);
    this.cy = this.py + (PLAYER_H - CORGI_H);
    this.cvx = 0;
    this.cvy = 0;
    this.cStandingMovingId = null;
    this.cIdleTimer = 0;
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
    this.standingMovingId = null;
    this.cx = Math.max(8, this.px - 32);
    this.cy = floorY - CORGI_H;
    this.cvx = 0;
    this.cvy = 0;
    this.cOnGround = true;
    this.cStandingMovingId = null;
    this.cIdleTimer = 0;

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
      this.cStandingMovingId = null;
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
    if (rect.width <= 0 || rect.height <= 0) return;
    const aspect = rect.width / rect.height;
    // Match exact display aspect ratio so every logical pixel stays 1:1 square (never stretched!)
    const nextW = Math.max(160, Math.min(600, Math.round(VIEW_H * aspect)));
    if (nextW !== this.viewW || this.canvas.width !== nextW || this.canvas.height !== VIEW_H) {
      this.viewW = nextW;
      this.canvas.width = this.viewW;
      this.canvas.height = VIEW_H;
      this.ctx.imageSmoothingEnabled = false;
    }
  }

  private bindEvents(): void {
    window.addEventListener("resize", this.onResizeBound);
    window.addEventListener("keydown", this.onKeyDownBound);
    window.addEventListener("keyup", this.onKeyUpBound);
    window.addEventListener("blur", this.onBlurBound);
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas);
    }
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

  private updateWorldMechanics(dt: number): void {
    // 1. Moving platforms (Redwood canopy boughs & Cavern brass lift)
    for (const m of MOVING_PLATFORMS) {
      const prev = this.movingPos.get(m.id) ?? { x: m.x, y: m.y };
      const next = getMovingPlatformPos(m, this.elapsed);
      this.movingDelta.set(m.id, { dx: next.x - prev.x, dy: next.y - prev.y });
      this.movingPos.set(m.id, next);
    }

    // 2. Mushroom squish decay
    for (const [id, sq] of this.mushroomSquish) {
      const next = Math.max(0, sq - dt * 4.5);
      if (next <= 0) this.mushroomSquish.delete(id);
      else this.mushroomSquish.set(id, next);
    }

    // 3. Crumbling stone ledges (Crystal Caverns)
    for (const c of CRUMBLE_PLATFORMS) {
      const st = this.crumbleStates.get(c.id);
      if (!st || st.phase === "solid") continue;
      st.timer -= dt;
      if (st.phase === "shaking") {
        if (Math.random() < dt * 16) {
          this.particles.push({
            x: c.x + Math.random() * c.w,
            y: c.y + c.h,
            vx: -10 + Math.random() * 20,
            vy: 18 + Math.random() * 24,
            life: 0.35,
            maxLife: 0.35,
            color: "#6b738f",
            size: 2,
          });
        }
        if (st.timer <= 0) {
          st.phase = "gone";
          st.timer = 2.4;
          this.spawnBurst(c.x + c.w / 2, c.y + 4, "#8a94b8", 10);
          this.sfx.crumble();
        }
      } else if (st.phase === "gone" && st.timer <= 0) {
        st.phase = "solid";
        st.timer = 0;
        this.spawnBurst(c.x + c.w / 2, c.y + 4, "#6be8f0", 6);
      }
    }

    // 4. Dash crystal respawn timers (Crystal Caverns)
    for (const [id, cd] of this.crystalCooldowns) {
      const next = cd - dt;
      if (next <= 0) this.crystalCooldowns.delete(id);
      else this.crystalCooldowns.set(id, next);
    }
  }

  private getActiveSurfaces(): SurfaceRect[] {
    const list: SurfaceRect[] = PLATFORMS.map((p) => ({
      x: p.x,
      y: p.y,
      w: p.w,
      h: p.h,
      oneWay: p.oneWay,
      ice: p.ice,
    }));
    for (const m of MOVING_PLATFORMS) {
      const pos = this.movingPos.get(m.id) ?? { x: m.x, y: m.y };
      list.push({
        x: pos.x,
        y: pos.y,
        w: m.w,
        h: m.h,
        oneWay: true,
        movingId: m.id,
      });
    }
    for (const c of CRUMBLE_PLATFORMS) {
      const st = this.crumbleStates.get(c.id);
      if (st && st.phase === "gone") continue;
      list.push({
        x: c.x,
        y: c.y,
        w: c.w,
        h: c.h,
        oneWay: true,
        crumbleId: c.id,
      });
    }
    return list;
  }

  private update(dt: number): void {
    // 0. Advance moving platforms, mushrooms, crumble blocks, dash crystals
    this.updateWorldMechanics(dt);

    // Carry player with moving platform if riding one
    if (this.onGround && this.standingMovingId) {
      const d = this.movingDelta.get(this.standingMovingId);
      if (d) {
        this.px += d.dx;
        this.py += d.dy;
      }
    }

    // 1. Horizontal player movement (with slippery ice physics on Summit ice ledges!)
    const left = this.keys.has("ArrowLeft") || this.keys.has("KeyA") || this.touchLeft;
    const right = this.keys.has("ArrowRight") || this.keys.has("KeyD") || this.touchRight;
    const targetVx = (right ? 1 : 0) * MOVE_SPEED - (left ? 1 : 0) * MOVE_SPEED;
    const accel = this.onGround && this.onIce ? ICE_ACCEL : ACCEL;

    if (targetVx !== 0) {
      // Sparkling ice-skid particles when reversing on ice!
      if (this.onGround && this.onIce && Math.sign(targetVx) !== Math.sign(this.vx) && Math.abs(this.vx) > 35) {
        if (Math.random() < dt * 28) {
          this.particles.push({
            x: this.px + PLAYER_W / 2,
            y: this.py + PLAYER_H - 1,
            vx: -Math.sign(targetVx) * (16 + Math.random() * 18),
            vy: -14 - Math.random() * 14,
            life: 0.25,
            maxLife: 0.25,
            color: "#d4f3ff",
            size: 1,
          });
        }
      }
      this.facingLeft = targetVx < 0;
      const diff = targetVx - this.vx;
      const step = accel * dt;
      this.vx += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
      this.runTimer += dt * 11;
      this.playerIdleTimer = 0;
    } else {
      const friction = (this.onGround ? (this.onIce ? ICE_FRICTION : 1150) : 420) * dt;
      this.vx = Math.abs(this.vx) <= friction ? 0 : this.vx - Math.sign(this.vx) * friction;
      if (this.onGround && Math.abs(this.vx) < 4) {
        this.playerIdleTimer += dt;
      }
    }

    // Running footstep dust / ice sparkle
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
          color: this.onIce ? "#d4f3ff" : "#ded4c5",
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
        this.standingMovingId = null;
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

    // 3. Biome air forces: Brooklyn Steam Vents & Aurora Summit Wind Zones!
    const pCenterX = this.px + PLAYER_W / 2;
    const pCenterY = this.py + PLAYER_H / 2;

    for (const vent of STEAM_VENTS) {
      if (
        pCenterX >= vent.x - 4 &&
        pCenterX <= vent.x + vent.w + 4 &&
        this.py + PLAYER_H >= vent.y &&
        this.py <= vent.y + vent.h
      ) {
        this.vy = Math.max(-162, this.vy - vent.strength * dt);
        this.onGround = false;
        this.standingMovingId = null;
        this.airJumps = 1;
        this.sfx.whoosh();
        if (Math.random() < dt * 18) {
          this.particles.push({
            x: vent.x + Math.random() * vent.w,
            y: this.py + PLAYER_H,
            vx: -6 + Math.random() * 12,
            vy: -42 - Math.random() * 28,
            life: 0.45,
            maxLife: 0.45,
            color: "rgba(245, 240, 232, 0.7)",
            size: 2,
          });
        }
      }
    }

    for (const wz of WIND_ZONES) {
      if (
        pCenterX >= wz.x &&
        pCenterX <= wz.x + wz.w &&
        pCenterY >= wz.y &&
        pCenterY <= wz.y + wz.h
      ) {
        this.vy = Math.max(-158, this.vy + wz.fy * dt);
        this.vx = Math.max(-MOVE_SPEED, Math.min(MOVE_SPEED + 32, this.vx + wz.fx * dt));
        this.onGround = false;
        this.standingMovingId = null;
        this.airJumps = 1;
        this.sfx.whoosh();
      }
    }

    // Crystal Caverns: Celeste-style Air-Dash / Boost Crystals!
    for (const cr of DASH_CRYSTALS) {
      if (this.crystalCooldowns.has(cr.id)) continue;
      if (Math.hypot(pCenterX - cr.x, pCenterY - cr.y) < 18) {
        this.crystalCooldowns.set(cr.id, 2.6);
        this.airJumps = 1;
        this.vy = Math.min(this.vy, -172);
        this.vx = (this.facingLeft ? -1 : 1) * Math.max(Math.abs(this.vx), 118);
        this.onGround = false;
        this.standingMovingId = null;
        this.jumpStretchTimer = 0.14;
        this.spawnBurst(cr.x, cr.y, cr.color, 14);
        this.sfx.crystal();
      }
    }

    // 4. Integrate & collide player against static + moving + crumbling surfaces
    const prevBottom = this.py + PLAYER_H;
    const prevVy = this.vy;
    this.vy = Math.min(360, this.vy + GRAVITY * dt);
    this.px = Math.max(10, Math.min(WORLD_WIDTH - 24, this.px + this.vx * dt));
    this.py += this.vy * dt;

    const wasGround = this.onGround;
    this.onGround = false;
    this.onIce = false;
    this.standingMovingId = null;

    const surfaces = this.getActiveSurfaces();
    for (const s of surfaces) {
      const overlapX = this.px + PLAYER_W - 2 > s.x && this.px + 2 < s.x + s.w;
      if (!overlapX) continue;
      if (this.vy >= 0 && prevBottom <= s.y + 6 && this.py + PLAYER_H >= s.y) {
        this.py = s.y - PLAYER_H;
        this.vy = 0;
        this.onGround = true;
        this.onIce = Boolean(s.ice);
        this.standingMovingId = s.movingId ?? null;
        if (s.crumbleId) {
          const st = this.crumbleStates.get(s.crumbleId);
          if (st && st.phase === "solid") {
            st.phase = "shaking";
            st.timer = 0.58;
          }
        }
        if (!wasGround && prevVy > 65) {
          this.landSquashTimer = 0.09;
          this.spawnDustPuff(this.px + PLAYER_W / 2, this.py + PLAYER_H, this.onIce ? "#d4f3ff" : "#ded4c5", 6);
          this.sfx.land();
        }
        break;
      }
    }

    // Redwood Forest: Squishy Glowing Bounce Mushrooms!
    for (const m of MUSHROOM_PADS) {
      const overlapX = this.px + PLAYER_W - 2 > m.x && this.px + 2 < m.x + m.w;
      if (
        overlapX &&
        this.vy >= 0 &&
        this.py + PLAYER_H >= m.y - 4 &&
        this.py + PLAYER_H <= m.y + 12
      ) {
        this.py = m.y - PLAYER_H;
        this.vy = m.power;
        this.onGround = false;
        this.standingMovingId = null;
        this.airJumps = 1;
        this.jumpStretchTimer = 0.16;
        this.mushroomSquish.set(m.id, 1.0);
        this.spawnBurst(m.x + m.w / 2, m.y, m.color, 12);
        this.sfx.shroom();
      }
    }

    // Bounce pads (cavern exit)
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
        this.standingMovingId = null;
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

    // 5. Update brindle Cardigan Corgi companion (shares moving platforms, steam vents, wind, mushrooms!)
    this.updateCorgi(dt, surfaces);

    // 6. Smooth camera with gentle look-ahead
    const lookAhead = this.facingLeft ? -26 : 34;
    const targetCam = Math.max(
      0,
      Math.min(WORLD_WIDTH - this.viewW, this.px - this.viewW * 0.42 + lookAhead),
    );
    this.camX += (targetCam - this.camX) * Math.min(1, dt * 6.5);

    // 7. Biome sky blend & biome-specific ambient particles + campfire embers
    const biome = this.biomeAt(this.px + PLAYER_W / 2);
    this.skyCur = {
      top: blendColor(this.skyCur.top, biome.skyTop, dt * 2.5),
      mid: blendColor(this.skyCur.mid, biome.skyMid, dt * 2.5),
      bot: blendColor(this.skyCur.bot, biome.skyBot, dt * 2.5),
    };

    if (Math.random() < dt * 8) {
      this.spawnAmbientParticle(biome);
    }

    // Crackling rising campfire embers whenever the summit campfire is in view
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

    // 8. Landmark & HUD state check
    this.checkLandmarks();
  }

  private updateCorgi(dt: number, surfaces: SurfaceRect[]): void {
    this.cBarkTimer = Math.max(0, this.cBarkTimer - dt);

    // Carry corgi with moving platform if standing on one
    if (this.cOnGround && this.cStandingMovingId) {
      const d = this.movingDelta.get(this.cStandingMovingId);
      if (d) {
        this.cx += d.dx;
        this.cy += d.dy;
      }
    }

    const nearCampfire =
      Math.hypot(this.px + PLAYER_W / 2 - CAMPFIRE_X, this.py + PLAYER_H - CAMPFIRE_Y) < 75;

    // Find the surface Alec is standing on so the corgi always lands safely inside its edges!
    const playerCenterX = this.px + PLAYER_W / 2;
    const playerBottom = this.py + PLAYER_H;
    const playerPlat =
      surfaces.find(
        (s) =>
          playerCenterX >= s.x &&
          playerCenterX <= s.x + s.w &&
          Math.abs(playerBottom - s.y) <= 6,
      ) ?? null;

    let targetX = this.px + (this.facingLeft ? 22 : -34);
    if (playerPlat && playerPlat.w >= CORGI_W + 4) {
      const minX = playerPlat.x + 1;
      const maxX = playerPlat.x + playerPlat.w - CORGI_W - 1;
      if (targetX < minX || targetX > maxX) {
        const altX = this.px + (this.facingLeft ? -34 : 22);
        targetX = Math.max(minX, Math.min(maxX, altX));
      } else {
        targetX = Math.max(minX, Math.min(maxX, targetX));
      }
    } else if (playerPlat) {
      targetX = playerPlat.x + (playerPlat.w - CORGI_W) / 2;
    } else {
      targetX = Math.max(8, Math.min(WORLD_WIDTH - CORGI_W - 8, targetX));
    }

    const dx = targetX - this.cx;
    const dy = this.py + (PLAYER_H - CORGI_H) - this.cy;

    // Rescue leap if ever separated across big gaps/wind/crystals
    if (Math.hypot(dx, dy) > 165) {
      this.cStrandedTimer += dt;
      if (this.cStrandedTimer > 1.0 || Math.abs(dx) > 215) {
        this.cx = targetX;
        this.cy = this.py + (PLAYER_H - CORGI_H) - 10;
        this.cvx = 0;
        this.cvy = -85;
        this.cOnGround = false;
        this.cStandingMovingId = null;
        this.cStrandedTimer = 0;
        this.spawnBurst(this.cx + CORGI_W / 2, this.cy + CORGI_H / 2, "#faf5eb", 8);
        return;
      }
    } else {
      this.cStrandedTimer = 0;
    }

    if (Math.abs(dx) > 4) {
      const speed = Math.min(144, Math.max(60, Math.abs(dx) * 3.1));
      this.cvx = Math.sign(dx) * speed;
      this.cFacingLeft = dx < 0;
      this.cRunTimer += dt * 12;
      this.cIdleTimer = 0;
    } else {
      this.cvx *= Math.max(0, 1 - dt * 14);
      if (this.cOnGround && Math.abs(this.cvx) < 6) {
        this.cIdleTimer += dt;
        if (nearCampfire && this.playerIdleTimer > 0.5) {
          this.cFacingLeft = CAMPFIRE_X < this.cx + CORGI_W / 2;
        } else {
          this.cFacingLeft = this.px + PLAYER_W / 2 < this.cx + CORGI_W / 2;
        }
      }
    }

    // Dynamic super-corgi jump + mid-air double-hop so the corgi reaches EVERY platform!
    if (this.cOnGround) {
      this.cAirJumps = 1;
      if (dy < -10 && Math.abs(dx) < 135) {
        const neededH = Math.abs(dy) + 18;
        const neededVel = -Math.min(355, Math.max(215, Math.sqrt(2 * GRAVITY * neededH)));
        this.cvy = neededVel;
        this.cOnGround = false;
        this.cStandingMovingId = null;
        this.cIdleTimer = 0;
        this.spawnDustPuff(this.cx + CORGI_W / 2, this.cy + CORGI_H, "#e8dfd1", 5);
      }
    } else if (this.cAirJumps > 0 && this.cvy > -15 && dy < -10 && Math.abs(dx) < 125) {
      const neededH = Math.abs(dy) + 16;
      this.cvy = -Math.min(285, Math.max(175, Math.sqrt(2 * GRAVITY * neededH)));
      this.cAirJumps = 0;
      this.spawnBurst(this.cx + CORGI_W / 2, this.cy + CORGI_H, "#f7e6c4", 5);
    }

    // Corgi rides steam vents & alpine wind updrafts too!
    const cCenterX = this.cx + CORGI_W / 2;
    const cCenterY = this.cy + CORGI_H / 2;
    for (const vent of STEAM_VENTS) {
      if (
        cCenterX >= vent.x - 4 &&
        cCenterX <= vent.x + vent.w + 4 &&
        this.cy + CORGI_H >= vent.y &&
        this.cy <= vent.y + vent.h &&
        dy < 10
      ) {
        this.cvy = Math.max(-155, this.cvy - vent.strength * dt);
        this.cOnGround = false;
        this.cStandingMovingId = null;
      }
    }
    for (const wz of WIND_ZONES) {
      if (
        cCenterX >= wz.x &&
        cCenterX <= wz.x + wz.w &&
        cCenterY >= wz.y &&
        cCenterY <= wz.y + wz.h &&
        dy < 12
      ) {
        this.cvy = Math.max(-155, this.cvy + wz.fy * dt);
        this.cOnGround = false;
        this.cStandingMovingId = null;
      }
    }

    const prevBottom = this.cy + CORGI_H;
    this.cvy = Math.min(340, this.cvy + GRAVITY * dt);
    this.cx = Math.max(4, Math.min(WORLD_WIDTH - CORGI_W - 4, this.cx + this.cvx * dt));
    this.cy += this.cvy * dt;

    this.cOnGround = false;
    this.cStandingMovingId = null;
    for (const s of surfaces) {
      const overlapX = this.cx + CORGI_W - 4 > s.x && this.cx + 4 < s.x + s.w;
      if (!overlapX) continue;
      if (s.oneWay && dy > 18) continue;
      if (s.oneWay && playerPlat && s.y > playerPlat.y + 8 && Math.abs(dx) < 88) continue;
      if (this.cvy >= 0 && prevBottom <= s.y + 7 && this.cy + CORGI_H >= s.y) {
        this.cy = s.y - CORGI_H;
        this.cvy = 0;
        this.cOnGround = true;
        this.cStandingMovingId = s.movingId ?? null;
        break;
      }
    }

    // Corgi bounces happily on forest mushrooms!
    for (const m of MUSHROOM_PADS) {
      const overlapX = this.cx + CORGI_W - 4 > m.x && this.cx + 4 < m.x + m.w;
      if (overlapX && this.cvy >= 0 && this.cy + CORGI_H >= m.y - 4 && this.cy + CORGI_H <= m.y + 12 && dy < 0) {
        this.cy = m.y - CORGI_H;
        this.cvy = m.power * 0.92;
        this.cOnGround = false;
        this.mushroomSquish.set(m.id, 0.85);
        this.spawnBurst(m.x + m.w / 2, m.y, m.color, 6);
      }
    }

    if (this.cy > GROUND_Y - CORGI_H) {
      this.cy = GROUND_Y - CORGI_H;
      this.cvy = 0;
      this.cOnGround = true;
    }

    // Cozy campfire hearts when sitting warmly beside Alec near the summit campfire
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
      this.sfx.biomeShift();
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
    if (biome.id === "summit") {
      // Gentle falling pixel snow
      this.particles.push({
        x,
        y: 6,
        vx: -10 + Math.random() * 6,
        vy: 18 + Math.random() * 16,
        life: 3.4,
        maxLife: 3.4,
        color: "#eef6ff",
        size: Math.random() > 0.7 ? 2 : 1,
      });
      return;
    }
    if (biome.id === "career") {
      // Sunlit golden pollen & floating redwood leaves
      this.particles.push({
        x,
        y: 22 + Math.random() * 120,
        vx: -8 + Math.random() * 18,
        vy: 6 + Math.random() * 10,
        life: 2.6,
        maxLife: 2.6,
        color: Math.random() > 0.4 ? "#f7de8a" : "#7ae3a8",
        size: 1,
      });
      return;
    }
    if (biome.id === "projects") {
      // Floating bioluminescent cavern spores
      this.particles.push({
        x,
        y: 44 + Math.random() * 140,
        vx: -4 + Math.random() * 8,
        vy: -5 - Math.random() * 7,
        life: 2.2,
        maxLife: 2.2,
        color: Math.random() > 0.5 ? "#6be8f0" : "#f5b864",
        size: 1,
      });
      return;
    }
    // Brooklyn warm dusk embers / fireflies
    this.particles.push({
      x,
      y: 30 + Math.random() * (GROUND_Y - 46),
      vx: -5 + Math.random() * 10,
      vy: -6 - Math.random() * 10,
      life: 2.0 + Math.random() * 1.2,
      maxLife: 3.2,
      color: "#f5c28b",
      size: 1,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    // 1. Sky + multi-layer biome parallax backdrop
    drawWorldBackdrop(ctx, this.camX, this.viewW, this.elapsed, this.skyCur);

    // 2. Foreground biome atmosphere (brownstone lamps, redwood vines, cave ceiling stalactites, alpine pines & telescope)
    drawWorldForegroundProps(ctx, this.camX, this.viewW, this.elapsed);

    // 3. Static platforms, moving canopy boughs/lifts, crumbling stones
    drawPlatforms(ctx, this.camX, this.viewW);
    drawMovingPlatforms(ctx, this.camX, this.viewW, this.elapsed);
    drawCrumblePlatforms(ctx, this.camX, this.viewW, this.crumbleStates, this.elapsed);

    // 4. Interactive biome mechanics (steam vents, bounce mushrooms, bounce pads, dash crystals, alpine wind)
    drawSteamVents(ctx, this.camX, this.elapsed);
    drawMushroomPads(ctx, this.camX, this.elapsed, this.mushroomSquish);
    drawBouncePads(ctx, this.camX, this.elapsed);
    drawDashCrystals(ctx, this.camX, this.elapsed, this.crystalCooldowns);
    drawWindZones(ctx, this.camX, this.elapsed);

    // 5. Animated landmark shrines + in-world milestone signboards & discovery checkmarks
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

    // 6. Particles (dust, snow, pollen, sparkles, embers, campfire hearts)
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

    // 7. Brindle Cardigan Welsh Corgi (28x16)
    const corgiFrame = this.pickCorgiFrame();
    const corgiScreenX = this.cx - this.camX;
    if (this.cOnGround) {
      ctx.fillStyle = "rgba(10, 10, 18, 0.32)";
      ctx.fillRect(Math.round(corgiScreenX + 5), Math.round(this.cy + CORGI_H - 1), 17, 2);
    }
    drawSprite(ctx, CORGI_FRAMES[corgiFrame], CORGI_PALETTE, corgiScreenX, this.cy, this.cFacingLeft);

    if (this.cBarkTimer > 0) {
      const pop = this.cBarkTimer > 0.72 ? 2 : this.cBarkTimer > 0.64 ? 1 : 0;
      const bubbleX = corgiScreenX + (this.cFacingLeft ? 6 : CORGI_W - 6);
      drawWoofBubble(ctx, bubbleX, this.cy, pop);
    }

    // 8. Minimalist Pixel Traveler (14x22)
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

    // 9. Crystal Caverns atmospheric dynamic lantern lighting!
    const lights: Array<{ x: number; y: number; r: number; color?: string }> = [
      { x: this.px + PLAYER_W / 2, y: this.py + 8, r: 74, color: "#ffd28a" },
      { x: this.cx + CORGI_W / 2, y: this.cy + 8, r: 44, color: "#ffe4b5" },
      { x: 1850, y: 136, r: 66, color: "#f5a642" }, // Pintboard cellar candles
      { x: 2210, y: 122, r: 66, color: "#f0c869" }, // Lotbook brass vault glow
    ];
    for (const cr of DASH_CRYSTALS) {
      if (!this.crystalCooldowns.has(cr.id)) {
        lights.push({ x: cr.x, y: cr.y, r: 42, color: cr.color });
      }
    }
    drawCavernLighting(ctx, this.camX, this.viewW, lights);
  }

  private pickPlayerFrame(): PlayerFrameKey {
    if (!this.onGround) return this.vy < 0 ? "jump" : "fall";
    if (Math.abs(this.vx) > 12) {
      const idx = Math.abs(Math.floor(this.runTimer)) % 4;
      return idx === 0 ? "run0" : idx === 1 ? "run1" : idx === 2 ? "run2" : "run3";
    }
    if (this.blinkDuration > 0) return "idleBlink";
    return Math.abs(Math.floor(this.elapsed * 2)) % 2 === 0 ? "idle0" : "idle1";
  }

  private pickCorgiFrame(): CorgiFrameKey {
    if (this.cBarkTimer > 0.38) return "bark";
    if (!this.cOnGround) return "jump";
    if (Math.abs(this.cvx) > 10) {
      return Math.abs(Math.floor(this.cRunTimer)) % 2 === 0 ? "run0" : "run1";
    }
    const nearCampfire =
      Math.hypot(this.px + PLAYER_W / 2 - CAMPFIRE_X, this.py + PLAYER_H - CAMPFIRE_Y) < 75;
    if (this.cIdleTimer > 2.5 || (nearCampfire && this.cIdleTimer > 0.7 && this.playerIdleTimer > 0.4)) {
      return Math.abs(Math.floor(this.elapsed * 2.4)) % 2 === 0 ? "sit0" : "sit1";
    }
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
