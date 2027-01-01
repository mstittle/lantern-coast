const KEY = "lanternBest"; // same key as the single-file version, so saved bests carry over

export function loadBest(): number {
  try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; }
}

export function saveBest(score: number) {
  try { localStorage.setItem(KEY, String(score)); } catch { /* storage is optional */ }
}
