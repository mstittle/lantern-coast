/** Rebuilds on each request and serves the page at http://localhost:3000. */
import { build } from "./build";

const port = Number(process.env.PORT) || 3000;
Bun.serve({
  port,
  async fetch() {
    try {
      await build();
      return new Response(Bun.file("dist/index.html"), { headers: { "content-type": "text/html" } });
    } catch (e) {
      return new Response(String(e), { status: 500 });
    }
  },
});
console.log(`Lantern Coast dev server on http://localhost:${port}`);
