import { BUILD_RADIUS_TILES } from "@bac/content";
import { TILE, type Point } from "@bac/shared";

/** Clockwise from east, as atan2 turns on screen coordinates (y grows south). */
const DIRECTIONS = [
  "leste",
  "sudeste",
  "sul",
  "sudoeste",
  "oeste",
  "noroeste",
  "norte",
  "nordeste",
] as const;

/** Where an incident happened, in words: measured from the headquarters. */
export function alertLocation(at: Point, headquarters: Point): string {
  const dx = at.x - headquarters.x,
    dy = at.y - headquarters.y;
  if (Math.hypot(dx, dy) <= BUILD_RADIUS_TILES * TILE) return "perto do QG";
  const eighth = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return `ao ${DIRECTIONS[(eighth + DIRECTIONS.length) % DIRECTIONS.length]} do QG`;
}
