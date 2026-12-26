import { beforeAll, describe, expect, it } from "vitest";
import {
  CRIPPLED_HEALTH_PERCENT,
  CRIPPLED_SPEED_PERCENT,
  THIEF_STEAL_CAP,
  THIEF_STEAL_PERCENT,
  UNIT_KINDS,
  canBeCrippled,
  thiefTake,
} from "../../packages/content/src";
import { crippledVehicleNames } from "../../apps/web/src/ui/manual-rules";
import { entityNamePt } from "../../apps/web/src/i18n/pt-br";

// #866: the Field manual explains the Thief and crippled vehicles from the
// content constants and `canBeCrippled`, so retuning a rule keeps it correct.

let manual = "";

/** The description of the entry titled `term`, or "" when it is missing. */
function entry(term: string): string {
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (
    new RegExp(`<dt>${escaped}</dt><dd>(.*?)</dd>`).exec(manual)?.[1] ?? ""
  );
}

beforeAll(async () => {
  // The manual shows the build label, which Vite defines for the app.
  (globalThis as { __BUILD_INFO__?: unknown }).__BUILD_INFO__ = {
    version: "test",
    revision: "0000000",
  };
  const { helpDialog } = await import("../../apps/web/src/ui/help-dialog");
  manual = helpDialog();
});

describe("Field manual Thief entry", () => {
  it("is in the manual once, under its own title", () => {
    expect(entry("Ladrão → Refinaria inimiga")).not.toBe("");
    expect(manual.split("<dt>Ladrão → Refinaria inimiga</dt>")).toHaveLength(2);
  });

  it("states the steal share and cap from the constants", () => {
    const text = entry("Ladrão → Refinaria inimiga");
    expect(text).toContain(`rouba ${THIEF_STEAL_PERCENT}% dos créditos`);
    expect(text).toContain(
      `arredondado para baixo, no máximo ${THIEF_STEAL_CAP}`,
    );
    // The wording matches the rule it describes.
    expect(thiefTake(999)).toBe(Math.floor((999 * THIEF_STEAL_PERCENT) / 100));
    expect(thiefTake(100_000)).toBe(THIEF_STEAL_CAP);
    // Anchors for the current tuning, so a broken template cannot pass.
    expect(text).toContain("40%");
    expect(text).toContain("no máximo 400");
  });

  it("covers how to send it, being used up and waiting", () => {
    const text = entry("Ladrão → Refinaria inimiga");
    expect(text).toContain(
      "clique com o botão direito em uma Refinaria inimiga concluída",
    );
    expect(text).toContain("é consumido");
    expect(text).toContain("Enquanto o inimigo não tiver créditos");
    expect(text).toContain("Cortina de Ferro");
  });
});

describe("Field manual crippled vehicles entry", () => {
  it("is in the manual once, under its own title", () => {
    expect(entry("Veículos avariados")).not.toBe("");
    expect(manual.split("<dt>Veículos avariados</dt>")).toHaveLength(2);
  });

  it("states the threshold and speed from the constants", () => {
    const text = entry("Veículos avariados");
    expect(text).toContain(
      `abaixo de ${CRIPPLED_HEALTH_PERCENT}% da vida máxima`,
    );
    expect(text).toContain(`${CRIPPLED_SPEED_PERCENT}% da velocidade`);
    expect(text).toContain(`${100 - CRIPPLED_SPEED_PERCENT}% mais lento`);
    // The threshold is strict.
    expect(text).toContain(
      `Exatamente em ${CRIPPLED_HEALTH_PERCENT}% ainda se move na velocidade total`,
    );
    // Anchors for the current tuning; 60% was a stale figure (#866).
    expect(text).toContain("abaixo de 25%");
    expect(text).toContain("90% da velocidade");
    expect(text).not.toContain("60%");
  });

  it("names exactly the vehicles canBeCrippled accepts", () => {
    const expected = UNIT_KINDS.filter(canBeCrippled).map((kind) =>
      entityNamePt(kind),
    );
    expect(crippledVehicleNames()).toEqual(expected);
    const text = entry("Veículos avariados");
    for (const name of expected) expect(text).toContain(name);
    expect(expected).toContain(entityNamePt("tank"));
    expect(expected).toContain(entityNamePt("artillery"));
    // Harvesters and ships are exempt, and the text says so.
    for (const kind of [
      "harvester",
      "heavy-harvester",
      "gunboat",
      "warship",
      "jet-ski",
      "soldier",
    ] as const)
      expect(expected).not.toContain(entityNamePt(kind));
    expect(text).toContain("Coletores nunca ficam avariados");
    expect(text).toContain("nem embarcações");
  });
});

describe("Field manual Opponent difficulty and Tunnel entries", () => {
  it("documents Easy, Normal, and Hard under shared rules", () => {
    const text = entry("Dificuldade do oponente");
    expect(text).toContain("<b>Fácil</b>");
    expect(text).toContain("<b>Normal</b>");
    expect(text).toContain("<b>Difícil</b>");
    expect(text).toContain("mesmas regras de economia, unidades e neblina");
  });

  it("places shared tunnel under the Buildings tab", () => {
    const text = entry("Construções → Construir túnel compartilhado");
    expect(text).toContain("aba Construções");
    expect(entry("Quartel-General: Construir túnel compartilhado")).toBe("");
  });
});
