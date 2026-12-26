import { DEFAULT_BATTLEFIELD, NAVAL_BATTLEFIELD } from "@bac/content";
import {
  isDifficulty,
  type BattlefieldId,
  type Difficulty,
  type GameMode,
  type SandboxOpponentSetting,
} from "@bac/shared";
import {
  compatibleBattlefields,
  getBattlefieldMeta,
  isFixedBattlefieldMode,
} from "./map-catalog";

export interface ModeMeta {
  readonly id: GameMode;
  readonly name: string;
  readonly shortName: string;
  readonly icon: string;
  readonly summary: string;
  readonly ctaLabel: string;
}

export const GAME_MODES: readonly ModeMeta[] = [
  {
    id: "skirmish",
    name: "Escaramuça",
    shortName: "Escaramuça",
    icon: "⚔",
    summary: "Batalha clássica base contra base. Destrua o QG vermelho.",
    ctaLabel: "Iniciar escaramuça",
  },
  {
    id: "survival",
    name: "Sobrevivência",
    shortName: "Sobrevivência",
    icon: "🛡",
    summary: "Defenda sua base contra três ondas inimigas programadas.",
    ctaLabel: "Iniciar sobrevivência",
  },
  {
    id: "naval",
    name: "Guerra Naval",
    shortName: "Naval",
    icon: "⚓",
    summary: "Canais entre ilhas · Construa Portos costeiros e frotas navais.",
    ctaLabel: "Iniciar guerra naval",
  },
  {
    id: "sandbox",
    name: "Sandbox",
    shortName: "Sandbox",
    icon: "◈",
    summary:
      "Pratique livremente · Créditos ilimitados e oponente sob seu controle. Não é registrado.",
    ctaLabel: "Iniciar sandbox",
  },
];

export function getModeMeta(mode: GameMode): ModeMeta {
  return GAME_MODES.find((m) => m.id === mode) ?? GAME_MODES[0]!;
}

/**
 * Pure state model for the unified Start Screen setup flow.
 * Keeps Mode, Battlefield, last-used land battlefield memory, Difficulty,
 * and Random Map seed cleanly synchronized and testable outside the DOM.
 */
export class GameSetupState {
  mode: GameMode = "skirmish";
  battlefield: BattlefieldId = DEFAULT_BATTLEFIELD;
  lastLandBattlefield: BattlefieldId = DEFAULT_BATTLEFIELD;
  difficulty: Difficulty;
  seed: number;
  /** How red starts in a Sandbox (#725); Passive by default. */
  sandboxOpponent: SandboxOpponentSetting = "passive";

  constructor(initialDifficulty: Difficulty, initialSeed: number) {
    this.difficulty = initialDifficulty;
    this.seed = initialSeed >>> 0;
  }

  selectMode(next: GameMode): void {
    if (next === this.mode) return;
    this.mode = next;
    if (next === "naval") {
      if (this.battlefield !== NAVAL_BATTLEFIELD) {
        this.lastLandBattlefield = this.battlefield;
      }
      this.battlefield = NAVAL_BATTLEFIELD;
      return;
    }
    const allowed = compatibleBattlefields(next);
    if (!allowed.some((entry) => entry.id === this.battlefield)) {
      this.battlefield = allowed.some(
        (entry) => entry.id === this.lastLandBattlefield,
      )
        ? this.lastLandBattlefield
        : (allowed[0]?.id ?? DEFAULT_BATTLEFIELD);
    }
  }

  selectBattlefield(next: BattlefieldId): boolean {
    const allowed = compatibleBattlefields(this.mode);
    if (!allowed.some((entry) => entry.id === next)) return false;
    this.battlefield = next;
    if (next !== NAVAL_BATTLEFIELD) {
      this.lastLandBattlefield = next;
    }
    return true;
  }

  setDifficulty(next: Difficulty): void {
    this.difficulty = next;
  }

  setSandboxOpponent(next: SandboxOpponentSetting): void {
    this.sandboxOpponent = next;
    if (isDifficulty(next)) this.difficulty = next;
  }

  setSeed(next: number): void {
    this.seed = next >>> 0;
  }

  isFixedMap(): boolean {
    return isFixedBattlefieldMode(this.mode);
  }

  /**
   * Whether the Skirmish opening choice configures the match. A Sandbox
   * always starts from the Standard opening, so the menu hides the choice
   * there and keeps the stored pick for a return to Skirmish.
   */
  openingApplies(): boolean {
    return this.mode !== "sandbox";
  }

  /**
   * Whether the fog-of-war choice (#358) configures the match. A Sandbox
   * keeps the Classic shroud so its one-way Reveal map shows enemies, so the
   * menu hides the choice there and keeps it for the other modes.
   */
  sightApplies(): boolean {
    return this.mode !== "sandbox";
  }

  difficultyApplies(): boolean {
    return this.mode !== "survival";
  }

  difficultyDescription(): string {
    if (this.mode === "sandbox") {
      return {
        off: "Sem base vermelha · Unidades vermelhas mantêm posição.",
        passive: "A base e as unidades vermelhas apenas defendem onde estão.",
        easy: "Oponente Fácil padrão · altere quando quiser durante a partida.",
        normal:
          "Oponente Normal padrão · altere quando quiser durante a partida.",
        hard: "Oponente Difícil padrão · altere quando quiser durante a partida.",
      }[this.sandboxOpponent];
    }
    if (this.mode === "survival") {
      return "Cronograma fixo de 3 ondas — a dificuldade vale para Escaramuça e Guerra Naval.";
    }
    if (this.mode === "naval") {
      if (this.difficulty === "easy")
        return "Ritmo naval tranquilo · 1 Colheitadeira e frotas menores de 4 navios.";
      return this.difficulty === "hard"
        ? "IA 2× mais rápida · 3 Colheitadeiras e frotas maiores de 8 Lanchas."
        : "Ritmo naval equilibrado · 2 Colheitadeiras e frotas de 6 Lanchas.";
    }
    if (this.difficulty === "easy")
      return "Ritmo tranquilo · 1 Colheitadeira, decisões mais lentas e ondas leves.";
    return this.difficulty === "hard"
      ? "IA 2× mais rápida · Médicos, Artilharia, torres, minas e ataques à economia."
      : "Ritmo equilibrado · economia padrão e ataques terrestres periódicos.";
  }

  startButtonLabel(): string {
    return getModeMeta(this.mode).ctaLabel;
  }

  summaryText(): string {
    const modeLabel = getModeMeta(this.mode).name;
    const mapLabel =
      this.battlefield === "random"
        ? `Aleatório #${this.seed}`
        : getBattlefieldMeta(this.battlefield).name;
    const sandboxLabels: Record<SandboxOpponentSetting, string> = {
      off: "Desligado",
      passive: "Passivo",
      easy: "Fácil",
      normal: "Normal",
      hard: "Difícil",
    };
    const diffLabel =
      this.mode === "sandbox"
        ? `Oponente ${sandboxLabels[this.sandboxOpponent]}`
        : this.mode === "survival"
          ? "3 Ondas"
          : this.difficulty === "easy"
            ? "Fácil"
            : this.difficulty === "hard"
              ? "Difícil"
              : "Normal";
    return `${modeLabel} · ${mapLabel} · ${diffLabel}`;
  }
}
