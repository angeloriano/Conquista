import { TICKS_PER_SECOND, TILE, type Point } from "@bac/shared";
import { IRON_CURTAIN_TICKS } from "@bac/content";
import { headquarters, ironCurtainAvailability } from "@bac/simulation";
import { issue, view } from "../game/session";
import { enterTargeting, registerTargeting } from "./targeting";

// Casting an Iron Curtain from the headquarters (#810): press the button,
// then click explored ground. Like the Smoke Screen's (#630).

let targetingHQ: number | undefined;

const ownHQ = () => headquarters(view.state, 0);

/** Whether the player is choosing where to cast an Iron Curtain. */
export function targetingIronCurtain(): boolean {
  if (
    targetingHQ !== undefined &&
    (ownHQ()?.id !== targetingHQ ||
      !view.selected.includes(targetingHQ) ||
      view.state.outcome !== "playing")
  )
    targetingHQ = undefined;
  return targetingHQ !== undefined;
}

export function cancelIronCurtain(): void {
  targetingHQ = undefined;
}
registerTargeting("iron-curtain", cancelIronCurtain, targetingIronCurtain);

/** While aiming, the tile a click at `world` would target (preview only). */
export function ironCurtainAim(
  world: Point | undefined,
): { tileX: number; tileY: number } | undefined {
  if (!world || !targetingIronCurtain()) return undefined;
  const tileX = Math.floor(world.x / TILE),
    tileY = Math.floor(world.y / TILE);
  const { width, height } = view.state.map;
  if (tileX < 0 || tileY < 0 || tileX >= width || tileY >= height)
    return undefined;
  return { tileX, tileY };
}

export function toggleIronCurtain(): void {
  if (targetingIronCurtain()) {
    cancelIronCurtain();
    view.message = "Cortina de Ferro cancelada.";
    return;
  }
  const hq = ownHQ();
  if (!hq || !view.started || view.paused || view.state.outcome !== "playing")
    return;
  const result = ironCurtainAvailability(view.state, 0, hq.id);
  if (!result.ok) {
    view.message = result.reason;
    return;
  }
  enterTargeting("iron-curtain");
  targetingHQ = hq.id;
  view.message =
    "Clique em terreno explorado: suas unidades e construções com centro no círculo ficam rosadas e serão protegidas. Esc ou botão direito cancela.";
}

export function handleIronCurtainClick(
  button: number,
  dragged: boolean,
  destination: Point,
): boolean {
  if (!targetingIronCurtain() || targetingHQ === undefined) return false;
  if (button === 2) {
    cancelIronCurtain();
    view.message = "Cortina de Ferro cancelada.";
  } else if (button === 0 && !dragged) {
    if (
      issue({
        type: "iron-curtain",
        headquartersId: targetingHQ,
        tileX: Math.floor(destination.x / TILE),
        tileY: Math.floor(destination.y / TILE),
      })
    ) {
      cancelIronCurtain();
      view.message = `Cortina de Ferro ativada. Suas unidades e construções ali não sofrem dano por ${IRON_CURTAIN_TICKS / TICKS_PER_SECOND} segundos.`;
    }
  }
  return true;
}
