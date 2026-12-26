import { pieceStats } from "./piece-stats";
import {
  TICKS_PER_SECOND,
  TILE,
  type ArmorClass,
  type EntityKind,
  type WeaponClass,
} from "@bac/shared";
import {
  BASE_PRICE_HARVESTERS,
  THIEF_STEAL_CAP,
  THIEF_STEAL_PERCENT,
  DRONE_INFANTRY_IMPACT,
  DAMAGE_PERCENT,
  DEFINITIONS,
  FOOTPRINT,
  cargoCapacity,
  HARVEST_AMOUNT,
  HARVEST_TICKS,
  HEADQUARTERS_CLEARANCE_TILES,
  HARVESTER_PRICE_STEP,
  HARVEST_CAPACITY,
  HEALERS,
  OBSTACLE_CLEAR_TICKS,
  REFINERY_RADIUS_TILES,
  REPAIR_STATIONS,
  isBuildingKind,
  isConstructibleKind,
  SCAN_COST,
  SCAN_TICKS,
  STORM_CHARGE_TICKS,
  STORM_RADIUS_TILES,
  TUNNEL_TILE_COST,
  TUNNEL_BUILD_TICKS_PER_TILE,
  isHarvester,
  SELL_REFUND_RATIO,
} from "@bac/content";
import { canTarget } from "@bac/simulation";
import {
  ARMOR_LABELS_PT,
  WEAPON_LABELS_PT,
  weaponNote,
} from "./damage-class-text";
import { entityDescriptionPt, entityNamePt } from "../i18n/pt-br";
import { countWord } from "./number-words";

/**
 * Almanac entries derived from the merged content definitions, so new kinds
 * appear automatically and numbers never drift from the game. Values are
 * converted for players: ticks → seconds, world units → tiles.
 */

export interface AlmanacStat {
  label: string;
  value: string;
}

export interface AlmanacEntry {
  kind: EntityKind;
  name: string;
  group: "Troops" | "Buildings";
  /** When and why to use it: the first thing a player reads. */
  role: string;
  /** Three or four numbers that drive the buying decision. */
  headline: AlmanacStat[];
  /** The remaining figures, for players who want to compare closely. */
  details: AlmanacStat[];
  /** How to read a figure that could mislead, shown with the details. */
  note?: string;
}

/**
 * Decision-oriented role text. Kinds without an entry fall back to their
 * definition's description, so adding a unit never breaks the almanac;
 * contributors adding a kind should add a role sentence here.
 */
const ROLES: Partial<Record<EntityKind, string>> = {
  "jet-ski":
    "Um batedor e invasor naval rápido e barato. Seu Sentinela atira contra embarcações e alvos na costa, mas seu casco leve não aguenta troca de tiros contra uma Lancha Canhoneira. Construído apenas em um Porto na Guerra Naval.",
  warship:
    "Seu navio de assalto naval pesado. Custa mais que os outros barcos e demora para construir, mas a blindagem pesada e o canhão de longo alcance ajudam a quebrar defesas costeiras. Escolte com embarcações rápidas. Construído apenas em um Porto na Guerra Naval.",
  soldier:
    "Sua tropa terrestre básica. Barato e rápido para treinar: produza em massa para atacar, segurar terreno ou escoltar Colheitadeiras, e combine com Caminhões Antiaéreos contra ataques aéreos.",
  tank: "Seu atacante terrestre pesado. Custa mais que o triplo de um Sentinela e leva o triplo do tempo para construir, mas aguenta muito mais dano e dispara tiros bem mais fortes: lidere ataques ou quebre torretas, e leve escolta antiaérea contra aeronaves. Mantenha a frente voltada para o inimigo: tiros diretos na traseira causam o dobro do dano em comparação à frente, então flanquear vence a troca. Em movimento, esmaga soldados inimigos no caminho, inclusive os blindados. Infantaria pode desviar ou se abrigar em trincheiras; aliados, unidades embarcadas e Cães de Ataque ficam seguros. Parado nunca esmaga.",
  "anti-tank-drone":
    "Voa sobre o terreno. Clique com o botão direito em um Tanque inimigo para acerto único, ou em Sentinela, Sentinela Blindado ou Médico inimigo para atingir um grupo de infantaria. Caminhões Antiaéreos e Torretas podem abatê-lo; o drone é consumido no impacto.",
  "shielded-sentinel": `Uma variante terrestre resistente do Sentinela. Seu escudo de ${DEFINITIONS["shielded-sentinel"].shield} pontos não recarrega e o dano excedente passa para a vida, ideal para absorver a rajada inicial.`,
  aircraft:
    "Uma aeronave armada pesada que voa sobre rochas, construções e tropas terrestres e dispara salvas de foguetes que atingem inimigos próximos ao alvo. Caça muito bem Tanques e Colheitadeiras sem escolta e enfrenta outros voadores com metralhadora leve. Unidades terrestres comuns não conseguem atingi-la: tropas e defesas com alvos aéreos (como Caminhões Antiaéreos, Lanchas Canhoneiras e Torretas) podem respondê-la, e minas e ataques aéreos não a acertam. Quando abatida, cai girando e os destroços atingem tudo embaixo, inclusive aliados.",
  "flak-truck":
    "Sua escolta antiaérea móvel. Rápido o bastante para acompanhar exércitos terrestres e com longo alcance para deter Helicópteros de Ataque, Drones Antitanque e Drones de Ataque. Atinge apenas alvos aéreos e tem blindagem leve, então tropas terrestres e Soldados RPG podem eliminá-lo para abrir seu exército a ataques aéreos.",
  uav: `Observador de grande altitude com ataque próprio: envie a uma área e ele circula por lá, revelando tudo que sobrevoa. Nunca atira sozinho: clique com o botão direito em um alvo terrestre e ele gasta uma de suas ${DEFINITIONS.uav.munitions!.load} munições por disparo. Quando acabam, voa para casa, recarrega no Quartel-General e volta à órbita; Retornar para recarregar o envia antes. Apenas Helicópteros de Ataque e Domos de Ferro conseguem alcançá-lo.`,
  "troop-transport": `Um jipe rápido, frágil e desarmado que transporta até ${countWord(DEFINITIONS["troop-transport"].transport!.capacity)} Sentinelas pelo mapa. Clique com o botão direito nele com Sentinelas selecionados para embarcar; selecione-o e pressione Desembarcar para colocá-los em blocos livres ao redor. Ele nunca atira e, se for destruído, os Sentinelas saem com metade da vida — ou se perdem caso não haja espaço.`,
  artillery:
    "Peça de cerco móvel que atinge a base inimiga a partir do território aliado. Clique com o botão direito em um inimigo para priorizá-lo durante o longo ciclo de recarga.",
  "machine-gunner":
    "Segura a linha contra infantaria. Depois de ficar parado um instante, se posiciona e dispara uma rajada contínua que vence avanços de Sentinelas com um pouco mais de alcance. Não atira em movimento e precisa se posicionar após cada deslocamento; seus tiros ricocheteiam na blindagem pesada de um Tanque, e Tanques têm mais alcance, então pegue-o em movimento ou traga veículos.",
  medic:
    "Mantém seu esquadrão vivo. Atira em inimigos terrestres atrás dos Sentinelas, e cada disparo cura os aliados mais feridos no raio de cura. Entre combates — ou sob ataque aéreo — continua tratando feridos.",
  engineer:
    "Vira as defesas do inimigo contra ele. Soldado barato, lento e desarmado que captura construções inimigas abaixo da metade da vida: clique com o botão direito nela, e o primeiro Engenheiro que chegar é consumido e a construção muda de lado com a vida atual. Não captura Quartéis-Generais, entradas de túnel nem obras inacabadas, e torres capturadas em terreno inimigo não podem ser vendidas lá. Enfraqueça o alvo antes e escolte os Engenheiros.",
  // The Thief (#830): a raid on the economy, separate from capture.
  thief: `Ataca a economia inimiga. Soldado barato, frágil e desarmado: clique com o botão direito em uma Refinaria inimiga concluída e ele entra, roubando ${THIEF_STEAL_PERCENT}% dos créditos daquele jogador, até ${THIEF_STEAL_CAP}, sendo consumido. Se o inimigo não tiver créditos, aguarda ao lado até ter. Qualquer unidade armada ou Cão de Ataque o detém no caminho, então proteja suas Refinarias. Nunca captura construções; isso é trabalho do Engenheiro.`,
  "attack-dog": `Cão barato, rápido e frágil que morde infantaria inimiga. A mordida causa pouco dano, mas imobiliza o soldado por ${DEFINITIONS["attack-dog"].pin!.ticks / TICKS_PER_SECOND} segundos: ele não pode se mover, embora continue atirando. Depois disso, nenhum cão pode imobilizar esse soldado por ${DEFINITIONS["attack-dog"].pin!.immunityTicks / TICKS_PER_SECOND} segundos. Envie contra uma infantaria perigosa para suas tropas focarem ou passarem; nunca morde veículos ou construções.`,
  "rpg-soldier":
    "Caça veículos. Seus foguetes atingem automaticamente apenas Tanques, Caminhões Antiaéreos, Artilharias e Colheitadeiras, além de construções sob ordem direta, mas nunca atiram contra infantaria — mantenha Sentinelas por perto. Tem mais alcance que um Tanque, mas recarrega devagar: um Tanque que avance para cima dele, ou infantaria, ainda vence.",
  "cryo-trooper":
    "Usa Disparo Congelante parado para imobilizar temporariamente uma unidade terrestre inimiga.",
  grenadier:
    "Dispersa grupos. Cada granada explode no alvo e fere todos os inimigos na área, unidades e construções, mas nunca suas próprias tropas. Lança na mesma distância do tiro de um Sentinela, enquanto Tanques, Médicos, Torretas, Torres de Sniper e Artilharias têm maior alcance, e recarrega devagar — então envie contra infantaria agrupada e mantenha longe de Tanques e defesas.",
  harvester:
    "Sua fonte de renda. Coleta cristais e os entrega automaticamente, então cada Colheitadeira extra aumenta seus créditos por minuto. Não consegue lutar, portanto proteja-a.",
  bulldozer: `Veículo pesado de engenharia. Clique com o botão direito em um obstáculo de rocha ou trincheira inimiga (ou pressione C) para limpar após ${countWord(OBSTACLE_CLEAR_TICKS / TICKS_PER_SECOND)} segundos de trabalho. Abre rotas para veículos; tropas em uma trincheira limpa permanecem no local sem cobertura. Desarmado, escolte próximo à frente.`,
  "pontoon-bridgelayer":
    "Veículo tático de pontes. Implanta pontes flutuantes temporárias sobre canais estreitos de água para tropas terrestres flanquearem ou contornarem passagens destruídas. Desarmado e vulnerável durante a implantação.",
  "heavy-harvester": `A Colheitadeira 3000 Pro Max, uma Colheitadeira Pesada. Carrega ${countWord(cargoCapacity("heavy-harvester") / HARVEST_CAPACITY)} cargas por viagem, fazendo menos idas lentas a campos distantes, e sua blindagem pesada resiste a tiros de rifle. É mais lenta e bem mais cara, e coleta na mesma velocidade que uma Colheitadeira comum, então perto da base uma Colheitadeira normal rende o mesmo por bem menos.`,
  headquarters:
    "Sua base. Produz todas as unidades terrestres/aéreas e recebe entregas de cristais. Se cair, a partida termina em derrota.",
  "observation-tower":
    "Olhos, não armas. Revela um amplo círculo ao redor quando concluída, permitindo ver ataques às suas Colheitadeiras ou base bem antes de chegarem. Não atira de volta, então posicione onde seu exército possa responder ao que ela avistar. O terreno já revelado permanece revelado após sua queda.",
  "repair-depot": `Um hangar ${FOOTPRINT["repair-depot"] * 2 + 1}×${FOOTPRINT["repair-depot"] * 2 + 1}, grande o bastante para Artilharias, que mantém seus veículos em combate. Clique com o botão direito nela com Tanques, Colheitadeiras ou outros veículos terrestres danificados: um por vez entra, é consertado de graça fora de vista e sai inteiro enquanto os outros aguardam ao lado. Construa longe da linha de frente: qualquer veículo dentro é perdido se a Oficina cair.`,
  "crystal-extractor": `Uma máquina de dinheiro exposta. Construa dentro de ${DEFINITIONS["crystal-extractor"].extractor!.rangeTiles} blocos de um campo de cristais sem outro extrator; ao terminar, extrai ${DEFINITIONS["crystal-extractor"].extractor!.amount} cristais a cada ${DEFINITIONS["crystal-extractor"].extractor!.intervalTicks / TICKS_PER_SECOND} segundos e credita direto na conta, sem viagens de Colheitadeira. Nunca muda de campo: quando o campo acaba, fica esgotado — venda-o então. Custa caro e não pode fugir, então proteja ou espere ataques.`,
  refinery:
    "Ponto avançado de entrega para suas Colheitadeiras. Construa perto dos cristais para encurtar viagens e escolte se a expansão ficar exposta.",
  turret:
    "Arma fixa que protege sua base contra solo e ar. Posicione onde os ataques chegam; oferece antiaérea básica para a base, embora Caminhões Antiaéreos tenham mais alcance e dano contra voadores, e um grupo terrestre grande ainda a derrube.",
  "storm-beacon": `Seu trunfo de fim de jogo. Após construído, carrega por ${countWord(STORM_CHARGE_TICKS / (60 * TICKS_PER_SECOND))} minutos e então invoca uma tempestade elétrica em qualquer quadrado ${STORM_RADIUS_TILES * 2 + 1}×${STORM_RADIUS_TILES * 2 + 1} do mapa. Ambos os lados veem a contagem e a área marcada, então o inimigo pode dispersar ou tentar destruí-lo antes.`,
  "iron-dome":
    "A resposta definitiva contra o ar. Um disparo destrói um Helicóptero de Ataque e abate o avião de um ataque aéreo inimigo, impedindo que solte mais mísseis (os que já caíram ainda atingem o chão). O avião vem do lado inimigo, então posicione naquela direção: ele protege o que fica atrás dele. Não atinge nada no chão, então combine com Torretas ou Sentinelas.",
  gunboat:
    "Controla o rio. Seu canhão atira em alvos de superfície e helicópteros ao alcance. Causa dano reduzido contra alvos aéreos. Mantenha Lanchas Canhoneiras juntas contra ataques de helicópteros.",
  "sniper-tower":
    "Vigia que cobre muito mais terreno que uma Torreta. Abate invasores isolados antes que cheguem perto, ideal para proteger Colheitadeiras, mas sua recarga longa deixa uma brecha: um grupo que avance entre tiros consegue destruí-la.",
  wall: "Barreira passiva e destrutível de um bloco. Segmentos adjacentes redirecionam unidades terrestres mantendo uma rota livre. Aeronaves voam por cima.",
};

const seconds = (ticks: number) => {
  const value = ticks / TICKS_PER_SECOND;
  return `${Number.isInteger(value) ? value : value.toFixed(1)} s`;
};
const tiles = (world: number) => {
  const value = world / TILE;
  return `${Number.isInteger(value) ? value : value.toFixed(1)} blocos`;
};
/** Side length of a building's square footprint, e.g. "3×3 blocos". */
const footprint = (half: number) => {
  const side = half * 2 + 1;
  return side === 1 ? "1 bloco" : `${side}×${side} blocos`;
};
const oneDecimal = (value: number) =>
  Number.isInteger(value) ? String(value) : value.toFixed(1);

export function armorNote(
  armor: ArmorClass,
  except?: WeaponClass | null,
): string | undefined {
  const changed = (Object.keys(DAMAGE_PERCENT) as WeaponClass[])
    .filter(
      (weapon) => weapon !== except && DAMAGE_PERCENT[weapon][armor] !== 100,
    )
    .map(
      (weapon) =>
        `${WEAPON_LABELS_PT[weapon].toLowerCase()}s causam ${DAMAGE_PERCENT[weapon][armor]}%`,
    );
  if (!changed.length) return undefined;
  const list =
    changed.length > 1
      ? `${changed.slice(0, -1).join(", ")} e ${changed.at(-1)}`
      : changed[0]!;
  const text = `${list} do dano contra blindagem ${ARMOR_LABELS_PT[armor].toLowerCase()}.`;
  return text[0]!.toUpperCase() + text.slice(1);
}

const ALL_KINDS = Object.keys(DEFINITIONS) as EntityKind[];
const AIR_KIND = ALL_KINDS.find(
  (kind) =>
    DEFINITIONS[kind].layer === "air" && !DEFINITIONS[kind].highAltitude,
);
const HIGH_KIND = ALL_KINDS.find((kind) => DEFINITIONS[kind].highAltitude);
const GROUND_KIND = ALL_KINDS.find(
  (kind) => (DEFINITIONS[kind].layer ?? "ground") === "ground",
);

export function targetsLabel(kind: EntityKind): string | undefined {
  if (!AIR_KIND || !GROUND_KIND) return undefined;
  const ground = canTarget({ kind }, { kind: GROUND_KIND });
  const air = canTarget({ kind }, { kind: AIR_KIND });
  const high =
    HIGH_KIND !== undefined && canTarget({ kind }, { kind: HIGH_KIND });
  if (ground && air) return high ? "Solo, ar e VANT" : "Solo e ar";
  if (ground) return "Somente solo";
  if (air) return high ? "Ar e VANT" : "Somente ar";
  return undefined;
}

export function damagePerSecond(kind: EntityKind): number | undefined {
  const weapon = DEFINITIONS[kind].weapon;
  return weapon && (weapon.damage * TICKS_PER_SECOND) / weapon.cooldown;
}

function harvestPriceNote(): string {
  return `Suas primeiras ${countWord(BASE_PRICE_HARVESTERS)} unidades de coleta (Colheitadeiras e Colheitadeiras Pesadas, vivas, na fila ou em uma Oficina de Reparos) custam o preço base; além disso, o preço sobe +◆${HARVESTER_PRICE_STEP} a cada unidade adicional. Perder, vender ou cancelar uma unidade reduz o preço novamente. Vender devolve no máximo ${SELL_REFUND_RATIO * 100}% do preço base, independentemente do valor pago.`;
}

export function almanacEntry(kind: EntityKind): AlmanacEntry {
  const def = DEFINITIONS[kind];
  const isUnit = def.category === "unit";
  const headline: AlmanacStat[] = pieceStats(kind);
  if (def.shield > 0)
    headline.push({ label: "Escudo", value: String(def.shield) });
  const details: AlmanacStat[] = [];
  let note: string | undefined;
  const dps = damagePerSecond(kind);

  if (def.behavior === "intercept") {
    headline.push({
      label: "Impacto em infantaria",
      value: `${DRONE_INFANTRY_IMPACT.directFraction * 100}% da vida máx.`,
    });
    details.push({
      label: "Dano em área na infantaria",
      value: `${DRONE_INFANTRY_IMPACT.splashFraction * 100}% da vida máx. cada, até ${DRONE_INFANTRY_IMPACT.maxNeighbors} inimigos extras`,
    });
    note =
      "O impacto em infantaria pode atingir infantaria inimiga visível no mesmo bloco ou em qualquer bloco adjacente, inclusive diagonais. Escudos absorvem o dano primeiro.";
  } else if (def.weapon && dps !== undefined) {
    headline.push(
      { label: "Dano / s", value: oneDecimal(dps) },
      { label: "Alcance", value: tiles(def.weapon.range) },
    );
    const targets = targetsLabel(kind);
    if (targets) headline.push({ label: "Alvos", value: targets });
    details.push({
      label: "Intervalo entre tiros",
      value: seconds(def.weapon.cooldown),
    });
    details.push({ label: "Arma", value: WEAPON_LABELS_PT[def.weapon.class] });
    const heal = HEALERS[kind];
    if (heal) {
      details.push(
        {
          label: "Cura por tiro",
          value: `${heal.amount} em ${heal.maxTargets} aliados`,
        },
        { label: "Raio de cura", value: tiles(heal.radius) },
      );
      note = `Cada disparo, e cada tratamento entre combates, cura as ${heal.maxTargets} unidades aliadas mais feridas em ${tiles(heal.radius)}. Uma unidade só pode ser curada uma vez a cada ${seconds(heal.lockoutTicks)}, evitando acúmulo entre Médicos. O Médico só se cura quando há outro aliado ferido por perto.`;
    }
  } else if (def.behavior === "harvest") {
    headline.push(
      { label: "Carga", value: String(cargoCapacity(kind)) },
      {
        label: "Taxa de coleta",
        value: `${oneDecimal((HARVEST_AMOUNT * TICKS_PER_SECOND) / HARVEST_TICKS)}/s`,
      },
    );
    details.push({
      label: "Enche a carga em",
      value: seconds((cargoCapacity(kind) / HARVEST_AMOUNT) * HARVEST_TICKS),
    });
    note = `A taxa considera apenas o tempo no depósito. A viagem até o ponto de entrega acessível mais próximo leva tempo extra, reduzindo a renda quanto mais longe estiverem os cristais. ${harvestPriceNote()}`;
  }

  details.push({ label: "Blindagem", value: ARMOR_LABELS_PT[def.armor] });
  if (kind === "headquarters")
    note = `Varredura do mapa custa ◆ ${SCAN_COST} e revela todo o campo de batalha, incluindo unidades inimigas, por ${seconds(SCAN_TICKS)} sem explorar o terreno permanentemente nem dar visão direta para Artilharias.`;
  if (def.movement) {
    details.push({
      label: "Velocidade",
      value: `${oneDecimal((def.movement.speed * TICKS_PER_SECOND) / TILE)} blocos / s`,
    });
  }
  details.push({ label: "Visão", value: tiles(def.vision) });
  if (def.cost > 0)
    headline.push({
      label: isHarvester(kind) ? "Custo base" : "Custo",
      value: `◆ ${def.cost}`,
    });
  if (kind === "tunnel-entrance") {
    headline.push({
      label: "Custo",
      value: `${TUNNEL_TILE_COST} créditos / bloco subterrâneo`,
    });
    details.push({
      label: "Tempo de construção",
      value: `${seconds(TUNNEL_BUILD_TICKS_PER_TILE)} / bloco subterrâneo`,
    });
    note =
      "As duas entradas compartilham o tempo de construção da rota e ficam protegidas de ataques inimigos até ambas terminarem. Sentinelas e Médicos de qualquer lado podem entrar.";
  } else if (def.buildTicks > 0)
    details.push({
      label: "Tempo de construção",
      value: seconds(def.buildTicks),
    });
  if (isBuildingKind(kind))
    details.push({ label: "Área ocupada", value: footprint(FOOTPRINT[kind]) });
  if (kind === "crystal-extractor") {
    const rules = def.extractor!;
    details.push({
      label: "Extrai",
      value: `${rules.amount} cristais / ${seconds(rules.intervalTicks)}`,
    });
    details.push({
      label: "Alcance do campo",
      value: `${rules.rangeTiles} blocos`,
    });
  }
  if (kind === "refinery") {
    details.push({
      label: "Raio de depósito",
      value: `${REFINERY_RADIUS_TILES} blocos`,
    });
    note =
      "Construa em terreno explorado no seu território conectado ao Quartel-General, perto de cristais explorados ativos. Uma Refinaria concluída continua aceitando cristais mesmo após o depósito secar. Pode ser reparada ou vendida no seu território.";
  }
  if (isConstructibleKind(kind)) {
    details.push({ label: "Construir em", value: "Seu território conectado" });
    note =
      kind === "refinery"
        ? note
        : kind === "port"
          ? `Construa em terreno próprio explorado tocando água. Normalmente o terreno precisa estar conectado ao Quartel-General. Na Guerra Naval, Sentinelas podem conquistar uma costa de ilha desconectada; o Porto dela também treina Colheitadeiras e recebe cristais. Navios navegam apenas na água conectada ao Porto, e a prévia mostra o tamanho dessa água. Depois de pronto, repara grátis navios danificados em até ${REPAIR_STATIONS.port!.radius / TILE} blocos.`
          : `Construa em terreno aberto no seu território conectado ao Quartel-General, mantendo ${HEADQUARTERS_CLEARANCE_TILES} blocos livres ao redor do Quartel-General para as unidades saírem.`;
  }

  const counters = [
    def.weapon ? weaponNote(def.weapon.class) : undefined,
    armorNote(def.armor, def.weapon?.class ?? null),
  ].filter((text): text is string => text !== undefined);
  for (const counter of counters) note = note ? `${note} ${counter}` : counter;

  return {
    kind,
    name: entityNamePt(kind),
    group: isUnit ? "Troops" : "Buildings",
    role: ROLES[kind] ?? `${entityDescriptionPt(kind)}.`,
    headline,
    details,
    ...(note ? { note } : {}),
  };
}

/** Every kind in the game, troops first, in definition order. */
export function almanacEntries(): AlmanacEntry[] {
  const entries = (Object.keys(DEFINITIONS) as EntityKind[]).map(almanacEntry);
  return [
    ...entries.filter((e) => e.group === "Troops"),
    ...entries.filter((e) => e.group === "Buildings"),
  ];
}
