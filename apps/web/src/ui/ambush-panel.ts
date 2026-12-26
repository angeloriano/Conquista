import type { Entity } from "@bac/shared";
import { canAmbush } from "@bac/simulation";
import { view } from "../game/session";
import {
  cancelAmbushTargeting,
  cancelSelectedAmbush,
  checkAmbushSelection,
  targetingAmbush,
  toggleAmbush,
} from "../input/ambush";
import { $ } from "./dom";
import { AMBUSH_ART, CANCEL_AMBUSH_ART, orderSymbol } from "./order-art";

export function ambushButtons(): string {
  return `<button id="set-ambush" class="production-button order-tile" type="button" aria-pressed="false" hidden>${orderSymbol(AMBUSH_ART)}<strong>Armar emboscada</strong><span class="unit-meta"><span class="unit-time">Armadilha</span></span></button><button id="cancel-ambush" class="production-button order-tile" type="button" hidden>${orderSymbol(CANCEL_AMBUSH_ART)}<strong>Cancelar emboscada</strong><span class="unit-meta"><span class="unit-time">Recuar</span></span></button>`;
}

export function bindAmbushButtons(): void {
  $("set-ambush").addEventListener("click", toggleAmbush);
  $("cancel-ambush").addEventListener("click", cancelSelectedAmbush);
}

export function updateAmbushPanel(selected: Entity[]): void {
  checkAmbushSelection();
  const eligible = selected.filter(
    (entity) => entity.owner === 0 && canAmbush(entity),
  );
  const armed = eligible.filter((entity) => entity.ambush).length;
  const active =
    view.started && !view.paused && view.state.outcome === "playing";
  const set = $<HTMLButtonElement>("set-ambush");
  set.hidden = eligible.length === 0;
  set.disabled = !active || eligible.length !== selected.length;
  if (
    eligible.length !== selected.length ||
    !view.started ||
    view.state.outcome !== "playing"
  )
    cancelAmbushTargeting();
  set.setAttribute("aria-pressed", String(targetingAmbush()));
  set.classList.toggle("active", targetingAmbush());
  set.title =
    "Mantém posição e segura fogo até um inimigo visível entrar na zona de 2 blocos. Cada arma mantém seu alcance e recarga normais.";
  const cancel = $<HTMLButtonElement>("cancel-ambush");
  cancel.hidden = armed === 0;
  cancel.disabled = !active;
  const status = $("ambush-status");
  const released = view.state.events.some(
    (event) => event.type === "ambush-triggered" && event.owner === 0,
  );
  status.hidden =
    eligible.length === 0 || (!armed && !targetingAmbush() && !released);
  status.dataset.state = targetingAmbush()
    ? "targeting"
    : armed
      ? "armed"
      : "triggered";
  status.textContent = targetingAmbush()
    ? "Marque uma zona de 2 blocos · Esc / clique direito cancela"
    : armed
      ? `${armed} / ${eligible.length} armadas · mantendo posição e fogo`
      : "Emboscada disparada · esquadrão liberado";
}
