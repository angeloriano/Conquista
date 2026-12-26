import { TICKS_PER_SECOND, type UnitKind } from "@bac/shared";
import {
  DEFINITIONS,
  producerKindOf,
  THIEF_STEAL_CAP,
  THIEF_STEAL_PERCENT,
} from "@bac/content";
import { escapeHtml } from "./dom";
import {
  entityDescriptionPt,
  entityNamePt,
  entityPluralPt,
} from "../i18n/pt-br";
import { ARMOR_LABELS_PT, WEAPON_LABELS_PT } from "./damage-class-text";
import { groupProductionUnits } from "./production-groups";

const TANK_ARMOR = DEFINITIONS.tank.directionalArmor!;
const DOG_PIN = DEFINITIONS["attack-dog"].pin!;

/**
 * Hand-written Field manual advice: how to use a unit or what it is good
 * against. Optional on purpose: every trainable unit gets an entry generated
 * from its definition whether or not it has a tip, so a new unit can never be
 * missing from the manual (#346).
 */
export const TIPS: Partial<Record<UnitKind, string>> = {
  tank: `Custa mais e demora mais para construir que um Sentinela, mas causa muito mais dano. Sua blindagem depende de onde vem o tiro direto: recebe ${TANK_ARMOR.front}% pela frente, ${TANK_ARMOR.side}% pelos lados e ${TANK_ARMOR.rear}% pela traseira. A divisa branca na frente mostra para onde o chassi aponta; ela só gira quando o Tanque se move, não ao mirar. Dano em área ignora a direção.`,
  engineer:
    "Com Engenheiros selecionados, clique com o botão direito em uma construção inimiga (exceto Quartel-General ou entrada de túnel). Com metade da vida ou mais, eles aguardam ao lado. Abaixo da metade da vida, o primeiro Engenheiro que chegar é consumido e a construção passa para você com a vida restante. Uma construção capturada em território inimigo só pode ser vendida quando o terreno passar a ser seu. Enfraqueça o alvo antes e escolte os Engenheiros.",
  // The Thief (#830).
  thief: `Com Ladrões selecionados, clique com o botão direito em uma Refinaria inimiga concluída. Cada Ladrão que chega lá rouba ${THIEF_STEAL_PERCENT}% dos créditos daquele jogador, até ${THIEF_STEAL_CAP}, e é consumido; se não houver créditos, aguarda ao lado da Refinaria. É desarmado e frágil, então qualquer unidade armada ou Cão de Ataque o detém: passe longe do exército inimigo e proteja suas próprias Refinarias. Ele não captura construções; use Engenheiros para isso.`,
  "attack-dog": `Frágil e morde apenas infantaria inimiga. A mordida imobiliza o alvo por ${DOG_PIN.ticks / TICKS_PER_SECOND} segundos: ele continua atirando, mas não pode se mover. Um anel vermelho e um contador IMOBILIZADO marcam o alvo. Depois disso, nenhum cão pode imobilizá-lo novamente por ${DOG_PIN.immunityTicks / TICKS_PER_SECOND} segundos.`,
  "rpg-soldier":
    "Seus foguetes atingem Tanques, Artilharias e Colheitadeiras inimigas, além de construções quando você ordenar, mas nunca atiram em infantaria. Clicar com o botão direito em infantaria inimiga com Soldados RPG selecionados faz com que acompanhem o grupo sem atirar nela.",
  grenadier:
    "Cada granada explode no alvo e causa dano em área a unidades e construções terrestres, nunca às suas unidades nem a alvos aéreos. Recarrega mais devagar que um Sentinela, sendo ideal contra grupos.",
  "heavy-harvester":
    "Sua blindagem reduz tiros de rifle pela metade, mas custa mais e coleta na mesma velocidade que uma Colheitadeira comum — compensa em campos de cristais distantes, onde faz menos viagens. Tanques e outros canhões ainda a vencem.",
  artillery:
    "Atinge unidades e construções inimigas pelo mapa sempre que uma de suas unidades ou construções as estiver vendo no momento. Clique com o botão direito em um inimigo para priorizá-lo.",
  "shielded-sentinel": `Seu escudo de ${DEFINITIONS["shielded-sentinel"].shield} pontos não recarrega; o dano excedente atinge a vida.`,
  "machine-gunner":
    'Atira apenas depois de parar por um instante para se posicionar (o status mostra "Posicionando" até concluir), e todo movimento desfaz o posicionamento. Posicionado, segura uma linha contra infantaria; Tanques têm mais alcance e ignoram seus disparos.',
  "flak-truck":
    "Ataca somente alvos aéreos (Helicópteros de Ataque, Drones Antitanque e Drones de Ataque) e não dispara contra solo ou construções; mantenha tropas terrestres por perto para protegê-lo.",
};

export interface RosterEntry {
  kind: UnitKind;
  name: string;
  text: string;
}

const producerName = (kind: UnitKind) =>
  producerKindOf(kind) === "port" ? "um Porto" : "seu Quartel-General";

/**
 * One Field manual entry per trainable unit, in the sidebar's production
 * order. The facts (armor, weapon, cost, producer) come from the definition,
 * so they cannot drift from the game the way hand-written text did (#385).
 */
export function unitRoster(): RosterEntry[] {
  return groupProductionUnits().flatMap(({ kinds }) =>
    kinds.map((kind) => {
      const def = DEFINITIONS[kind];
      // The Anti-Tank Drone has no weapon class: it damages by crashing.
      const weapon = def.weapon
        ? WEAPON_LABELS_PT[def.weapon.class]
        : def.behavior === "intercept"
          ? "Impacto único"
          : "Desarmado";
      const facts = `Blindagem ${ARMOR_LABELS_PT[def.armor].toLowerCase()} · ${weapon} · ◆ ${def.cost} em ${producerName(kind)}.`;
      const tip = TIPS[kind];
      return {
        kind,
        name: entityNamePt(kind),
        text: [`${entityDescriptionPt(kind)}.`, tip, facts]
          .filter(Boolean)
          .join(" "),
      };
    }),
  );
}

/** The roster as `<dt>`/`<dd>` pairs for the Field manual's searchable list. */
export function unitRosterHtml(): string {
  return unitRoster()
    .map(
      ({ kind, name, text }) =>
        `<dt data-unit="${kind}">${escapeHtml(name)}</dt><dd>${escapeHtml(text)}</dd>`,
    )
    .join("\n      ");
}

/**
 * The main-menu briefing's production line.
 */
export function productionBriefing(): string {
  const atHeadquarters = unitRoster().filter(
    ({ kind }) => producerKindOf(kind) === "headquarters",
  );
  const named = [entityPluralPt("soldier"), entityPluralPt("tank")];
  const more = atHeadquarters.length - named.length;
  return more > 0
    ? `Produza ${named[0]}, ${named[1]} e mais ${more} tipos de unidades no seu Quartel-General.`
    : `Produza ${named[0]} e ${named[1]} no seu Quartel-General.`;
}
