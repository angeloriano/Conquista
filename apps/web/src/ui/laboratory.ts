import {
  DEFINITIONS,
  LABORATORY_KINDS,
  LABORATORY_SQUAD_LIMIT,
} from "@bac/content";
import type { UnitKind } from "@bac/shared";
import type { BattleScene } from "../game/BattleScene";
import { $, escapeHtml } from "./dom";
import { entityNamePt } from "../i18n/pt-br";
import { LaboratoryDraft } from "./laboratory-draft";
import { openPausingDialog } from "./settings-dialog";

/**
 * The combat laboratory's squad picker (#629): two squads of up to
 * LABORATORY_SQUAD_LIMIT units, then a fight both squads play themselves.
 */

const SIDES = [
  { owner: 0, name: "Azul", css: "blue" },
  { owner: 1, name: "Vermelho", css: "red" },
] as const;

const unitName = (kind: UnitKind) => entityNamePt(kind);

function sideMarkup({ owner, name, css }: (typeof SIDES)[number]): string {
  const palette = LABORATORY_KINDS.map(
    (kind) =>
      `<button type="button" class="small-button laboratory-add" data-owner="${owner}" data-add="${kind}" aria-label="Adicionar ${escapeHtml(unitName(kind))} ao esquadrão ${name.toLowerCase()}">+ ${escapeHtml(unitName(kind))} <span class="laboratory-cost">${DEFINITIONS[kind].cost}</span></button>`,
  ).join("");
  return `<section class="laboratory-side laboratory-side-${css}" aria-labelledby="laboratory-side-${owner}">
    <h3 id="laboratory-side-${owner}">Esquadrão ${name}</h3>
    <p id="laboratory-total-${owner}" class="laboratory-total" aria-live="polite"></p>
    <ul id="laboratory-squad-${owner}" class="laboratory-squad" aria-label="Unidades do esquadrão ${name}"></ul>
    <div class="laboratory-palette" role="group" aria-label="Adicionar unidades ao esquadrão ${name.toLowerCase()}">${palette}</div>
  </section>`;
}

/** The dialog markup, mounted once with the other dialogs. */
export function laboratoryDialog(): string {
  return `<dialog id="laboratory-dialog" class="laboratory-dialog" aria-labelledby="laboratory-title"><form method="dialog"><div class="section-heading"><h2 id="laboratory-title">Laboratório de combate</h2><button class="icon-button" aria-label="Fechar laboratório de combate">×</button></div><p class="laboratory-intro">Monte dois esquadrões e assista ao combate sob as regras normais do jogo. Os mesmos esquadrões sempre lutam da mesma forma — troque uma unidade e compare.</p><div class="laboratory-sides">${SIDES.map(sideMarkup).join("")}</div><p class="laboratory-note">Uma arena aberta, ambos os esquadrões atacando: uma única luta não define o balanceamento geral. Esquadrões idênticos atualmente favorecem o vermelho (#343).</p><div class="laboratory-actions"><button id="laboratory-fight" type="button" class="primary-button">Lutar <span>↗</span></button></div></form></dialog>`;
}

function render(draft: LaboratoryDraft): void {
  for (const { owner, name } of SIDES) {
    const squad = draft.squads[owner];
    $(`laboratory-total-${owner}`).textContent =
      `${squad.length}/${LABORATORY_SQUAD_LIMIT} unidades · ${draft.cost(owner).toLocaleString("pt-BR")} créditos`;
    const canRemove = draft.canRemove(owner);
    $(`laboratory-squad-${owner}`).innerHTML = squad
      .map((kind, index) => {
        const label = `${unitName(kind)} ${index + 1}`;
        return `<li><span>${escapeHtml(unitName(kind))}</span><button type="button" class="icon-button laboratory-remove" data-owner="${owner}" data-remove="${index}" aria-label="Remover ${escapeHtml(label)} do esquadrão ${name.toLowerCase()}"${canRemove ? "" : " disabled"}>×</button></li>`;
      })
      .join("");
    for (const button of document.querySelectorAll<HTMLButtonElement>(
      `#laboratory-dialog button[data-add][data-owner="${owner}"]`,
    ))
      button.disabled = !draft.canAdd(owner);
  }
}

/** Opens the picker from the main menu and starts the chosen fight. */
export function bindLaboratory(battle: BattleScene): void {
  const draft = new LaboratoryDraft();
  const dialog = $<HTMLDialogElement>("laboratory-dialog");
  $("start-laboratory").addEventListener("click", () => {
    render(draft);
    openPausingDialog("laboratory-dialog");
  });
  dialog.addEventListener("click", (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>(
      "button[data-owner]",
    );
    if (!button) return;
    const owner = Number(button.dataset.owner) as 0 | 1;
    if (button.dataset.add) draft.add(owner, button.dataset.add as UnitKind);
    else if (button.dataset.remove)
      draft.remove(owner, Number(button.dataset.remove));
    render(draft);
  });
  // Keep the battlefield's keyboard shortcuts out of the picker.
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") event.stopPropagation();
  });
  $("laboratory-fight").addEventListener("click", () => {
    dialog.close();
    $("start-screen").hidden = true;
    battle.startLaboratory(draft.setup());
  });
}
