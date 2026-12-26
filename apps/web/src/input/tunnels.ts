import {
  TILE,
  TICKS_PER_SECOND,
  type Point,
  type TunnelTile,
} from "@bac/shared";
import { tunnelReadiness, tunnelQuote, siteCheck } from "@bac/simulation";
import { issue, refuse, view } from "../game/session";
import { enterTargeting, registerTargeting } from "./targeting";

let active = false;
let start: TunnelTile | undefined;
let hover: TunnelTile | undefined;

export function cancelTunnelPlacement(): void {
  active = false;
  start = hover = undefined;
}
registerTargeting("tunnel", cancelTunnelPlacement, placingTunnel);

export function placingTunnel(): boolean {
  if (
    active &&
    (!view.started || view.paused || view.state.outcome !== "playing")
  )
    cancelTunnelPlacement();
  return active;
}

export function tunnelPlacement() {
  return { active: placingTunnel(), start, hover };
}

export function toggleTunnelPlacement(): void {
  if (placingTunnel()) {
    cancelTunnelPlacement();
    view.message = "Construção de túnel cancelada.";
    return;
  }
  const ready = tunnelReadiness(view.state, 0);
  if (!view.started || view.paused || !ready.ok) {
    if (!ready.ok) refuse(ready.reason);
    return;
  }
  enterTargeting("tunnel");
  active = true;
  view.message =
    "Escolha uma entrada de túnel perto do Quartel-General. Ambos os lados podem usar. Esc ou botão direito cancela.";
}

export function updateTunnelHover(world: Point | undefined): void {
  if (!placingTunnel()) return;
  hover = world
    ? { tileX: Math.floor(world.x / TILE), tileY: Math.floor(world.y / TILE) }
    : undefined;
  if (!hover) return;
  if (!start) {
    const site = siteCheck(
      view.state,
      0,
      "tunnel-entrance",
      hover.tileX,
      hover.tileY,
    );
    view.message = site.ok
      ? "Clique na primeira entrada. O túnel custa 20 créditos por bloco subterrâneo."
      : site.reason;
  } else {
    const quote = tunnelQuote(view.state, 0, start, hover);
    view.message =
      quote.ok && "cost" in quote
        ? `${quote.tiles} blocos subterrâneos · ${quote.cost} créditos · ${quote.buildTicks / TICKS_PER_SECOND}s de obra. Clique para construir. Compartilhado com o oponente.`
        : quote.ok
          ? "Escolha a entrada oposta."
          : quote.reason;
  }
}

export function handleTunnelPlacementClick(
  button: number,
  dragged: boolean,
  destination: Point,
): boolean {
  if (!placingTunnel()) return false;
  if (button === 2) {
    cancelTunnelPlacement();
    view.message = "Construção de túnel cancelada.";
  } else if (button === 0 && !dragged) {
    const tile = {
      tileX: Math.floor(destination.x / TILE),
      tileY: Math.floor(destination.y / TILE),
    };
    if (!start) {
      const site = siteCheck(
        view.state,
        0,
        "tunnel-entrance",
        tile.tileX,
        tile.tileY,
      );
      if (!site.ok) refuse(site.reason);
      else {
        start = tile;
        view.message =
          "Escolha a entrada oposta para visualizar o preço total.";
      }
    } else {
      const quote = tunnelQuote(view.state, 0, start, tile);
      if (issue({ type: "build-tunnel", start, end: tile })) {
        cancelTunnelPlacement();
        view.message =
          quote.ok && "buildTicks" in quote
            ? `Túnel compartilhado em construção por ${quote.buildTicks / TICKS_PER_SECOND}s. Ambas as entradas ficam protegidas de ataques até terminar.`
            : "Construção de túnel compartilhado solicitada.";
      }
    }
  }
  return true;
}
