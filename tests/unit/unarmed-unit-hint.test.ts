import { describe, expect, it } from "vitest";
import {
  DEFINITIONS,
  THIEF_STEAL_CAP,
  THIEF_STEAL_PERCENT,
  tileCenter,
} from "../../packages/content/src/index";
import type { Entity, EntityKind } from "../../packages/shared/src/index";
import { createGame, spawnEntity } from "../../packages/simulation/src/index";
import { unarmedUnitHint } from "../../apps/web/src/ui/unarmed-unit-hint";

// #894: the control hint for a selected Thief, Engineer, Troop Transport or
// Scout, which have no weapon and used to get the empty-selection text.

const state = createGame();
const unit = (kind: EntityKind, owner: 0 | 1 = 0): Entity =>
  spawnEntity(state, kind, owner, tileCenter(20, 20));

describe("control hint for unarmed specialists (#894)", () => {
  it("tells a Thief what it steals, from the rule constants", () => {
    const hint = unarmedUnitHint([unit("thief")]);
    expect(hint).toBe(
      `Clique direito em uma Refinaria inimiga pronta para roubar ${THIEF_STEAL_PERCENT}% dos créditos (até ${THIEF_STEAL_CAP}). Clique direito no chão para mover.`,
    );
    // Anchors for the current tuning, so a broken template cannot pass.
    expect(hint).toContain("40% dos créditos (até 400)");
  });

  it("tells an Engineer which buildings it captures and when", () => {
    expect(unarmedUnitHint([unit("engineer")])).toBe(
      "Clique direito em uma estrutura inimiga abaixo da metade da vida para capturá-la (exceto QG ou túnel). Clique direito no chão para mover.",
    );
  });

  it("tells a Troop Transport how to load and unload, with its capacity", () => {
    const capacity = DEFINITIONS["troop-transport"].transport!.capacity;
    expect(unarmedUnitHint([unit("troop-transport")])).toBe(
      `Selecione até ${capacity} Sentinelas e clique direito neste transporte para embarcar; Desembarcar os coloca no chão. Clique direito no chão para mover.`,
    );
    expect(capacity).toBe(4);
  });

  it("tells a Scout that it explores on its own until ordered", () => {
    expect(unarmedUnitHint([unit("scout")])).toBe(
      "Batedores exploram sozinhos até você dar uma ordem. Clique direito no chão para mover.",
    );
  });

  it("names the steal first when Thieves and Engineers are selected together", () => {
    expect(unarmedUnitHint([unit("engineer"), unit("thief")])).toContain(
      "roubar",
    );
  });

  it("gives no instructions for an enemy's unit, or when none of them is selected", () => {
    expect(unarmedUnitHint([unit("thief", 1)])).toBeNull();
    expect(unarmedUnitHint([unit("engineer", 1)])).toBeNull();
    expect(unarmedUnitHint([])).toBeNull();
    expect(unarmedUnitHint([unit("soldier"), unit("harvester")])).toBeNull();
  });
});
