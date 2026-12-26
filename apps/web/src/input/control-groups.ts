import type { Entity, EntityKind, Point } from "@bac/shared";
import { entityNamePt, entityPluralPt } from "../i18n/pt-br";
import { setSelection, view } from "../game/session";
import type { SavedControlGroups } from "../saved-game";
import {
  groupFocus,
  isDoublePress,
  type GroupPress,
} from "./control-group-focus";

/** Number keys 1–9 each hold one control group. */
export const CONTROL_GROUP_SLOTS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

/**
 * Saved selections by slot. These are browser interface state, like
 * `view.selected`: they hold entity IDs only and never affect the simulation.
 */
const groups = new Map<number, number[]>();

/** The last recall, so a second press of the same group can be recognised. */
let lastPress: GroupPress | undefined;

/**
 * Any key other than a plain group recall (Shift+N, another action, a
 * different group) starts a double press over.
 */
export function forgetGroupPress(): void {
  lastPress = undefined;
}

/** The keys that activate a focused button. */
const ACTIVATION_KEYS = new Set(["Enter", " "]);

/**
 * Whether a key that is not a group key starts a double press over. Enter or
 * Space on a focused group button is not something else between two recalls:
 * it activates that button, whose click recalls the group, so the pair must
 * survive it for the button's "twice to centre on it" to work from the
 * keyboard too.
 */
export function keyResetsGroupPress(
  event: Pick<KeyboardEvent, "key" | "target">,
): boolean {
  if (!ACTIVATION_KEYS.has(event.key)) return true;
  const target = event.target as Element | null;
  return !target?.closest?.("#control-groups [data-slot]");
}

export interface ControlGroupSummary {
  slot: number;
  count: number;
  description: string;
  selected: boolean;
}

/** Returns the slot for keys 1–9 by physical key, independent of layout. */
export function controlGroupSlot(event: KeyboardEvent): number | null {
  const match = /^Digit([1-9])$/.exec(event.code);
  return match ? Number(match[1]) : null;
}

function ownedEntities(ids: readonly number[]): Entity[] {
  const byId = new Map(view.state.entities.map((e) => [e.id, e]));
  const seen = new Set<number>();
  const members: Entity[] = [];
  for (const id of ids) {
    if (!Number.isSafeInteger(id) || id < 1 || seen.has(id)) continue;
    const entity = byId.get(id);
    if (!entity || entity.owner !== 0 || entity.health <= 0) continue;
    seen.add(id);
    members.push(entity);
  }
  return members;
}

/**
 * Living members of a group. Destroyed units are dropped from the stored
 * group, and a group with no survivors is removed.
 */
export function controlGroupMembers(slot: number): Entity[] {
  const ids = groups.get(slot) ?? [];
  const members = ownedEntities(ids);
  if (members.length !== ids.length) {
    if (members.length)
      groups.set(
        slot,
        members.map((e) => e.id),
      );
    else groups.delete(slot);
  }
  return members;
}

/**
 * Groups respond only during a running match, the same rule the battlefield
 * applies to pointer orders. Keys and the group bar both go through this.
 */
export const controlGroupsActive = (): boolean =>
  view.started && !view.paused && view.state.outcome === "playing";

/** Saves the current selection in a slot, or clears it when nothing is selected. */
export function assignControlGroup(slot: number): void {
  if (!controlGroupsActive()) return;
  forgetGroupPress();
  const members = ownedEntities(view.selected);
  if (!members.length) {
    view.message = groups.delete(slot)
      ? `Grupo ${slot} limpo.`
      : `Grupo ${slot} já está vazio.`;
    return;
  }
  groups.set(
    slot,
    members.map((e) => e.id),
  );
  view.message = `Grupo ${slot} definido: ${members.length} ${members.length === 1 ? "unidade" : "unidades"}.`;
}

export function recallControlGroup(
  slot: number,
  at = performance.now(),
): Point | undefined {
  if (!controlGroupsActive()) return undefined;
  const double = isDoublePress(lastPress, slot, at);
  lastPress = double ? undefined : { slot, at };
  const members = controlGroupMembers(slot);
  if (!members.length) {
    view.message = `Grupo ${slot} está vazio. Selecione unidades e pressione Shift+${slot} para definir.`;
    return undefined;
  }
  setSelection(members.map((e) => e.id));
  view.message = `Grupo ${slot} selecionado: ${members.length} ${members.length === 1 ? "unidade" : "unidades"}.`;
  return double ? groupFocus(members) : undefined;
}

/** Removes every group, for example when a new match starts. */
export function clearControlGroups(): void {
  groups.clear();
  forgetGroupPress();
}

/**
 * Returns non-empty control-group memberships (living owned entity IDs by
 * slot) for save metadata, omitting transient double-press timing.
 */
export function exportControlGroups(): SavedControlGroups | undefined {
  const exported: SavedControlGroups = {};
  let hasGroups = false;
  for (const slot of CONTROL_GROUP_SLOTS) {
    const members = controlGroupMembers(slot);
    if (!members.length) continue;
    exported[slot] = members.map((e) => e.id);
    hasGroups = true;
  }
  return hasGroups ? exported : undefined;
}

/**
 * Rebuilds control groups from saved slot metadata through the living
 * owned-entity filter, keeping transient double-press timing cleared.
 */
export function restoreControlGroups(saved?: SavedControlGroups): void {
  clearControlGroups();
  if (!saved) return;
  for (const slot of CONTROL_GROUP_SLOTS) {
    const ids = saved[slot];
    if (!Array.isArray(ids) || !ids.length) continue;
    const members = ownedEntities(ids);
    if (members.length) {
      groups.set(
        slot,
        members.map((e) => e.id),
      );
    }
  }
}

/** Current non-empty groups for the interface, in slot order. */
export function controlGroupSummaries(): ControlGroupSummary[] {
  const selected = new Set(view.selected);
  return CONTROL_GROUP_SLOTS.flatMap((slot) => {
    const members = controlGroupMembers(slot);
    if (!members.length) return [];
    const counts = new Map<EntityKind, number>();
    for (const e of members) {
      counts.set(e.kind, (counts.get(e.kind) ?? 0) + 1);
    }
    return [
      {
        slot,
        count: members.length,
        description: [...counts]
          .map(
            ([kind, count]) =>
              `${count} ${count === 1 ? entityNamePt(kind) : entityPluralPt(kind)}`,
          )
          .join(", "),
        selected:
          members.length === selected.size &&
          members.every((e) => selected.has(e.id)),
      },
    ];
  });
}
