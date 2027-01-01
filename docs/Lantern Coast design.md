# How Lantern Coast is built

`main.ts` wires everything together. The game rules live in `World`, which has no DOM, canvas or audio in it. It tells the rest of the page what happened by emitting events.

## Modules and the calls between them

The coral arrow is the only way `World` talks back. Because it just calls `emit("pop")` or `emit("gameOver")`, the game rules can be tested or reused without a browser. The renderer only reads World's arrays and never changes them.

## One animation frame

Events fire during `update`, so a sound plays in the same frame as the collision that caused it. Capping the time step keeps meteors from jumping through a glow after the tab was in the background.

## Game phases

Waves happen inside *play*: when the last meteor and glow are gone, World adds the bonus, shows "Wave N incoming" for 2.6 seconds, refills the lighthouses and starts the next wave. The saved snapshot is only wave, score and which cottages stand, so a page update restarts the current wave.

## From source to one page

`bun run build` writes the page, `bun run dev` rebuilds it on every reload at localhost:3000, and `bun run typecheck` runs strict TypeScript. The bundle isn't minified, so the page stays readable.

Lantern Coast source: project files, lantern-coast/