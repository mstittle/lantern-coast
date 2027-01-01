export interface Point { x: number; y: number }

export interface Tower { x: number; y: number; ammo: number; alive: boolean }
export interface Home { x: number; alive: boolean; hue: number }

export interface Meteor extends Point {
  sx: number; sy: number;
  vx: number; vy: number;
  canSplit: boolean;
  splitY: number;
  dead?: boolean;
}

export interface Flare extends Point {
  sx: number; sy: number;
  tx: number; ty: number;
  vx: number; vy: number;
  left: number;
  dead?: boolean;
}

export interface Bloom extends Point { r: number; t: number; small?: boolean; dead?: boolean }
export interface Spark extends Point { vx: number; vy: number; life: number; c: string; dead?: boolean }
export interface Star extends Point { r: number; t: number }

export type Phase = "title" | "play" | "paused" | "over" | "resume";

/** What survives a page reload: the game resumes at the start of this wave. */
export interface Snapshot { wave: number; score: number; homes: boolean[] }

/** Things the world reports so the shell can play sounds and update the HUD. */
export type GameEvent = "fire" | "bloom" | "pop" | "hit" | "waveCleared" | "gameOver";
