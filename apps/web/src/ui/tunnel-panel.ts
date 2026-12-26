import {
  DEFINITIONS,
  TUNNEL_SPEED_PERCENT,
  TUNNEL_TILE_COST,
  tunnelLength,
} from "@bac/content";
import { TILE, TICKS_PER_SECOND } from "@bac/shared";
import { tunnelOpen, tunnelReadiness, tunnelQuote } from "@bac/simulation";
import { observed, view } from "../game/session";
import {
  placingTunnel,
  toggleTunnelPlacement,
  tunnelPlacement,
} from "../input/tunnels";
import { $, escapeHtml } from "./dom";
import { entityNamePt, translateReasonPt } from "../i18n/pt-br";

const TUNNEL_ART = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 50V30a22 22 0 0144 0v20h-9V31a13 13 0 00-26 0v19H10z" fill="#6f7a68" stroke="#c8d4be" stroke-width="2" stroke-linejoin="round"/><path d="M22 50V32a10 10 0 0120 0v18H22z" fill="#121814"/><path d="M25 50l4-10h6l4 10" fill="none" stroke="#d8c084" stroke-width="2" stroke-dasharray="3 2"/></svg>`;

export function tunnelMarkup(): string {
  return `<button id="build-tunnel" class="production-button" type="button" aria-label="Construir túnel compartilhado, ${TUNNEL_TILE_COST} créditos por bloco" aria-pressed="false" hidden><span class="unit-symbol" aria-hidden="true">${TUNNEL_ART}</span><strong>Túnel</strong><span class="unit-meta"><span class="unit-cost">◆ ${TUNNEL_TILE_COST}</span><span class="unit-time">/bloco</span></span></button>`;
}

export function bindTunnelControls(): void {
  $("build-tunnel").addEventListener("click", toggleTunnelPlacement);
}

export function updateTunnelPanel(): void {
  const state = observed();
  const button = $<HTMLButtonElement>("build-tunnel");
  button.hidden = view.state.mode === "naval";
  const ready = tunnelReadiness(view.state, 0);
  button.disabled =
    !view.started ||
    view.paused ||
    view.state.outcome !== "playing" ||
    (!placingTunnel() && !ready.ok);
  button.setAttribute("aria-pressed", String(placingTunnel()));
  button.title = ready.ok
    ? "Escolha duas entradas. Apenas Sentinelas e Médicos entram; o inimigo também pode usar o túnel."
    : translateReasonPt(ready.reason);
  const panel = $("tunnel-panel");
  panel.hidden = !view.started || (!state.tunnels.length && !placingTunnel());
  if (panel.hidden) return;
  const { start, hover } = tunnelPlacement();
  const quote =
    start && hover ? tunnelQuote(view.state, 0, start, hover) : undefined;
  let markup = `<h2>Túneis compartilhados</h2><p>Apenas Sentinela / Médico · ${TUNNEL_SPEED_PERCENT}% vel. · inimigos podem entrar</p>`;
  if (placingTunnel())
    markup += `<p id="tunnel-quote">${quote?.ok && "cost" in quote ? `${quote.tiles} blocos × ${TUNNEL_TILE_COST} = ${quote.cost} créditos · ${quote.buildTicks / TICKS_PER_SECOND}s de obra` : "Escolha duas entradas válidas para ver o custo total."}</p>`;
  for (const t of state.tunnels) {
    const first = t.route[0]!,
      last = t.route.at(-1)!;
    const estimatedSeconds = (["soldier", "medic"] as const).map((kind) =>
      (
        (Math.ceil(
          tunnelLength(t.route) /
            Math.max(
              1,
              Math.floor(
                (DEFINITIONS[kind].movement!.speed * TUNNEL_SPEED_PERCENT) /
                  100,
              ),
            ),
        ) +
          1) /
        TICKS_PER_SECOND
      ).toFixed(1),
    );
    const estimate =
      estimatedSeconds[0] === estimatedSeconds[1]
        ? `${estimatedSeconds[0]}s`
        : `${estimatedSeconds[0]}s Sentinela / ${estimatedSeconds[1]}s Médico`;
    const units = state.entities.filter(
      (e) => e.tunnel?.id === t.id && e.health > 0,
    );
    const fighting = state.events.some(
      (e) =>
        e.tunnelId === t.id &&
        e.type === "shot" &&
        view.state.tick - e.tick < 20,
    );
    const remaining = Math.max(
      ...t.entrances.map(
        (id) => view.state.entities.find((e) => e.id === id)?.construction ?? 0,
      ),
    );
    const status = t.collapsed
      ? "Desabado · retornando sobreviventes"
      : remaining
        ? `Construindo · ${Math.ceil(remaining / TICKS_PER_SECOND)} s · protegido de ataques`
        : fighting
          ? "Combate subterrâneo"
          : tunnelOpen(view.state, t)
            ? "Aberto · acesso compartilhado"
            : "Fechado";
    markup += `<div class="tunnel-summary" data-tunnel-id="${t.id}"><strong>Túnel ${t.owner === 0 ? "Azul" : "Vermelho"} · compartilhado</strong><p>${escapeHtml(status)} · ${t.route.length - 2} blocos · ${t.cost} créditos · ${units.length} dentro</p>`;
    markup += `<p>(${Math.floor(first.x / TILE)},${Math.floor(first.y / TILE)}) ↔ (${Math.floor(last.x / TILE)},${Math.floor(last.y / TILE)}) · ~${escapeHtml(estimate)} subterrâneo.</p>`;
    for (const e of units.slice(0, 3)) {
      const transit = e.tunnel!;
      const left =
        transit.entry === 0
          ? tunnelLength(t.route) - transit.progress
          : transit.progress;
      const seconds = Math.ceil(
        left /
          Math.max(
            1,
            Math.floor(
              (DEFINITIONS[e.kind].movement!.speed * TUNNEL_SPEED_PERCENT) /
                100,
            ),
          ) /
          TICKS_PER_SECOND,
      );
      markup += `<p class="tunnel-traveler">${e.owner === 0 ? "Azul" : "Vermelho"} ${escapeHtml(entityNamePt(e.kind))} · ${Math.max(0, e.health)} PV · ${t.collapsed ? "Aguardando espaço na entrada" : left === 0 ? "Aguardando saída" : `~${seconds} s para sair`}</p>`;
    }
    if (units.length > 3)
      markup += `<p>+${units.length - 3} no subterrâneo</p>`;
    markup += "</div>";
  }
  if (panel.innerHTML !== markup) panel.innerHTML = markup;
}
