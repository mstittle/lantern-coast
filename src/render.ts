import { Keeper } from "./cat";
import { GROUND, H, TOWER_KEYS, W, colors } from "./config";
import type { Home, Point, Tower } from "./types";
import type { World } from "./world";

const TAU = Math.PI * 2;
const FONT = "Fredoka,sans-serif";

export class Renderer {
  private keeper = new Keeper();
  private last = 0;

  constructor(private cx: CanvasRenderingContext2D) {}

  private circle(x: number, y: number, r: number, fill: string | CanvasGradient) {
    const cx = this.cx;
    cx.fillStyle = fill;
    cx.beginPath();
    cx.arc(x, y, r, 0, TAU);
    cx.fill();
  }

  draw(w: World, cursor: Point, now: number) {
    const cx = this.cx;
    cx.save();
    if (w.shake) cx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
    this.sky(w);
    this.shore(now);
    for (const h of w.homes) this.home(h, now);
    w.towers.forEach((t, i) => this.tower(t, i));
    this.keeper.update(w, cursor, Math.min(0.05, (now - this.last) / 1000));
    this.last = now;
    this.keeper.draw(cx, w, now);
    this.meteors(w);
    this.flares(w);
    this.blooms(w);
    for (const s of w.sparks) {
      cx.globalAlpha = Math.max(0, s.life);
      cx.fillStyle = s.c;
      cx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
    }
    cx.globalAlpha = 1;
    if (w.phase === "play") {
      if (w.bonusT > 0) this.waveBanner(w);
      this.crosshair(cursor);
    }
    cx.restore();
  }

  private sky(w: World) {
    const cx = this.cx;
    const g = cx.createLinearGradient(0, 0, 0, GROUND);
    g.addColorStop(0, "#0a1f2b"); g.addColorStop(0.7, "#12404a"); g.addColorStop(1, "#1d6b6a");
    cx.fillStyle = g;
    cx.fillRect(0, 0, W, H);
    for (const s of w.stars) {
      cx.globalAlpha = 0.4 + 0.4 * Math.sin(s.t * 2);
      this.circle(s.x, s.y, s.r, colors.ink);
    }
    cx.globalAlpha = 1;
    // crescent moon
    this.circle(660, 90, 30, "#f6e9c8");
    this.circle(674, 82, 26, "#0d2b33");
    // far hills
    cx.fillStyle = "#0f3a40";
    cx.beginPath();
    cx.moveTo(0, GROUND);
    for (let x = 0; x <= W; x += 40) cx.lineTo(x, GROUND - 30 - 18 * Math.sin(x / 90) - 10 * Math.sin(x / 37));
    cx.lineTo(W, GROUND);
    cx.fill();
  }

  private shore(now: number) {
    const cx = this.cx;
    cx.fillStyle = "#0b2530"; cx.fillRect(0, GROUND, W, H - GROUND);
    cx.fillStyle = "#c9b48a"; cx.fillRect(0, GROUND, W, 8);
    cx.strokeStyle = colors.sea + "55";
    cx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      cx.beginPath();
      const y = GROUND + 18 + i * 9, o = (now / 40 + i * 30) % 40;
      for (let x = -40; x < W + 40; x += 40) {
        cx.moveTo(x + o, y);
        cx.quadraticCurveTo(x + o + 10, y - 4, x + o + 20, y);
      }
      cx.stroke();
    }
  }

  private home(h: Home, now: number) {
    const cx = this.cx, x = h.x, y = GROUND;
    if (!h.alive) {
      cx.fillStyle = "#2a3a3c"; cx.fillRect(x - 16, y - 8, 32, 8);
      this.circle(x, y - 6, 6 + Math.sin(now / 150) * 2, colors.coral + "55");
      return;
    }
    cx.fillStyle = `hsl(${h.hue} 55% 62%)`; cx.fillRect(x - 16, y - 26, 32, 26);
    cx.fillStyle = "#5b2a2a";
    cx.beginPath(); cx.moveTo(x - 20, y - 24); cx.lineTo(x, y - 40); cx.lineTo(x + 20, y - 24); cx.fill();
    cx.fillStyle = colors.lamp; cx.fillRect(x - 10, y - 18, 7, 7); cx.fillRect(x + 3, y - 18, 7, 7);
    cx.fillStyle = "#3b2220"; cx.fillRect(x - 3, y - 10, 6, 10);
  }

  private tower(t: Tower, i: number) {
    const cx = this.cx, x = t.x, y = GROUND;
    cx.fillStyle = t.alive ? colors.ink : "#3a4648";
    cx.beginPath(); cx.moveTo(x - 14, y); cx.lineTo(x - 9, y - 46); cx.lineTo(x + 9, y - 46); cx.lineTo(x + 14, y); cx.fill();
    if (t.alive) { cx.fillStyle = colors.coral; cx.fillRect(x - 12, y - 18, 24, 7); cx.fillRect(x - 10, y - 36, 20, 6); }
    cx.fillStyle = "#2b3f44"; cx.fillRect(x - 11, y - 52, 22, 6);
    if (t.alive) {
      this.circle(x, y - 56, 7, t.ammo ? colors.lamp : "#6b6b55");
      if (t.ammo) { cx.globalAlpha = 0.15; this.circle(x, y - 56, 22, colors.lamp); cx.globalAlpha = 1; }
    }
    cx.fillStyle = colors.ink;
    cx.font = `600 13px ${FONT}`;
    cx.textAlign = "center";
    cx.fillText(t.alive ? `${TOWER_KEYS[i].toUpperCase()} · ${t.ammo}` : "out", x, y + 44);
  }

  private meteors(w: World) {
    const cx = this.cx;
    for (const m of w.meteors) {
      const g = cx.createLinearGradient(m.sx, m.sy, m.x, m.y);
      g.addColorStop(0, colors.coral + "00"); g.addColorStop(1, colors.coral + "cc");
      cx.strokeStyle = g; cx.lineWidth = 3;
      cx.beginPath(); cx.moveTo(m.sx, m.sy); cx.lineTo(m.x, m.y); cx.stroke();
      this.circle(m.x, m.y, m.canSplit ? 5 : 4, m.canSplit ? "#ffb0ff" : "#ffd2a8");
    }
  }

  private flares(w: World) {
    const cx = this.cx;
    for (const f of w.flares) {
      cx.strokeStyle = colors.lamp + "66"; cx.lineWidth = 2; cx.setLineDash([4, 6]);
      cx.beginPath(); cx.moveTo(f.sx, f.sy); cx.lineTo(f.x, f.y); cx.stroke();
      cx.setLineDash([]);
      this.circle(f.x, f.y, 3, "#fff6d6");
      // target marker
      const s = 5;
      cx.strokeStyle = colors.lamp + "aa"; cx.lineWidth = 1;
      cx.beginPath();
      cx.moveTo(f.tx - s, f.ty - s); cx.lineTo(f.tx + s, f.ty + s);
      cx.moveTo(f.tx + s, f.ty - s); cx.lineTo(f.tx - s, f.ty + s);
      cx.stroke();
    }
  }

  private blooms(w: World) {
    const cx = this.cx;
    for (const b of w.blooms) {
      const r = b.small ? b.r * 0.6 : b.r;
      if (r < 1) continue;
      const g = cx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
      g.addColorStop(0, "#fffbe8"); g.addColorStop(0.5, colors.lamp + "cc"); g.addColorStop(1, colors.sea + "00");
      this.circle(b.x, b.y, r, g);
    }
  }

  private waveBanner(w: World) {
    const cx = this.cx;
    cx.textAlign = "center";
    cx.fillStyle = colors.lamp; cx.font = `700 34px ${FONT}`;
    cx.fillText(`Wave ${w.wave} incoming`, W / 2, 230);
    cx.fillStyle = colors.ink; cx.font = `500 18px ${FONT}`;
    cx.fillText(w.bonusMsg, W / 2, 266);
  }

  private crosshair({ x, y }: Point) {
    const cx = this.cx;
    cx.strokeStyle = colors.lamp; cx.lineWidth = 1.5;
    cx.beginPath();
    cx.arc(x, y, 9, 0, TAU);
    cx.moveTo(x - 14, y); cx.lineTo(x - 5, y);
    cx.moveTo(x + 5, y); cx.lineTo(x + 14, y);
    cx.moveTo(x, y - 14); cx.lineTo(x, y - 5);
    cx.moveTo(x, y + 5); cx.lineTo(x, y + 14);
    cx.stroke();
  }
}
