import { OPENING_KINDS, isOpeningKind, type OpeningKind } from "@bac/shared";
import { OPENINGS, OPENING_BUDGET, openingCredits } from "@bac/content";
import {
  OPENING_TEXT_PT,
  entityNamePt,
  entityPluralPt,
  openingNamePt,
} from "../i18n/pt-br";
import { $ } from "./dom";

function openingRoster(kind: OpeningKind): string {
  const { units } = OPENINGS[kind];
  return [...new Set(units)]
    .map((unit) => {
      const count = units.filter((entry) => entry === unit).length;
      return `${count} ${count === 1 ? entityNamePt(unit) : entityPluralPt(unit)}`;
    })
    .join(" · ");
}

function creditsRemaining(kind: OpeningKind): string {
  return `${openingCredits(kind)} créditos restantes`;
}

/** Native radios keep the choice usable with Tab, arrows and screen readers. */
export function skirmishOpenings(): string {
  const cards = OPENING_KINDS.map(
    (kind) => `<label class="opening-card">
      <input type="radio" name="skirmish-opening" value="${kind}"${kind === "standard" ? " checked" : ""}>
      <span class="opening-card-copy">
        <strong>${openingNamePt(kind)}</strong>
        <span>${OPENING_TEXT_PT[kind].tradeoff}</span>
        <span class="opening-check" aria-hidden="true">✓</span>
      </span>
    </label>`,
  ).join("");
  return `<fieldset id="skirmish-openings" class="skirmish-openings">
    <legend>Abertura de escaramuça <span>◆ ${OPENING_BUDGET} por exército</span></legend>
    <div class="opening-cards">${cards}</div>
    <div class="opening-summary" aria-live="polite" aria-atomic="true">
      <strong id="opening-summary-name">${openingNamePt("standard")}</strong>
      <span id="opening-summary-roster">${openingRoster("standard")}</span>
      <b id="opening-summary-credits">${creditsRemaining("standard")}</b>
    </div>
    <p>Os dois exércitos usam esta abertura.</p>
  </fieldset>`;
}

export function bindSkirmishOpenings(): void {
  const fieldset = $("skirmish-openings");
  const name = $("opening-summary-name");
  const roster = $("opening-summary-roster");
  const credits = $("opening-summary-credits");
  let displayed = chosenOpening();
  const showDetails = (kind: OpeningKind) => {
    if (displayed === kind) return;
    displayed = kind;
    name.textContent = openingNamePt(kind);
    roster.textContent = openingRoster(kind);
    credits.textContent = creditsRemaining(kind);
  };
  const showSelected = () => showDetails(chosenOpening());

  for (const card of fieldset.querySelectorAll<HTMLLabelElement>(
    ".opening-card",
  )) {
    const kind = card.control?.getAttribute("value");
    if (!isOpeningKind(kind)) continue;
    card.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "touch") showDetails(kind);
    });
    card.addEventListener("pointerleave", showSelected);
  }

  // Keyboard navigation takes precedence over a stationary mouse preview.
  $("start-screen").addEventListener("focusin", showSelected);
  fieldset.addEventListener("keydown", (event) => {
    showSelected();
    event.stopPropagation();
  });
  fieldset.addEventListener("change", showSelected);
}

export function chosenOpening(): OpeningKind {
  const value = document.querySelector<HTMLInputElement>(
    'input[name="skirmish-opening"]:checked',
  )?.value;
  return isOpeningKind(value) ? value : "standard";
}
