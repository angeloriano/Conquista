import {
  CRIPPLED_HEALTH_PERCENT,
  CRIPPLED_SPEED_PERCENT,
  THIEF_STEAL_CAP,
  THIEF_STEAL_PERCENT,
  UNIT_KINDS,
  canBeCrippled,
} from "@bac/content";
import { entityNamePt } from "../i18n/pt-br";
import { escapeHtml } from "./dom";

/**
 * Field manual entries for rules that change what units do without a button
 * of their own (#866). Every number and the list of affected vehicles come
 * from the content package, so retuning a rule keeps the manual correct.
 */

/** The trainable units `canBeCrippled` accepts, by name, in roster order. */
export function crippledVehicleNames(): string[] {
  return UNIT_KINDS.filter(canBeCrippled).map((kind) => entityNamePt(kind));
}

/** "A, B ou C". */
function orList(names: readonly string[]): string {
  return names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} ou ${names.at(-1)}`;
}

/** The Thief (#830): how to send it and what a successful theft does. */
export function thiefManualEntry(): string {
  return `<dt>Ladrão → Refinaria inimiga</dt><dd>Selecione Ladrões e clique com o botão direito em uma Refinaria inimiga concluída e visível. Cada Ladrão caminha até ela, rouba ${THIEF_STEAL_PERCENT}% dos créditos daquele jogador (arredondado para baixo, no máximo ${THIEF_STEAL_CAP}) e é consumido; os créditos são somados aos seus. Enquanto o inimigo não tiver créditos ou uma Cortina de Ferro cobrir a Refinaria, ele aguarda ao lado e tenta novamente. Se a Refinaria for destruída ou capturada antes, ele para onde está. É desarmado e frágil: qualquer unidade armada ou Cão de Ataque o detém no caminho, então infiltre-o longe do exército adversário.</dd>`;
}

/** Crippled vehicles (#829): who is affected, below what health, how slow. */
export function crippledManualEntry(): string {
  const names = escapeHtml(orList(crippledVehicleNames()));
  return `<dt>Veículos avariados</dt><dd>Um veículo terrestre (${names}) abaixo de ${CRIPPLED_HEALTH_PERCENT}% da vida máxima fica avariado: move-se a ${CRIPPLED_SPEED_PERCENT}% da velocidade (${100 - CRIPPLED_SPEED_PERCENT}% mais lento) até recuperar pelo menos ${CRIPPLED_HEALTH_PERCENT}% de vida, por exemplo em uma Oficina de Reparos. Exatamente em ${CRIPPLED_HEALTH_PERCENT}% ainda se move na velocidade total. Os detalhes de seleção mostram Avariado. A lentidão acumula com chuva e terreno, e o veículo avariado fica para trás sem atrasar o grupo. Coletores nunca ficam avariados, assim um coletor ferido não trava sua economia, nem embarcações.</dd>`;
}
