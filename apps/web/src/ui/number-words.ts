const WORDS = ["nenhum", "um", "dois", "três", "quatro", "cinco"];

/** Small counts spelled out for player-facing text; larger ones stay digits. */
export function countWord(count: number): string {
  return WORDS[count] ?? String(count);
}
