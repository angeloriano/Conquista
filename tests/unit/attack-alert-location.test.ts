import { describe, expect, it } from "vitest";
import { BUILD_RADIUS_TILES } from "../../packages/content/src/index";
import { TILE } from "../../packages/shared/src/index";
import { alertLocation } from "../../apps/web/src/game/attack-alert-location";

const HQ = { x: 30 * TILE, y: 30 * TILE };
const at = (dx: number, dy: number) => ({
  x: HQ.x + dx * TILE,
  y: HQ.y + dy * TILE,
});

describe("where an attack alert happened, from headquarters (#752)", () => {
  // Screen coordinates: north is towards smaller y.
  it.each([
    [0, -20, "ao norte do QG"],
    [20, -20, "ao nordeste do QG"],
    [20, 0, "ao leste do QG"],
    [20, 20, "ao sudeste do QG"],
    [0, 20, "ao sul do QG"],
    [-20, 20, "ao sudoeste do QG"],
    [-20, 0, "ao oeste do QG"],
    [-20, -20, "ao noroeste do QG"],
    [20, -4, "ao leste do QG"],
  ])("names the direction of %i, %i tiles", (dx, dy, words) => {
    expect(alertLocation(at(dx, dy), HQ)).toBe(words);
  });

  it("says near HQ within the building radius, and not beyond it", () => {
    expect(alertLocation(at(0, 0), HQ)).toBe("perto do QG");
    expect(alertLocation(at(BUILD_RADIUS_TILES, 0), HQ)).toBe("perto do QG");
    expect(alertLocation(at(BUILD_RADIUS_TILES + 1, 0), HQ)).toBe(
      "ao leste do QG",
    );
  });
});
