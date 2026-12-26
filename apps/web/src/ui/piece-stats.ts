import {
  ANTI_TANK_DRONE_IMPACT_FRACTION,
  AIRSTRIKE_DAMAGE,
  DEFINITIONS,
  MINE_DAMAGE,
} from "@bac/content";
import type { EntityKind } from "@bac/shared";

export function pieceAbilityStat(kind: EntityKind) {
  if (kind === "anti-tank-drone")
    return {
      label: "Dano de impacto",
      value: `${ANTI_TANK_DRONE_IMPACT_FRACTION * 100}% da vida máx. do Tanque`,
    };
  if (kind === "headquarters")
    return { label: "Dano do ataque aéreo", value: String(AIRSTRIKE_DAMAGE) };
  if (kind === "soldier" || kind === "shielded-sentinel")
    return { label: "Dano da mina", value: String(MINE_DAMAGE) };
}

export function pieceStats(kind: EntityKind) {
  const def = DEFINITIONS[kind];
  const stats = [{ label: "Vida", value: String(def.health) }];
  if (def.behavior !== "intercept")
    stats.push({
      label: "Dano base por disparo",
      value: def.weapon ? String(def.weapon.damage) : "Sem ataque",
    });
  const ability = pieceAbilityStat(kind);
  if (ability) stats.push(ability);
  return stats;
}

export function pieceStatsText(kind: EntityKind): string {
  return pieceStats(kind)
    .map(
      (stat) =>
        `${stat.label === "Vida" ? "Vida máxima" : stat.label}: ${stat.value}`,
    )
    .join(" · ");
}
