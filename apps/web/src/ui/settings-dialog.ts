import { enableAudio, setCategoryVolume, setVolume } from "../audio";
import { view } from "../game/session";
import { activatedByPointer } from "../input/focused-control";
import {
  HUD_INTERFACE_DEFAULTS,
  PAN_SPEEDS,
  TERRITORY_DISPLAYS,
  onSettingsChange,
  settings,
  updateSettings,
  type PanSpeed,
  type Settings,
  type TerritoryDisplay,
  type VolumeSetting,
} from "../settings";
import { voiceAnnouncer } from "../voice/voice-announcer";
import { $ } from "./dom";
import { bindGameSpeed, gameSpeedSetting } from "./game-speed";

const PAN_LABELS: Record<PanSpeed, string> = {
  slow: "Lenta",
  normal: "Normal",
  fast: "Rápida",
};

const TERRITORY_LABELS: Record<TerritoryDisplay, string> = {
  standard: "Padrão",
  minimal: "Mínimo",
  hidden: "Oculto",
};

/** One slider per volume setting; the master volume scales the other three. */
const VOLUME_SLIDERS: readonly {
  setting: VolumeSetting;
  id: string;
  label: string;
  apply: (percent: number) => void;
}[] = [
  {
    setting: "volume",
    id: "setting-volume",
    label: "Volume geral",
    apply: setVolume,
  },
  {
    setting: "musicVolume",
    id: "setting-music-volume",
    label: "Música",
    apply: (percent) => setCategoryVolume("music", percent),
  },
  {
    setting: "combatVolume",
    id: "setting-combat-volume",
    label: "Sons de combate",
    apply: (percent) => setCategoryVolume("combat", percent),
  },
  {
    setting: "interfaceVolume",
    id: "setting-interface-volume",
    label: "Sons da interface",
    apply: (percent) => setCategoryVolume("interface", percent),
  },
];

export function settingsDialog(): string {
  const panOptions = PAN_SPEEDS.map(
    (speed) =>
      `<label class="setting-choice"><input type="radio" name="pan-speed" value="${speed}"/><span>${PAN_LABELS[speed]}</span></label>`,
  ).join("");
  const territoryOptions = TERRITORY_DISPLAYS.map(
    (mode) =>
      `<label class="setting-choice"><input type="radio" name="territory-display" value="${mode}"/><span>${TERRITORY_LABELS[mode]}</span></label>`,
  ).join("");
  const sliders = VOLUME_SLIDERS.map(
    ({ id, label }) =>
      `<div class="setting-row setting-volume"><span><label for="${id}">${label}</label> <output id="${id}-value" for="${id}"></output></span><input id="${id}" type="range" min="0" max="100" step="5"/></div>`,
  ).join("");
  const edgeScroll = `<label class="setting-row"><span>Rolagem nas bordas</span><input id="setting-edge-scroll" type="checkbox"/></label>`;
  const teamMarkers = `<label class="setting-row"><span>Marcadores de equipe em alto contraste</span><input id="setting-team-markers" type="checkbox" aria-describedby="team-marker-legend"/></label><p class="settings-note" id="team-marker-legend">Círculo para suas forças. Losango para o oponente.</p>`;
  const attackRangeRings = `<label class="setting-row"><span>Mostrar anéis de alcance de ataque</span><input id="setting-attack-range-rings" type="checkbox" aria-describedby="attack-range-rings-legend"/></label><p class="settings-note" id="attack-range-rings-legend">Para unidades selecionadas e para o inimigo sob o cursor.</p>`;
  const territoryDisplay = `<fieldset class="setting-row setting-pan" aria-describedby="territory-display-legend"><legend>Exibição de território</legend><div class="setting-choices">${territoryOptions}</div></fieldset><p class="settings-note" id="territory-display-legend">Apenas sobreposição no campo; posse e minimapa continuam iguais.</p>`;
  const phoneMode = `<label class="setting-row"><span>Modo toque</span><input id="setting-phone-mode" type="checkbox" aria-describedby="phone-mode-legend"/></label><p class="settings-note" id="phone-mode-legend">Controles por toque: toque para selecionar, toque no chão ou inimigo para ordenar, pinça para zoom.</p>`;
  const hudInterface = `<section class="settings-group" aria-labelledby="settings-hud-title"><h3 id="settings-hud-title">HUD e interface</h3><label class="setting-row"><span>Mostrar eventos ao vivo</span><input id="setting-live-events" type="checkbox" aria-describedby="live-events-legend"/></label><p class="settings-note" id="live-events-legend">Eventos rápidos da partida sobre o campo. O histórico completo fica disponível durante a partida.</p><label class="setting-row"><span>Mostrar próximos passos na escaramuça</span><input id="setting-next-steps" type="checkbox" aria-describedby="next-steps-legend"/></label><p class="settings-note" id="next-steps-legend">Lista rápida do que fazer a seguir na partida.</p><label class="setting-row"><span>Mostrar dicas de controle</span><input id="setting-control-hints" type="checkbox" aria-describedby="control-hints-legend"/></label><p class="settings-note" id="control-hints-legend">Orientação na barra superior para a seleção ou modo atual.</p><label class="setting-row"><span>Mostrar objetivos detalhados</span><input id="setting-detailed-objectives" type="checkbox" aria-describedby="detailed-objectives-legend"/></label><p class="settings-note" id="detailed-objectives-legend">A segunda linha de objetivo abaixo do título da partida.</p><label class="setting-row"><span>Mostrar detalhes extras das unidades</span><input id="setting-extended-unit-details" type="checkbox" aria-describedby="extended-unit-details-legend"/></label><p class="settings-note" id="extended-unit-details-legend">Descrição da seleção, linha de habilidade, dano e classes.</p><button id="restore-hud-defaults" type="button" class="secondary-button">Restaurar padrões de HUD</button></section>`;
  return `<dialog id="settings-dialog" aria-labelledby="settings-title"><form method="dialog"><div class="section-heading"><h2 id="settings-title">Configurações</h2><button class="icon-button" aria-label="Fechar configurações">×</button></div><p class="settings-note">As alterações são aplicadas imediatamente e salvas neste dispositivo.</p><div class="settings-columns"><section class="settings-group" aria-labelledby="settings-audio-title"><h3 id="settings-audio-title">Áudio</h3><label class="setting-row"><span>Som</span><input id="setting-sound" type="checkbox"/></label><label class="setting-row"><span>Narrador por voz</span><input id="setting-voice" type="checkbox" aria-describedby="voice-note"/></label><p class="settings-note" id="voice-note">Alertas falados sobre base, unidades e créditos. Usa o volume geral.</p>${sliders}</section><section class="settings-group" aria-labelledby="settings-controls-title"><h3 id="settings-controls-title">Controles e exibição</h3><fieldset class="setting-row setting-pan"><legend>Velocidade da câmera</legend><div class="setting-choices">${panOptions}</div></fieldset>${edgeScroll}${gameSpeedSetting()}${teamMarkers}${attackRangeRings}${territoryDisplay}${phoneMode}</section>${hudInterface}</div><button class="primary-button" value="done">Concluir <span>✓</span></button></form></dialog>`;
}

/** Opens a modal dialog, pausing the match until it closes. */
export function openPausingDialog(
  id: string,
  returnFocusTo?: HTMLElement,
): void {
  const dialog = $<HTMLDialogElement>(id);
  if (dialog.open) return;
  const pausedBefore = view.paused;
  view.paused = true;
  // Closing a modal dialog returns focus to the control that opened it. If
  // that control was clicked with the mouse, the next Space would activate it
  // again (reopening this dialog) instead of pausing (#563), so release it.
  // An opener reached with the keyboard keeps focus, as before (#74).
  const opener = document.activeElement;
  const releaseOpener = activatedByPointer(opener);
  // The "close" event is queued as a separate task, so a key pressed right
  // after closing could be overwritten by it. Observing the `open` attribute
  // restores the pause state before any later input is handled.
  const observer = new MutationObserver(() => {
    if (dialog.open) return;
    observer.disconnect();
    view.paused = pausedBefore;
    if (returnFocusTo?.checkVisibility()) {
      returnFocusTo.focus();
    } else if (releaseOpener && document.activeElement === opener) {
      (opener as HTMLElement).blur();
    }
  });
  observer.observe(dialog, { attributes: true, attributeFilter: ["open"] });
  dialog.showModal();
}

/**
 * The battlefield captures Escape (clear selection), which suppresses the
 * browser's own "Escape closes the dialog". Close modal dialogs explicitly.
 */
export function closeDialogsOnEscape(ids: string[]): void {
  for (const id of ids) {
    const dialog = $<HTMLDialogElement>(id);
    dialog.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !dialog.open) return;
      dialog.close();
      // The dialog consumed this Escape: keep it from also reaching the
      // battlefield's window listener (clear selection, cancel targeting).
      event.stopPropagation();
    });
  }
}

/** Connects the settings dialog and sound button to the stored settings. */
export function bindSettings(): void {
  closeDialogsOnEscape(["settings-dialog", "help-dialog", "almanac-dialog"]);
  const sound = $<HTMLInputElement>("setting-sound");
  const edgeScroll = $<HTMLInputElement>("setting-edge-scroll");

  const teamMarkers = $<HTMLInputElement>("setting-team-markers");
  const voice = $<HTMLInputElement>("setting-voice");
  if (!voiceAnnouncer.available)
    $("voice-note").textContent =
      "Alertas falados não estão disponíveis neste dispositivo.";
  voice.addEventListener("change", () =>
    updateSettings({ voiceAnnouncer: voice.checked }),
  );
  const rangeRingsToggle = $<HTMLInputElement>("setting-attack-range-rings");
  const phoneMode = $<HTMLInputElement>("setting-phone-mode");
  const nextStepsToggle = $<HTMLInputElement>("setting-next-steps");
  const liveEventsToggle = $<HTMLInputElement>("setting-live-events");
  const controlHintsToggle = $<HTMLInputElement>("setting-control-hints");
  const detailedObjectivesToggle = $<HTMLInputElement>(
    "setting-detailed-objectives",
  );
  const extendedUnitDetailsToggle = $<HTMLInputElement>(
    "setting-extended-unit-details",
  );
  nextStepsToggle.addEventListener("change", () =>
    updateSettings({ showNextSteps: nextStepsToggle.checked }),
  );
  liveEventsToggle.addEventListener("change", () =>
    updateSettings({ showLiveEvents: liveEventsToggle.checked }),
  );
  controlHintsToggle.addEventListener("change", () =>
    updateSettings({ showControlHints: controlHintsToggle.checked }),
  );
  detailedObjectivesToggle.addEventListener("change", () =>
    updateSettings({
      showDetailedObjectives: detailedObjectivesToggle.checked,
    }),
  );
  extendedUnitDetailsToggle.addEventListener("change", () =>
    updateSettings({
      showExtendedUnitDetails: extendedUnitDetailsToggle.checked,
    }),
  );
  $("restore-hud-defaults").addEventListener("click", () =>
    updateSettings({ ...HUD_INTERFACE_DEFAULTS }),
  );
  edgeScroll.addEventListener("change", () =>
    updateSettings({ edgeScroll: edgeScroll.checked }),
  );
  teamMarkers.addEventListener("change", () =>
    updateSettings({ teamMarkers: teamMarkers.checked }),
  );
  rangeRingsToggle.addEventListener("change", () =>
    updateSettings({ showAttackRangeRings: rangeRingsToggle.checked }),
  );
  phoneMode.addEventListener("change", () =>
    updateSettings({ phoneMode: phoneMode.checked }),
  );
  sound.addEventListener("change", () =>
    updateSettings({ sound: sound.checked }),
  );
  for (const { setting, id } of VOLUME_SLIDERS) {
    const slider = $<HTMLInputElement>(id);
    slider.addEventListener("input", () =>
      updateSettings({ [setting]: Number(slider.value) } as Partial<Settings>),
    );
  }
  for (const input of document.querySelectorAll<HTMLInputElement>(
    'input[name="pan-speed"]',
  ))
    input.addEventListener("change", () => {
      if (input.checked) updateSettings({ panSpeed: input.value as PanSpeed });
    });
  for (const input of document.querySelectorAll<HTMLInputElement>(
    'input[name="territory-display"]',
  ))
    input.addEventListener("change", () => {
      if (input.checked)
        updateSettings({
          territoryDisplay: input.value as TerritoryDisplay,
        });
    });
  bindGameSpeed((gameSpeed) => updateSettings({ gameSpeed }));
  $("audio").addEventListener("click", () =>
    updateSettings({ sound: !settings().sound }),
  );

  onSettingsChange((current) => {
    enableAudio(current.sound);
    sound.checked = current.sound;
    voice.checked = current.voiceAnnouncer;
    voice.disabled = !current.sound || !voiceAnnouncer.available;
    edgeScroll.checked = current.edgeScroll;
    teamMarkers.checked = current.teamMarkers;
    rangeRingsToggle.checked = current.showAttackRangeRings;
    phoneMode.checked = current.phoneMode;
    nextStepsToggle.checked = current.showNextSteps;
    liveEventsToggle.checked = current.showLiveEvents;
    controlHintsToggle.checked = current.showControlHints;
    detailedObjectivesToggle.checked = current.showDetailedObjectives;
    extendedUnitDetailsToggle.checked = current.showExtendedUnitDetails;
    for (const { setting, id, apply } of VOLUME_SLIDERS) {
      apply(current[setting]);
      const slider = $<HTMLInputElement>(id);
      slider.value = String(current[setting]);
      slider.disabled = !current.sound;
      $(`${id}-value`).textContent = `${current[setting]}%`;
    }
    for (const input of document.querySelectorAll<HTMLInputElement>(
      'input[name="pan-speed"]',
    ))
      input.checked = input.value === current.panSpeed;
    for (const input of document.querySelectorAll<HTMLInputElement>(
      'input[name="territory-display"]',
    ))
      input.checked = input.value === current.territoryDisplay;
    const button = $("audio");
    button.setAttribute("aria-pressed", String(current.sound));
    button.textContent = current.sound ? "♪" : "♩";
    button.title = current.sound ? "Som ligado" : "Som desligado";
  });
}
