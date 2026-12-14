import { isBossLevel, MAX_LEVEL, type Progress } from "./progress";
import { playSound } from "./audio";

export const W = 480;
export const H = 720;
export const MAX_AMMO = 200;

interface Bullet { x: number; y: number; vx: number; vy: number; dmg: number; enemy: boolean; missile?: boolean; r: number }
interface Enemy {
  x: number; y: number; hx: number; hy: number; hp: number; maxHp: number; kind: number;
  state: "enter" | "form" | "dive"; t: number; phase: number; r: number; boss?: boolean; fireCd: number;
}
interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string }
interface Coin { x: number; y: number; vy: number }
interface Pickup { x: number; y: number; type: "ammo" | "bomb" }
interface Bomb { x: number; y: number; t: number }

export interface HudState { hp: number; maxHp: number; shield: number; coins: number; level: number; bossHp: number | null; ammo: number; bombs: number; score: number; kills: number; }

export class Game {
  level: number;
  p: Progress;
  px = W / 2; py = H - 90;
  hp: number; maxHp: number;
  shield = 0; shieldMax: number; shieldRegen = 0;
  invuln = 0;
  bullets: Bullet[] = [];
  enemies: Enemy[] = [];
  particles: Particle[] = [];
  coinsDrop: Coin[] = [];
  stars: { x: number; y: number; s: number }[] = [];
  fireCd = 0; missileCd = 0;
  time = 0;
  earned = 0;
  score = 0;
  kills = 0;
  shots = 0;
  elapsed = 0;
  over: "win" | "lose" | null = null;
  endTimer = 0;
  keys = new Set<string>();
  pointer: { x: number; y: number } | null = null;
  diveTimer = 2;
  ammo = MAX_AMMO;
  startAmmo = MAX_AMMO;
  fireHeld = false;
  pickups: Pickup[] = [];
  bombsList: Bomb[] = [];
  bombs = 0;
  bombQueued = false;
  bonusTimer = 4;
  outOfAmmo = false;

  constructor(level: number, p: Progress) {
    this.level = level; this.p = p;
    this.maxHp = 3 + p.upgrades.hp;
    this.hp = this.maxHp;
    this.shieldMax = p.upgrades.shield;
    this.shield = this.shieldMax;
    for (let i = 0; i < 80; i++) this.stars.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 2 + 0.5 });
    this.spawnWave();
    // ammo scales with the level's total enemy health (at base damage) with a 50% margin
    const totalHp = this.enemies.reduce((a, e) => a + e.hp, 0);
    this.ammo = Math.max(MAX_AMMO, Math.ceil(totalHp * 1.5));
    this.startAmmo = this.ammo;
  }

  get difficulty() { return this.level / MAX_LEVEL; }

  spawnWave() {
    const L = this.level;
    if (isBossLevel(L)) {
      const final = L === MAX_LEVEL;
      const hp = final ? 1500 : 120 + L * 15;
      this.enemies.push({ x: W / 2, y: -120, hx: W / 2, hy: 140, hp, maxHp: hp, kind: final ? 9 : 8, state: "enter", t: 0, phase: 0, r: final ? 70 : 50, boss: true, fireCd: 2 });
      if (!final) return;
    }
    const rows = Math.min(2 + Math.floor(L / 6), 6);
    const cols = Math.min(6 + Math.floor(L / 10), 9);
    const count = isBossLevel(L) ? 0 : rows * cols;
    for (let i = 0; i < count; i++) {
      const r = Math.floor(i / cols), c = i % cols;
      const kind = Math.min(r === 0 && L > 5 ? 2 : r < 2 && L > 15 ? 1 : 0, 3) + (L > 30 && r === 0 ? 1 : 0);
      // green aliens die in one shot up to level 15
      const hp = kind === 0 && L <= 15 ? 1 : (1 + kind * 2) * (1 + L * 0.12);
      const hx = W / 2 + (c - (cols - 1) / 2) * 46;
      const hy = 80 + r * 44;
      const fromLeft = i % 2 === 0;
      this.enemies.push({ x: fromLeft ? -40 : W + 40, y: 200 + Math.random() * 100, hx, hy, hp, maxHp: hp, kind, state: "enter", t: -i * 0.08, phase: Math.random() * 6, r: 16, fireCd: 1 + Math.random() * 4 });
    }
  }

  playerSpeed() { return 260 + this.p.upgrades.speed * 45; }
  dmg() { return 1 * (1 + this.p.upgrades.damage * 0.25); }

  shoot() {
    this.shots += 1;
    playSound("shoot");
    const n = 1 + this.p.upgrades.multiShot;
    const spread = 0.12;
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * spread;
      this.bullets.push({ x: this.px, y: this.py - 26, vx: Math.sin(a) * 700, vy: -Math.cos(a) * 700, dmg: this.dmg(), enemy: false, r: 3 });
    }
  }

  explode(x: number, y: number, color: string, n = 14) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = Math.random() * 200 + 40;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.6 + Math.random() * 0.4, color });
    }
  }

  hitPlayer() {
    if (this.invuln > 0 || this.over) return;
    if (this.shield >= 1) { this.shield -= 1; this.invuln = 0.6; this.explode(this.px, this.py, "#5eead4", 8); return; }
    this.hp -= 1; this.invuln = 1.4;
    playSound("damage");
    this.explode(this.px, this.py, "#fb923c", 20);
    if (this.hp <= 0) { this.over = "lose"; this.endTimer = 1.5; }
  }

  update(dt: number) {
    this.time += dt;
    if (!this.over) this.elapsed += dt;
    for (const s of this.stars) { s.y += s.s * 60 * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } }
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.over) { this.endTimer -= dt; return; }

    // movement
    const sp = this.playerSpeed();
    let dx = 0, dy = 0;
    if (this.keys.has("ArrowLeft") || this.keys.has("a")) dx -= 1;
    if (this.keys.has("ArrowRight") || this.keys.has("d")) dx += 1;
    if (this.keys.has("ArrowUp") || this.keys.has("w")) dy -= 1;
    if (this.keys.has("ArrowDown") || this.keys.has("s")) dy += 1;
    this.px += dx * sp * dt; this.py += dy * sp * dt;
    if (this.pointer) {
      const tx = this.pointer.x - this.px, ty = this.pointer.y - 60 - this.py;
      const d = Math.hypot(tx, ty), m = Math.min(d, sp * dt);
      if (d > 1) { this.px += (tx / d) * m; this.py += (ty / d) * m; }
    }
    this.px = Math.max(20, Math.min(W - 20, this.px));
    this.py = Math.max(H * 0.45, Math.min(H - 30, this.py));
    this.invuln -= dt;

    // manual fire (space / fire button), one ammo per burst
    this.fireCd -= dt;
    const wantsFire = this.fireHeld;
    if (wantsFire && this.fireCd <= 0 && this.ammo > 0) { this.ammo -= 1; this.shoot(); this.fireCd = 0.28 / (1 + this.p.upgrades.fireRate * 0.18); }
    if (this.p.upgrades.missiles > 0) {
      this.missileCd -= dt;
      if (this.missileCd <= 0) {
        for (const side of [-1, 1]) this.bullets.push({ x: this.px + side * 18, y: this.py, vx: side * 120, vy: -200, dmg: this.dmg() * 3, enemy: false, missile: true, r: 4 });
        this.missileCd = 2.4 - this.p.upgrades.missiles * 0.35;
      }
    }
    if (this.shieldMax > 0 && this.shield < this.shieldMax) {
      this.shieldRegen += dt;
      if (this.shieldRegen > 8) { this.shieldRegen = 0; this.shield += 1; }
    }

    // boss levels: drop ammo and bomb bonuses
    if (this.enemies.some((e) => e.boss)) {
      this.bonusTimer -= dt;
      if (this.bonusTimer <= 0) {
        this.bonusTimer = 6;
        this.pickups.push({ x: 40 + Math.random() * (W - 80), y: -20, type: Math.random() < 0.6 ? "ammo" : "bomb" });
      }
    }
    for (const k of this.pickups) {
      k.y += 110 * dt;
      if (Math.hypot(k.x - this.px, k.y - this.py) < 28) {
        if (k.type === "ammo") this.ammo += Math.max(40, Math.round(this.startAmmo * 0.25));
        else this.bombs += 1;
        this.score += k.type === "ammo" ? 25 : 50;
        playSound("pickup");
        this.explode(k.x, k.y, k.type === "ammo" ? "#a5f3fc" : "#fb923c", 10);
        k.y = 9999;
      }
    }
    this.pickups = this.pickups.filter((k) => k.y < H + 30);
    if (this.bombQueued) {
      this.bombQueued = false;
      if (this.bombs > 0) { this.bombs -= 1; this.bombsList.push({ x: this.px, y: this.py - 20, t: 0 }); }
    }
    for (const b of this.bombsList) {
      b.t += dt; b.y -= 380 * dt;
      const hit = this.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 10);
      if (hit || b.t > 1.1 || b.y < 20) {
        for (const e of this.enemies) if (Math.hypot(e.x - b.x, e.y - b.y) < 150 + e.r) e.hp -= e.boss ? 40 * (1 + this.p.upgrades.damage * 0.25) : 50;
        for (const x of this.bullets) if (x.enemy && Math.hypot(x.x - b.x, x.y - b.y) < 150) x.y = 9999;
        this.explode(b.x, b.y, "#fb923c", 50); this.explode(b.x, b.y, "#fde047", 30);
        b.t = 99;
      }
    }
    this.bombsList = this.bombsList.filter((b) => b.t < 99);

    // enemies
    const diff = this.difficulty;
    const swayX = Math.sin(this.time * 0.8) * 30;
    this.diveTimer -= dt;
    const formers = this.enemies.filter((e) => e.state === "form" && !e.boss);
    if (this.diveTimer <= 0 && formers.length) {
      const e = formers[Math.floor(Math.random() * formers.length)];
      if (e) { e.state = "dive"; e.t = 0; }
      this.diveTimer = Math.max(0.4, 3 - diff * 2.4);
    }
    for (const e of this.enemies) {
      e.t += dt;
      if (e.boss) this.updateBoss(e, dt);
      else if (e.state === "enter") {
        if (e.t < 0) continue;
        const k = Math.min(1, dt * 3);
        e.x += (e.hx + swayX - e.x) * k; e.y += (e.hy - e.y) * k;
        if (Math.hypot(e.hx + swayX - e.x, e.hy - e.y) < 4) e.state = "form";
      } else if (e.state === "form") {
        e.x = e.hx + swayX; e.y = e.hy + Math.sin(this.time * 2 + e.phase) * 4;
      } else {
        const speed = 180 + diff * 220;
        e.y += speed * dt;
        e.x += Math.sin(e.t * 3 + e.phase) * 160 * dt + Math.sign(this.px - e.x) * 60 * dt;
        if (e.y > H + 30) { e.y = -30; e.state = "enter"; e.t = 0; }
      }
      // enemy fire
      if (!e.boss && e.state !== "enter") {
        e.fireCd -= dt * (0.4 + diff * 1.6);
        if (e.fireCd <= 0) {
          e.fireCd = 2 + Math.random() * 4;
          const a = Math.atan2(this.py - e.y, this.px - e.x);
          const v = 180 + diff * 160;
          this.bullets.push({ x: e.x, y: e.y + 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg: 1, enemy: true, r: 4 });
        }
      }
      if (Math.hypot(e.x - this.px, e.y - this.py) < e.r + 14) { this.hitPlayer(); if (!e.boss) e.hp = 0; }
    }

    // bullets
    for (const b of this.bullets) {
      if (b.missile) {
        let best: Enemy | null = null, bd = 1e9;
        for (const e of this.enemies) { const d = Math.hypot(e.x - b.x, e.y - b.y); if (d < bd && e.hp > 0) { bd = d; best = e; } }
        if (best) {
          const a = Math.atan2(best.y - b.y, best.x - b.x);
          b.vx += Math.cos(a) * 1400 * dt; b.vy += Math.sin(a) * 1400 * dt;
          const v = Math.hypot(b.vx, b.vy), mx = 480;
          if (v > mx) { b.vx *= mx / v; b.vy *= mx / v; }
        }
        if (Math.random() < 0.5) this.particles.push({ x: b.x, y: b.y, vx: 0, vy: 30, life: 0.3, color: "#fde68a" });
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.enemy) {
        if (Math.hypot(b.x - this.px, b.y - this.py) < 14) { this.hitPlayer(); b.y = 9999; }
      } else {
        for (const e of this.enemies) {
          if (e.hp > 0 && (e.state !== "enter" || e.t > 0) && Math.hypot(b.x - e.x, b.y - e.y) < e.r + b.r) {
            e.hp -= b.dmg; b.y = -9999;
            if (e.boss) this.explode(b.x, b.y + 9999, "#f0abfc", 2);
            break;
          }
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.y > -40 && b.y < H + 40 && b.x > -40 && b.x < W + 40);

    for (const e of this.enemies) {
      if (e.hp <= 0) {
        this.kills += 1;
        this.score += e.boss ? 1000 + this.level * 100 : 100 + e.kind * 25 + this.level * 5;
        playSound(e.boss ? "boss" : "explosion");
        this.explode(e.x, e.y, e.boss ? "#e879f9" : ["#4ade80", "#38bdf8", "#f472b6", "#facc15", "#facc15"][e.kind] ?? "#fff", e.boss ? 80 : 14);
        if (e.boss) for (let i = 0; i < 25; i++) this.coinsDrop.push({ x: e.x + (Math.random() - 0.5) * 120, y: e.y + (Math.random() - 0.5) * 60, vy: 80 + Math.random() * 80 });
        else if (Math.random() < 0.25) this.coinsDrop.push({ x: e.x, y: e.y, vy: 120 });
      }
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);

    for (const c of this.coinsDrop) {
      c.y += c.vy * dt;
      const d = Math.hypot(c.x - this.px, c.y - this.py);
      if (d < 90) { c.x += (this.px - c.x) * dt * 8; c.y += (this.py - c.y) * dt * 8; }
      if (d < 20) { this.earned += 1 + Math.floor(this.level / 5); c.y = 9999; }
    }
    this.coinsDrop = this.coinsDrop.filter((c) => c.y < H + 20);

    if (this.enemies.length === 0) { this.over = "win"; this.endTimer = 1.8; }
    else if (this.ammo <= 0 && this.bombs <= 0 && !this.bombsList.length && !this.pickups.length && !this.bullets.some((b) => !b.enemy)) { this.outOfAmmo = true; this.over = "lose"; this.endTimer = 1.5; }
  }

  updateBoss(e: Enemy, dt: number) {
    const final = e.kind === 9;
    if (e.state === "enter") { e.y += (e.hy - e.y) * dt * 1.5; if (Math.abs(e.y - e.hy) < 3) e.state = "form"; return; }
    const rage = 1 - e.hp / e.maxHp;
    e.x = W / 2 + Math.sin(e.t * (0.6 + rage)) * (W / 2 - e.r - 10);
    e.y = e.hy + Math.sin(e.t * 1.3) * 30;
    e.fireCd -= dt * (1 + rage + this.difficulty);
    if (e.fireCd <= 0) {
      e.phase = (e.phase + 1) % 3;
      const v = 200 + this.difficulty * 120;
      if (e.phase === 0) {
        const n = final ? 18 : 10;
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + e.t; this.bullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, dmg: 1, enemy: true, r: 5 }); }
      } else if (e.phase === 1) {
        for (let i = -2; i <= 2; i++) { const a = Math.atan2(this.py - e.y, this.px - e.x) + i * 0.15; this.bullets.push({ x: e.x, y: e.y + 20, vx: Math.cos(a) * v * 1.3, vy: Math.sin(a) * v * 1.3, dmg: 1, enemy: true, r: 5 }); }
      } else if (final || rage > 0.5) {
        for (let i = 0; i < 3; i++) {
          const hp = 3 + this.level * 0.1;
          this.enemies.push({ x: e.x, y: e.y, hx: 60 + Math.random() * (W - 120), hy: 260, hp, maxHp: hp, kind: 2, state: "dive", t: 0, phase: Math.random() * 6, r: 16, fireCd: 2 });
        }
      }
      e.fireCd = final ? 0.9 : 1.3;
    }
  }

  hud(): HudState {
    const boss = this.enemies.find((e) => e.boss);
    return { hp: this.hp, maxHp: this.maxHp, shield: this.shield, coins: this.earned, level: this.level, bossHp: boss ? boss.hp / boss.maxHp : null, ammo: this.ammo, bombs: this.bombs, score: this.score, kills: this.kills };
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = "#05030f"; ctx.fillRect(0, 0, W, H);
    for (const s of this.stars) { ctx.fillStyle = `rgba(200,210,255,${s.s / 2.5})`; ctx.fillRect(s.x, s.y, s.s, s.s); }
    for (const c of this.coinsDrop) {
      ctx.fillStyle = "#facc15"; ctx.beginPath(); ctx.arc(c.x, c.y, 6, 0, 7); ctx.fill();
      ctx.fillStyle = "#a16207"; ctx.fillRect(c.x - 1, c.y - 3, 2, 6);
    }
    for (const k of this.pickups) {
      ctx.fillStyle = k.type === "ammo" ? "#0e7490" : "#9a3412"; ctx.fillRect(k.x - 13, k.y - 13, 26, 26);
      ctx.strokeStyle = k.type === "ammo" ? "#a5f3fc" : "#fdba74"; ctx.lineWidth = 2; ctx.strokeRect(k.x - 13, k.y - 13, 26, 26);
      ctx.font = "16px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(k.type === "ammo" ? "🔫" : "💣", k.x, k.y + 1);
    }
    for (const b of this.bombsList) { ctx.fillStyle = "#1f2937"; ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, 7); ctx.fill(); ctx.fillStyle = "#fb923c"; ctx.fillRect(b.x - 1, b.y - 11, 2, 4); }
    for (const e of this.enemies) drawAlien(ctx, e, this.time);
    for (const b of this.bullets) {
      if (b.enemy) { ctx.fillStyle = "#f87171"; ctx.shadowColor = "#ef4444"; }
      else if (b.missile) { ctx.fillStyle = "#fde68a"; ctx.shadowColor = "#f59e0b"; }
      else { ctx.fillStyle = "#a5f3fc"; ctx.shadowColor = "#22d3ee"; }
      ctx.shadowBlur = 10;
      if (!b.enemy && !b.missile) ctx.fillRect(b.x - 2, b.y - 8, 4, 14);
      else { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); }
    }
    ctx.shadowBlur = 0;
    for (const p of this.particles) { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 3, 3); }
    ctx.globalAlpha = 1;
    if (!(this.over === "lose") && (this.invuln <= 0 || Math.floor(this.time * 20) % 2 === 0)) drawJet(ctx, this.px, this.py, this.time, this.shield > 0);
  }
}

function drawJet(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, shield: boolean) {
  ctx.save(); ctx.translate(x, y);
  // flame
  ctx.fillStyle = "#fb923c"; ctx.beginPath(); ctx.moveTo(-5, 18); ctx.lineTo(0, 30 + Math.sin(t * 40) * 5); ctx.lineTo(5, 18); ctx.fill();
  // wings
  ctx.fillStyle = "#64748b";
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(-24, 10); ctx.lineTo(-24, 15); ctx.lineTo(0, 8); ctx.lineTo(24, 15); ctx.lineTo(24, 10); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(-13, 20); ctx.lineTo(13, 20); ctx.lineTo(6, 12); ctx.fill();
  // fuselage
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(6, -10); ctx.lineTo(6, 18); ctx.lineTo(-6, 18); ctx.lineTo(-6, -10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#0ea5e9"; ctx.beginPath(); ctx.ellipse(0, -10, 3, 7, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#ef4444"; ctx.fillRect(-23, 10, 3, 4); ctx.fillRect(20, 10, 3, 4);
  if (shield) { ctx.strokeStyle = "rgba(94,234,212,0.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 32, 0, 7); ctx.stroke(); }
  ctx.restore();
}

function drawAlien(ctx: CanvasRenderingContext2D, e: Enemy, t: number) {
  if (e.t < 0 && e.state === "enter") return;
  ctx.save(); ctx.translate(e.x, e.y);
  if (e.boss) {
    const s = e.r / 50;
    ctx.scale(s, s);
    ctx.fillStyle = e.kind === 9 ? "#7c3aed" : "#be185d";
    ctx.beginPath(); ctx.ellipse(0, 0, 60, 32, 0, 0, 7); ctx.fill();
    ctx.fillStyle = e.kind === 9 ? "#a78bfa" : "#f472b6";
    ctx.beginPath(); ctx.ellipse(0, -14, 30, 24, 0, Math.PI, 0); ctx.fill();
    for (let i = -2; i <= 2; i++) { ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(i * 22, 10, 5 + Math.sin(t * 6 + i) * 1.5, 0, 7); ctx.fill(); }
    ctx.strokeStyle = e.kind === 9 ? "#c4b5fd" : "#f9a8d4"; ctx.lineWidth = 5;
    for (let i = -1; i <= 1; i += 2) { ctx.beginPath(); ctx.moveTo(i * 40, 20); ctx.quadraticCurveTo(i * 60, 50 + Math.sin(t * 4) * 8, i * 45, 70); ctx.stroke(); }
    ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(-10, -16, 5, 0, 7); ctx.arc(10, -16, 5, 0, 7); ctx.fill();
    ctx.restore(); return;
  }
  const colors = ["#4ade80", "#38bdf8", "#f472b6", "#facc15", "#fb7185"];
  const c = colors[e.kind] ?? "#4ade80";
  const flap = Math.sin(t * 8 + e.phase) * 4;
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 9, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-18, -6 + flap); ctx.lineTo(-14, 6); ctx.fill();
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(18, -6 + flap); ctx.lineTo(14, 6); ctx.fill();
  ctx.strokeStyle = c; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-4, -8); ctx.lineTo(-7, -15); ctx.moveTo(4, -8); ctx.lineTo(7, -15); ctx.stroke();
  ctx.fillStyle = "#0b0b1a"; ctx.beginPath(); ctx.arc(-4, -1, 2.5, 0, 7); ctx.arc(4, -1, 2.5, 0, 7); ctx.fill();
  if (e.hp < e.maxHp) { ctx.fillStyle = "#334155"; ctx.fillRect(-12, 14, 24, 3); ctx.fillStyle = c; ctx.fillRect(-12, 14, 24 * (e.hp / e.maxHp), 3); }
  ctx.restore();
}