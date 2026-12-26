import type { Entity } from "@bac/shared";
import {
  DEFINITIONS,
  THIEF_STEAL_CAP,
  THIEF_STEAL_PERCENT,
} from "@bac/content";

const TRANSPORT = DEFINITIONS["troop-transport"];

/**
 * The control hint for the player's own unarmed specialists (#894): a
 * Thief, Engineer, Troop Transport or Scout has no weapon, so without this
 * the hint fell through to the empty-selection text. Checked in this order,
 * like the Harvester and Bulldozer hints; null when none of them is selected.
 */
export function unarmedUnitHint(selected: readonly Entity[]): string | null {
  const own = (kind: Entity["kind"]) =>
    selected.some((e) => e.owner === 0 && e.kind === kind);
  if (own("thief"))
    return `Clique direito em uma Refinaria inimiga pronta para roubar ${THIEF_STEAL_PERCENT}% dos créditos (até ${THIEF_STEAL_CAP}). Clique direito no chão para mover.`;
  if (own("engineer"))
    return "Clique direito em uma estrutura inimiga abaixo da metade da vida para capturá-la (exceto QG ou túnel). Clique direito no chão para mover.";
  if (own("troop-transport"))
    return `Selecione até ${TRANSPORT.transport!.capacity} Sentinelas e clique direito neste transporte para embarcar; Desembarcar os coloca no chão. Clique direito no chão para mover.`;
  if (own("scout"))
    return "Batedores exploram sozinhos até você dar uma ordem. Clique direito no chão para mover.";
  return null;
}
