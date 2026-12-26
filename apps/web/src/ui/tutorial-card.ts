import {
  ORDINARY_CREDITS,
  TUTORIAL_KINDS,
  TUTORIAL_STEPS,
  type Tutorial,
  type TutorialStep,
} from "@bac/computer-ai";
import { PRODUCTION_SHORTCUTS } from "../input/action-shortcuts";
import { DEFINITIONS } from "@bac/content";
import { headquarters } from "@bac/simulation";
import type { Point } from "@bac/shared";
import { WORLD_TO_SCREEN } from "../rendering/metrics";
import type { BattleScene } from "../game/BattleScene";
import { view } from "../game/session";
import { $ } from "./dom";
import { openPausingDialog } from "./settings-dialog";
import { entityNamePt } from "../i18n/pt-br";
import { selectedMenuBattlefield } from "./main-menu";
import { TutorialCommandCue } from "./tutorial-command-cue";

interface StepText {
  /** Short name in the checklist. */
  label: string;
  title: string;
  /** Why this matters, in one line. */
  why: string;
  /** How to do it; may contain <kbd> and <b>. */
  how: string;
  /** Shown while the order runs to its result. */
  running: string;
}

const name = (kind: keyof typeof DEFINITIONS) => entityNamePt(kind);
const HARVESTER = name(TUTORIAL_KINDS.harvester),
  UNIT = name(TUTORIAL_KINDS.unit),
  BUILDING = name(TUTORIAL_KINDS.building);
// Selecting the headquarters is a click: its key only moves the camera.
const SELECT_HQ = "Clique no seu Quartel-General";
const TRAIN_KEY = PRODUCTION_SHORTCUTS[TUTORIAL_KINDS.unit];

/**
 * What each tutorial step says.
 */
export const TUTORIAL_TEXT: Record<TutorialStep, StepText> = {
  gather: {
    label: "Coletar cristais",
    title: "Coletar cristais",
    why: `Cristais viram créditos. Tudo o que você constrói é pago pela sua ${HARVESTER}.`,
    how: `Clique na sua <b>${HARVESTER}</b> perto da base e depois <b>clique com o botão direito nos cristais verdes</b>.`,
    running: `Sua ${HARVESTER} está coletando. Observe-a trazer a carga de volta.`,
  },
  train: {
    label: `Treinar um ${UNIT}`,
    title: `Treinar um ${UNIT}`,
    why: `Seu Quartel-General treina seu exército. O ${UNIT} é seu combatente básico.`,
    how: `${SELECT_HQ} e clique em <b>${UNIT}</b> em Produção da base${TRAIN_KEY ? ` ou pressione <kbd>${TRAIN_KEY}</kbd>` : ""}.`,
    running: `Treinando (acelerado para o tutorial). O ${UNIT} sairá da sua base.`,
  },
  build: {
    label: `Construir uma ${BUILDING}`,
    title: `Construir uma ${BUILDING}`,
    why: `Uma ${BUILDING} protege sua base sozinha, mesmo com o exército longe.`,
    how: `${SELECT_HQ}, clique em <b>Construir ${BUILDING}</b> e clique em terreno livre dentro do anel.`,
    running: `Construção em andamento (acelerada para o tutorial). A ${BUILDING} começa a operar assim que terminar.`,
  },
  scout: {
    label: "Explorar o escuro",
    title: "Explorar o escuro",
    why: "Terreno escuro ainda não foi explorado. Você só vê inimigos onde já esteve.",
    how: "<b>Arraste uma caixa</b> ao redor dos combatentes e <b>clique com o botão direito no terreno escuro</b>.",
    running: "Explorando… o terreno novo acende conforme suas unidades chegam.",
  },
  attack: {
    label: "Atacar um inimigo",
    title: "Atacar o inimigo",
    why: "Um combatente inimigo veio procurar você. Enfrente-o em grupo.",
    how: "<b>Arraste uma caixa</b> ao redor dos seus combatentes e <b>clique com o botão direito no inimigo vermelho</b>.",
    running: "Engajando! Unidades no alcance continuam atirando até abatê-lo.",
  },
  airstrike: {
    label: "Chamar ataque aéreo",
    title: "Chamar ataque aéreo",
    why: "Um ataque aéreo atinge qualquer ponto do mapa, mesmo áreas que você não vê.",
    how: `${SELECT_HQ}, clique em <b>Ataque Aéreo</b> e clique em terreno aberto <b>longe das suas próprias unidades</b>: os mísseis atingem aliados e inimigos.`,
    running: "Avião a caminho… mísseis atingem uma faixa de três blocos.",
  },
};

/** The enemy walking out before the attack step's card appears. */
const APPROACHING = "Um inimigo está se aproximando…";

export function tutorialCard(): string {
  return `<section id="tutorial-card" class="tutorial-card" aria-label="Tutorial" hidden>
    <div id="tutorial-step-view">
      <div class="tutorial-meta"><span class="eyebrow" id="tutorial-progress">PASSO 1 DE ${TUTORIAL_STEPS.length}</span><span id="tutorial-status" class="tutorial-status"></span></div>
      <p id="tutorial-intro" class="tutorial-intro" hidden>Este é um espaço seguro para aprender, com créditos infinitos e tempo livre para se organizar.</p>
      <h2 id="tutorial-title" aria-live="polite"></h2>
      <p id="tutorial-why" class="tutorial-why"></p>
      <p id="tutorial-how" class="tutorial-how"></p>
      <ol id="tutorial-checklist" class="tutorial-checklist">${TUTORIAL_STEPS.map(
        (step, i) =>
          `<li data-step="${step}"><span class="tutorial-mark" aria-hidden="true">${i + 1}</span>${TUTORIAL_TEXT[step].label}</li>`,
      ).join("")}</ol>
    </div>
    <div id="tutorial-done-view" hidden>
      <span class="eyebrow">TUTORIAL CONCLUÍDO</span>
      <h2>Você está pronto, comandante.</h2>
      <p class="tutorial-why">Você coletou, treinou, construiu, explorou, combateu e chamou um ataque aéreo. <b>A partir de agora é uma partida real:</b> seus créditos voltam ao padrão ◆ ${ORDINARY_CREDITS}, e o inimigo treina um exército para atacar sua base. Destrua o Quartel-General vermelho para vencer.</p>
      <div class="tutorial-actions"><button id="tutorial-continue" class="primary-button">Continuar jogando esta partida <span>↗</span></button><button id="tutorial-skirmish" class="secondary-button">Iniciar nova escaramuça</button><button id="tutorial-manual" class="text-button">Manual de campo: todos os controles</button></div>
    </div>
    <button id="tutorial-end" class="text-button tutorial-end">Encerrar tutorial</button>
  </section>`;
}

/** Keeps the tutorial card in step with the guided match. */
export class TutorialCard {
  private readonly commandCue = new TutorialCommandCue();
  // Per-run presentation state, reset whenever a new tutorial run starts.
  private run: Tutorial | null = null;
  private dismissed = false;
  private shown: string | null = null;
  private framed: string | null = null;

  constructor(
    private readonly battle: BattleScene,
    endTutorial: () => void,
  ) {
    $("tutorial-end").addEventListener("click", endTutorial);
    // A fresh skirmish on the battlefield chosen in the main menu.
    $("tutorial-skirmish").addEventListener("click", () => {
      this.battle.startSkirmish(selectedMenuBattlefield());
    });
    $("tutorial-continue").addEventListener("click", () => {
      this.battle.continueTutorial();
      this.dismissed = true;
      this.update();
    });
    $("tutorial-manual").addEventListener("click", () =>
      openPausingDialog("help-dialog"),
    );
  }

  update(): void {
    const tutorial = this.battle.tutorial;
    const card = $("tutorial-card");
    this.showCredits(tutorial !== null && tutorial.step !== null);
    // A restart replaces the director: the new run starts with a fresh card,
    // so a completion card dismissed in an earlier run shows again.
    if (tutorial !== this.run) {
      this.commandCue.update(null, false);
      this.run = tutorial;
      this.dismissed = false;
      this.shown = null;
      this.framed = null;
    }
    card.hidden =
      !tutorial ||
      !view.started ||
      view.state.outcome !== "playing" ||
      (tutorial.step === null && this.dismissed);
    if (!tutorial || card.hidden) {
      this.commandCue.update(null, false);
      return;
    }

    const step = tutorial.step;
    this.commandCue.update(step, step !== null && this.battle.holding);
    $("tutorial-step-view").hidden = step === null;
    $("tutorial-done-view").hidden = step !== null;
    $("tutorial-end").hidden = step === null;
    if (step === null) {
      if (this.shown !== "done") $("tutorial-continue").focus();
      this.shown = "done";
      return;
    }

    $("tutorial-intro").hidden = tutorial.completed > 0;
    const waiting = this.battle.holding;
    // Once per card, bring what the step is about into view beside the card.
    if (waiting && this.framed !== step) {
      this.framed = step;
      const subject = this.subject(step);
      if (subject) this.frame(subject);
    }
    const approaching = step === "attack" && !waiting && !tutorial.running;
    const text = TUTORIAL_TEXT[step];
    if (this.shown !== step) {
      this.shown = step;
      $("tutorial-title").textContent = text.title;
      $("tutorial-why").textContent = text.why;
      $("tutorial-progress").textContent =
        `PASSO ${tutorial.completed + 1} DE ${TUTORIAL_STEPS.length}`;
      card.classList.remove("tutorial-advanced");
      void card.offsetWidth;
      card.classList.add("tutorial-advanced");
    }
    // Not possible yet (no credits, a cooldown, no unit): time runs until it is.
    const blocked =
      waiting || tutorial.running ? null : tutorial.blocked(view.state);
    const how = $("tutorial-how");
    if (blocked)
      how.textContent = `${blocked} O tempo avança até ficar disponível.`;
    else
      how.innerHTML = approaching
        ? APPROACHING
        : waiting
          ? text.how
          : text.running;
    const status = $("tutorial-status");
    status.textContent = waiting
      ? "SUA VEZ"
      : blocked
        ? "AGUARDE"
        : "EM ANDAMENTO";
    card.dataset.waiting = String(waiting);
    for (const item of $("tutorial-checklist").querySelectorAll<HTMLElement>(
      "li",
    )) {
      const index = TUTORIAL_STEPS.indexOf(item.dataset.step as TutorialStep);
      item.dataset.state =
        index < tutorial.completed
          ? "done"
          : index === tutorial.completed
            ? "current"
            : "todo";
    }
  }

  /** Where a step's subject is, in simulation units. */
  private subject(step: TutorialStep): Point | null {
    const state = view.state;
    const own = state.entities.filter((e) => e.owner === 0);
    const fighters = own.filter(
      (e) => DEFINITIONS[e.kind].behavior === "combat",
    );
    const middle = (points: Point[]): Point | null =>
      points.length
        ? {
            x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
            y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
          }
        : null;
    switch (step) {
      case "gather":
        return middle(own.filter((e) => e.kind === "harvester"));
      case "scout":
        return middle(fighters);
      case "attack": {
        const walker = state.entities.find(
          (e) => e.id === this.battle.tutorial?.walker,
        );
        const army = middle(fighters);
        return walker && army ? middle([walker, army]) : (walker ?? army);
      }
      default:
        return headquarters(state, 0) ?? null;
    }
  }

  /** Centres the camera on `point` within the battlefield left of the card. */
  private frame(point: Point): void {
    const camera = this.battle.camera;
    const zoom = $("game").clientWidth / camera.visibleArea().width;
    const covered = $("tutorial-card").offsetWidth + 22;
    camera.centerOnScreenPoint({
      x: point.x * WORLD_TO_SCREEN + covered / 2 / zoom,
      y: point.y * WORLD_TO_SCREEN,
    });
  }

  /**
   * While the tutorial runs, the top bar shows its money as unlimited (the
   * command panel's own update writes the number just before this one).
   */
  private showCredits(unlimited: boolean): void {
    const label = $("credits").nextElementSibling;
    if (unlimited) $("credits").textContent = "Ilimitado";
    if (label)
      label.textContent = unlimited ? "CRÉDITOS DO TUTORIAL" : "CRÉDITOS";
  }
}
