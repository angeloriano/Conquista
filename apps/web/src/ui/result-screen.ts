import { openingNamePt } from "../i18n/pt-br";
import type { GameState } from "@bac/shared";
import { survivalResult } from "./survival";
import { laboratoryResultText } from "./laboratory-result";
import { view } from "../game/session";
import { $ } from "./dom";
import { matchSummary, SUMMARY_ROWS } from "./match-summary";
import { matchTip } from "./match-tip";
import {
  announceResult,
  resultAnnouncementRegion,
} from "./result-announcement";
import { personalBestsBlock, showPersonalBests } from "./personal-bests";

/**
 * The end-of-match card: outcome styling, match time, a You vs Red comparison,
 * one coaching tip when a rule applies, and the personal bests remembered in
 * this browser, followed by the live region that announces each result once.
 */
export function resultScreen(): string {
  const rows = SUMMARY_ROWS.map(
    ({ key, label }) =>
      `<tr><th scope="row">${label}</th><td id="result-you-${key}">0</td><td id="result-red-${key}">0</td></tr>`,
  ).join("");
  return `<div id="result-screen" class="screen-overlay result-overlay" hidden><section class="start-card result-card"><span id="result-eyebrow" class="eyebrow">ESCARAMUÇA CONCLUÍDA</span><span id="result-kicker" class="eyebrow result-kicker">MISSÃO CUMPRIDA</span><h2 id="result-title" class="result-title">Vitória.</h2><p id="result-description"></p><p class="result-time">Tempo de partida <strong id="result-time">00:00</strong></p><div class="result-highlights" aria-label="Destaques da partida"><div class="result-highlight"><strong id="result-highlight-gathered">0</strong><span>Créditos coletados</span></div><div class="result-highlight"><strong id="result-highlight-produced">0</strong><span>Unidades produzidas</span></div><div class="result-highlight"><strong id="result-highlight-lost">0</strong><span>Perdas</span></div></div><details id="result-details" class="result-details"><summary>Detalhes da partida</summary><table class="result-summary"><caption>Resumo da partida</caption><thead><tr><td></td><th scope="col">Você (Azul)</th><th scope="col">Vermelho</th></tr></thead><tbody>${rows}</tbody></table><p id="result-tip" class="result-tip" hidden></p>${personalBestsBlock()}</details><div class="result-actions"><button id="restart" class="primary-button">Jogar novamente <span>↗</span></button><button id="inspect-battlefield" class="secondary-button result-menu" type="button">Inspecionar mapa</button><button id="result-menu" class="secondary-button result-menu">Menu principal</button></div></section></div>${resultAnnouncementRegion()}`;
}

export function bindResultInspection(): void {
  const result = $("result-screen");
  const inspect = $("inspect-battlefield");
  const returnButton = $("return-to-results");
  const commands = document.querySelector<HTMLElement>(".sidebar")!;
  const leaveInspection = () => {
    view.inspectingResult = false;
    showResult(view.state);
    inspect.focus();
  };
  inspect.addEventListener("click", () => {
    if (view.state.outcome === "playing") return;
    view.inspectingResult = true;
    result.hidden = true;
    commands.inert = true;
    returnButton.hidden = false;
    returnButton.focus();
  });
  returnButton.addEventListener("click", leaveInspection);
  document.addEventListener("keydown", (event) => {
    if (
      event.key !== "Escape" ||
      !view.inspectingResult ||
      document.querySelector("dialog[open]")
    )
      return;
    event.preventDefault();
    leaveInspection();
  });
}

/** Shows the card for a finished match; every value is rewritten on each call. */
export function showResult(state: GameState): void {
  if (view.inspectingResult) return;
  $("return-to-results").hidden = true;
  document.querySelector<HTMLElement>(".sidebar")!.inert = false;
  const resultScreenEl = $("result-screen");
  resultScreenEl.hidden = false;
  resultScreenEl.dataset.outcome =
    state.outcome === "blue"
      ? "victory"
      : state.outcome === "draw"
        ? "draw"
        : "defeat";
  $("result-kicker").textContent =
    state.outcome === "blue"
      ? "MISSÃO CUMPRIDA"
      : state.outcome === "draw"
        ? "DESTRUIÇÃO MÚTUA"
        : "COMANDO PERDIDO";
  $("result-title").textContent =
    state.outcome === "blue"
      ? "Vitória."
      : state.outcome === "draw"
        ? "Destruição mútua."
        : "Comando perdido.";
  $("result-description").textContent =
    state.outcome === "blue"
      ? "Quartel-General vermelho destruído. O campo é seu."
      : state.outcome === "draw"
        ? "Os dois Quartéis-Generais foram destruídos."
        : "Seu Quartel-General foi destruído. Reagrupe e tente outra abordagem.";
  const survival = survivalResult(state);
  if (survival) $("result-description").textContent = survival;
  const laboratory = laboratoryResultText(state);
  if (laboratory) {
    $("result-kicker").textContent = laboratory.kicker;
    $("result-title").textContent = laboratory.title;
    $("result-description").textContent = laboratory.description;
  }
  // Play again starts the identical laboratory fight, so it is a rerun (#629).
  $("restart").innerHTML =
    `${laboratory ? "Repetir combate" : "Jogar novamente"} <span>↗</span>`;
  // One heading per mode; a tutorial-origin match is practice (#297).
  $("result-eyebrow").textContent = survival
    ? "SOBREVIVÊNCIA CONCLUÍDA"
    : laboratory
      ? "LABORATÓRIO DE COMBATE"
      : view.practice
        ? "TREINO CONCLUÍDO"
        : state.mode === "naval"
          ? "GUERRA NAVAL CONCLUÍDA"
          : "ESCARAMUÇA CONCLUÍDA";
  // Personal bests compare skirmishes only; survival is not recorded (#140),
  // and neither is a laboratory fight (#629).
  $("result-bests").hidden =
    !!survival || !!laboratory || state.mode === "naval";
  const summary = matchSummary(state);
  $("result-time").textContent = summary.time;
  for (const row of summary.rows) {
    $(`result-you-${row.key}`).textContent = row.you.toLocaleString();
    $(`result-red-${row.key}`).textContent = row.red.toLocaleString();
    $(`result-highlight-${row.key}`).textContent = row.you.toLocaleString();
  }
  $("result-bests-title").textContent =
    state.opening && state.opening !== "standard"
      ? `Recordes pessoais · ${openingNamePt(state.opening)}`
      : "Recordes pessoais";
  const tip = matchTip(state);
  const tipElement = $("result-tip");
  tipElement.textContent = tip?.text ?? "";
  tipElement.hidden = !tip;
  showPersonalBests(state);
  announceResult(state);
}
