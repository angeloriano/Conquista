import type { ArmorClass, UnitDefinition, WeaponClass } from "@bac/shared";
import { ARMOR_CLASSES, DAMAGE_PERCENT } from "@bac/content";

export const ARMOR_LABELS_PT: Record<ArmorClass, string> = {
  light: "Leve",
  heavy: "Pesada",
  structure: "Estrutura",
};

export const WEAPON_LABELS_PT: Record<WeaponClass, string> = {
  rifle: "Rifle",
  cannon: "Canhão",
  explosive: "Explosivo",
};

/**
 * The shown damage per shot is the weapon's damage before armor: there is no
 * per-target preview, so this text says how the weapon class changes it.
 */
export const BEFORE_ARMOR_TITLE =
  "Dano por tiro antes da blindagem. A linha de classe mostra como a blindagem altera o dano.";

const changedArmor = (weapon: WeaponClass): ArmorClass[] =>
  ARMOR_CLASSES.filter((armor) => DAMAGE_PERCENT[weapon][armor] !== 100);

/** Armor a weapon does not hit for full damage, e.g. "50% vs pesada". */
export function weaponEffect(weapon: WeaponClass): string | undefined {
  const parts = changedArmor(weapon).map(
    (armor) =>
      `${DAMAGE_PERCENT[weapon][armor]}% vs ${ARMOR_LABELS_PT[armor].toLowerCase()}`,
  );
  return parts.length ? parts.join(" · ") : undefined;
}

/** Almanac sentence for an armed piece, from the weapon's side. */
export function weaponNote(weapon: WeaponClass): string {
  const parts = changedArmor(weapon).map(
    (armor) =>
      `${DAMAGE_PERCENT[weapon][armor]}% contra blindagem ${ARMOR_LABELS_PT[armor].toLowerCase()}`,
  );
  const plural = `${WEAPON_LABELS_PT[weapon].toLowerCase()}s`;
  return parts.length
    ? `O dano por tiro é antes da blindagem: ${plural} causam ${parts.join(" e ")}.`
    : "O dano por tiro é antes da blindagem.";
}

/**
 * A unit's armor for the selection panel, e.g. "Blindagem pesada", with the
 * percentage taken from each side when it has directional armor (#633):
 * "Blindagem pesada (frente 75% · lados 100% · traseira 150%)".
 */
export function armorText(
  def: Pick<UnitDefinition, "armor" | "directionalArmor">,
): string {
  const base = `Blindagem ${ARMOR_LABELS_PT[def.armor].toLowerCase()}`;
  const sides = def.directionalArmor;
  return sides
    ? `${base} (frente ${sides.front}% · lados ${sides.side}% · traseira ${sides.rear}%)`
    : base;
}
