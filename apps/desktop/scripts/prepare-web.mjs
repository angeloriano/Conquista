import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const desktopRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const webDist = resolve(desktopRoot, "../web/dist");
const targetDist = resolve(desktopRoot, "web-dist");

if (!existsSync(webDist)) {
  throw new Error(
    `Web build output not found at ${webDist}. Run pnpm build first.`,
  );
}

rmSync(targetDist, { recursive: true, force: true });
mkdirSync(targetDist, { recursive: true });
cpSync(webDist, targetDist, { recursive: true });
console.log(`Copied web bundle to ${targetDist}`);
