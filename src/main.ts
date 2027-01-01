import * as audio from "./audio";
import { bindInput } from "./input";
import { Renderer } from "./render";
import { loadBest, saveBest } from "./storage";
import type { Snapshot } from "./types";
import { Ui } from "./ui";
import { World } from "./world";

/** claude.ai artifact hot-reload hook: keeps progress when the page is updated. */
interface Hot {
  snapshot?(fn: () => unknown): void;
  ready?(fn: (data: unknown) => void): void;
  data?: unknown;
}
declare global { interface Window { claude?: { hot?: Hot } } }

const ui = new Ui();
const ctx = ui.canvas.getContext("2d");
if (!ctx) throw new Error("Canvas 2D is not supported");
const renderer = new Renderer(ctx);

let best = loadBest();
let resumeFrom: Snapshot | null = null;

const world = new World((e) => {
  audio.play(e);
  if (e === "gameOver") {
    if (world.score > best) { best = world.score; saveBest(best); }
    const waves = world.wave - 1;
    ui.show(["The lights went out", `You held the coast for ${waves} full wave${waves === 1 ? "" : "s"} and scored ${world.score}.`, "Play again"]);
  }
});

const cursor = bindInput(ui.canvas, {
  fire: (x, y, tower) => world.fire(x, y, tower),
  toggleMute: audio.toggleMute,
  togglePause() {
    if (world.phase === "play") { world.phase = "paused"; ui.show(["Paused", "Press P to keep going.", "Resume"]); }
    else if (world.phase === "paused") { world.phase = "play"; ui.show(null); }
  },
});

ui.button.addEventListener("click", () => {
  if (world.phase === "paused") { world.phase = "play"; ui.show(null); return; }
  if (world.phase === "play") return;
  world.reset(world.phase === "resume" ? resumeFrom : null);
  world.phase = "play";
  ui.show(null);
  audio.play("waveStart");
});

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  world.update(dt);
  renderer.draw(world, cursor, now);
  ui.setHud(world.score, world.wave, best);
  requestAnimationFrame(frame);
}
ui.setHud(0, 1, best);
requestAnimationFrame(frame);

// Resume at the start of the current wave after a page update.
const isSnapshot = (d: unknown): d is Snapshot =>
  !!d && typeof (d as Snapshot).wave === "number" && typeof (d as Snapshot).score === "number" && Array.isArray((d as Snapshot).homes);

function start(d: unknown) {
  if (!isSnapshot(d)) return;
  resumeFrom = d;
  world.phase = "resume";
  ui.show(["Welcome back", `Pick up at wave ${d.wave} with ${d.score} points.`, "Resume"]);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => world.snapshot() ?? {});
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
