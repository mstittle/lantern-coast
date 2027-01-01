import { H, TOWER_KEYS, W } from "./config";
import type { Point } from "./types";

export interface InputHandlers {
  fire(x: number, y: number, tower?: number): void;
  togglePause(): void;
  toggleMute(): void;
}

/** Maps pointer and keyboard input to game actions. Returns the live cursor position. */
export function bindInput(canvas: HTMLCanvasElement, on: InputHandlers): Point {
  const cursor: Point = { x: W / 2, y: H / 3 };
  const track = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    cursor.x = ((e.clientX - r.left) / r.width) * W;
    cursor.y = ((e.clientY - r.top) / r.height) * H;
  };
  canvas.addEventListener("pointermove", track);
  canvas.addEventListener("pointerdown", (e) => {
    track(e);
    on.fire(cursor.x, cursor.y);
    e.preventDefault();
  });
  window.addEventListener("keydown", (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    const tower = k.length === 1 ? TOWER_KEYS.indexOf(k) : -1;
    if (tower >= 0) on.fire(cursor.x, cursor.y, tower);
    else if (k === "p") on.togglePause();
    else if (k === "m") on.toggleMute();
  });
  return cursor;
}
