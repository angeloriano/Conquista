import type { Entity } from "@bac/shared";
import { headquarters, observe } from "@bac/simulation";
import { issue, view } from "../game/session";
import { canFallBack, planFallBack } from "./fall-back-plan";
import { selectedUnits } from "./selection";
import { enterTargeting } from "./targeting";

export function fallBackUnavailable(
  selected: readonly Entity[],
): string | undefined {
  if (!view.started || view.replay || view.state.outcome !== "playing")
    return "Recuar fica disponível durante uma partida em andamento.";
  if (view.paused || view.tutorialCompletionHold)
    return "Retome a partida para recuar.";
  if (view.state.mode === "laboratory")
    return "Unidades do laboratório de combate seguem suas próprias ordens.";
  if (!selected.some((unit) => canFallBack(unit, 0)))
    return "Selecione suas unidades terrestres de combate.";
  if (!(headquarters(view.state, 0)?.health ?? 0))
    return "Recuar exige o seu Quartel-General.";
}

export function fallBackSelected(): void {
  const selected = selectedUnits();
  const unavailable = fallBackUnavailable(selected);
  if (unavailable) {
    view.message = unavailable;
    return;
  }
  const eligible = selected.filter((unit) => canFallBack(unit, 0));
  const orders = planFallBack(observe(view.state, 0), 0, eligible);
  if (!orders.length) {
    view.message = "Nenhum destino de recuo acessível.";
    return;
  }
  let ordered = 0;
  for (const order of orders)
    if (issue(order, { silent: ordered > 0 })) ordered++;
  if (!ordered) return;
  enterTargeting("fall-back");
  view.attackMode = false;
  view.patrolMode = false;
  view.message =
    ordered === eligible.length
      ? "Ordem de recuo enviada."
      : `Ordem de recuo enviada para ${ordered} de ${eligible.length} unidades.`;
}
