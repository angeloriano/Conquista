import { MAX_TACTICAL_MARKERS } from "../game/tactical-markers";

/**
 * The Field manual entry for personal tactical flags (#895), the Place
 * marker panel above the minimap (#471, #882). The limit comes from
 * `MAX_TACTICAL_MARKERS`, so changing it keeps the manual correct.
 */
export function tacticalFlagsManualEntry(): string {
  return `<dt>Marcar posição → bandeiras táticas</dt><dd>Marque locais importantes, como um campo de cristais para disputar ou uma rota para defender. Clique em Marcar posição acima do minimapa e depois clique no campo de batalha; botão direito, Esc ou o próprio botão cancelam. Você pode manter até ${MAX_TACTICAL_MARKERS} bandeiras simultâneas. Cada uma aparece no campo e no minimapa e fica listada abaixo do botão como Bandeira 1 a ${MAX_TACTICAL_MARKERS}: clique no nome para centralizar a câmera nela (B volta) ou em × para removê-la. Ao remover uma bandeira, as outras mantêm seus números e uma nova bandeira assume o menor número livre. As bandeiras são visíveis só para você: o oponente nunca as vê e elas não revelam neblina. Você pode colocá-las e removê-las com a partida em andamento; uma nova partida ou jogo salvo carregado começa sem bandeiras.</dd>`;
}
