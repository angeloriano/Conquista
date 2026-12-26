import {
  BASE_BLAST_CHARGE_TICKS,
  BASE_BLAST_DAMAGE,
  BASE_BLAST_RADIUS,
} from "@bac/content";
import { TICKS_PER_SECOND, TILE } from "@bac/shared";
import {
  baseBlastAvailability,
  chargingBaseBlasts,
  headquarters,
} from "@bac/simulation";
import { issue, view } from "../game/session";
import { $ } from "./dom";
import { secondsUntilBaseBlast } from "./base-blast-warning";
import { translateReasonPt } from "../i18n/pt-br";

/** A first click arms the button; a second one within this time fires… */
const CONFIRM_MS = 3000;
/**
 * …but not sooner than this, so a fast double click (or a repeated key)
 * only arms it and can never be the confirmation.
 */
export const CONFIRM_DELAY_MS = 500;

let armedFor: number | undefined;
let armedAt = 0;

const RULE = `${BASE_BLAST_DAMAGE} de dano em todas as unidades terrestres em até ${BASE_BLAST_RADIUS / TILE} blocos, incluindo as suas, após ${BASE_BLAST_CHARGE_TICKS / TICKS_PER_SECOND} segundos. O Quartel-General perde um quarto da vida.`;

const BASE_BLAST_ART = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="22" fill="none" stroke="#ff6a45" stroke-width="2" stroke-dasharray="5 3" opacity="0.75"/><circle cx="32" cy="32" r="14" fill="none" stroke="#ff9d52" stroke-width="2.2" opacity="0.9"/><path d="M32 7l4 13 12-7-7 12 13 4-13 4 7 12-12-7-4 13-4-13-12 7 7-12-13-4 13-4-7-12 12 7z" fill="#ff5e3a" stroke="#ffd28a" stroke-width="1.3" stroke-linejoin="round"/><circle cx="32" cy="32" r="6" fill="#fff2b8"/></svg>`;

export function baseBlastButton(): string {
  return `<button id="base-blast" class="production-button base-blast" type="button" hidden><span class="unit-symbol" aria-hidden="true">${BASE_BLAST_ART}</span><strong id="base-blast-label">Explosão da Base</strong><span class="unit-meta"><span class="unit-cost">1×</span><span class="unit-time">${BASE_BLAST_CHARGE_TICKS / TICKS_PER_SECOND} s</span></span></button>`;
}

/** The emergency blast needs two clicks, so it is never started by accident. */
export function bindBaseBlastButton(): void {
  $("base-blast").addEventListener("click", () => {
    const hq = headquarters(view.state, 0);
    if (!hq) return;
    const id = hq.id;
    const now = performance.now(),
      since = now - armedAt;
    if (armedFor === id && since < CONFIRM_MS) {
      // Too soon after arming: the same double click, not a confirmation.
      if (since < CONFIRM_DELAY_MS) return;
      armedFor = undefined;
      issue({ type: "base-blast", headquartersId: id });
    } else {
      armedFor = id;
      armedAt = now;
    }
  });
}

/** Shows the button whenever the player's headquarters is alive. */
export function updateBaseBlastButton(): void {
  const button = $<HTMLButtonElement>("base-blast"),
    hq = headquarters(view.state, 0);
  button.hidden = !hq;
  if (!hq) {
    armedFor = undefined;
    return;
  }
  const ready = baseBlastAvailability(view.state, 0, hq.id),
    charging = chargingBaseBlasts(view.state).find(
      (blast) => blast.headquartersId === hq.id,
    ),
    armed = armedFor === hq.id && performance.now() - armedAt < CONFIRM_MS;
  if (!armed) armedFor = undefined;
  button.disabled =
    !view.started ||
    view.paused ||
    view.state.outcome !== "playing" ||
    !ready.ok;
  button.classList.toggle("armed", armed);
  $("base-blast-label").textContent = charging
    ? `Explosão em ${secondsUntilBaseBlast(view.state, charging.startTick)} s`
    : armed
      ? "Confirmar Explosão"
      : "Explosão da Base";
  button.title = !ready.ok
    ? translateReasonPt(ready.reason)
    : armed
      ? `Clique novamente para iniciar: ${RULE}`
      : `Uma vez por partida: ${RULE}`;
  button.setAttribute("aria-description", button.title);
}
