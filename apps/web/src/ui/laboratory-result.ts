import { TICKS_PER_SECOND, type GameState } from "@bac/shared";
import { laboratoryResult } from "@bac/simulation";

export interface LaboratoryResultText {
  kicker: string;
  title: string;
  description: string;
}

/**
 * The result card's wording for a finished combat laboratory fight (#629),
 * or null for any other match. Blue is not "you": both squads played
 * themselves, so the card names the winning side instead of a victory.
 */
export function laboratoryResultText(
  state: GameState,
): LaboratoryResultText | null {
  if (state.mode !== "laboratory" || state.outcome === "playing") return null;
  const { outcome, ticks, sides } = laboratoryResult(state);
  const seconds = (ticks / TICKS_PER_SECOND).toFixed(1);
  const side = (name: string, index: 0 | 1) =>
    `${name}: ${sides[index].survivors}/${sides[index].fielded} restantes (${sides[index].cost.toLocaleString("pt-BR")} créditos)`;
  return {
    kicker:
      outcome === "draw"
        ? "NENHUM ESQUADRÃO VENCEU"
        : `ESQUADRÃO ${outcome === "blue" ? "AZUL" : "VERMELHO"} VENCEU`,
    title:
      outcome === "draw"
        ? "Empate."
        : outcome === "blue"
          ? "Azul venceu."
          : "Vermelho venceu.",
    description: `Após ${seconds} s: ${side("Azul", 0)}, ${side("Vermelho", 1)}. Uma única arena não define o balanceamento geral, e esquadrões idênticos atualmente favorecem o vermelho (#343).`,
  };
}
