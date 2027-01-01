import { GROUND, W, colors } from "./config";
import type { Point, Tower } from "./types";
import type { World } from "./world";

const FUR = "#34354d", FAR_FUR = "#24253a", SHEEN = "#565a7d", SNOW = "#fffaf0", LINE = "#1c1a40", RIM = "#dfe8ff", EYE = "#c8ea6a";
const SCALE = 0.72;
const LEAP = 0.38; // seconds from one lighthouse to another
const ROOF = GROUND - 62;

/** The lighthouse keeper: a tuxedo cat who stands on the lighthouse that fires next. */
export class Keeper {
  private at = -1; // tower under the cat, 3 for the beach once every tower is gone
  private from: Point = { x: W / 2, y: ROOF };
  private t = LEAP;
  private dir = 1;
  private lastFlare: object | null = null;
  private cheer = 0;
  private stay = 0;

  private place(towers: Tower[], i: number): Point {
    return towers[i] ? { x: towers[i].x, y: ROOF } : { x: W / 2 + 32, y: GROUND + 2 };
  }

  private position(towers: Tower[]) {
    const to = this.place(towers, this.at), k = Math.min(1, this.t / LEAP);
    return { x: this.from.x + (to.x - this.from.x) * k, y: this.from.y + (to.y - this.from.y) * k - Math.sin(k * Math.PI) * 70, air: k < 1 };
  }

  private moveTo(i: number, towers: Tower[]) {
    if (i === this.at) return;
    const first = this.at < 0;
    if (!first) { const p = this.position(towers); this.from = { x: p.x, y: p.y }; }
    this.at = i;
    this.t = first ? LEAP : 0;
    if (!first) this.dir = Math.sign(this.place(towers, i).x - this.from.x) || this.dir;
  }

  update(w: World, cursor: Point, dt: number) {
    this.t += dt;
    this.cheer = Math.max(0, this.cheer - dt);
    this.stay = Math.max(0, this.stay - dt);
    const ts = w.towers;
    const flare = w.flares[w.flares.length - 1];
    if (flare && flare !== this.lastFlare) {
      // a new flare: be where it came from, and wave it off
      this.lastFlare = flare;
      this.cheer = 0.35;
      this.stay = 0.6;
      this.moveTo(ts.findIndex((t) => t.x === flare.sx), ts);
      if (this.t >= LEAP) this.dir = flare.tx < flare.sx ? -1 : 1;
      return;
    }
    if (this.stay > 0 && ts[this.at]?.alive) return;
    const nearest = (ok: Tower[]) => ok.length ? ts.indexOf(ok.reduce((a, b) => (Math.abs(b.x - cursor.x) < Math.abs(a.x - cursor.x) ? b : a))) : -1;
    const up = ts.filter((t) => t.alive), ready = nearest(up.filter((t) => t.ammo > 0));
    this.moveTo(ready >= 0 ? ready : up.length ? nearest(up) : 3, ts);
    if (this.t >= LEAP && Math.abs(cursor.x - this.place(ts, this.at).x) > 12) this.dir = cursor.x < this.place(ts, this.at).x ? -1 : 1;
  }

  draw(cx: CanvasRenderingContext2D, w: World, now: number) {
    const p = this.position(w.towers);
    cx.save();
    cx.translate(p.x, p.y);
    cx.scale(this.dir * SCALE, SCALE);
    cx.lineCap = cx.lineJoin = "round";
    const pose = { air: p.air, sway: Math.sin(now / 420), paw: this.cheer / 0.35, sad: w.phase === "over", blink: now % 3700 < 130 };
    // Black fur at night needs a pale rim, so the shape is drawn twice.
    shape(cx, pose, true);
    shape(cx, pose, false);
    cx.restore();
  }
}

interface Pose { air: boolean; sway: number; paw: number; sad: boolean; blink: boolean }

function shape(cx: CanvasRenderingContext2D, o: Pose, rim: boolean) {
  const grow = rim ? 3 : 0;
  const ink = (c: string) => (rim ? RIM : c);
  const egg = (x: number, y: number, rx: number, ry: number, c: string) => {
    cx.fillStyle = ink(c);
    cx.beginPath(); cx.ellipse(x, y, rx + grow, ry + grow, 0, 0, Math.PI * 2); cx.fill();
  };
  const line = (width: number, c: string, path: () => void) => {
    cx.strokeStyle = ink(c); cx.lineWidth = width + grow * 2;
    cx.beginPath(); path(); cx.stroke();
  };
  const tri = (c: string, ...q: number[]) => {
    cx.fillStyle = ink(c);
    cx.beginPath(); cx.moveTo(q[0], q[1]); cx.lineTo(q[2], q[3]); cx.lineTo(q[4], q[5]); cx.closePath(); cx.fill();
    if (rim) { cx.strokeStyle = RIM; cx.lineWidth = grow * 2; cx.stroke(); }
  };

  // tail with a white tip
  const s = o.sway * 4;
  line(7, FUR, () => { cx.moveTo(-15, -17); cx.bezierCurveTo(-32, -14, -20 - s, -34, -31 - s, -42); });
  if (!rim) line(7, SNOW, () => { cx.moveTo(-28 - s, -37); cx.lineTo(-31 - s, -42); });
  // legs and white socks; one paw goes up with each flare
  const reach = o.air ? 9 : 0;
  const legs: [number, number, number, string][] = [
    [-8, -8 - reach, -3 - reach, FAR_FUR], [10, 10 + reach, -3 - reach, FAR_FUR], [-13, -13 - reach, -3 - reach, FUR],
    [5, 5 + reach + o.paw * 20, -3 - reach - o.paw * 30, FUR],
  ];
  for (const [x, fx, fy, c] of legs) line(7, c, () => { cx.moveTo(x, -12); cx.lineTo(fx, fy); });
  if (!rim) for (const [, fx, fy] of legs) egg(fx + 0.6, fy, 4.4, 3.4, SNOW);
  // body, chest
  egg(-4, -16, 16, 9.5, FUR);
  if (!rim) { egg(-7, -21, 8.5, 2, SHEEN); egg(6, -15, 5.5, 7, SNOW); }
  // ears and head
  const droop = o.sad ? 6 : 0;
  for (const [x, lean] of [[-0.5, -4], [16.5, 4]]) tri(FUR, x - 7.5, -35, x + lean * (o.sad ? 2.4 : 1), -52 + droop, x + 7.5, -35);
  egg(8, -31, 15.5, 12.5, FUR);
  if (rim) return;
  if (!o.sad) for (const [x, lean] of [[-0.5, -3.4], [16.5, 3.4]]) tri("#ffa9a8", x - 2.6, -41.5, x + lean, -48, x + 3, -41.5);
  // white muzzle and blaze
  egg(10.5, -25.5, 10, 6, SNOW);
  tri(SNOW, 5.5, -27.5, 10.3, -42, 15, -27.5);
  for (const x of [3, 17.5]) {
    if (o.sad || o.blink) { line(2.2, EYE, () => { cx.moveTo(x - 3.2, -32); cx.lineTo(x + 3.2, -32); }); continue; }
    egg(x, -32.5, 3.9, 4.7, EYE); egg(x + 0.5, -32.5, 2.2, 3.9, LINE); egg(x + 1.2, -34.2, 1.1, 1.1, "#fff");
  }
  tri("#f0718a", 8.5, -28.5, 12.5, -28.5, 10.5, -26);
  line(1.5, LINE, () => { for (const k of [-1, 1]) { const x = 10.5 + k * 2.2; cx.moveTo(x + 2.2, -25.4); cx.arc(x, -25.4, 2.1, 0, Math.PI); } });
  // collar and bell
  line(3.6, "#ff6b5a", () => { cx.moveTo(1, -19); cx.quadraticCurveTo(8, -16, 14, -18.5); });
  egg(10, -15.5, 2.8, 2.8, colors.lamp);
}
