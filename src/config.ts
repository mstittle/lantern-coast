/** Logical playfield size. The canvas is scaled to fit its container. */
export const W = 800;
export const H = 600;
/** Y of the shoreline that cottages and lighthouses stand on. */
export const GROUND = 548;

export const FLARES_PER_TOWER = 10;
export const TOWER_X = [70, 400, 730] as const;
export const TOWER_KEYS = "asd";
export const HOME_X = [160, 230, 300, 500, 570, 640] as const;
export const HOME_HUES = [12, 170, 45, 330, 190, 25] as const;

export const FLARE_SPEED = 400;
export const FLARE_SPEED_MIDDLE = 520;
export const BLOOM_MAX_R = 44;
export const BLOOM_GROW = 0.5;
export const BLOOM_HOLD = 0.9;
export const BLOOM_END = 1.4;

export const POINTS_PER_METEOR = 25; // multiplied by the wave number
export const BONUS_PER_HOME = 100;
export const BONUS_PER_FLARE = 5;
export const WAVE_BREAK = 2.6; // seconds between waves

export const HIT_RADIUS_HOME = 26;
export const HIT_RADIUS_TOWER = 28;

export const colors = {
  lamp: "#ffe6a3",
  coral: "#ff6b5a",
  ink: "#f4efe4",
  sea: "#3fb6a8",
  ember: "#ffb38a",
} as const;

// Difficulty curve (design guesses, kept from the first version).
export const meteorsInWave = (wave: number) => 8 + wave * 3;
export const meteorSpeed = (wave: number) => 28 + wave * 7 + Math.random() * 12;
export const spawnGap = (wave: number) => Math.max(0.35, 1.6 - wave * 0.1) * (0.5 + Math.random());
export const splitChance = (wave: number) => (wave >= 2 ? 0.18 + wave * 0.02 : 0);
