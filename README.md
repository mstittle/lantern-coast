# Lantern Coast

A small missile-defense style canvas game, written in TypeScript and built with Bun
into one self-contained HTML page.

## Commands

```sh
bun install          # TypeScript and Bun's type definitions
bun run dev          # serves the game at http://localhost:3000, rebuilt on each reload
bun run build        # writes dist/index.html (script and styles inlined)
bun run typecheck    # tsc --noEmit, strict mode
```

## Layout

| File | What it does |
| --- | --- |
| `index.html` | Page markup. The build fills in the `<!-- styles -->` and `<!-- script -->` markers. |
| `src/styles.css` | Page styles |
| `src/config.ts` | Sizes, positions, scoring and the difficulty curve |
| `src/types.ts` | Shared types for the game objects |
| `src/world.ts` | Game state and rules, with no DOM or audio in it |
| `src/render.ts` | Draws the world to the canvas |
| `src/cat.ts` | The tuxedo cat who keeps the lighthouses; for show, with no effect on the rules |
| `src/input.ts` | Pointer and keyboard controls |
| `src/ui.ts` | HUD numbers and the start, pause and game-over card |
| `src/audio.ts` | Synthesized sound effects (Web Audio) |
| `src/storage.ts` | Best score in localStorage |
| `src/main.ts` | Wires it all together and runs the frame loop |
| `build.ts` / `dev.ts` | Bun build script and dev server |
