import * as C from "./config";
import type { Bloom, Flare, GameEvent, Home, Meteor, Phase, Snapshot, Spark, Star, Tower } from "./types";

const rand = Math.random;
const alive = <T extends { dead?: boolean }>(xs: T[]) => xs.filter((x) => !x.dead);

/** All game state and rules. Knows nothing about the DOM, canvas or audio. */
export class World {
  phase: Phase = "title";
  towers: Tower[] = C.TOWER_X.map((x) => ({ x, y: C.GROUND - 6, ammo: C.FLARES_PER_TOWER, alive: true }));
  homes: Home[] = [];
  meteors: Meteor[] = [];
  flares: Flare[] = [];
  blooms: Bloom[] = [];
  sparks: Spark[] = [];
  stars: Star[] = Array.from({ length: 90 }, () => ({ x: rand() * C.W, y: rand() * 400, r: rand() * 1.4 + 0.3, t: rand() * 6 }));
  score = 0;
  wave = 1;
  shake = 0;
  bonusT = 0;
  bonusMsg = "";
  private toSpawn = 0;
  private spawnT = 0;

  constructor(private emit: (e: GameEvent) => void) {}

  reset(from?: Snapshot | null) {
    this.homes = C.HOME_X.map((x, i) => ({ x, alive: from ? from.homes[i] ?? true : true, hue: C.HOME_HUES[i] }));
    this.score = from?.score ?? 0;
    this.wave = from?.wave ?? 1;
    this.startWave();
  }

  snapshot(): Snapshot | null {
    if (this.phase !== "play" && this.phase !== "paused") return null;
    return { wave: this.wave, score: this.score, homes: this.homes.map((h) => h.alive) };
  }

  private startWave() {
    for (const t of this.towers) { t.ammo = C.FLARES_PER_TOWER; t.alive = true; }
    this.meteors = []; this.flares = []; this.blooms = []; this.sparks = [];
    this.toSpawn = C.meteorsInWave(this.wave);
    this.spawnT = 1.2;
  }

  private targets() {
    return [...this.homes.filter((h) => h.alive), ...this.towers.filter((t) => t.alive)];
  }

  private spawnMeteor(x?: number, y?: number, split = false) {
    const ts = this.targets();
    if (!ts.length) return;
    const t = ts[(rand() * ts.length) | 0];
    const sx = x ?? rand() * C.W, sy = y ?? -10;
    const speed = C.meteorSpeed(this.wave);
    const dx = t.x - sx, dy = C.GROUND - sy, d = Math.hypot(dx, dy);
    this.meteors.push({
      sx, sy, x: sx, y: sy,
      vx: (dx / d) * speed, vy: (dy / d) * speed,
      canSplit: !split && rand() < C.splitChance(this.wave),
      splitY: 120 + rand() * 180,
    });
  }

  /** Launch a flare at (px, py) from tower `which`, or the nearest one with flares left. */
  fire(px: number, py: number, which?: number) {
    if (this.phase !== "play" || py > C.GROUND - 30) return;
    let t: Tower | undefined;
    if (which != null) {
      t = this.towers[which];
      if (!t?.alive || !t.ammo) return;
    } else {
      const ok = this.towers.filter((t) => t.alive && t.ammo > 0);
      if (!ok.length) return;
      t = ok.reduce((a, b) => (Math.abs(b.x - px) < Math.abs(a.x - px) ? b : a));
    }
    t.ammo--;
    const speed = t === this.towers[1] ? C.FLARE_SPEED_MIDDLE : C.FLARE_SPEED;
    const sx = t.x, sy = t.y - 24;
    const d = Math.hypot(px - sx, py - sy);
    this.flares.push({ sx, sy, x: sx, y: sy, tx: px, ty: py, vx: ((px - sx) / d) * speed, vy: ((py - sy) / d) * speed, left: d / speed });
    this.emit("fire");
  }

  private burst(x: number, y: number, c: string, n: number) {
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2, s = 30 + rand() * 90;
      this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 0.6 + rand() * 0.5, c });
    }
  }

  update(dt: number) {
    for (const s of this.stars) s.t += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 20);
    if (this.phase !== "play") return;
    if (this.bonusT > 0) {
      this.bonusT -= dt;
      if (this.bonusT <= 0) this.startWave();
      return;
    }

    this.spawnT -= dt;
    if (this.toSpawn > 0 && this.spawnT <= 0) {
      this.spawnMeteor();
      this.toSpawn--;
      this.spawnT = C.spawnGap(this.wave);
    }

    this.updateFlares(dt);
    this.updateBlooms(dt);
    this.updateMeteors(dt);
    for (const s of this.sparks) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 60 * dt; s.life -= dt;
      if (s.life <= 0) s.dead = true;
    }

    this.meteors = alive(this.meteors);
    this.flares = alive(this.flares);
    this.blooms = alive(this.blooms);
    this.sparks = alive(this.sparks);
    this.checkWaveEnd();
  }

  private updateFlares(dt: number) {
    for (const f of this.flares) {
      f.x += f.vx * dt; f.y += f.vy * dt; f.left -= dt;
      if (f.left <= 0) {
        f.dead = true;
        this.blooms.push({ x: f.tx, y: f.ty, r: 2, t: 0 });
        this.emit("bloom");
      }
    }
  }

  private updateBlooms(dt: number) {
    const { BLOOM_MAX_R: R, BLOOM_GROW: g, BLOOM_HOLD: h, BLOOM_END: e } = C;
    for (const b of this.blooms) {
      b.t += dt;
      b.r = b.t < g ? (b.t / g) * R : b.t < h ? R : Math.max(0, R * (1 - (b.t - h) / (e - h)));
      if (b.t > e) b.dead = true;
    }
  }

  private updateMeteors(dt: number) {
    for (const m of this.meteors) {
      m.x += m.vx * dt; m.y += m.vy * dt;
      if (rand() < 0.5) this.sparks.push({ x: m.x, y: m.y, vx: (rand() - 0.5) * 20, vy: -10, life: 0.5, c: C.colors.ember });

      if (m.canSplit && m.y > m.splitY) {
        m.dead = true;
        for (let k = 0; k < 3; k++) this.spawnMeteor(m.x, m.y, true);
        this.emit("pop");
        continue;
      }
      for (const b of this.blooms) {
        if (Math.hypot(m.x - b.x, m.y - b.y) < b.r) {
          m.dead = true;
          this.score += C.POINTS_PER_METEOR * this.wave;
          this.blooms.push({ x: m.x, y: m.y, r: 2, t: 0, small: true });
          this.burst(m.x, m.y, C.colors.lamp, 10);
          this.emit("pop");
          break;
        }
      }
      if (!m.dead && m.y >= C.GROUND - 4) {
        m.dead = true;
        this.burst(m.x, C.GROUND, C.colors.coral, 24);
        this.shake = 8;
        this.emit("hit");
        for (const h of this.homes) if (h.alive && Math.abs(h.x - m.x) < C.HIT_RADIUS_HOME) h.alive = false;
        for (const t of this.towers) if (t.alive && Math.abs(t.x - m.x) < C.HIT_RADIUS_TOWER) { t.alive = false; t.ammo = 0; }
      }
    }
  }

  private checkWaveEnd() {
    if (!this.homes.some((h) => h.alive)) {
      this.phase = "over";
      this.emit("gameOver");
      return;
    }
    if (this.toSpawn === 0 && !this.meteors.length && !this.blooms.length && !this.flares.length) {
      const ammo = this.towers.reduce((a, t) => a + t.ammo, 0);
      const hs = this.homes.filter((h) => h.alive).length;
      const bonus = ammo * C.BONUS_PER_FLARE + hs * C.BONUS_PER_HOME;
      this.score += bonus;
      this.bonusMsg = `Wave ${this.wave} cleared · ${hs} cottages × ${C.BONUS_PER_HOME} + ${ammo} flares × ${C.BONUS_PER_FLARE} = ${bonus}`;
      this.wave++;
      this.bonusT = C.WAVE_BREAK;
      this.emit("waveCleared");
    }
  }
}
