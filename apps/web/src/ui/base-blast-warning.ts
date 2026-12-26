import { TICKS_PER_SECOND, TILE, type GameState } from "@bac/shared";
import { BASE_BLAST_CHARGE_TICKS, BASE_BLAST_RADIUS } from "@bac/content";
import { chargingBaseBlasts } from "@bac/simulation";

/**
 * Whole seconds until a blast started at `startTick` goes off, counted up,
 * so the last second still reads "1 s" rather than "0 s".
 */
export function secondsUntilBaseBlast(
  state: Readonly<GameState>,
  startTick: number,
): number {
  const left = startTick + BASE_BLAST_CHARGE_TICKS - state.tick;
  return Math.max(1, Math.ceil(left / TICKS_PER_SECOND));
}

/**
 * The text warning for each charging Base Blast the viewer can see, the
 * viewer's own first, so the countdown and the zone can be read without
 * relying on the red color or its motion. Empty when none is charging.
 */
export function baseBlastWarning(
  state: Readonly<GameState>,
  viewer = 0,
): string {
  const tiles = BASE_BLAST_RADIUS / TILE;
  return chargingBaseBlasts(state)
    .sort((a, b) => Number(b.owner === viewer) - Number(a.owner === viewer))
    .map((blast) => {
      const seconds = secondsUntilBaseBlast(state, blast.startTick);
      return blast.owner === viewer
        ? `Sua Explosão da Base em ${seconds} s: unidades em até ${tiles} blocos do QG serão atingidas, inclusive as suas.`
        : `Explosão da Base inimiga em ${seconds} s: saia da zona de ${tiles} blocos ao redor do QG inimigo.`;
    })
    .join(" ");
}
