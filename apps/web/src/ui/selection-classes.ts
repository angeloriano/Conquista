import type { Entity } from "@bac/shared";
import { DEFINITIONS } from "@bac/content";
import { $ } from "./dom";
import { armorText, weaponEffect, WEAPON_LABELS_PT } from "./damage-class-text";

/** Weapon and armor class of the selected unit, shown below its damage. */
export function classesStat(): string {
  return `<div id="selection-classes" class="selection-health selection-classes" hidden><span>CLASSE</span><span id="classes-value">—</span></div>`;
}

/**
 * Shows the weapon and armor class of exactly one selected own armed piece,
 * e.g. "Rifle · Blindagem leve · 50% vs pesada", below the DANO row.
 */
export function updateClassesStat(selected: Entity[]): void {
  const [unit] = selected;
  const def =
    selected.length === 1 && unit && unit.owner === 0
      ? DEFINITIONS[unit.kind]
      : undefined;
  const stat = $("selection-classes");
  stat.hidden = !def?.weapon || unit?.kind === "cryo-trooper";
  if (stat.hidden || !def?.weapon) return;
  const effect = weaponEffect(def.weapon.class);
  const text = `${WEAPON_LABELS_PT[def.weapon.class]} · ${armorText(def)}${effect ? ` · ${effect}` : ""}`;
  const value = $("classes-value");
  if (value.textContent !== text) value.textContent = text;
}
