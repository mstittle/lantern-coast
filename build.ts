/**
 * Bundles src/main.ts with Bun and inlines the script and stylesheet into
 * index.html, producing one self-contained page at dist/index.html.
 */
import { mkdir } from "node:fs/promises";

export async function build(outFile = "dist/index.html") {
  const result = await Bun.build({
    entrypoints: ["src/main.ts"],
    target: "browser",
    format: "esm",
    minify: false, // keep the published page readable
  });
  if (!result.success) {
    for (const log of result.logs) console.error(log);
    throw new Error("Build failed");
  }
  const js = await result.outputs[0].text();
  const css = await Bun.file("src/styles.css").text();
  const template = await Bun.file("index.html").text();

  // Functions as replacements so `$` sequences in the code are left alone.
  const html = template
    .replace("<!-- styles -->", () => `<style>\n${css}</style>`)
    .replace("<!-- script -->", () => `<script type="module">\n${js.replaceAll("</script", "<\\/script")}</script>`);

  await mkdir("dist", { recursive: true });
  await Bun.write(outFile, html);
  return { outFile, bytes: html.length };
}

if (import.meta.main) {
  const { outFile, bytes } = await build();
  console.log(`Built ${outFile} (${(bytes / 1024).toFixed(1)} KB)`);
}
