import { GARRISON } from "@bac/content";
import { garrisonOf, validateCommand } from "@bac/simulation";
import { issue, observed, setSelection, view } from "../game/session";
import { selectedGarrisonId } from "../input/garrison";
import { $ } from "./dom";
import { drawStrongpointPortrait } from "../art/strongpoint";
import { translateReasonPt } from "../i18n/pt-br";

function controls(): HTMLElement {
  let panel = document.getElementById("garrison-panel");
  if (panel) return panel;
  panel = document.createElement("div");
  panel.id = "garrison-panel";
  panel.innerHTML = `<p id="garrison-risk" class="garrison-risk">Desabamento mata todos dentro. Evacue antes da estrutura chegar a zero.</p>
    <p id="garrison-status" role="status"></p>
    <div class="order-actions"><button id="garrison-enter">Guarnercer Sentinelas</button><button id="garrison-exit">Evacuar Sentinelas</button><button id="garrison-attack">Atacar fortificação</button></div>`;
  document.querySelector(".selection-panel")!.append(panel);
  $("garrison-enter").addEventListener("click", () => {
    const id = selectedGarrisonId();
    if (
      id !== null &&
      issue({
        type: "enter-garrison",
        entityIds: [...view.selected],
        garrisonId: id,
      })
    )
      setSelection([]);
  });
  $("garrison-exit").addEventListener("click", () => {
    const id = selectedGarrisonId();
    if (id !== null) issue({ type: "exit-garrison", garrisonId: id });
  });
  $("garrison-attack").addEventListener("click", () => {
    const id = selectedGarrisonId();
    if (id !== null)
      issue({
        type: "attack-garrison",
        entityIds: [...view.selected],
        garrisonId: id,
      });
  });
  return panel;
}

export function updateGarrisonPanel(): void {
  const panel = controls();
  const id = selectedGarrisonId();
  const building = id === null ? undefined : garrisonOf(observed(), id);
  panel.hidden = !building;
  if (!building) return;
  const own = building.owner === 0;
  const ruined = building.health <= 0;
  $("selection-title").textContent = ruined
    ? "Fortificação em ruínas"
    : "Fortificação";
  $("selection-count").textContent = own
    ? `${building.occupants.length}/${GARRISON.capacity}`
    : "—";
  $("selection-description").textContent = ruined
    ? "Em ruínas · não bloqueia mais movimento"
    : own
      ? `${building.occupants.length}/${GARRISON.capacity} Sentinelas · a estrutura absorve o dano externo`
      : building.owner === null
        ? `Neutra · comporta ${GARRISON.capacity} Sentinelas · selecione um esquadrão e depois este prédio`
        : "Ocupada pelo inimigo · ocupantes ocultos";
  $("health-label").textContent = "ESTRUTURA";
  $("health-value").textContent = `${building.health} / ${GARRISON.health}`;
  $("health-fill").style.width =
    `${(100 * building.health) / GARRISON.health}%`;
  for (const id of [
    "selection-shield",
    "shield-track",
    "selection-terrain",
    "selection-upgrade",
    "selection-ability",
    "selection-damage",
    "selection-classes",
  ])
    $(id).hidden = true;
  const ordinary = document.querySelector<HTMLElement>(
    ".selection-panel > .order-actions",
  );
  if (ordinary) ordinary.hidden = true;
  $("garrison-status").textContent = building.exitBlocked
    ? "Saída bloqueada · ocupantes permanecem dentro"
    : own
      ? building.occupants
          .map(
            (unit, index) =>
              `Sentinela ${index + 1}: ${unit.health}/${unit.maxHealth}`,
          )
          .join(" · ")
      : "";
  const paused =
    view.paused ||
    !!view.replay ||
    !view.started ||
    view.state.outcome !== "playing";
  for (const type of ["enter", "exit", "attack"] as const) {
    const button = $<HTMLButtonElement>(`garrison-${type}`);
    button.hidden =
      ruined ||
      (type === "exit" ? !own : type === "attack" ? own : building.owner === 1);
    const command =
      type === "exit"
        ? { type: "exit-garrison" as const, garrisonId: building.id }
        : {
            type:
              type === "enter"
                ? ("enter-garrison" as const)
                : ("attack-garrison" as const),
            entityIds: [...view.selected],
            garrisonId: building.id,
          };
    const result = validateCommand(view.state, {
      ...command,
      playerId: 0,
      tick: view.state.tick,
    });
    button.disabled = paused || !result.ok;
    button.title = paused
      ? "Retome a partida para dar ordens."
      : result.ok
        ? type === "enter"
          ? "A estrutura protege estes Sentinelas, mas o desabamento mata todos dentro."
          : "Dar esta ordem à fortificação selecionada."
        : translateReasonPt(result.reason);
    button.setAttribute("aria-description", button.title);
  }
  const canvas = $<HTMLCanvasElement>("portrait");
  canvas.hidden = false;
  $("portrait-placeholder").hidden = true;
  const team = document.querySelector<HTMLElement>(".portrait-team");
  if (team)
    team.textContent = own
      ? "AZUL"
      : building.owner === 1
        ? "VERMELHO"
        : "NEUTRA";
  canvas.dataset.portrait = "garrison";
  drawStrongpointPortrait(canvas, building.health);
}
