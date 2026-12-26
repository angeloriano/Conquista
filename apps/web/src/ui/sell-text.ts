import type { GameState } from "@bac/shared";
import { DEFINITIONS } from "@bac/content";
import type { SellSummary } from "@bac/simulation";
import { entityNamePt } from "../i18n/pt-br";

/**
 * Names what is sold: one entity by its name, several by their category
 * ("units", "buildings"), or "selected" for a mix.
 */
export function sellNoun(
  state: Readonly<GameState>,
  ids: readonly number[],
): string {
  const kinds = ids.flatMap((id) => {
    const entity = state.entities.find((e) => e.id === id);
    return entity ? [entity.kind] : [];
  });
  const [only] = kinds;
  if (ids.length === 1 && only) return entityNamePt(only);
  const buildings = kinds.filter(
    (kind) => DEFINITIONS[kind].category === "building",
  ).length;
  if (buildings === 0) return `${ids.length} unidades`;
  if (buildings === kinds.length) return `${ids.length} estruturas`;
  return `${ids.length} selecionadas`;
}

/** The Sell button's name (left) and price (right), like the other orders. */
export function sellButtonText(
  state: Readonly<GameState>,
  summary: SellSummary,
): { label: string; refund: string | null } {
  if (!summary.ids.length) return { label: "Vender", refund: null };
  return {
    label: `Vender ${sellNoun(state, summary.ids)}`,
    refund: `◆ ${summary.refund}`,
  };
}

/** The message shown after a sale is issued. */
export function sellMessage(
  state: Readonly<GameState>,
  summary: SellSummary,
): string {
  return `Vendido: ${sellNoun(state, summary.ids)} por ${summary.refund} créditos.`;
}
