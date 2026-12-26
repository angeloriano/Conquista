import {
  CLEAR_TICKS,
  RAIN_SPEED_PERCENT,
  RAIN_TICKS,
} from "../../packages/content/src";
import { TICKS_PER_SECOND } from "../../packages/shared/src";
import { beforeAll, describe, expect, it } from "vitest";

// #730: the Field manual's weather entry is built from the weather constants,
// so retuning the rain cycle keeps the manual correct.

/** The same readable form the manual uses ("2 min 30 s", "45 s"). */
function readable(ticks: number): string {
  const total = Math.round(ticks / TICKS_PER_SECOND);
  const min = Math.floor(total / 60);
  const sec = total % 60;
  if (!min) return `${sec} s`;
  return sec ? `${min} min ${sec} s` : `${min} min`;
}

let entry = "";

beforeAll(async () => {
  // The manual shows the build label, which Vite defines for the app.
  (globalThis as { __BUILD_INFO__?: unknown }).__BUILD_INFO__ = {
    version: "test",
    revision: "0000000",
  };
  const { helpDialog } = await import("../../apps/web/src/ui/help-dialog");
  const match = /<dt>Chuva e clima<\/dt><dd>(.*?)<\/dd>/.exec(helpDialog());
  entry = match?.[1] ?? "";
});

describe("Field manual weather entry", () => {
  it("exists with a title naming rain and weather", () => {
    expect(entry).not.toBe("");
  });

  it("states the cycle durations and slowdown from the constants", () => {
    expect(entry).toContain(`tempo limpo por ${readable(CLEAR_TICKS)}`);
    expect(entry).toContain(`depois chuva por ${readable(RAIN_TICKS)}`);
    expect(entry).toContain(`${RAIN_SPEED_PERCENT}% da velocidade`);
    expect(entry).toContain(`${100 - RAIN_SPEED_PERCENT}% mais lenta`);
    // Anchors for the current tuning, so a broken formatter cannot pass.
    expect(readable(3000)).toBe("2 min 30 s");
    expect(readable(900)).toBe("45 s");
    expect(readable(3600)).toBe("3 min");
  });

  it("covers who is affected, stacking and the header badge", () => {
    expect(entry).toContain("idêntico para os dois lados");
    expect(entry).toContain("navios e aeronaves não são afetados");
    expect(entry).toContain(
      "acumula com lentidões de terreno como lama e bosque",
    );
    expect(entry).toContain("emblema no topo");
  });
});
