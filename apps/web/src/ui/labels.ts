import { TICKS_PER_SECOND, type Entity, type GameState } from "@bac/shared";
import {
  besideRefinery,
  carriedCreditValue,
  constructionTotal,
  depositKnownOpenTo,
  extractorField,
  inSmoke,
  ironCurtainTicksLeft,
  isAirborne,
  isSetUp,
  siegeStatus,
} from "@bac/simulation";
import {
  CRIPPLED_SPEED_PERCENT,
  DEFINITIONS,
  cargoCapacity,
  hasWeapon,
  isCrippled,
  OBSTACLE_CLEAR_TICKS,
  transportAvailableInMode,
  domainOf,
  THIEF_STEAL_CAP,
  THIEF_STEAL_PERCENT,
} from "@bac/content";
import { entityNamePt } from "../i18n/pt-br";
const SIEGE_LABELS = {
  firing: "Atacando inimigo",
  "needs-spotter": "Segurando fogo · precisa de observador",
} as const;

/**
 * The selection panel's note for a crippled vehicle (#829), so the slowdown
 * is explained in words and not only by the damage smoke. Empty otherwise.
 */
export function crippledNote(entity: Entity): string {
  return isCrippled(entity)
    ? ` · Avariado (${CRIPPLED_SPEED_PERCENT}% da velocidade até ser reparado)`
    : "";
}

/**
 * A Thief's infiltrate order (#830). Once it has arrived beside a Refinery
 * the player can see, it is waiting: it steals as soon as there is something
 * to take (#867). Nothing here reads the victim's bank, so the text never
 * reveals it; only the public Iron Curtain (#810) is named as a reason.
 */
function describeInfiltration(
  thief: Entity,
  refineryId: number,
  state: GameState | undefined,
): string {
  const refinery = state?.entities.find((e) => e.id === refineryId);
  if (refinery && besideRefinery(refinery, thief))
    return refinery.ironCurtain
      ? "Aguardando ao lado da Refinaria inimiga · protegida pela Cortina de Ferro"
      : "Aguardando ao lado da Refinaria inimiga · roubará assim que houver créditos";
  return `Infiltrando Refinaria inimiga · rouba ${THIEF_STEAL_PERCENT}% dos créditos (até ${THIEF_STEAL_CAP}) · aguarda se vazia`;
}

/**
 * The selected entity's activity. With `state`, a siege weapon's attack
 * order also says why it is or is not firing.
 */
export function describeOrder(entity: Entity, state?: GameState): string {
  if (state && (entity.frozenUntil ?? 0) > state.tick)
    return "Congelado · não pode mover nem atirar";
  if (
    entity.kind === "cryo-trooper" &&
    (entity.order.type === "idle" || entity.order.type === "hold-position")
  )
    return "Selecione Tiro Gelado para mirar em uma unidade terrestre inimiga.";
  if (entity.owner === 0 && entity.ambush)
    return "Emboscada armada · mantendo posição e fogo";
  // Under an Iron Curtain (#810): public, like its glow.
  const curtain =
    state && entity.ironCurtain ? ironCurtainTicksLeft(state, entity.owner) : 0;
  if (curtain > 0)
    return `Cortina de Ferro · ${Math.ceil(curtain / TICKS_PER_SECOND)}s · imune a dano`;
  // In a Smoke Screen (#630): it fights only what is in the smoke with it.
  if (
    state &&
    hasWeapon(entity.kind) &&
    !isAirborne(entity) &&
    !entity.tunnel &&
    inSmoke(state, entity)
  )
    return "Na fumaça · não pode atirar além da borda";
  if (entity.order.type === "enter-garrison")
    return "Aproximando-se da fortificação · desabamento mata ocupantes";
  // An Engineer on its way to, or waiting at, a building to capture (#142).
  if (entity.order.type === "capture")
    return "Capturando · toma a estrutura quando abaixo da metade da vida";
  // A Thief on its way to, or waiting beside, an enemy Refinery (#830).
  if (entity.order.type === "infiltrate")
    return describeInfiltration(entity, entity.order.refineryId, state);
  // A vehicle on its way to, or waiting at, a Repair Depot (#747).
  if (entity.order.type === "enter-repair-depot")
    return "Indo para o Depósito de Reparos · aguarda se outro veículo estiver dentro";
  if (entity.order.type === "attack-garrison")
    return state && siegeStatus(state, entity) === "needs-spotter"
      ? "Segurando fogo · precisa de observador"
      : "Atacando fortificação";
  if (entity.tunnel)
    return "Subterrâneo · move a 80% da velocidade · combate no caminho · sai automaticamente";
  // Pinned by an Attack Dog (#423): held in place, still firing.
  const pinned = state ? (entity.pinnedUntil ?? 0) - state.tick : 0;
  if (pinned > 0)
    return `Imobilizado por Cão de Ataque · ${Math.ceil(pinned / TICKS_PER_SECOND)}s · não move, mas atira`;
  if (entity.order.type === "enter-tunnel")
    return "Aproximando-se do túnel compartilhado · viaja até a saída oposta";
  if (entity.kind === "tunnel-entrance" && entity.construction === 0)
    return "Túnel compartilhado · clique direito com Sentinelas ou Médicos para entrar · use Atacar para destruir";
  if (entity.construction > 0) {
    const total = state
      ? constructionTotal(state, entity)
      : DEFINITIONS[entity.kind].buildTicks;
    const done = Math.floor(((total - entity.construction) / total) * 100);
    return `Em construção · ${done}% · ${entity.kind === "tunnel-entrance" ? "protegido contra ataques até ambas as entradas ficarem prontas" : "inativo até concluir"}`;
  }
  if (entity.repair)
    return `Reparando · ${Math.max(1, Math.ceil(entity.repair.remaining / TICKS_PER_SECOND))}s restantes`;
  if (entity.kind === "repair-depot") {
    // The enemy's view never carries the vehicle inside (#747).
    if (entity.owner !== 0)
      return "Depósito de Reparos inimigo · repara veículos";
    const inside = entity.repairBay;
    if (!inside)
      return "Vazio · clique direito nele com veículos avariados para reparar";
    const percent = Math.floor((inside.health / inside.maxHealth) * 100);
    return `Reparando ${entityNamePt(inside.kind)} · ${percent}% · sai quando completo`;
  }
  if (entity.kind === "storm-beacon")
    return (entity.charge ?? 0) > 0
      ? `Carregando tempestade · pronto em ${Math.ceil((entity.charge ?? 0) / TICKS_PER_SECOND)} s`
      : "Tempestade pronta · Chame a tempestade em qualquer lugar";
  if (entity.kind === "wall")
    return "Barreira passiva · bloqueia unidades terrestres";
  if (entity.uav) return describeUav(entity, state);
  const seats = DEFINITIONS[entity.kind].transport?.capacity;
  if (seats && transportAvailableInMode(entity.kind, state?.mode)) {
    if (domainOf(entity.kind) === "water")
      return entity.owner === 0
        ? `Sentinelas a bordo ${entity.passengers?.length ?? 0}/${seats} · Desembarque perto da margem`
        : "Embarcação inimiga · Passageiros ocultos";
    return describeTransport(entity, seats);
  }
  if (entity.kind === "port" && state?.mode === "naval")
    return "Base naval · Treina Colheitadeiras e recebe cristais";
  if (DEFINITIONS[entity.kind].behavior === "defense") {
    const { targets } = DEFINITIONS[entity.kind];
    // An air-only battery never fires at the ground, so it says what it hits.
    return targets?.length === 1 && targets[0] === "air"
      ? "Vigiando · abate aeronaves no alcance"
      : "Vigiando · atira em inimigos no alcance";
  }
  if (entity.kind === "refinery") return "Ativa · aceita entregas de cristais";
  if (entity.kind === "observation-tower")
    return `Vigiando · revela ${DEFINITIONS[entity.kind].vision / 1000} blocos ao redor`;
  if (entity.kind === "crystal-extractor") {
    const field = state && extractorField(state, entity);
    if (!field || field.amount <= 0)
      return "Esgotado · campo de cristais vazio";
    // Territory (#365): judged from exploration, like a Harvester's order.
    return depositKnownOpenTo(state, entity.owner, field)
      ? `Extraindo · ${field.amount.toLocaleString("pt-BR")} cristais restantes`
      : "Pausado · campo de cristais em território inimigo";
  }
  if (entity.kind === "headquarters")
    return entity.queue.length
      ? "Produção ativa · clique direito no chão para definir ponto de encontro"
      : "Aguardando ordens · clique direito no chão para definir ponto de encontro";
  if (entity.order.type === "harvest") {
    const capacity = cargoCapacity(entity.kind);
    const value = carriedCreditValue(entity);
    const valueNote = value > entity.cargo ? ` (${value} cr)` : "";
    return entity.order.delivery || entity.cargo >= capacity
      ? `Retornando recursos · ${entity.cargo}/${capacity} carregados${valueNote}`
      : `Colhendo · ${entity.cargo}/${capacity} carregados${valueNote}`;
  }
  if (entity.order.type === "return-cargo") {
    const capacity = cargoCapacity(entity.kind);
    const value = carriedCreditValue(entity);
    const valueNote = value > entity.cargo ? ` (${value} cr)` : "";
    return `Retornando carga · ${entity.cargo}/${capacity} carregados${valueNote}`;
  }
  if (entity.order.type === "clear") {
    if (entity.clearProgress > 0) {
      const done = Math.min(
        100,
        Math.floor((entity.clearProgress / OBSTACLE_CLEAR_TICKS) * 100),
      );
      return `Limpando obstáculo · ${done}%`;
    }
    return "Movendo para limpar obstáculo";
  }
  if (entity.order.type === "escort")
    return `Escoltando Colheitadeira #${entity.order.targetId}`;
  if (entity.order.type === "attack") {
    const siege = state && siegeStatus(state, entity);
    return siege ? SIEGE_LABELS[siege] : "Atacando inimigo";
  }
  if (entity.order.type === "attack-move")
    return "Avançando · ataca ao avistar inimigo";
  if (entity.order.type === "patrol")
    return entity.order.returning
      ? "Patrulhando · retornando"
      : "Patrulhando · ida";
  if (entity.order.type === "hold-position")
    return "Mantendo posição · atira no alcance";
  if (entity.order.type === "move") return "Movendo para o destino";
  if (entity.order.type === "board-cable-car")
    return "Embarcando no teleférico";
  // A weapon that needs setting up (#253) says so while it cannot fire yet.
  if (state && DEFINITIONS[entity.kind].setupTicks && !isSetUp(state, entity))
    return "Montando arma · não atira enquanto monta";
  if (DEFINITIONS[entity.kind].behavior === "intercept")
    return "Aguardando ordens · clique direito em Tanque ou infantaria inimiga";
  return hasWeapon(entity.kind)
    ? "Em espera · revida se atacada"
    : "Aguardando ordens";
}
export const unitName = (entity: Entity): string => entityNamePt(entity.kind);

/** A Troop Transport's load and what the player can do with it (#392). */
function describeTransport(entity: Entity, seats: number): string {
  const aboard = entity.passengers?.length ?? 0;
  const moving =
    entity.order.type === "move" || entity.order.type === "attack-move";
  return `${moving ? "Dirigindo" : "Pronto"} · Sentinelas a bordo ${aboard}/${seats} · clique direito nele com Sentinelas selecionados para embarcar · Desembarcar libera`;
}

/**
 * A UAV's state (#589): where it is in its loiter, strike and rearm cycle,
 * with the munitions it has left.
 */
function describeUav(entity: Entity, state?: GameState): string {
  const uav = entity.uav!;
  const load = DEFINITIONS[entity.kind].munitions!.load;
  const munitions = `Munição ${uav.munitions}/${load}`;
  if (uav.rearmUntil !== null) {
    const left = state
      ? Math.max(0, Math.ceil((uav.rearmUntil - state.tick) / TICKS_PER_SECOND))
      : undefined;
    return left === undefined
      ? `Recarregando · ${munitions}`
      : `Recarregando · ${left}s · ${munitions}`;
  }
  if (uav.returning) return `Voltando para recarregar · ${munitions}`;
  if (entity.order.type === "attack") return `Atacando · ${munitions}`;
  if (entity.order.type !== "idle") return `Voando para posição · ${munitions}`;
  return uav.loiter
    ? `Sobrevoando · ${munitions} · clique direito em alvo terrestre para atacar`
    : `Em espera · ${munitions} · clique direito para enviar a uma área`;
}
