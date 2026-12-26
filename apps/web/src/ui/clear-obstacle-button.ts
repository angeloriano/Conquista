import type { Entity } from "@bac/shared";
import { DEFINITIONS } from "@bac/content";
import { view } from "../game/session";
import {
  cancelClearObstacle,
  targetingClearObstacle,
  toggleClearObstacle,
} from "../input/clearing";
import { $ } from "./dom";
import { keyShortcuts } from "./key-hint";
import { CLEAR_OBSTACLE_ART, orderHotkey, orderSymbol } from "./order-art";

export function clearObstacleButton(): string {
  return `<button id="clear-obstacle" class="production-button order-tile" type="button" aria-pressed="false"${keyShortcuts("C")} hidden>${orderHotkey("C")}${orderSymbol(CLEAR_OBSTACLE_ART)}<strong>Limpar obstáculo</strong><span class="unit-meta"><span class="unit-time">Abrir rota</span></span></button>`;
}

export function bindClearObstacleButton(): void {
  $("clear-obstacle").addEventListener("click", toggleClearObstacle);
}

export function updateClearObstacleButton(selected: Entity[]): void {
  const button = $<HTMLButtonElement>("clear-obstacle");
  const hasBulldozer = selected.some(
    (e) => e.owner === 0 && DEFINITIONS[e.kind].behavior === "clear",
  );
  if (!hasBulldozer && targetingClearObstacle()) {
    cancelClearObstacle();
    view.message = "Limpeza de obstáculo cancelada.";
  }
  const targeting = targetingClearObstacle();
  button.hidden = !hasBulldozer;
  button.setAttribute("aria-pressed", String(targeting));
  button.classList.toggle("active", targeting);
  if (!hasBulldozer) return;
  button.disabled =
    !view.started || view.paused || view.state.outcome !== "playing";
  button.title = view.paused
    ? "Retome a partida para limpar um obstáculo."
    : "Escolha uma rocha ou trincheira inimiga para remover (ou clique direito nela diretamente).";
  button.setAttribute("aria-description", button.title);
}
