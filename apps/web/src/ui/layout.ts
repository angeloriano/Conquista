import {
  deleteSaveDialog,
  replaceSaveDialog,
  saveSlotsDialog,
} from "./saved-game-ui";
import { helpDialog } from "./help-dialog";
import { controlGroupBar } from "./ControlGroupPanel";
import { keyShortcuts } from "./key-hint";
import { leaveMatchConfirmationDialog, mainMenu } from "./main-menu";
import { resultScreen } from "./result-screen";
import { replayBar } from "./replay-bar";
import { fullscreenButton } from "./fullscreen";
import { settingsDialog } from "./settings-dialog";
import { almanacDialog } from "./almanac";
import { laboratoryDialog } from "./laboratory";
import { sandboxPanelMarkup } from "./sandbox-panel";
import { gameSpeedBadge } from "./game-speed";
import { enemyHqStatusMarkup } from "./enemy-hq-status";
import { damageStat } from "./selection-damage";
import { classesStat } from "./selection-classes";
import { SELECT_ARMY_SHORTCUT } from "../input/action-shortcuts";
import { cameraControlsMarkup } from "./camera-controls";
import { tacticalMarkerMarkup } from "./tactical-marker-controls";
import { idleHarvestersButton } from "./idle-harvesters-button";
import { eventFeedSection, eventHistorySection } from "./event-feed-panel";
import { survivalApproachArrow, survivalHud } from "./survival";
import { tutorialCard } from "./tutorial-card";
import { nextStepsPanel } from "./next-steps-panel";
import { topbarBrand } from "./brand-logo";
import { productionButtons } from "./production-buttons";
import { moreOrdersMarkup, primaryOrdersMarkup } from "./more-orders";
import { sidebarDivider } from "./sidebar-resize";
export function mountLayout(root: HTMLElement): void {
  root.innerHTML = `
  <header class="topbar">
    ${topbarBrand()}
    <div class="operation"><span class="live-dot"></span> <span id="operation-mode">ESCARAMUÇA</span> <span class="divider">/</span> <span id="operation-map"></span></div>
    <span id="control-hint" class="topbar-hint" hidden><span class="topbar-hint-text"></span><span class="topbar-hint-full" aria-hidden="true"></span></span>
    <div class="topbar-telemetry">
      <div class="resources"><span class="credit-icon" aria-hidden="true">◆</span><strong id="credits">360</strong><span class="credit-label">CRÉDITOS</span><span id="crystal-income" title="Créditos de cristal entregues nos últimos 60 segundos de partida">+0/min</span></div>
      <div class="population-status" aria-label="População de unidades"><span class="population-label">UNIDADES</span><span id="population">4 / 60</span></div>
      <div class="match-clock"><span>TEMPO</span><span id="match-time" aria-label="Tempo de partida">00:00</span>${gameSpeedBadge()}</div>${survivalHud()}
      <div id="weather" class="weather" title="A chuva reduz a velocidade das unidades terrestres. O ciclo é igual para os dois lados."></div>
      <span id="weather-announcement" class="weather-announcement" role="status" aria-atomic="true"></span>
      <div id="storm-status" class="storm-status" role="status" aria-label="Faróis de Tempestade" hidden></div>
    </div>
    <div class="top-actions">${idleHarvestersButton()}<button id="event-history-toggle" class="small-button" type="button" aria-expanded="false" aria-controls="event-history-popover" hidden>Histórico</button><button id="help" class="icon-button" title="Como jogar" aria-label="Como jogar">?</button><button id="audio" class="icon-button" aria-pressed="true" aria-label="Alternar som" title="Alternar som">♪</button><button id="pause" class="small-button"${keyShortcuts("Space")}>Pausar <kbd>SPACE</kbd></button></div>
    ${eventHistorySection()}
  </header>
  <main class="command-layout">
    <section class="battlefield" aria-label="Campo de batalha">
      <div id="game" aria-label="Campo de batalha em tempo real"></div>
      <div id="objective-strip" class="objective-strip" role="region" aria-label="Objetivos Estratégicos" hidden></div>
      <div class="battlefield-info">
        <div class="map-heading"><span class="live-dot"></span><span><span id="map-name"></span><small id="map-details"></small><section class="objective"><span class="objective-icon" aria-hidden="true">◇</span><div><h2 id="objective-title">Destrua o comando inimigo.</h2><p id="objective-detail">Destrua o QG vermelho · Proteja suas colheitadeiras.</p></div></section></span></div>
        ${sandboxPanelMarkup()}
        ${nextStepsPanel()}
        ${eventFeedSection()}
      </div>
      <div class="battlefield-actions">
        <button id="return-to-results" class="small-button" type="button" title="Voltar aos resultados (Escape)" hidden>Voltar aos resultados</button>
        <button class="map-home" id="home"${keyShortcuts("H")} title="Selecionar e focar o Quartel-General (H)" disabled>⌖ <span>Quartel-General</span> <kbd>H</kbd></button>
      </div>
      <div class="battlefield-alerts"><span id="base-blast-alert" role="status" aria-atomic="true"></span><span id="supply-alert" role="status" aria-atomic="true" aria-live="polite" data-state="" data-phase=""></span><span id="attack-alert" role="status" aria-atomic="true"></span></div>
      ${controlGroupBar()}
      ${tutorialCard()}
      ${replayBar()}
      <section id="paused-banner" class="paused-banner" aria-labelledby="pause-title" hidden>
        <h2 id="pause-title">Partida pausada</h2>
        <button id="pause-resume" class="primary-button pause-resume" type="button" aria-labelledby="pause-title pause-resume">Retomar partida</button>
        <p class="pause-shortcut">Pressione <kbd>Space</kbd> para continuar</p>
        <div class="pause-actions">
          <button id="pause-settings" class="pause-card" type="button">Configurações</button>
          <button id="pause-almanac" class="pause-card" type="button">Almanaque</button>
          ${fullscreenButton("pause-fullscreen", "pause-card")}
          <div id="pause-restart-cluster" class="pause-restart-cluster">
            <button
              id="restart-match"
              class="pause-card pause-restart"
              type="button"
              title="Descartar esta partida e recomeçar (requer confirmação)"
            >
              Reiniciar partida
            </button>
            <div class="pause-restart-followup" aria-live="polite">
              <button
                id="restart-nuke"
                class="pause-card pause-restart-nuke"
                type="button"
                hidden
                title="Reinício cinematográfico · cerca de 5 segundos"
              >
                Reinício Nuclear
              </button>
            </div>
            <div class="pause-lava-followup" aria-live="polite">
              <button
                id="restart-lava"
                class="pause-card pause-restart-lava"
                type="button"
                hidden
                title="Reinício cinematográfico · cerca de 6 segundos"
              >
                Reinício Lava
              </button>
            </div>
            <div class="pause-tsunami-followup" aria-live="polite">
              <button
                id="restart-tsunami"
                class="pause-card pause-restart-tsunami"
                type="button"
                hidden
                title="Reinício cinematográfico · cerca de 6 segundos"
              >
                Reinício Tsunami
              </button>
            </div>
          </div>
          <button id="pause-save" class="pause-card" type="button" title="Salvar esta partida e voltar ao menu principal">Salvar e sair</button>
          <button id="pause-checkpoint" class="pause-card" type="button" title="Salvar esta partida em um slot e continuar">Salvar</button>
          <button id="pause-menu" class="pause-card" type="button">Menu principal</button>
        </div>
        <span id="restart-note" class="restart-note" role="status" aria-live="polite"></span>
      </section>
    </section>
    <aside class="sidebar" aria-label="Painel de comando">
      <button id="sheet-handle" class="small-button sheet-handle" type="button" aria-expanded="false">Painel de comando <span class="sheet-chevron" aria-hidden="true">▲</span></button>
      <div class="sidebar-header"><span class="eyebrow">COMANDO AZUL</span>${enemyHqStatusMarkup()}</div>
      <section class="selection-panel">
        <section id="tunnel-panel" aria-label="Rotas de túnel e tropas subterrâneas" hidden></section>
        <div class="selection-hero">
          <div class="portrait-wrap"><canvas id="portrait" hidden></canvas><span id="portrait-placeholder">⌖</span><span id="selection-terrain" class="terrain-badge" hidden></span><span class="portrait-team">AZUL</span></div>
          <div class="selection-info">
            <div class="selection-title"><h1 id="selection-title">Suas forças</h1><span id="selection-upgrade" class="upgrade-badge" hidden></span><span id="selection-count">00</span></div>
            <div class="selection-health"><span id="health-label">SEM SELEÇÃO</span><span id="health-value">—</span></div>
            <div class="health-track"><span id="health-fill"></span></div>
            <div id="selection-shield" class="selection-health selection-shield" hidden><span id="shield-label">SEM ESCUDO</span><span id="shield-value">—</span></div>
            <div id="shield-track" class="health-track shield-track" hidden><span id="shield-fill"></span></div>
            <p id="selection-description">Selecione uma unidade no campo de batalha ou volte ao Quartel-General.</p>
            <label id="sniper-priority-control" hidden>Prioridade de alvo <select id="sniper-priority"><option value="nearest">Mais próximo</option><option value="light">Blindagem leve</option><option value="heavy">Blindagem pesada</option></select></label>
          </div>
        </div>
        <div id="unit-type-filter" class="unit-type-filter" role="group" aria-label="Filtrar unidades selecionadas por tipo" hidden></div>
        ${damageStat()}
        ${classesStat()}
        <p id="selection-ability" class="selection-ability" hidden></p>
        <div class="order-actions">${primaryOrdersMarkup()}<button id="more-orders-toggle" class="more-orders-toggle" type="button" aria-expanded="false" aria-controls="more-orders-panel">Mais ordens</button></div><p id="ambush-status" class="ambush-status" role="status" hidden></p>
      </section>
      ${moreOrdersMarkup()}
      <section class="production-panel">
        <div class="section-heading"><h2 id="production-title">Produção da base</h2><span id="production-active-tab" class="production-active-tab">Infantaria</span><div class="production-heading-actions"><div class="batch-toggle" role="group" aria-label="Tamanho do lote de produção"><button id="batch-1" type="button" class="batch-choice active" aria-pressed="true" title="Enfileirar 1 unidade por clique">×1</button><button id="batch-5" type="button" class="batch-choice" aria-pressed="false" title="Enfileirar até 5 unidades por clique (ou Shift+clique)">×5</button></div></div></div>
        <p id="repeat-status" class="repeat-status" role="status" hidden></p>
        ${productionButtons()}
        <div class="queue-heading"><span>FILA DE PRODUÇÃO</span><button type="button" class="queue-view-toggle" id="queue-individual" aria-pressed="false" hidden>Mostrar ordens individuais</button><span id="queue-count">0 / 5</span></div>
        <div id="queue" class="queue"><p class="empty-queue">Enfileire uma unidade para reforçar sua base.</p></div>
      </section>
      <div class="army-actions-row">
        <button id="select-army" class="army-button"${keyShortcuts(SELECT_ARMY_SHORTCUT)} aria-label="Selecionar unidades de combate" title="Selecionar unidades de combate (${SELECT_ARMY_SHORTCUT})">Combate <kbd>${SELECT_ARMY_SHORTCUT}</kbd><span id="army-count">03</span></button>
        <button id="select-idle-combat" class="army-button" type="button"${keyShortcuts(`Shift+${SELECT_ARMY_SHORTCUT}`)} disabled aria-label="Selecionar combate ociosas" title="Selecionar unidades de combate ociosas (Shift+G)">Ociosas <kbd>⇧G</kbd><span id="idle-combat-count">00</span></button>
        <details id="quick-select-options">
          <summary class="army-button" aria-label="Mais opções de seleção" title="Mais opções de seleção"></summary>
          <button id="select-damaged-combat" class="army-button" type="button" disabled>Selecionar unidades feridas <span id="damaged-combat-count">00</span></button>
        </details>
      </div>
      <div class="minimap-panel">${tacticalMarkerMarkup()}<div class="camera-guide">WASD <span>Mover</span> · ALT+ARRASTAR / MÃO <span>Mover</span> · RODA <span>Zoom</span></div><div class="minimap-dock"><canvas id="minimap" class="minimap" role="img" aria-label="Minimapa do campo de batalha; clique ou arraste para mover a câmera."></canvas>${survivalApproachArrow()}${cameraControlsMarkup()}</div></div>
    </aside>
    ${sidebarDivider()}
  </main>
  <footer class="statusbar"><div><span class="status-dot"></span><span id="message" role="status">Pronto para entrar em campo.</span></div><button id="toggle-control-hint" type="button" aria-controls="control-hint" aria-expanded="true" hidden>Ocultar dica de controle</button></footer>
  ${mainMenu()}
  ${leaveMatchConfirmationDialog()}
  ${resultScreen()}
  ${helpDialog()}
  ${settingsDialog()}
  ${saveSlotsDialog()}
  ${replaceSaveDialog()}
  ${deleteSaveDialog()}
  ${almanacDialog()}
  ${laboratoryDialog()}
  <div id="restart-flash" class="restart-flash restart-flash--hidden" aria-hidden="true"></div>
  <div id="restart-nuke-layer" class="restart-nuke-layer restart-nuke--hidden" aria-hidden="true">
    <div id="restart-nuke-warhead" class="restart-nuke-warhead" hidden aria-hidden="true">
      <img
        class="restart-nuke-sprite"
        src="/restart-nuke.png"
        width="96"
        height="120"
        alt=""
        draggable="false"
      />
    </div>
    <div id="restart-nuke-flash" class="restart-nuke-flash"></div>
  </div>
  <div id="restart-lava-layer" class="restart-lava-layer restart-lava--hidden" aria-hidden="true">
    <div id="restart-lava-spread" class="restart-lava-spread"></div>
    <div id="restart-lava-wash" class="restart-lava-wash"></div>
  </div>
  <div id="restart-tsunami-layer" class="restart-tsunami-layer restart-tsunami--hidden" aria-hidden="true">
    <div id="restart-tsunami-clip" class="restart-tsunami-clip">
      <div id="restart-tsunami-stage" class="restart-tsunami-stage" aria-hidden="true">
        <div class="restart-tsunami-pair" data-cols="1-2">
          <div class="restart-tsunami-pair-face restart-tsunami-pair-face--a"></div>
          <div class="restart-tsunami-pair-face restart-tsunami-pair-face--b"></div>
        </div>
        <div class="restart-tsunami-pair" data-cols="3-4">
          <div class="restart-tsunami-pair-face restart-tsunami-pair-face--a"></div>
          <div class="restart-tsunami-pair-face restart-tsunami-pair-face--b"></div>
        </div>
        <div class="restart-tsunami-pair" data-cols="5-6">
          <div class="restart-tsunami-pair-face restart-tsunami-pair-face--a"></div>
          <div class="restart-tsunami-pair-face restart-tsunami-pair-face--b"></div>
        </div>
        <div class="restart-tsunami-pair" data-cols="7-8">
          <div class="restart-tsunami-pair-face restart-tsunami-pair-face--a"></div>
          <div class="restart-tsunami-pair-face restart-tsunami-pair-face--b"></div>
        </div>
      </div>
    </div>
    <div id="restart-tsunami-wash" class="restart-tsunami-wash"></div>
  </div>
`;
}
