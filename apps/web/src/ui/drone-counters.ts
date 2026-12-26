import { DEFINITIONS, DRONE_INTERCEPT_WEAPONS } from "@bac/content";
import { entityNamePt } from "../i18n/pt-br";
import type { EntityKind } from "@bac/shared";

/** Static eligibility from systems/drones.ts; readiness and range still apply. */
export function droneCounterNames(): string[] {
  return (Object.keys(DEFINITIONS) as EntityKind[])
    .filter((kind) => {
      const definition = DEFINITIONS[kind];
      return (
        (definition.behavior === "combat" ||
          definition.behavior === "defense") &&
        (definition.layer ?? "ground") === "ground" &&
        definition.weapon !== undefined &&
        definition.weapon.damage > 0 &&
        (definition.interceptsDrones ??
          DRONE_INTERCEPT_WEAPONS.includes(definition.weapon.class))
      );
    })
    .map((kind) => entityNamePt(kind));
}
