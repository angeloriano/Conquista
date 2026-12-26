import { TILE, type Point } from "@bac/shared";
import {
  DEFINITIONS,
  MAX_ACTIVE_PONTOONS_PER_PLAYER,
  PONTOON_COST,
} from "@bac/content";
import {
  availableCredits,
  playerPontoonCount,
  resolvePontoonCrossing,
} from "@bac/simulation";
import { issue, observed, view } from "../game/session";
import { enterTargeting, registerTargeting } from "./targeting";
import { selectedUnits } from "./selection";

let active = false;
let hover: { tileX: number; tileY: number } | null = null;

export function targetingPontoon(): boolean {
  return active;
}

export function hoveredPontoonTile(): { tileX: number; tileY: number } | null {
  return hover;
}

export function cancelPontoonPlacement(): void {
  active = false;
  hover = null;
}

registerTargeting("pontoon", cancelPontoonPlacement, targetingPontoon);

export function updatePontoonHover(world: Point | undefined): void {
  if (!active || !world) {
    hover = null;
    return;
  }
  hover = {
    tileX: Math.floor(world.x / TILE),
    tileY: Math.floor(world.y / TILE),
  };
}

export function selectedBridgelayers() {
  return selectedUnits().filter(
    (e) => DEFINITIONS[e.kind].behavior === "bridge",
  );
}

export function togglePontoonPlacement(): void {
  if (!view.started || view.paused || view.state.outcome !== "playing") return;
  if (active) {
    cancelPontoonPlacement();
    view.message = "Construção de ponte flutuante cancelada.";
    return;
  }
  if (!selectedBridgelayers().length) {
    view.message = "Selecione um Veículo Lança-Ponte.";
    return;
  }
  if (availableCredits(view.state, 0) < PONTOON_COST) {
    view.message = `Precisa de ${PONTOON_COST} créditos para implantar uma ponte flutuante.`;
    return;
  }
  if (playerPontoonCount(view.state, 0) >= MAX_ACTIVE_PONTOONS_PER_PLAYER) {
    view.message = `Limite máximo de ${MAX_ACTIVE_PONTOONS_PER_PLAYER} pontes flutuantes ativas atingido.`;
    return;
  }
  enterTargeting("pontoon");
  active = true;
  view.message =
    "Clique em um canal estreito de água para construir uma ponte flutuante. Esc cancela.";
}

export function pontoonPreviewAtHover() {
  if (!active || !hover) return null;
  const builders = selectedBridgelayers();
  const state = observed();
  const plan = resolvePontoonCrossing(
    state,
    0,
    hover.tileX,
    hover.tileY,
    builders[0],
  );
  return { hover, plan };
}

export function handlePontoonClick(
  button: number,
  dragged: boolean,
  destination: Point,
): boolean {
  if (!active) return false;
  if (button !== 0 || dragged) {
    cancelPontoonPlacement();
    view.message = "Construção de ponte flutuante cancelada.";
    return true;
  }
  const builders = selectedBridgelayers();
  if (!builders.length) {
    cancelPontoonPlacement();
    view.message = "Construção de ponte flutuante cancelada.";
    return true;
  }
  const tileX = Math.floor(destination.x / TILE);
  const tileY = Math.floor(destination.y / TILE);
  if (
    issue({
      type: "build-pontoon",
      entityIds: [builders[0]!.id],
      tileX,
      tileY,
    })
  ) {
    view.message = "Veículo Lança-Ponte indo implantar ponte.";
    cancelPontoonPlacement();
  }
  return true;
}
