import { RALLY_CATEGORIES } from "@bac/content";
import type { Entity, RallyCategory } from "@bac/shared";
import {
  clearCategoryRally,
  targetingCategoryRally,
  toggleCategoryRally,
} from "../input/category-rally";
import { view } from "../game/session";
import { flagCloth, rallyFlagStyle } from "../rendering/rally-flags";
import { $ } from "./dom";

/**
 * A category's flag as tile artwork, drawn from the same colour and shape as
 * its battlefield flag; `clear` adds a red reset mark across it.
 */
export function rallyFlagArt(category: RallyCategory, clear = false): string {
  const { color, shape } = rallyFlagStyle(category);
  const fill = `#${color.toString(16).padStart(6, "0")}`;
  const cloth = flagCloth(shape, 26)
    .map(([x, y]) => `${22 + x},${14 + y}`)
    .join(" ");
  const reset = clear
    ? `<circle cx="44" cy="44" r="11" fill="#2a1512" stroke="#f2735e" stroke-width="2"/><path d="M39 39l10 10M49 39l-10 10" stroke="#f2735e" stroke-width="2.6" stroke-linecap="round"/>`
    : "";
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="22" cy="52" rx="10" ry="3.5" fill="#18251b" opacity="0.55"/><path d="M22 52V12" stroke="#e3f6cf" stroke-width="2.4" stroke-linecap="round"/><polygon points="${cloth}" fill="${fill}" stroke="#18251b" stroke-width="1.2" stroke-linejoin="round"${clear ? ' opacity="0.55"' : ""}/>${reset}</svg>`;
}

/**
 * The headquarters' per-category rally buttons (#544): one to aim each
 * category's point and one to clear it, each with its flag as artwork.
 */
const RALLY_LABELS_PT: Record<RallyCategory, string> = {
  infantry: "Infantaria",
  vehicles: "Veículos",
};

export function categoryRallyButtons(): string {
  return RALLY_CATEGORIES.map(
    (category) =>
      `<button id="rally-${category}" class="production-button" type="button" aria-pressed="false" hidden><span class="unit-symbol" aria-hidden="true">${rallyFlagArt(category)}</span><strong>Ponto: ${RALLY_LABELS_PT[category]}</strong><span class="unit-meta"><span id="rally-${category}-state" class="unit-time"></span></span></button>` +
      `<button id="clear-rally-${category}" class="production-button" type="button" hidden><span class="unit-symbol" aria-hidden="true">${rallyFlagArt(category, true)}</span><strong>Limpar ${RALLY_LABELS_PT[category].toLowerCase()}</strong><span class="unit-meta"><span class="unit-time">Padrão</span></span></button>`,
  ).join("");
}

export function bindCategoryRallyButtons(): void {
  for (const category of RALLY_CATEGORIES) {
    $(`rally-${category}`).addEventListener("click", () =>
      toggleCategoryRally(category),
    );
    $(`clear-rally-${category}`).addEventListener("click", () =>
      clearCategoryRally(category),
    );
  }
}

const DESCRIPTIONS: Record<RallyCategory, string> = {
  infantry: "Sentinelas e demais soldados a pé",
  vehicles: "Tanques, Artilharias e Caminhões Antiaéreos",
};

export function updateCategoryRallyButtons(selected: readonly Entity[]): void {
  const hq = selected[0];
  const shown =
    selected.length === 1 && hq?.kind === "headquarters" && hq.owner === 0;
  const aiming = targetingCategoryRally();
  const playing =
    view.started && !view.paused && view.state.outcome === "playing";
  for (const category of RALLY_CATEGORIES) {
    const button = $<HTMLButtonElement>(`rally-${category}`);
    const clear = $<HTMLButtonElement>(`clear-rally-${category}`);
    button.hidden = clear.hidden = !shown;
    if (!shown) continue;
    const set = !!hq.rallyOverrides?.[category];
    const active = aiming === category;
    button.setAttribute("aria-pressed", String(active));
    button.classList.toggle("active", active);
    button.disabled = !playing && !active;
    const state = set ? "Próprio" : "Padrão";
    const label = $(`rally-${category}-state`);
    if (label.textContent !== state) label.textContent = state;
    button.title = `${DESCRIPTIONS[category]} reúnem-se aqui. ${
      set
        ? "Clique para mover o ponto."
        : "Usam o ponto padrão até você definir outro."
    }`;
    clear.disabled = !set || !playing;
    clear.title = set
      ? `${DESCRIPTIONS[category]} voltam ao ponto padrão.`
      : "Nenhum ponto definido.";
  }
}
