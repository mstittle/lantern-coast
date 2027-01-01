import type { GameEvent } from "./types";

type Ctx = AudioContext;
declare global { interface Window { webkitAudioContext?: typeof AudioContext } }

let ac: Ctx | null = null;
let muted = false;

export const toggleMute = () => { muted = !muted; };

function tone(f: number, dur: number, type: OscillatorType = "sine", vol = 0.15, slide = 0) {
  if (muted) return;
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return;
    ac ??= new AC();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + dur);
  } catch { /* audio is optional */ }
}

const arpeggio = (notes: number[], gap: number, dur: number, vol: number) =>
  notes.forEach((f, i) => setTimeout(() => tone(f, dur, "triangle", vol), i * gap));

const sounds: Record<GameEvent | "waveStart", () => void> = {
  fire: () => tone(520, 0.18, "triangle", 0.08, 980),
  bloom: () => { tone(330, 0.35, "sine", 0.12, 660); tone(495, 0.35, "sine", 0.06, 990); },
  hit: () => tone(180, 0.4, "sawtooth", 0.12, 50),
  pop: () => tone(880, 0.12, "square", 0.04, 1320),
  waveStart: () => arpeggio([523, 659, 784], 120, 0.25, 0.1),
  waveCleared: () => arpeggio([523, 659, 784], 120, 0.25, 0.1),
  gameOver: () => arpeggio([392, 330, 262], 220, 0.4, 0.12),
};

export const play = (e: keyof typeof sounds) => sounds[e]();
