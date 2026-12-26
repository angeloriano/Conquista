import type { Entity } from "@bac/shared";
import {
  DEFINITIONS,
  MAX_ACTIVE_PONTOONS_PER_PLAYER,
  PONTOON_COST,
} from "@bac/content";
import { availableCredits, playerPontoonCount } from "@bac/simulation";
import { view } from "../game/session";
import {
  cancelPontoonPlacement,
  targetingPontoon,
  togglePontoonPlacement,
} from "../input/pontoon";
import { $ } from "./dom";
import { orderSymbol } from "./order-art";

export function pontoonButton(): string {
  return `<button id="build-pontoon" class="production-button order-tile" type="button" aria-pressed="false" hidden>${orderSymbol(`<canvas id="order-portrait-pontoon"></canvas>`)}<strong id="build-pontoon-label">Ponte Flutuante</strong><span class="unit-meta"><span class="unit-cost">◆ ${PONTOON_COST}</span><span class="unit-time">Ponte</span></span></button>`;
}

export function bindPontoonButton(): void {
  $("build-pontoon").addEventListener("click", togglePontoonPlacement);
}

export function updatePontoonButton(selected: Entity[]): void {
  const button = $<HTMLButtonElement>("build-pontoon");
  const hasBuilder = selected.some(
    (e) => e.owner === 0 && DEFINITIONS[e.kind].behavior === "bridge",
  );
  if (!hasBuilder && targetingPontoon()) {
    cancelPontoonPlacement();
    view.message = "Construção de ponte flutuante cancelada.";
  }
  const targeting = targetingPontoon();
  button.hidden = !hasBuilder;
  button.setAttribute("aria-pressed", String(targeting));
  button.classList.toggle("active", targeting);
  if (!hasBuilder) return;

  const activeCount = playerPontoonCount(view.state, 0);
  const creditsOk = availableCredits(view.state, 0) >= PONTOON_COST;
  const capOk = activeCount < MAX_ACTIVE_PONTOONS_PER_PLAYER;
  const building = view.state.pontoons?.find(
    (p) => p.owner === 0 && p.status === "building",
  );
  button.disabled =
    !view.started ||
    view.paused ||
    view.state.outcome !== "playing" ||
    (!targeting && (!creditsOk || !capOk));

  const label = building
    ? `Implantando (${Math.round((building.progress / building.buildTicks) * 100)}%)`
    : `Ponte Flut. (${activeCount}/${MAX_ACTIVE_PONTOONS_PER_PLAYER})`;
  $("build-pontoon-label").textContent = label;
  button.title = view.paused
    ? "Retome a partida para construir uma ponte flutuante."
    : !capOk
      ? `Máximo de ${MAX_ACTIVE_PONTOONS_PER_PLAYER} pontes flutuantes ativas atingido.`
      : !creditsOk
        ? `Precisa de ${PONTOON_COST} créditos para construir uma ponte flutuante.`
        : `Implanta uma ponte flutuante sobre até 5 blocos de água em margens planas (◆ ${PONTOON_COST}).`;
  button.setAttribute("aria-description", button.title);
}
