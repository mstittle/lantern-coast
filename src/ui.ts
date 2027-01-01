/** The DOM around the canvas: HUD numbers and the start / pause / game-over card. */
const byId = <T extends HTMLElement>(id: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
};

export type Card = [title: string, text: string, button: string];

export class Ui {
  readonly canvas = byId<HTMLCanvasElement>("c");
  readonly button = byId<HTMLButtonElement>("go");
  private overlay = byId("overlay");
  private title = byId("ovTitle");
  private text = byId("ovText");
  private score = byId("score");
  private wave = byId("wave");
  private best = byId("best");

  setHud(score: number, wave: number, best: number) {
    this.score.textContent = String(score);
    this.wave.textContent = String(wave);
    this.best.textContent = String(best);
  }

  show(card: Card | null) {
    this.overlay.hidden = !card;
    if (!card) return;
    [this.title.textContent, this.text.textContent, this.button.textContent] = card;
    this.button.focus();
  }
}
