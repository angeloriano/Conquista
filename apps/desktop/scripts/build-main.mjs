import { build } from "esbuild";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
mkdirSync(resolve(root, "dist"), { recursive: true });

await Promise.all([
  build({
    entryPoints: [resolve(root, "src/main.ts")],
    outfile: resolve(root, "dist/main.cjs"),
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node22",
    external: ["electron"],
    sourcemap: false,
  }),
  build({
    entryPoints: [resolve(root, "src/preload.ts")],
    outfile: resolve(root, "dist/preload.cjs"),
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node22",
    external: ["electron"],
    sourcemap: false,
  }),
]);

console.log("Built Electron main and preload bundles.");
