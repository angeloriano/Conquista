import { targetingScatteredAirstrike } from "../input/airstrike";
import type { ConstructibleKind, Entity } from "@bac/shared";
import { DEFINITIONS, hasWeapon, isHarvester } from "@bac/content";
import { canEnterRepairDepot, canRideCableCar, isUnit } from "@bac/simulation";
import { view } from "../game/session";
import { targetingClearObstacle } from "../input/clearing";
import { settings, updateSettings } from "../settings";
import { targetingDrone } from "../input/drone";
import { lineDeployPhase } from "../input/line-deploy";
import { planningRecon, reconWaypoints } from "../input/recon";
import { $ } from "./dom";
import { placingTunnel } from "../input/tunnels";
import { unarmedUnitHint } from "./unarmed-unit-hint";

export function bindControlHint(): void {
  const toggle = $("toggle-control-hint");
  toggle.addEventListener("click", () =>
    updateSettings({ showControlHints: !settings().showControlHints }),
  );
  // The hint's width follows the window and the top bar's contents, so
  // check again whether it is cut off whenever its size changes.
  const hint = $("control-hint");
  new ResizeObserver(() => markClamped(hint)).observe(hint);
}

/**
 * A hint cut off at two lines (#465) can be focused, and hovering, tapping
 * or focusing it from the keyboard shows the full instruction (#466). A hint
 * that fits keeps out of the tab order.
 */
function markClamped(hint: HTMLElement): void {
  const text = hint.querySelector<HTMLElement>(".topbar-hint-text")!;
  const clamped = !hint.hidden && text.scrollHeight > text.clientHeight + 1;
  hint.classList.toggle("clamped", clamped);
  if (clamped) hint.tabIndex = 0;
  else hint.removeAttribute("tabindex");
}

function nextAction(
  selected: Entity[],
  airstrike: boolean,
  placement: ConstructibleKind | undefined,
): string {
  if (placingTunnel())
    return "Escolha duas entradas para ver o preço do túnel. Ambos os lados podem entrar. Esc cancela.";
  if (selected.length && selected.every((e) => e.tunnel))
    return "Tropas no subsolo lutam pelo caminho e saem automaticamente.";
  if (selected.length === 1 && selected[0]?.kind === "tunnel-entrance")
    return "Clique com o botão direito nesta entrada com Sentinelas ou Médicos para viajar. O inimigo também pode usar. E ativa ataque contra entrada inimiga.";
  if (targetingScatteredAirstrike())
    return "Marque três blocos e confirme o ataque. Esc cancela.";
  if (airstrike) return "Clique no centro do ataque aéreo. Esc cancela.";
  if (targetingDrone())
    return "Clique em terreno explorado para lançar o drone de ataque. Esc cancela.";
  if (planningRecon())
    return reconWaypoints().length < 2
      ? "Clique em 2–4 pontos de rota para o drone de reconhecimento. Esc cancela."
      : "Clique em outro ponto ou pressione Enter para lançar. Esc cancela.";
  if (placement === "port")
    return "Clique em terreno aberto na margem de água para construir o Porto. Esc cancela.";
  if (placement)
    return placement === "refinery"
      ? "Clique em terreno explorado perto de cristais ativos para construir. Esc cancela."
      : placement === "crystal-extractor"
        ? "Clique em um local ao lado de um campo de cristais livre para construir. Esc cancela."
        : "Clique em terreno aberto perto do Quartel-General para construir. Esc cancela.";
  if (targetingClearObstacle())
    return "Clique em um obstáculo de rocha para limpar. Esc cancela.";
  const linePhase = lineDeployPhase();
  if (linePhase === "armed")
    return "Clique no início da linha de formação. Botão direito ou Esc cancela.";
  if (linePhase === "picking-end")
    return "Clique no fim da linha para posicionar. Botão direito ou Esc cancela.";
  if (linePhase === "dragging")
    return "Solte o botão direito do mouse para posicionar na linha. Clique esquerdo ou Esc cancela.";
  if (view.patrolMode)
    return "Clique na outra ponta da rota de patrulha. Esc cancela.";
  if (view.attackMode)
    return selected.some(isUnit)
      ? "Clique em um destino para mover atacando. Esc cancela."
      : "Pressione Esc para sair do ataque em movimento e selecione suas unidades.";
  if (selected.length === 1 && selected[0]?.kind === "port")
    return "Treine Lanchas Canhoneiras na produção do Porto. Navios navegam apenas na água e sob pontes.";
  if (
    selected.length === 1 &&
    selected[0]?.kind === "repair-depot" &&
    selected[0].owner === 0
  )
    return "Selecione veículos danificados e clique com o botão direito nesta Oficina de Reparos para consertá-los um por vez.";
  if (selected.length === 1 && selected[0]?.kind === "headquarters")
    return "Treine unidades na produção da base. Botão direito no chão define ponto de encontro das tropas.";
  if (
    selected.length > 0 &&
    selected.every((e) => DEFINITIONS[e.kind].behavior === "intercept")
  )
    return "Clique com o botão direito em Tanque ou infantaria inimiga para interceptar. Botão direito no chão move. X cancela.";
  if (view.state.map.cableCar && selected.some(canRideCableCar))
    return "Clique com o botão direito em uma estação de teleférico para embarcar infantaria, ou no chão para mover. X: parar.";
  // Damaged vehicles with a finished Repair Depot of yours to go to (#747).
  if (
    selected.some((e) => canEnterRepairDepot(e) && e.health < e.maxHealth) &&
    view.state.entities.some(
      (e) => e.owner === 0 && e.kind === "repair-depot" && e.construction === 0,
    )
  )
    return "Clique com o botão direito na Oficina de Reparos para consertar veículos danificados, no chão para mover ou no inimigo para atacar.";
  if (selected.some((e) => isUnit(e) && hasWeapon(e.kind)))
    return "Botão direito no chão move ou no inimigo ataca. E: mover atacando. Shift + 1–9: salvar grupo.";
  if (selected.some((e) => isHarvester(e.kind)))
    return "Botão direito nos cristais coleta ou no chão move.";
  if (selected.some((e) => e.kind === "bulldozer"))
    return "Botão direito em rocha para limpar, ou pressione C para mirar.";
  const unarmed = unarmedUnitHint(selected);
  if (unarmed) return unarmed;
  return "Clique em uma unidade para selecionar. Shift + clique adiciona ou remove; arraste para selecionar um grupo.";
}

export function updateControlHint(
  selected: Entity[],
  airstrike: boolean,
  placement: ConstructibleKind | undefined,
): void {
  const toggle = $("toggle-control-hint");
  const hint = $("control-hint");
  const inPlay =
    view.started && !view.paused && view.state.outcome === "playing";
  const expanded = settings().showControlHints;
  toggle.hidden = !inPlay;
  hint.hidden = !inPlay || !expanded;
  const label = expanded
    ? "Ocultar dica de comando"
    : "Mostrar dica de comando";
  if (toggle.textContent !== label) toggle.textContent = label;
  toggle.setAttribute("aria-expanded", String(expanded));
  if (hint.hidden) return;
  const message = nextAction(selected, airstrike, placement);
  const text = hint.querySelector<HTMLElement>(".topbar-hint-text")!;
  if (text.textContent !== message) {
    text.textContent = message;
    hint.querySelector<HTMLElement>(".topbar-hint-full")!.textContent = message;
    markClamped(hint);
  }
}
