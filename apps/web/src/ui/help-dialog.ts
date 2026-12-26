import { TICKS_PER_SECOND, TILE } from "@bac/shared";
import {
  AIRSTRIKE_COST,
  SMOKE_SCREEN_COOLDOWN_TICKS,
  SMOKE_SCREEN_COST,
  SMOKE_SCREEN_RADIUS,
  SMOKE_SCREEN_TICKS,
  IRON_CURTAIN_COOLDOWN_TICKS,
  IRON_CURTAIN_COST,
  IRON_CURTAIN_RADIUS,
  IRON_CURTAIN_TICKS,
  AIRSTRIKE_DAMAGE,
  CAMOUFLAGE_GATHER_TICKS,
  CAMOUFLAGE_STOCK_LIMIT,
  CAMOUFLAGE_TICKS,
  CAMOUFLAGE_UNITS_PER_USE,
  BASE_BLAST_CHARGE_TICKS,
  BASE_BLAST_DAMAGE,
  BASE_BLAST_RADIUS,
  BASE_PRICE_HARVESTERS,
  CLEAR_TICKS,
  DEFINITIONS,
  GARRISON,
  REFINERY_RADIUS_TILES,
  REPAIR_DEPOT,
  REPAIR_STATIONS,
  DRONE_CENTER_DAMAGE,
  DRONE_EDGE_DAMAGE,
  DRONE_MAX_STOCK,
  DRONE_RENEW_TICKS,
  DRONE_START_STOCK,
  HARVESTER_PRICE_STEP,
  HEALING_CRATE,
  RAIN_SPEED_PERCENT,
  FOREST_SPEED_PERCENT,
  MUD_SPEED_PERCENT,
  RAIN_TICKS,
  RECON_COST,
  RECON_ENDURANCE_TICKS,
  SCAN_COST,
  SCAN_TICKS,
  STIM_PRICES,
  STIM_TICKS,
  SUPPLY_DROP,
  UPGRADES,
} from "@bac/content";
import { BUILD_LABEL, REPOSITORY_URL } from "../build-info";
import { COMBAT_STIM_SHORTCUT } from "../input/action-shortcuts";
import { bugReportUrl } from "../diagnostics";
import { BUILD_SHORTCUTS } from "../input/action-shortcuts";
import { $, escapeHtml } from "./dom";
import { droneCounterNames } from "./drone-counters";
import { crippledManualEntry, thiefManualEntry } from "./manual-rules";
import { tacticalFlagsManualEntry } from "./tactical-flags-manual";
import { countWord } from "./number-words";
import { openPausingDialog } from "./settings-dialog";
import { unitRosterHtml } from "./unit-roster";

const REFINERY = DEFINITIONS.refinery;
const TOWER = DEFINITIONS["observation-tower"];
const EXTRACTOR = DEFINITIONS["crystal-extractor"];
const SNIPER = DEFINITIONS["sniper-tower"];
const DOME = DEFINITIONS["iron-dome"];
const UAV = DEFINITIONS.uav;
const TRANSPORT = DEFINITIONS["troop-transport"];
const PORT = DEFINITIONS.port;
const GUNBOAT = DEFINITIONS.gunboat;
const JET_SKI = DEFINITIONS["jet-ski"];
const WARSHIP = DEFINITIONS.warship;
const PORT_REPAIR = REPAIR_STATIONS.port!;
const DEPOT = DEFINITIONS["repair-depot"];
const EFFICIENCY = UPGRADES["production-efficiency"];
const seconds = (ticks: number) => ticks / TICKS_PER_SECOND;
/** A readable duration such as "2 min 30 s", "3 min" or "45 s". */
const duration = (ticks: number) => {
  const total = Math.round(seconds(ticks));
  const min = Math.floor(total / 60);
  const sec = total % 60;
  return [min ? `${min} min` : "", sec || !min ? `${sec} s` : ""]
    .filter(Boolean)
    .join(" ");
};

export function helpDialog(): string {
  const droneCounters = `Unidades e defesas de superfície com armas antiaéreas interceptadoras de drones (${escapeHtml(droneCounterNames().join(", "))}) podem abatê-lo quando estiverem no alcance e prontas para atirar. A interceptação depende do tipo de arma, não da mira aérea comum.`;
  return `  <dialog id="help-dialog" aria-labelledby="manual-title">
    <div class="section-heading"><h2 id="manual-title">Manual de campo</h2><form method="dialog"><button class="icon-button" aria-label="Fechar manual de campo">×</button></form></div>
    <div class="support-actions"><a id="report-bug" href="${escapeHtml(bugReportUrl())}" target="_blank" rel="noopener noreferrer">Reportar um erro</a><a href="${REPOSITORY_URL}/issues/new?template=idea.yml" target="_blank" rel="noopener noreferrer">Sugerir uma melhoria</a><button id="download-diagnostics" type="button" class="text-button">Baixar diagnóstico</button></div><p class="build-information">Versão <span id="build-version">${BUILD_LABEL}</span></p>
    <div class="manual-search">
      <label for="manual-query">Buscar um comando</label>
      <input id="manual-query" type="text" role="searchbox" aria-controls="manual-controls" placeholder="Ação ou tecla" autocomplete="off" />
      <button id="clear-manual-query" type="button" class="text-button" disabled>Limpar</button>
    </div>
    <section class="manual-results" aria-labelledby="manual-controls-title">
      <h3 id="manual-controls-title">Controles e regras</h3>
      <p id="manual-search-status" role="status"></p>
      <dl id="manual-controls">
      <dt>Clique esquerdo / arrastar</dt><dd>Selecionar uma ou várias unidades</dd>
      <dt>Clique duplo na unidade</dt><dd>Selecionar todas as unidades visíveis do mesmo tipo</dd>
      <dt>Shift + selecionar</dt><dd>Adicionar ou remover unidades individuais (Shift + arrastar adiciona unidades)</dd>
      <dt>Guarnecer um ponto fortificado</dt><dd>O Vale Verdejante possui dois casamatas militares abandonados. Selecione até ${GARRISON.capacity} Sentinelas, clique em um ponto fortificado e escolha Guarnecer Sentinelas selecionados. Eles atiram pelas janelas e ainda contam para a população. A estrutura de ${GARRISON.health} de vida absorve golpes externos, mas o desabamento mata todos lá dentro. Selecione seu ponto fortificado e Evacuar Sentinelas antes que caia; saídas bloqueadas mantêm essas tropas lá dentro. Selecione tropas armadas, clique em um ponto fortificado inimigo e escolha Atacar ponto fortificado. A identidade dos ocupantes inimigos permanece oculta. Ruínas não bloqueiam mais o movimento; pontos fortificados não podem ser reparados nem reconstruídos.</dd>
      <dt>Cavar trincheira</dt><dd>Selecione um Sentinela para cavar uma trincheira com sacos de areia no bloco atual ou em um bloco livre a até 2 blocos por 60 créditos (até 8 por equipe). Infantaria aliada pode entrar em trincheiras recebendo 35% de redução de dano, enquanto unidades e veículos inimigos são bloqueados e precisam contornar. Selecione Aterrar trincheira e clique em uma trincheira aliada adjacente para removê-la e recuperar metade do custo. Botão direito ou Esc cancela a mira.</dd>
      <dt>Trator + clique direito na rocha / C</dt><dd>Limpa uma rocha solta virando terreno aberto após 3 segundos. Os penhascos de Nascente de Cobre são permanentes.</dd>
      <dt>Veículo Lança-Ponte + Construir Pontão</dt><dd>Implanta uma ponte flutuante destrutível sobre até 5 blocos de água em margens planas (80 créditos, máx. 2 ativas). Bloqueia navios enquanto intacta.</dd>
      <dt>Lagos, florestas e lama</dt><dd>Lagos bloqueiam unidades terrestres e construções, embora unidades possam atirar por cima deles. Florestas densas bloqueiam o movimento terrestre. Bosques esparsos reduzem a velocidade terrestre em ${100 - FOREST_SPEED_PERCENT}% e lama reduz em ${100 - MUD_SPEED_PERCENT}%. Aeronaves voam sobre esses blocos e navios usam água e pontes. Construções exigem terreno aberto. Unidades terrestres podem dar passos diagonais e traçar rota por terreno lento.</dd>
      <dt>Chuva e clima</dt><dd>O clima segue um ciclo fixo e idêntico para os dois lados: tempo limpo por ${duration(CLEAR_TICKS)}, depois chuva por ${duration(RAIN_TICKS)}. Enquanto chove, toda unidade terrestre se move a ${RAIN_SPEED_PERCENT}% da velocidade (${100 - RAIN_SPEED_PERCENT}% mais lenta); navios e aeronaves não são afetados. A chuva acumula com lentidões de terreno como lama e bosque. O emblema no topo mostra o clima atual e a contagem até a próxima mudança.</dd>
      <dt>Terreno elevado e pontos de observação</dt><dd>Unidades e defesas em terreno elevado ganham +1 bloco de alcance e +15% de dano contra alvos mais baixos, enquanto tiros morro acima causam 20% menos dano. Conquistar um Ponto de Observação no topo da colina concede +1 bloco extra de alcance naquela colina e permite construir Torretas e Torres de Sniper em até 3 blocos do farol.</dd>
      <dt>Campos de cristais ricos</dt><dd>Campos de cristais roxos marcados com um emblema de losango no campo e no minimapa aparecem em áreas disputadas no meio ou longe das bases. Cada cristal rico rende 50% mais créditos (150 créditos por carga de Colheitadeira, 450 na Colheitadeira Pesada) do que cristais comuns da base. O valor é travado no momento da coleta — inclusive se uma Colheitadeira destruída deixar a carga como sucata — então trocar de campo no meio da carga nunca muda o valor dos cristais já coletados.</dd>
      <dt>Preço da Colheitadeira</dt><dd>Suas primeiras ${countWord(BASE_PRICE_HARVESTERS)} unidades de coleta (Colheitadeiras e Colheitadeiras Pesadas, vivas, na fila ou em Oficina de Reparos) custam o preço base; cada unidade adicional custa ${HARVESTER_PRICE_STEP} créditos a mais que a anterior. Perder, vender ou cancelar reduz o preço novamente. O botão de produção mostra o próximo preço.</dd>
      <dt>Construções → Construir túnel compartilhado</dt><dd>Escolha duas entradas válidas pela aba Construções. A rota tracejada custa 20 créditos por bloco subterrâneo, excluindo as entradas. A construção leva 2 segundos por bloco subterrâneo; a prévia mostra o tempo total. Ambas as entradas ficam protegidas de armas e ataques aéreos até toda a ligação terminar. Qualquer lado pode usar: apenas Sentinelas comuns e Médicos podem entrar. Clique com o botão direito em uma entrada com eles para viajar a 80% da velocidade, lutar no subsolo e sair automaticamente na outra ponta. Marcadores em anel e o painel Túneis compartilhados mostram as tropas no subsolo. Saídas ocupadas fazem esperar. Use E e clique para atacar uma entrada inimiga. Cancelar uma entrada inacabada reembolsa a parte não construída do túnel; perder qualquer entrada desaba a ligação e devolve os sobreviventes ao lado original.</dd>
      <dt>Estímulo de Combate (${COMBAT_STIM_SHORTCUT})</dt><dd>Selecione seus soldados, Tanques ou Artilharias e clique no botão ⚡ Estímulo acima deles, ou pressione <kbd>${COMBAT_STIM_SHORTCUT}</kbd>. Por ${seconds(STIM_TICKS)} segundos eles atiram 1,3× mais rápido; dano, alcance e velocidade não mudam. Cada unidade custa um terço do seu preço para estimular (um Sentinela ${STIM_PRICES.soldier}, um Tanque ${STIM_PRICES.tank}, no máximo 100), pago de uma vez pelo grupo; se não puder pagar por todos, nada é gasto. Unidades já estimuladas são ignoradas, e helicópteros, Lanchas Canhoneiras e construções não podem receber estímulo. Unidades estimuladas brilham em âmbar e um selo acima da seleção mostra os segundos restantes. O botão some no próximo clique e enquanto você mira outra ordem; <kbd>${COMBAT_STIM_SHORTCUT}</kbd> continua funcionando com o esquadrão selecionado.</dd>
      <dt>Colocar mina</dt><dd>Selecione um Sentinela para plantar uma mina oculta ao inimigo no bloco atual por 50 créditos. Mantenha minas a mais de três blocos de qualquer ponto de observação. Cada equipe pode ter até quatro. A primeira unidade inimiga no bloco sofre 45 de dano e a mina desaparece.</dd>
      <dt>Quartel-General → Construir Torreta</dt><dd>Clique em terreno aberto no seu território conectado ao Quartel-General, ou perto de um Ponto de Observação controlado (vermelho indica local bloqueado). Ao posicionar uma construção, anéis tracejados azuis mostram o alcance das suas defesas concluídas; o anel do Domo de Ferro é roxo pontilhado, pois protege apenas contra aeronaves. A Torreta custa 270 créditos, leva 12 segundos para ficar pronta e não atira enquanto constrói. Você pode iniciar uma construção a cada 20 segundos. Selecione uma obra em andamento para cancelar com reembolso da parte não construída. Unidades contornam construções.</dd>
      <dt>Torre de Sniper → Prioridade de alvo</dt><dd>Escolha Mais próximo (padrão), Blindagem leve ou Blindagem pesada no painel da torre selecionada. A torre atira apenas em alvos legais visíveis ao alcance; se nenhum corresponder à blindagem preferida, atira no inimigo elegível mais próximo.</dd>
      <dt>Quartel-General → Construir Torre de Sniper</dt><dd>Posicionada da mesma forma. Custa ${SNIPER.cost} créditos e leva ${SNIPER.buildTicks / TICKS_PER_SECOND} segundos para construir. Dispara um tiro pesado a cada ${SNIPER.weapon!.cooldown / TICKS_PER_SECOND} segundos em inimigos a até ${SNIPER.weapon!.range / TILE} blocos; o anel na plataforma enche até o próximo disparo, e um grupo que avance durante a recarga consegue destruí-la.</dd>
      <dt>Quartel-General → Construir Refinaria</dt><dd>Construa em terreno explorado no seu território conectado ao Quartel-General, a até ${REFINERY_RADIUS_TILES} blocos de um depósito explorado que ainda tenha cristais. Custa ${REFINERY.cost} créditos e leva ${REFINERY.buildTicks / TICKS_PER_SECOND} segundos para concluir. Uma Refinaria pronta aceita entregas de Colheitadeiras e pode ser vendida no seu território a qualquer distância do QG.</dd>
      <dt>Quartel-General → Construir Torre de Observação</dt><dd>Torre desarmada por ${TOWER.cost} créditos que leva ${TOWER.buildTicks / TICKS_PER_SECOND} segundos para construir no seu território. Quando pronta, revela tudo em um raio de ${TOWER.vision / 1000} blocos, mostrado pelo anel pontilhado durante o posicionamento, permitindo ver ataques mais cedo. O terreno revelado permanece visível como qualquer área explorada mesmo se a torre for destruída; não revela unidades camufladas.</dd>
      <dt>Quartel-General → Construir Extrator de Cristais</dt><dd>Construa no seu território a até ${EXTRACTOR.extractor!.rangeTiles} blocos de um campo de cristais explorado sem outro extrator; a prévia circula o campo que será vinculado. Custa ${EXTRACTOR.cost} créditos e leva ${EXTRACTOR.buildTicks / TICKS_PER_SECOND} segundos. Pronto, coleta ${EXTRACTOR.extractor!.amount} cristais a cada ${EXTRACTOR.extractor!.intervalTicks / TICKS_PER_SECOND} segundos daquele campo e credita na hora, até o campo secar. Colheitadeiras ainda podem minerar o mesmo campo. Vender ou perdê-lo libera o campo para outro extrator.</dd>
      <dt>Quartel-General → Construir Domo de Ferro</dt><dd>Construa no seu território conectado ao Quartel-General. Custa ${DOME.cost} créditos e leva ${DOME.buildTicks / TICKS_PER_SECOND} segundos para construir. Só atira para o ar, mas um disparo destrói um Helicóptero de Ataque e abate o avião de um ataque aéreo inimigo a até ${DOME.weapon!.range / TILE} blocos, impedindo que solte mais mísseis (os que já caíram ainda acertam o solo). Aviões inimigos chegam do lado do oponente, então posicione na direção da aproximação: ele protege o que está atrás dele. Também abate drones de ataque e reconhecimento inimigos no alcance. Recarrega em ${DOME.weapon!.cooldown / TICKS_PER_SECOND} segundos, compartilhados entre todos esses alvos, e não fere unidades terrestres.</dd>
      <dt>Quartel-General → Construir Oficina de Reparos</dt><dd>Construa no seu território conectado ao Quartel-General por ${DEPOT.cost} créditos; leva ${seconds(DEPOT.buildTicks)} segundos. Selecione veículos terrestres danificados (Tanques, Jipes de Ataque, Artilharias, Caminhões Antiaéreos, Colheitadeiras, Tratores ou Transporte de Tropas vazio) e clique com o botão direito na Oficina concluída: eles entram um por vez, aguardando ao lado e atirando em inimigos ao alcance. Lá dentro, o veículo fica oculto e não pode ser selecionado nem atingido; recupera ${(REPAIR_DEPOT.percent * TICKS_PER_SECOND) / REPAIR_DEPOT.intervalTicks}% da vida máxima por segundo grátis e sai inteiro ao terminar. A barra da Oficina mostra o progresso. Se a Oficina for destruída, o veículo lá dentro é perdido com ela; não pode ser vendida ocupada.</dd>
      <dt>Quartel-General → Construir Porto</dt><dd>Clique em terreno aberto que toque água, no seu território conectado ao Quartel-General e já explorado. Custa ${PORT.cost} créditos e leva ${PORT.buildTicks / TICKS_PER_SECOND} segundos para construir. A linha de status indica quantos blocos de água os navios alcançam: um navio não sai do seu lago ou canal.</dd>
        <dt>Porto → Frota</dt><dd>Selecione um Porto concluído para treinar Lanchas Canhoneiras por ${GUNBOAT.cost} créditos cada, em ${GUNBOAT.buildTicks / TICKS_PER_SECOND} segundos. A Lancha Canhoneira atira em unidades terrestres, construções, outros navios e helicópteros no alcance. Seu canhão causa ${GUNBOAT.airDamagePercent}% de dano em alvos aéreos; mantenha-as juntas contra ataques de helicópteros. Na Guerra Naval, você também pode treinar um rápido Jet Ski Sentinela (${JET_SKI.cost} créditos) ou um Navio de Guerra pesado de longo alcance (${WARSHIP.cost} créditos), ambos atirando apenas em alvos de superfície. Todos navegam apenas na água e passam sob pontes enquanto unidades terrestres cruzam por cima. Uma ordem para um ponto em terra envia o navio para a água mais próxima. O piloto do Jet Ski faz parte da unidade e não desembarca.</dd>
      <dt>Porto → Reparo naval</dt><dd>Um Porto concluído repara seus navios danificados em até ${PORT_REPAIR.radius / TILE} blocos gratuitamente: cada um recupera ${(PORT_REPAIR.percent * TICKS_PER_SECOND) / PORT_REPAIR.intervalTicks}% da vida máxima por segundo, recuperando totalmente um navio bem danificado em cerca de ${Math.ceil(100 / PORT_REPAIR.percent) * seconds(PORT_REPAIR.intervalTicks)} segundos. Navegue de volta e mantenha ao lado do Porto. O reparo continua mesmo sob fogo, não acumula com cura de Médico e funciona da mesma forma para os Portos do oponente.</dd>
      <dt>Desembarque naval e renda em ilhas</dt><dd>Na Guerra Naval, selecione até quatro Sentinelas e clique com o botão direito na sua Lancha Canhoneira para embarcar junto à margem. Navegue até uma ilha ou costa inimiga, selecione o barco e pressione Desembarcar. Passageiros não lutam a bordo; se o barco afundar, podem se perder. Sentinelas desembarcados conquistam terreno pelas regras normais de território. Construa um Porto em costa própria explorada, inclusive em ilhas separadas do QG. Use a aba Apoio do Porto para treinar Colheitadeiras em terra. Elas coletam depósitos de cristais verdes e entregam no seu Porto local concluído gerando créditos. Os dois lados disputam os depósitos da ilha central.</dd>
      <dt>Quartel-General: Construir Muro Defensivo</dt><dd>Posiciona um segmento passivo por ordem de construção. Segmentos adjacentes protegem uma passagem deixando outra rota livre. Muros bloqueiam unidades terrestres e podem ser atacados e destruídos. Aeronaves voam sobre eles.</dd>
      <dt>Construção → Reparar</dt><dd>Selecione uma construção danificada para repará-la. O preço é proporcional ao dano (reparo completo custa metade do preço da construção); a vida volta ao longo de 10 segundos enquanto continua lutando, e a mesma construção pode ser reparada novamente 30 segundos após iniciar um reparo. O Quartel-General não pode ser reparado.</dd>
      <dt>Canhão de Tanque / Projéteis de Cerco</dt><dd>Selecione um Tanque ou Artilharia para comprar a melhoria de dano exclusiva daquela unidade. A unidade continua lutando durante a instalação e depois causa mais dano por disparo, exibindo um anel dourado, divisa e leve tom dourado. Compra por unidade. Uma ordem para várias unidades aplica-se a todas ou a nenhuma: se uma for perdida antes, nada é cobrado. O valor da melhoria nunca é reembolsado ao perder ou vender a unidade; a venda devolve apenas o valor base da unidade.</dd>
      <dt>Vender</dt><dd>Vende unidades e construções selecionadas no seu território por metade do preço base, proporcional à vida e escudo restantes. Vender um Porto também reembolsa navios na fila, como Cancelar faria. Cristais carregados por uma Colheitadeira são perdidos. Quartel-General, entradas de túnel, unidades no subsolo, obras em construção e edifícios sendo reparados não podem ser vendidos.</dd>
      <dt>Quartel-General → VANT</dt><dd>Custa ${UAV.cost} créditos e leva ${UAV.buildTicks / TICKS_PER_SECOND} segundos para construir. Clique com o botão direito no terreno para enviá-lo: ele circula a área e revela o que sobrevoa. Nunca atira sozinho: clique com o botão direito em um alvo terrestre na área e ele dispara uma de suas ${UAV.munitions!.load} munições a cada ${UAV.weapon!.cooldown / TICKS_PER_SECOND} segundos até destruir o alvo ou perdê-lo de vista. Sem munição, volta à base, recarrega por ${UAV.munitions!.rearmTicks / TICKS_PER_SECOND} segundos no Quartel-General e retorna à área; Retornar para recarregar o envia antes. Apenas Helicópteros de Ataque e Domos de Ferro conseguem mirar e atirar no VANT diretamente. A Explosão da Base também atinge qualquer VANT no raio, inclusive o seu.</dd>
      <dt>Quartel-General → Transporte de Tropas</dt><dd>Custa ${TRANSPORT.cost} créditos e leva ${TRANSPORT.buildTicks / TICKS_PER_SECOND} segundos para construir. É um jipe rápido, frágil e desarmado que carrega até ${TRANSPORT.transport!.capacity} Sentinelas. Selecione Sentinelas e clique com o botão direito no transporte para embarcar: eles caminham e entram, ficando protegidos e fora de controle lá dentro. Selecione o transporte e pressione Desembarcar para colocá-los em blocos livres ao redor. Se for destruído, os Sentinelas saem com metade da vida e os que não tiverem bloco livre se perdem.</dd>
      <dt>Quartel-General → Cortina de Fumaça</dt><dd>Clique em terreno explorado para gastar ${SMOKE_SCREEN_COST} créditos em uma nuvem de raio ${SMOKE_SCREEN_RADIUS / TILE} blocos (${(2 * SMOKE_SCREEN_RADIUS) / TILE} blocos de diâmetro) por ${SMOKE_SCREEN_TICKS / TICKS_PER_SECOND} segundos. Unidades terrestres ou construções dentro e fora dela não podem atirar diretamente umas nas outras, enquanto duas dentro ou duas fora lutam normalmente. Não bloqueia movimento nem esconde da visão, aeronaves ignoram a nuvem, e minas, ataques aéreos, tempestades e dano em área ainda acertam lá dentro. Você pode lançar outra ${SMOKE_SCREEN_COOLDOWN_TICKS / TICKS_PER_SECOND} segundos após a última; ambos os lados veem todas as nuvens.</dd>
      <dt>Quartel-General → Cortina de Ferro</dt><dd>Clique em terreno explorado para gastar ${IRON_CURTAIN_COST} créditos: toda unidade e construção sua cujo centro esteja a até ${IRON_CURTAIN_RADIUS / TILE} blocos (ficam rosadas ao mirar) fica vermelha e imune a dano por ${IRON_CURTAIN_TICKS / TICKS_PER_SECOND} segundos, onde quer que vá. Unidades protegidas mantêm suas ordens e seguem se movendo e atirando; unidades que chegarem depois não são cobertas. Nada pode esmagá-las ou incendiá-las, minas sob elas explodem sem efeito (imobilização e congelamento ainda funcionam), e uma construção protegida não pode ser capturada nem roubada: Engenheiros, Ladrões ou avanço de fronteira aguardam até o fim. Embarcar em transporte, casamata, teleférico, entrar em Oficina de Reparos ou usar túnel encerra o efeito nessa unidade. Você pode usar outra ${IRON_CURTAIN_COOLDOWN_TICKS / TICKS_PER_SECOND / 60} minutos após a última; os dois lados veem toda cortina.</dd>
      <dt>Quartel-General → Ataque Aéreo</dt><dd>Clique no centro de uma faixa de três blocos para gastar ${AIRSTRIKE_COST} créditos. Um avião cruza o mapa e solta mísseis em sequência. Cada acerto causa ${AIRSTRIKE_DAMAGE} de dano em unidades e construções aliadas e inimigas no bloco (Quartéis-Generais não sofrem dano; Helicópteros de Ataque voam acima dos mísseis). Botão direito ou Esc cancela a mira.</dd>
      <dt>Quartel-General → Varredura do mapa</dt><dd>Gasta ${SCAN_COST} créditos para revelar todo o campo de batalha, incluindo unidades inimigas, por ${seconds(SCAN_TICKS)} segundos. A neblina volta exatamente como estava: a varredura nunca explora o terreno permanentemente e não revela minas, créditos inimigos nem pesquisas. Suas armas ainda precisam de visão própria, então a Artilharia não atira em alvos mostrados apenas pela varredura.</dd>
      <dt>Quartel-General → Explosão da Base</dt><dd>Uma vez por partida, para defender uma base cercada: clique duas vezes para confirmar. Uma zona vermelha de ${BASE_BLAST_RADIUS / TILE} blocos ao redor do seu Quartel-General carrega por ${BASE_BLAST_CHARGE_TICKS / TICKS_PER_SECOND} segundos e então toda unidade acima do solo nela — incluindo as suas — sofre ${BASE_BLAST_DAMAGE} de dano. Helicópteros de Ataque também são atingidos; tropas no subsolo e construções não sofrem dano. Viajantes que saírem para a zona antes da detonação são atingidos. O Quartel-General perde um quarto da própria vida e o inimigo pode recuar enquanto carrega. O computador dispara a dele quando você cerca a base inimiga: recue da zona vermelha.</dd>
      <dt>Quartel-General → Drone de ataque</dt><dd>Clique em um bloco explorado para lançar um drone do Quartel-General. Você começa com ${DRONE_START_STOCK}, ganha ${DRONE_RENEW_TICKS === 60 * TICKS_PER_SECOND ? "um por minuto" : `um a cada ${DRONE_RENEW_TICKS / TICKS_PER_SECOND / 60} minutos`} e armazena até ${DRONE_MAX_STOCK}; não custam créditos. Ele voa em segundos e explode: ${DRONE_CENTER_DAMAGE} de dano no bloco alvo e ${DRONE_EDGE_DAMAGE} nos oito ao redor, atingindo aliados e inimigos (Quartéis-Generais e Helicópteros de Ataque não sofrem dano). Os dois lados veem o marcador enquanto voa. ${droneCounters} Botão direito ou Esc cancela a mira.</dd>
      <dt>Quartel-General → Drone de reconhecimento</dt><dd>Gaste ${RECON_COST} créditos, depois clique em 2–4 pontos de rota e pressione Enter (o quarto ponto lança imediatamente; Backspace remove o último, botão direito ou Esc cancela). O drone voa a rota uma vez, por até ${RECON_ENDURANCE_TICKS / TICKS_PER_SECOND} segundos, mostrando inimigos próximos através da neblina enquanto sobrevoa. Não explora permanentemente: eles somem de novo assim que ele se afasta. Enquanto ele vê um inimigo, sua Artilharia pode atirar nele. ${droneCounters} Apenas um drone de reconhecimento por lado voa por vez.</dd>
      <dt>Quartel-General → Armas de Sentinela</dt><dd>Gaste 150 créditos uma vez para pesquisar em 30 segundos em paralelo à produção. Ao concluir, seus Sentinelas e Sentinelas Blindados causam 16 de dano por disparo em vez de 13. Selecione uma de suas unidades para ver o dano atualizado.</dd>
      <dt>Quartel-General → Repetir produção</dt><dd>Use ↻ em um botão de unidade para treiná-la automaticamente quando a fila esvaziar e você tiver créditos e população disponíveis. Clique novamente no botão ativo para parar a repetição e terminar os itens já na fila. Cancelar qualquer unidade da fila também encerra a repetição.</dd>
      <dt>Quartel-General → Fortificação</dt><dd>Pesquisa por 300 créditos em 30 segundos. Um Quartel-General vivo ganha 600 pontos na vida máxima e na vida atual de uma vez, mantendo o dano sofrido. Por exemplo, 1000/2400 vira 1600/3000. O aumento entra em vigor antes do combate ao concluir.</dd>
      <dt>Quartel-General → Eficiência de Produção</dt><dd>Gaste ${EFFICIENCY.cost} créditos uma vez em ${seconds(EFFICIENCY.researchTicks)} segundos de pesquisa paralela à produção. Ordens do Quartel-General iniciadas após a conclusão levam ${100 - EFFICIENCY.productionDurationPercent!}% menos tempo, arredondado para cima em ticks da simulação. Itens aguardando na fila já se beneficiam quando iniciam; o item já em andamento mantém o tempo antigo. Os botões e estimativas da fila mostram o tempo efetivo atual. Portos usam o tempo normal.</dd>
      <dt>Dificuldade do oponente</dt><dd>Escolha <b>Fácil</b>, <b>Normal</b> ou <b>Difícil</b> no menu principal antes de uma escaramuça ou partida naval. Todas as dificuldades seguem as mesmas regras de economia, unidades e neblina: Fácil age em ritmo mais lento com exército menor e táticas simples, Normal joga escaramuças equilibradas e Difícil usa toda a estratégia de armas combinadas.</dd>
      <dt>Neblina de guerra</dt><dd>Escolhida no menu principal antes da partida, para ambos os lados. <b>Clássica</b> (padrão): nuvens cobrem o terreno ainda não explorado e, após explorado, o terreno e os inimigos nele permanecem visíveis. <b>Visão ao vivo</b>: todo o mapa aparece sempre, porém desfocado fora do alcance de visão das suas unidades e construções. Unidades inimigas aparecem apenas enquanto uma unidade sua as avista e somem novamente quando você sai. Construções inimigas ficam esmaecidas onde foram vistas por último, sem mostrar a vida, até você olhar de novo, e campos de cristais mostram a última quantidade vista.</dd>
      <dt>Caixas de suprimento</dt><dd>A primeira caixa de suprimento cai entre as duas bases, em um de dois blocos espelhados que alternam a cada partida (em Nascente de Cobre, cujo centro é um lago, na plataforma norte ou sul), ${seconds(SUPPLY_DROP.firstLandTick)} segundos após o início; depois cai outra a cada ${seconds(SUPPLY_DROP.intervalTicks)} segundos no meio do mapa. Caixas seguintes vêm em pares espelhados, permitindo que cada lado pegue a mais próxima uma vez; os locais variam entre partidas. O status acima do minimapa e um marcador no mapa e minimapa avisam ${seconds(SUPPLY_DROP.noticeTicks)} segundos antes do pouso. Mantenha unidades de combate em até ${SUPPLY_DROP.radius / TILE} blocos da caixa, sem inimigos de combate ali, por ${seconds(SUPPLY_DROP.captureTicks)} segundos para ganhar ${SUPPLY_DROP.reward} créditos; a contagem reinicia se um combatente inimigo entrar no anel ou se todos os seus saírem. O status e o anel mostram o estado: anel dourado sólido quando livre, branco tracejado quando disputado, e arco do controlador com emblema A ou V e segundos restantes enquanto um lado controla. Só mostra quem controla se suas unidades virem o local (na neblina Clássica, após explorado): caso contrário, aparece como aberta e uma captura do computador como resgatada. Colheitadeiras e construções não capturam nem bloqueiam caixas. Uma caixa sem dono some após ${seconds(SUPPLY_DROP.lifetimeTicks)} segundos. O computador também disputa caixas.</dd>
      <dt>Caixas médicas</dt><dd>A cada duas caixas — a primeira aos ${seconds(SUPPLY_DROP.firstLandTick + SUPPLY_DROP.intervalTicks)} segundos de partida — cai uma caixa médica: traz uma cruz branca, um anel verde indicando o alcance de cura e é anunciada na linha de status. Capturá-la não dá créditos; em vez disso, cada unidade de combate sua em até ${HEALING_CRATE.radius / TILE} blocos da caixa recupera ${HEALING_CRATE.amount} de vida uma vez, até o máximo. Colheitadeiras e construções não são curadas.</dd>
      ${thiefManualEntry()}
      ${crippledManualEntry()}
      <dt>Quartel-General + R</dt><dd>Coloca um Sentinela na fila (mesmas regras do botão de produção)</dd>
      <dt>Esmagamento por Tanque</dt><dd>Um Tanque em movimento esmaga soldados a pé inimigos que tocar no caminho, mesmo através de escudo. Tire a infantaria do caminho ou mantenha em trincheiras. Unidades aliadas, Cães de Ataque e tropas dentro de transportes, casamatas, túneis ou teleférico estão protegidos. Um Tanque parado não esmaga; movimento comum não atravessa terreno bloqueado nem veículos.</dd>
      <dt>Quartel-General + T</dt><dd>Coloca um Tanque na fila (mesmas regras do botão de produção)</dd>
      <dt>Quartel-General + C</dt><dd>Coloca uma Colheitadeira na fila (mesmas regras do botão de produção)</dd>
      <dt>Produção ×1 / ×5 · Shift + clique / Shift + R/T/C</dt><dd>Mude o seletor de lote para ×5 ou segure Shift ao clicar ou usar atalho de produção para enfileirar até 5 unidades de uma vez (respeitando créditos, limite da fila e população)</dd>
      <dt>Quartel-General + ${BUILD_SHORTCUTS.turret}</dt><dd>Inicia o posicionamento de uma Torreta; pressione novamente para cancelar</dd>
      <dt>Quartel-General + ${BUILD_SHORTCUTS["sniper-tower"]}</dt><dd>Inicia o posicionamento de uma Torre de Sniper; pressione novamente para cancelar</dd>
      <dt>Quartel-General + ${BUILD_SHORTCUTS.port}</dt><dd>Inicia o posicionamento de um Porto; pressione novamente para cancelar</dd>
      <dt>Quartel-General → Ordem da fila</dt><dd>Use Mover antes ou Mover depois para priorizar uma ordem em espera. A primeira ordem ativa permanece fixa. Quando tipos estiverem agrupados, escolha Mostrar ordens individuais para reordenar. Filas do Porto mantêm os controles agrupados de cancelamento.</dd>
      <dt>Fila de produção → Cancelar</dt><dd>Linhas agrupadas juntam ordens do mesmo tipo de unidade. Cancelar remove a ordem mais recente na linha selecionada e reembolsa a parte ainda não construída do preço. Uma unidade concluída esperando saída livre reembolsa o valor total, pois você não a recebeu.</dd>
      <dt>G</dt><dd>Selecionar todas as unidades de combate</dd>
      <dt>N / Shift + N</dt><dd>Alternar controle para a próxima / anterior unidade de combate individual (mantém a câmera parada se estiver na tela; centraliza só se estiver fora)</dd>
      <dt>Clique direito no chão</dt><dd>Mover unidades selecionadas</dd>
      <dt>Arrastar com botão direito / L (Formar Linha)</dt><dd>Distribui unidades selecionadas uniformemente ao longo de uma linha com prévia sensível ao terreno; combina com E (mover atacando) e Shift (enfileirar). Clique esquerdo ou Esc cancela durante o arraste.</dd>
      <dt>J / Dispersar</dt><dd>Espalha a infantaria selecionada, cada unidade até dois blocos da posição atual, afastando-se do grupo. Contramedida contra dano em área e esmagamento por Tanque. Infantaria entrincheirada permanece na trincheira.</dd>
      <dt>Shift + clique direito no chão</dt><dd>Enfileirar pontos extras de movimento ou ataque em movimento</dd>
      <dt>Clique direito no inimigo</dt><dd>Atacar com as unidades de combate selecionadas</dd>
      <dt>Clique direito em Colheitadeira aliada</dt><dd>Escoltá-la com as unidades de combate selecionadas ao longo da rota</dd>
      <dt>Teleférico de Passo Alpino</dt><dd>Selecione infantaria e clique com o botão direito em uma estação explorada no campo. A cabine transporta até quatro soldados atravessando o lago. Se a estação de chegada estiver ocupada, a infantaria aguarda lá dentro até liberar espaço. Tanques, Colheitadeiras e demais veículos usam as rotas terrestres.</dd>
      <dt>Clique direito em cristais</dt><dd>Enviar colheitadeiras selecionadas para coletar</dd>
      <dt>Quartel-General + clique direito</dt><dd>Definir ponto de encontro onde novas unidades de combate se reúnem</dd>
      <dt>Ponto de encontro de infantaria / veículos</dt><dd>Com o QG selecionado, clique no botão e depois em terreno explorado ou no minimapa: nova infantaria, ou novos Tanques, Artilharias e Caminhões Antiaéreos, vão para lá em vez do ponto geral. Limpar os envia de volta ao ponto padrão. Aeronaves seguem o ponto geral. Esc ou botão direito cancela</dd>
      <dt>E, depois clique</dt><dd>Mover atacando: avançar e engajar inimigos pelo caminho</dd>
      <dt>P ou Patrulhar, depois clique</dt><dd>Unidades de combate repetem uma rota a partir do bloco inicial. Em grupo, unidades já no destino mantêm posição. O combate tem prioridade, então a Artilharia para enquanto tiver alvo. Parar ou dar nova ordem encerra a patrulha. Um destino obstruído encerra a patrulha terrestre; Helicópteros de Ataque patrulham sobre tudo.</dd>
      <dt>X</dt><dd>Parar unidades selecionadas</dd>
      <dt>Recuar</dt><dd>Ordena que tropas terrestres de combate recuem na direção do seu QG. Cada uma recebe um destino acessível próprio a até oito blocos. Unidades sem destino livre mantêm as ordens atuais.</dd>
      <dt>Shift + X</dt><dd>Manter posição: unidades de combate ficam paradas e atiram apenas em inimigos dentro do alcance sem perseguir</dd>
      <dt>V / Camuflagem</dt><dd>Oculta até ${CAMOUFLAGE_UNITS_PER_USE} Sentinelas selecionados do inimigo por ${CAMOUFLAGE_TICKS / TICKS_PER_SECOND} segundos, gastando uma camuflagem (contagem de folha no botão). Um Sentinela parado ao lado de uma floresta coleta uma a cada ${CAMOUFLAGE_GATHER_TICKS / TICKS_PER_SECOND} segundos, até ${CAMOUFLAGE_STOCK_LIMIT} por equipe. Unidades ocultas não são vistas nem alvejadas, mas atirar, sofrer dano ou chegar a um bloco de um inimigo as revela — dê uma ordem de movimento para passar escondido.</dd>
      <dt>Shift + 1–9</dt><dd>Salvar seleção como grupo de controle (sem seleção limpa o grupo)</dd>
      <dt>1–9</dt><dd>Selecionar um grupo de controle</dd>
      <dt>1–9 duas vezes rápido</dt><dd>Seleciona um grupo de controle e centraliza a câmera nele (B volta); clique duplo no botão na barra de grupos faz o mesmo</dd>
      <dt>WASD / setas</dt><dd>Mover a câmera pelo mapa</dd>
      <dt>Arraste do meio / Alt + arraste / Modo mover câmera</dt><dd>Arraste o campo para mover a câmera; em trackpad, segure Alt (Option no Mac) e arraste, ou ative o botão de mão nos controles da câmera para arrastar com o botão esquerdo (Esc sai). Nunca seleciona nem dá ordens</dd>
      <dt>Clique / arraste no minimapa</dt><dd>Move a câmera pelo mapa. Com Mover atacando (E) ou Patrulha (P) armados, um clique define o destino</dd>
      <dt>Clique duplo no minimapa</dt><dd>Move a câmera para lá e aproxima o zoom (nunca afasta)</dd>
      ${tacticalFlagsManualEntry()}
      <dt>Clique direito no minimapa</dt><dd>Dá ordem às unidades selecionadas (ou define ponto de encontro) sem mover a câmera</dd>
      <dt>Roda do mouse / gesto no trackpad</dt><dd>Role para cima ou baixo para ajustar o zoom suavemente no centro da tela. Role para os lados para mover lateralmente.</dd>
      <dt>Pinça no trackpad</dt><dd>Aproxima ou afasta o zoom gradualmente em direção ao ponteiro</dd>
      <dt>H</dt><dd>Selecionar e focar o Quartel-General</dd>
      <dt>U</dt><dd>Centralizar a câmera no ataque ou perda mais recente dos últimos 30 segundos, igual ao clique na linha de evento (B volta)</dd>
      <dt>B</dt><dd>Voltar à visão anterior antes de usar H ou o botão do Quartel-General</dd>
      <dt>Controles de câmera acima do minimapa</dt><dd>Use menos e mais para dar zoom no centro da visão; a porcentagem mostra o zoom atual. Ajustar mapa enquadra o mapa inteiro e mantém ao redimensionar até você mover ou dar zoom novamente. Use Tab entre os botões e Enter ou Espaço para acionar, inclusive pausado ou inspecionando o fim da partida.</dd>
      <dt>Espaço / Escape</dt><dd>Pausar / limpar seleção</dd>
      <dt>Música e sons de combate</dt><dd><a href="https://opengameart.org/content/the-final-battle" target="_blank" rel="noopener noreferrer">The Final Battle</a> por skrjablin (CC0) toca em loop durante a partida no volume original. O combate não altera o volume dela. Cada unidade armada tem som próprio. Configurações ajusta Música, Sons de combate e Sons da interface separadamente; o botão de som no topo silencia tudo. A música continua tocando em Configurações para testar o volume.</dd>
      ${unitRosterHtml()}
      </dl>
    </section>
    <p>Sua Colheitadeira coleta cristais automaticamente e entrega no Quartel-General aliado acessível mais próximo ou Refinaria concluída. Gaste créditos em mais Colheitadeiras e tropas; todas as unidades treináveis estão listadas acima. Tanques custam mais e demoram mais para construir, mas causam muito mais dano. Rifles causam apenas metade do dano à blindagem pesada de um Tanque, enquanto canhões causam dano extra; o Almanaque lista arma e blindagem de cada peça.</p>
    <p>A produção fica disponível no painel de comando. O computador segue as mesmas regras econômicas e de unidades. Destrua o Quartel-General dele para vencer.</p><p><strong>Sobrevivência</strong> (menu principal): o vermelho tem apenas o Quartel-General e nenhuma Colheitadeira. Após um minuto de preparação, uma onda chega a cada minuto: o vermelho recebe exatamente o custo daquela onda, produz pelos meios normais e envia contra o seu Quartel-General. A barra superior mostra a contagem até a próxima onda; nos últimos 30 segundos indica também a direção aproximada (por exemplo "· Aproximação nordeste") e o minimapa exibe uma seta correspondente de onde a onda parte. É a direção de partida pelo mapa, não necessariamente o caminho exato. Sobreviva às três ondas para vencer; em Sobrevivência, o Quartel-General vermelho não pode ser destruído.</p><p>Anexe o JSON de diagnóstico ao reportar um erro quando útil. Ele contém estado do jogo, ordens recentes e dados do ambiente. Revise antes de compartilhar.</p>
  </dialog>`;
}

export function bindFieldManual(): void {
  const dialog = $<HTMLDialogElement>("help-dialog");
  const input = $<HTMLInputElement>("manual-query");
  const clear = $<HTMLButtonElement>("clear-manual-query");
  const terms = $("manual-controls").querySelectorAll<HTMLElement>("dt");

  function filterControls() {
    const query = input.value.trim().toLowerCase();
    let matches = 0;
    for (const term of terms) {
      const description = term.nextElementSibling as HTMLElement;
      const visible =
        term.textContent.toLowerCase().includes(query) ||
        description.textContent.toLowerCase().includes(query);
      term.hidden = !visible;
      description.hidden = !visible;
      if (visible) matches++;
    }
    clear.disabled = input.value.length === 0;
    $("manual-search-status").textContent = !matches
      ? "Nenhum comando correspondente. Tente outra ação ou tecla."
      : query
        ? `${matches} de ${terms.length} comandos`
        : "";
  }

  function reset() {
    input.value = "";
    filterControls();
  }

  // The first Escape during IME composition belongs to the text editor.
  // Let the IME handle it, suppressing both the explicit dialog handler and
  // any native dialog cancel request generated by that same key.
  let composingEscape = false;
  input.addEventListener("keydown", (event) => {
    composingEscape = event.isComposing && event.key === "Escape";
    if (composingEscape) event.stopPropagation();
  });
  dialog.addEventListener("cancel", (event) => {
    if (composingEscape) {
      event.preventDefault();
      composingEscape = false;
    }
  });
  input.addEventListener("input", filterControls);
  clear.addEventListener("click", () => {
    reset();
    input.focus();
  });

  // Phaser captures these events on window. Keep native editing and control
  // activation in the modal, while keyup still releases held camera keys.
  dialog.addEventListener("keydown", (event) => event.stopPropagation());
  dialog.addEventListener("keyup", (event) => {
    if (event.code === "Space") event.stopPropagation();
  });

  for (const trigger of ["menu-help", "help"]) {
    $(trigger).addEventListener("click", () => {
      composingEscape = false;
      reset();
      openPausingDialog(
        "help-dialog",
        trigger === "menu-help" ? $("menu-help-toggle") : undefined,
      );
    });
  }
}
