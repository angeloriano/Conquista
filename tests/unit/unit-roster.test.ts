import {
  DEFINITIONS,
  UNIT_KINDS,
  producerKindOf,
} from "../../packages/content/src";
import { describe, expect, it } from "vitest";
import {
  ARMOR_LABELS_PT,
  WEAPON_LABELS_PT,
} from "../../apps/web/src/ui/damage-class-text";
import { entityDescriptionPt } from "../../apps/web/src/i18n/pt-br";
import {
  productionBriefing,
  unitRoster,
  unitRosterHtml,
} from "../../apps/web/src/ui/unit-roster";

// #346: the Field manual and the main menu describe the trainable units from
// their definitions, so a new unit can never be missing from them.

describe("Field manual unit roster", () => {
  // The rendered Field manual and main menu are checked in the browser
  // (field-manual-search.spec.ts): they need the app's build info.
  it("lists every trainable unit exactly once in the manual's entries", () => {
    const html = unitRosterHtml();
    for (const kind of UNIT_KINDS) {
      const entry = `<dt data-unit="${kind}">`;
      expect(html.split(entry).length - 1, kind).toBe(1);
    }
    expect(
      unitRoster()
        .map((e) => e.kind)
        .sort(),
    ).toEqual([...UNIT_KINDS].sort());
  });

  it("states each unit's armor and cost from its definition", () => {
    for (const { kind, text } of unitRoster()) {
      const def = DEFINITIONS[kind];
      expect(text, kind).toContain(
        `Blindagem ${ARMOR_LABELS_PT[def.armor].toLowerCase()}`,
      );
      expect(text, kind).toContain(`◆ ${def.cost}`);
    }
  });

  it("names each unit's own weapon class and where it is trained", () => {
    for (const { kind, text } of unitRoster()) {
      const def = DEFINITIONS[kind];
      if (def.weapon)
        expect(text, kind).toContain(WEAPON_LABELS_PT[def.weapon.class]);
      expect(text, kind).toContain(
        producerKindOf(kind) === "port"
          ? "em um Porto."
          : "em seu Quartel-General.",
      );
    }
    // Fixed anchors, so a roster that labels every unit the same way or
    // always names the headquarters cannot pass by accident.
    const text = (kind: string) =>
      unitRoster().find((e) => e.kind === kind)!.text;
    expect(text("grenadier")).toContain("Explosivo");
    expect(text("tank")).toContain("Canhão");
    expect(text("soldier")).toContain("Rifle");
    expect(text("gunboat")).toContain("em um Porto.");
    expect(text("gunboat")).not.toContain("em seu Quartel-General");
  });

  it("no longer calls the light-armored Shielded Sentinel heavy (#385)", () => {
    const sentinel = unitRoster().find((e) => e.kind === "shielded-sentinel")!;
    expect(DEFINITIONS["shielded-sentinel"].armor).toBe("light");
    expect(entityDescriptionPt("shielded-sentinel")).not.toMatch(/pesad/i);
    expect(sentinel.text).not.toMatch(/pesad/i);
    expect(sentinel.text).toContain("Blindagem leve");
  });

  it("names the drone's impact instead of calling it unarmed", () => {
    const drone = unitRoster().find((e) => e.kind === "anti-tank-drone")!;
    expect(drone.text).toContain("Impacto único");
    const harvester = unitRoster().find((e) => e.kind === "harvester")!;
    expect(harvester.text).toContain("Desarmado");
  });
});

describe("main menu briefing", () => {
  it("counts the units trained at the headquarters instead of naming two", () => {
    const atHeadquarters = UNIT_KINDS.filter(
      (kind) =>
        (DEFINITIONS[kind].producer ?? "headquarters") === "headquarters",
    ).length;
    expect(productionBriefing()).toBe(
      `Produza Sentinelas, Tanques e mais ${atHeadquarters - 2} tipos de unidades no seu Quartel-General.`,
    );
  });
});
