import type {
  BattlefieldId,
  EntityKind,
  OpeningKind,
  UnitUpgradeKind,
  UpgradeKind,
} from "@bac/shared";

interface EntityText {
  readonly name: string;
  readonly plural: string;
  readonly description: string;
}

export const ENTITY_TEXT_PT: Record<EntityKind, EntityText> = {
  headquarters: {
    name: "Quartel-General",
    plural: "Quartéis-Generais",
    description: "Entrega de recursos e produção de unidades",
  },
  soldier: {
    name: "Sentinela",
    plural: "Sentinelas",
    description: "Unidade básica de combate",
  },
  scout: {
    name: "Batedor",
    plural: "Batedores",
    description: "Infantaria rápida e desarmada que explora sozinha",
  },
  artillery: {
    name: "Artilharia",
    plural: "Artilharias",
    description: "Fogo de cerco de longo alcance",
  },
  tank: {
    name: "Tanque",
    plural: "Tanques",
    description: "Unidade blindada pesada",
  },
  "anti-tank-drone": {
    name: "Drone Antitanque",
    plural: "Drones Antitanque",
    description: "Interceptador de uso único contra Tanques e infantaria",
  },
  "shielded-sentinel": {
    name: "Sentinela Blindado",
    plural: "Sentinelas Blindados",
    description: "Sentinela com escudo de energia de uso único",
  },
  aircraft: {
    name: "Helicóptero de Ataque",
    plural: "Helicópteros de Ataque",
    description: "Aeronave armada que lança foguetes contra forças terrestres",
  },
  harvester: {
    name: "Colheitadeira",
    plural: "Colheitadeiras",
    description: "Coleta de recursos",
  },
  "heavy-harvester": {
    name: "Colheitadeira Pesada",
    plural: "Colheitadeiras Pesadas",
    description: "Colheitadeira pesada: lenta, blindada e carrega três cargas",
  },
  turret: {
    name: "Torreta",
    plural: "Torretas",
    description: "Defesa estática próxima à sua base",
  },
  "sniper-tower": {
    name: "Torre de Sniper",
    plural: "Torres de Sniper",
    description: "Defesa de longo alcance com disparos lentos e pesados",
  },
  wall: {
    name: "Muro Defensivo",
    plural: "Muros Defensivos",
    description: "Barreira passiva que bloqueia unidades terrestres",
  },
  medic: {
    name: "Médico",
    plural: "Médicos",
    description: "Médico de combate: cada disparo cura aliados próximos",
  },
  "storm-beacon": {
    name: "Farol de Tempestade",
    plural: "Faróis de Tempestade",
    description:
      "Carrega uma tempestade de raios que pode ser lançada em qualquer ponto do mapa",
  },
  "machine-gunner": {
    name: "Metralhador",
    plural: "Metralhadores",
    description: "Fogo rápido, mas apenas após se posicionar",
  },
  "iron-dome": {
    name: "Domo de Ferro",
    plural: "Domos de Ferro",
    description:
      "Bateria antiaérea: destrói com um tiro aeronaves, bombardeiros e drones",
  },
  uav: {
    name: "VANT",
    plural: "VANTs",
    description:
      "Drone de observação e ataque em alta altitude com 15 munições",
  },
  "troop-transport": {
    name: "Transporte de Tropas",
    plural: "Transportes de Tropas",
    description: "Jipe rápido e desarmado que transporta até quatro Sentinelas",
  },
  "attack-jeep": {
    name: "Jipe de Ataque",
    plural: "Jipes de Ataque",
    description: "Veículo rápido aberto com motorista e artilheiro fixos",
  },
  refinery: {
    name: "Refinaria",
    plural: "Refinarias",
    description: "Ponto de entrega de cristais perto de um depósito",
  },
  "tunnel-entrance": {
    name: "Entrada de Túnel",
    plural: "Entradas de Túnel",
    description: "Passagem subterrânea compartilhada para Sentinelas e Médicos",
  },
  bulldozer: {
    name: "Trator de Obra",
    plural: "Tratores de Obra",
    description: "Remove rochas e trincheiras inimigas para abrir novas rotas",
  },
  "pontoon-bridgelayer": {
    name: "Ponte Móvel",
    plural: "Pontes Móveis",
    description:
      "Implanta pontes flutuantes temporárias sobre canais estreitos",
  },
  "rpg-soldier": {
    name: "Soldado RPG",
    plural: "Soldados RPG",
    description: "Foguetes que atingem apenas veículos",
  },
  grenadier: {
    name: "Granadeiro",
    plural: "Granadeiros",
    description: "Granadas que atingem todos os inimigos na explosão",
  },
  "cryo-trooper": {
    name: "Soldado Criogênico",
    plural: "Soldados Criogênicos",
    description: "Congela uma unidade terrestre inimiga com disparo mirado",
  },
  "flame-trooper": {
    name: "Soldado Lança-Chamas",
    plural: "Soldados Lança-Chamas",
    description: "Ataque em cone de curto alcance contra infantaria",
  },
  "flak-truck": {
    name: "Caminhão Antiaéreo",
    plural: "Caminhões Antiaéreos",
    description: "Veículo antiaéreo móvel rápido; ataca apenas alvos aéreos",
  },
  port: {
    name: "Porto",
    plural: "Portos",
    description:
      "Porto na margem do rio que constrói embarcações e repara navios próximos",
  },
  gunboat: {
    name: "Lancha Armada",
    plural: "Lanchas Armadas",
    description:
      "Embarcação fluvial armada; transporta quatro Sentinelas em Guerra Naval",
  },
  "jet-ski": {
    name: "Moto Aquática",
    plural: "Motos Aquáticas",
    description: "Embarcação rápida e leve com um Sentinela armado com rifle",
  },
  warship: {
    name: "Navio de Guerra",
    plural: "Navios de Guerra",
    description:
      "Grande navio blindado com canhão naval pesado de longo alcance",
  },
  "attack-dog": {
    name: "Cão de Ataque",
    plural: "Cães de Ataque",
    description: "Rápido; sua mordida imobiliza infantaria inimiga",
  },
  "observation-tower": {
    name: "Torre de Observação",
    plural: "Torres de Observação",
    description: "Desarmada; revela uma ampla área ao redor",
  },
  "repair-depot": {
    name: "Depósito de Reparos",
    plural: "Depósitos de Reparos",
    description: "Hangar onde veículos danificados entram para serem reparados",
  },
  "crystal-extractor": {
    name: "Extrator de Cristais",
    plural: "Extratores de Cristais",
    description: "Minera automaticamente um campo de cristais próximo",
  },
  engineer: {
    name: "Engenheiro",
    plural: "Engenheiros",
    description:
      "Desarmado; captura uma estrutura inimiga com menos da metade da vida",
  },
  thief: {
    name: "Infiltrador",
    plural: "Infiltradores",
    description: "Desarmado; rouba créditos de uma Refinaria inimiga",
  },
};

export const UPGRADE_TEXT_PT: Record<
  UpgradeKind,
  { name: string; description: string }
> = {
  "sentinel-weapons": {
    name: "Armas de Sentinela",
    description:
      "Sentinelas e Sentinelas Blindados causam mais dano em cada disparo",
  },
  fortification: {
    name: "Fortificação",
    description:
      "O Quartel-General ganha 600 de vida máxima e atual uma vez, preservando o dano sofrido",
  },
  "production-efficiency": {
    name: "Eficiência de Produção",
    description:
      "Novas ordens de produção do Quartel-General levam 20% menos tempo",
  },
};

export const UNIT_UPGRADE_TEXT_PT: Record<
  UnitUpgradeKind,
  { name: string; description: string }
> = {
  "tank-cannon": {
    name: "Canhão de Tanque",
    description: "Um canhão mais pesado: cada disparo causa mais dano",
  },
  "siege-shells": {
    name: "Projéteis de Cerco",
    description: "Projéteis mais pesados: cada disparo causa mais dano",
  },
};

export const BATTLEFIELD_NAME_PT: Record<BattlefieldId, string> = {
  "verdant-divide": "Vale Verdejante",
  "copper-spring": "Nascente de Cobre",
  "alpine-spring": "Passo Alpino",
  "tidal-reach": "Estreito das Marés",
  random: "Mapa Aleatório",
};

export const OPENING_TEXT_PT: Record<
  OpeningKind,
  { name: string; description: string; tradeoff: string }
> = {
  standard: {
    name: "Padrão",
    description:
      "Abertura flexível de infantaria com mais créditos em reserva.",
    tradeoff: "Força equilibrada",
  },
  economy: {
    name: "Economia",
    description: "Duas Colheitadeiras coletam mais cedo. Um Sentinela protege.",
    tradeoff: "Colheitadeira extra",
  },
  "armored-defense": {
    name: "Defesa Blindada",
    description:
      "Um Tanque inicial segura terreno, com menos créditos de reserva.",
    tradeoff: "Começar com Tanque",
  },
};

export function entityNamePt(kind: EntityKind): string {
  return ENTITY_TEXT_PT[kind]?.name ?? kind;
}

export function entityPluralPt(kind: EntityKind): string {
  return ENTITY_TEXT_PT[kind]?.plural ?? kind;
}

export function entityDescriptionPt(kind: EntityKind): string {
  return ENTITY_TEXT_PT[kind]?.description ?? "";
}

export function battlefieldNamePt(id: BattlefieldId): string {
  return BATTLEFIELD_NAME_PT[id] ?? id;
}

export function openingNamePt(kind: OpeningKind): string {
  return OPENING_TEXT_PT[kind]?.name ?? kind;
}

export function upgradeNamePt(kind: UpgradeKind): string {
  return UPGRADE_TEXT_PT[kind]?.name ?? kind;
}

export function unitUpgradeNamePt(kind: UnitUpgradeKind): string {
  return UNIT_UPGRADE_TEXT_PT[kind]?.name ?? kind;
}

const REASON_MAP: Readonly<Record<string, string>> = {
  "Not enough credits.": "Créditos insuficientes.",
  "Queue is full.": "Fila de produção cheia.",
  "Population limit reached.": "Limite de população atingido.",
  "Headquarters lost.": "Quartel-General perdido.",
  "Port lost.": "Porto perdido.",
  "No headquarters.": "Sem Quartel-General.",
  "Production unavailable.": "Produção indisponível.",
  "Wait for construction cooldown.": "Aguarde a recarga de construção.",
  "Not enough territory.": "Fora do seu território.",
  "Invalid build location.": "Local inválido para construção.",
  "Already researched.": "Já pesquisado.",
  "Research in progress.": "Pesquisa em andamento.",
  "Research is already underway.": "Pesquisa em andamento.",
  "Sentinel Weapons is already researched.":
    "Armas de Sentinela já pesquisado.",
  "Fortification is already researched.": "Fortificação já pesquisada.",
  "Production Efficiency is already researched.":
    "Eficiência de Produção já pesquisada.",
  "Already upgraded.": "Já melhorado.",
  "Upgrade in progress.": "Melhoria em andamento.",
  "Tank Cannon is already ordered.": "Canhão de Tanque já solicitado.",
  "Siege Shells is already ordered.": "Projéteis de Cerco já solicitados.",
  "The match has ended.": "A partida terminou.",
  "The match is over.": "A partida terminou.",
  "A map scan is already queued.": "Já há uma varredura na fila.",
  "A map scan is already active.": "Já há uma varredura ativa.",
};

export function translateReasonPt(reason: string): string {
  if (!reason) return reason;
  if (REASON_MAP[reason]) return REASON_MAP[reason];
  if (reason.startsWith("Build cooldown:")) {
    return reason.replace("Build cooldown:", "Recarga:");
  }
  if (reason.startsWith("Cooldown:")) {
    return reason.replace("Cooldown:", "Recarga:");
  }
  if (reason.startsWith("Need ")) {
    return reason.replace("Need ", "Precisa de ");
  }
  return reason;
}

const TERRAIN_MAP: Readonly<Record<string, string>> = {
  "Clear ground": "Terreno livre",
  "Open ground": "Terreno aberto",
  Road: "Estrada",
  Forest: "Floresta",
  "Sparse forest": "Bosque esparso",
  Mud: "Lama",
  Water: "Água",
  Bridge: "Ponte",
  Rock: "Rocha",
  Ramp: "Rampa",
  "High ground": "Terreno elevado",
  Valley: "Vale",
};

export function translateTerrainPt(label: string): string {
  if (TERRAIN_MAP[label]) return TERRAIN_MAP[label];
  return label
    .replace(/^In sparse forest\b/, "Em bosque esparso")
    .replace(/^In mud\b/, "Na lama")
    .replace(/\bspeed\b/g, "velocidade");
}
