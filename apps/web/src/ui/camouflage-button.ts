import type { Entity } from "@bac/shared";
import { CAMOUFLAGE_STOCK_LIMIT, CAMOUFLAGE_TICKS } from "@bac/content";
import { TICKS_PER_SECOND } from "@bac/shared";
import { isSentinel, validateCommand } from "@bac/simulation";
import { CAMOUFLAGE_SHORTCUT } from "../input/action-shortcuts";
import { issue, view } from "../game/session";
import { $ } from "./dom";
import { keyShortcuts } from "./key-hint";
import { CAMOUFLAGE_ART, orderHotkey, orderSymbol } from "./order-art";
import { translateReasonPt } from "../i18n/pt-br";

/** A small leaf, kept beside the stock count in the tile footer (#321). */
const LEAF = `<svg class="camouflage-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14C2 7 6 2 14 2c0 8-5 12-12 12Z" fill="currentColor"/><path d="M3 13 11 5" stroke="#1d2b22" stroke-width="1.4" fill="none"/></svg>`;

export function camouflageButton(): string {
  return `<button id="camouflage" class="production-button order-tile" type="button"${keyShortcuts(CAMOUFLAGE_SHORTCUT)} hidden disabled>${orderHotkey(CAMOUFLAGE_SHORTCUT)}${orderSymbol(CAMOUFLAGE_ART)}<strong>Camuflagem</strong><span class="unit-meta"><span id="camouflage-stock" class="unit-cost">${LEAF}<span id="camouflage-count">×0</span></span><span class="unit-time">Ocultar</span></span></button>`;
}

/** The player's selected Sentinels, the units camouflage applies to. */
function selectedSentinels(): number[] {
  return view.state.entities
    .filter(
      (e) => view.selected.includes(e.id) && e.owner === 0 && isSentinel(e),
    )
    .map((e) => e.id);
}

/**
 * Why camouflage can't be used now, or "" when it can. The same rule for the
 * button and the V key: the match must be running, and the command valid.
 */
export function camouflageBlocked(): string {
  if (!view.started || view.state.outcome !== "playing") return "";
  if (view.paused) return "Retome a partida para usar camuflagem.";
  const result = validateCommand(view.state, {
    type: "camouflage",
    playerId: 0,
    tick: view.state.tick,
    entityIds: selectedSentinels(),
  });
  return result.ok ? "" : translateReasonPt(result.reason);
}

/** Hides up to three selected Sentinels: the button and the V key call this. */
export function useCamouflage(): void {
  if (!view.started || view.state.outcome !== "playing") return;
  const blocked = camouflageBlocked();
  if (blocked) {
    view.message = blocked;
    return;
  }
  if (issue({ type: "camouflage", entityIds: selectedSentinels() }))
    view.message = `Camuflagem ativa por ${CAMOUFLAGE_TICKS / TICKS_PER_SECOND} segundos.`;
}

export function bindCamouflageButton(): void {
  $("camouflage").addEventListener("click", useCamouflage);
}

export function updateCamouflageButton(selected: readonly Entity[]): void {
  const button = $<HTMLButtonElement>("camouflage");
  button.hidden = !selected.some((e) => e.owner === 0 && isSentinel(e));
  const stock = view.state.players[0].camouflage;
  const count = $("camouflage-count");
  const text = `×${stock}`;
  if (count.textContent !== text) count.textContent = text;
  if (button.hidden) return;
  const blocked = camouflageBlocked();
  button.disabled = !view.started || !!blocked;
  button.title =
    blocked ||
    `Oculta até três Sentinelas selecionados do inimigo por ${CAMOUFLAGE_TICKS / TICKS_PER_SECOND} segundos. Ganhe camuflagem ficando parado ao lado de uma floresta (${stock} de ${CAMOUFLAGE_STOCK_LIMIT}).`;
  button.setAttribute("aria-description", button.title);
}
