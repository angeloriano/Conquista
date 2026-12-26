import { NAVAL_BATTLEFIELD } from "@bac/content";
import type { BattlefieldId, GameMode } from "@bac/shared";
import { battlefieldNamePt } from "../i18n/pt-br";
import verdantDividePreview from "../assets/map-previews/verdant-divide.jpg";
import copperSpringPreview from "../assets/map-previews/copper-spring.jpg";
import alpineSpringPreview from "../assets/map-previews/alpine-spring.jpg";
import tidalReachPreview from "../assets/map-previews/tidal-reach.jpg";

export interface BattlefieldMeta {
  readonly id: BattlefieldId;
  readonly name: string;
  readonly feature: string;
  readonly summary: string;
  readonly modes: readonly GameMode[];
  readonly previewImage?: string;
  readonly procedural?: boolean;
}

/**
 * Declarative battlefield metadata powering the Selected Map Preview card and
 * the dedicated Map Selection modal. Adding future maps (e.g. Frontier
 * Dominion) only requires adding an entry here alongside its content module.
 */
export const BATTLEFIELD_CATALOG: readonly BattlefieldMeta[] = [
  {
    id: "verdant-divide",
    name: battlefieldNamePt("verdant-divide"),
    feature: "Pontos Elevados",
    summary: "Vale cortado por rio com pontes, estradas laterais e colinas.",
    modes: ["skirmish", "survival", "sandbox"],
    previewImage: verdantDividePreview,
  },
  {
    id: "copper-spring",
    name: battlefieldNamePt("copper-spring"),
    feature: "Lago Central",
    summary: "Penhascos de cobre permanentes moldando gargalos norte e sul.",
    modes: ["skirmish", "survival", "sandbox"],
    previewImage: copperSpringPreview,
  },
  {
    id: "alpine-spring",
    name: battlefieldNamePt("alpine-spring"),
    feature: "Teleférico",
    summary: "Passagem montanhosa nevada com teleférico para infantaria.",
    modes: ["skirmish", "survival", "sandbox"],
    previewImage: alpineSpringPreview,
  },
  {
    id: "random",
    name: battlefieldNamePt("random"),
    feature: "Semente Procedural",
    summary: "Campo simétrico gerado proceduralmente — personalize ou sorteie.",
    modes: ["skirmish", "survival", "sandbox"],
    procedural: true,
  },
  {
    id: "tidal-reach",
    name: battlefieldNamePt("tidal-reach"),
    feature: "Frota Insular",
    summary: "Canais de arquipélago feitos para Portos costeiros e frotas.",
    modes: ["naval"],
    previewImage: tidalReachPreview,
  },
];

export function getBattlefieldMeta(id: BattlefieldId): BattlefieldMeta {
  return (
    BATTLEFIELD_CATALOG.find((entry) => entry.id === id) ??
    BATTLEFIELD_CATALOG[0]!
  );
}

/** Returns only battlefields legally playable in `mode`. */
export function compatibleBattlefields(mode: GameMode): BattlefieldMeta[] {
  return BATTLEFIELD_CATALOG.filter((entry) => entry.modes.includes(mode));
}

/** True when `mode` is locked to a single fixed battlefield (e.g. Naval Warfare). */
export function isFixedBattlefieldMode(mode: GameMode): boolean {
  return compatibleBattlefields(mode).length <= 1;
}

export function defaultBattlefieldForMode(mode: GameMode): BattlefieldId {
  if (mode === "naval") return NAVAL_BATTLEFIELD;
  return compatibleBattlefields(mode)[0]?.id ?? "verdant-divide";
}
