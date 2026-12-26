import {
  isStrategicObjectivesSetting,
  type BattlefieldId,
  type GameMode,
  type StrategicObjectivesSetting,
} from "@bac/shared";
import type { BattleScene } from "../game/BattleScene";
import { $ } from "./dom";

/** Whether a battlefield + game mode combination supports Strategic Objectives. */
export function objectivesSupportedFor(
  battlefield: BattlefieldId,
  mode: GameMode,
): boolean {
  if (mode === "survival" || mode === "laboratory") return false;
  return (
    battlefield === "verdant-divide" ||
    battlefield === "tidal-reach" ||
    battlefield === "random"
  );
}

/** Concise helper caption explaining the resolved Strategic Objectives behavior. */
export function objectivesHintText(
  battlefield: BattlefieldId,
  mode: GameMode,
  setting: StrategicObjectivesSetting,
): string {
  if (mode === "survival")
    return "Desativado em Sobrevivência (modo de defesa por ondas).";
  if (battlefield === "copper-spring" || battlefield === "alpine-spring")
    return "Não suportado em mapas compactos 40×28 — usando regras clássicas.";
  if (setting === "disabled")
    return "Objetivos desativados — construção clássica ao redor do QG e âncoras.";
  if (battlefield === "tidal-reach")
    return "1 objetivo de praia na ilha central ativo.";
  if (battlefield === "random")
    return "Até 3 objetivos determinísticos (volta às regras clássicas se o terreno não comportar).";
  return "3 objetivos estratégicos ativos em Vale Verdejante (A–C).";
}

export const OBJECTIVES_CHOICE_MARKUP = `<div id="objectives-section" class="setup-section">
              <div class="setup-label-row">
                <span id="objectives-group-label" class="setup-label">Objetivos estratégicos</span>
                <div class="setting-choices" role="group" aria-labelledby="objectives-group-label">
                  <button id="objectives-recommended" type="button" class="difficulty-choice" data-objectives-setting="recommended" aria-pressed="true" title="Usar o padrão do mapa e modo.">Recomendado</button>
                  <button id="objectives-enabled" type="button" class="difficulty-choice" data-objectives-setting="enabled" aria-pressed="false" title="Ativar objetivos estratégicos quando suportado pelo mapa.">Ativado</button>
                  <button id="objectives-disabled" type="button" class="difficulty-choice" data-objectives-setting="disabled" aria-pressed="false" title="Jogar sem objetivos estratégicos usando âncoras clássicas.">Desativado</button>
                </div>
              </div>
              <p id="objectives-hint" class="setup-hint"></p>
            </div>`;

export function renderObjectivesChoice(
  battle: BattleScene,
  battlefield: BattlefieldId,
  mode: GameMode,
): void {
  const supported = objectivesSupportedFor(battlefield, mode);
  const current = battle.objectivesSetting;
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    "button[data-objectives-setting]",
  )) {
    const value = button.dataset.objectivesSetting;
    const isEnabledBtn = value === "enabled";
    button.disabled = isEnabledBtn && !supported;
    button.setAttribute("aria-pressed", String(value === current));
  }
  const hint = $("objectives-hint");
  hint.textContent = objectivesHintText(battlefield, mode, current);
}

export function bindObjectivesChoice(
  battle: BattleScene,
  onChange: () => void,
): void {
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    "button[data-objectives-setting]",
  )) {
    button.addEventListener("click", () => {
      const choice = button.dataset.objectivesSetting;
      if (isStrategicObjectivesSetting(choice)) {
        battle.setObjectivesSetting(choice);
        onChange();
      }
    });
  }
}
