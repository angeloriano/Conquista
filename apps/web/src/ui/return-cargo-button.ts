import type { Entity } from "@bac/shared";
import { isHarvester } from "@bac/content";
import { carriedCreditValue, validateCommand } from "@bac/simulation";
import { issue, view } from "../game/session";
import { $ } from "./dom";
import { orderSymbol, RETURN_CARGO_ART } from "./order-art";
import { translateReasonPt } from "../i18n/pt-br";

export function returnCargoButton(): string {
  return `<button id="return-cargo" class="production-button order-tile" type="button" hidden disabled>${orderSymbol(RETURN_CARGO_ART)}<strong>Entregar carga</strong><span class="unit-meta"><span id="return-cargo-detail" class="unit-time"></span></span></button>`;
}

export function bindReturnCargoButton(): void {
  $("return-cargo").addEventListener("click", () => {
    const [harvesterId] = view.selected;
    if (view.selected.length === 1 && harvesterId !== undefined)
      issue({ type: "return-cargo", harvesterId });
  });
}

export function updateReturnCargoButton(selected: readonly Entity[]): void {
  const button = $<HTMLButtonElement>("return-cargo");
  const [unit] = selected;
  button.hidden =
    selected.length !== 1 ||
    !unit ||
    !isHarvester(unit.kind) ||
    unit.owner !== 0;
  if (button.hidden || !unit) return;
  const result = validateCommand(view.state, {
    type: "return-cargo",
    playerId: 0,
    tick: view.state.tick,
    harvesterId: unit.id,
  });
  const reason = view.paused
    ? "Partida pausada"
    : result.ok
      ? ""
      : translateReasonPt(result.reason);
  const value = carriedCreditValue(unit);
  const cargoText =
    value > unit.cargo
      ? `${unit.cargo} cristais (${value} cr)`
      : `${unit.cargo} cristais`;
  const detail = reason || cargoText;
  button.disabled = !view.started || !!reason;
  button.title = reason || "Entregar a carga atual e voltar a colher.";
  const label = $("return-cargo-detail");
  if (label.textContent !== detail) label.textContent = detail;
}
