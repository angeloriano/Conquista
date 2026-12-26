import type { GameState, Point } from "@bac/shared";
import { canAmbush } from "@bac/simulation";
import { issue, view } from "../game/session";
import { selectedUnits } from "./selection";
import { enterTargeting, registerTargeting } from "./targeting";

let participants: number[] = [];
let planningFor: GameState | undefined;
let hover: Point | undefined;

export const targetingAmbush = () => participants.length > 0;
export const hoveredAmbush = () => hover;

export function cancelAmbushTargeting(): void {
  participants = [];
  planningFor = undefined;
  hover = undefined;
}
registerTargeting("ambush", cancelAmbushTargeting, targetingAmbush);

export function updateAmbushHover(point: Point | undefined): void {
  hover = targetingAmbush() ? point : undefined;
}

/** Selection changes cancel placement, while already armed squads keep waiting. */
export function checkAmbushSelection(): void {
  if (
    participants.length &&
    (planningFor !== view.state ||
      participants.length !== view.selected.length ||
      participants.some((id) => !view.selected.includes(id)) ||
      view.state.outcome !== "playing")
  )
    cancelAmbushTargeting();
}

export function toggleAmbush(): void {
  if (!view.started || view.paused || view.state.outcome !== "playing") return;
  if (targetingAmbush()) {
    cancelAmbushTargeting();
    view.message = "Mira de emboscada cancelada.";
    return;
  }
  const units = selectedUnits();
  if (
    !units.length ||
    units.length !== view.selected.length ||
    !units.every(canAmbush)
  ) {
    view.message = "Selecione apenas suas unidades armadas de superfície.";
    return;
  }
  enterTargeting("ambush");
  participants = units.map((unit) => unit.id);
  planningFor = view.state;
  view.message =
    "Clique em uma zona explorada para emboscada. Esc ou botão direito cancela.";
}

export function cancelSelectedAmbush(): void {
  cancelAmbushTargeting();
  const ids = selectedUnits()
    .filter((unit) => unit.ambush)
    .map((unit) => unit.id);
  if (ids.length && issue({ type: "cancel-ambush", entityIds: ids }))
    view.message = "Emboscada cancelada. Unidades retomam o combate normal.";
}

export function handleAmbushClick(
  button: number,
  dragged: boolean,
  center: Point,
): boolean {
  checkAmbushSelection();
  if (!targetingAmbush()) return false;
  if (button !== 0 || dragged) {
    cancelAmbushTargeting();
    view.message = "Mira de emboscada cancelada.";
    return true;
  }
  if (issue({ type: "set-ambush", entityIds: [...participants], center })) {
    cancelAmbushTargeting();
    view.message =
      "Emboscada ordenada. O esquadrão mantém posição e fogo até um inimigo visível entrar na zona.";
  }
  return true;
}
