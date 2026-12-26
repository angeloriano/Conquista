import { describe, expect, it } from "vitest";
import { tileCenter } from "../../packages/content/src/index";
import { createGame, spawnEntity } from "../../packages/simulation/src/index";
import { describeOrder } from "../../apps/web/src/ui/labels";

describe("harvester status label", () => {
  it("keeps the carried count visible for an ordinary Harvester", () => {
    const state = createGame();
    const h = spawnEntity(state, "harvester", 0, tileCenter(8, 13));
    h.order = { type: "harvest", depositId: null };
    h.cargo = 70;
    expect(describeOrder(h)).toBe("Colhendo · 70/100 carregados");
    h.cargo = 100;
    expect(describeOrder(h)).toBe("Retornando recursos · 100/100 carregados");
  });

  it("uses the Heavy Harvester's own capacity", () => {
    const state = createGame();
    const h = spawnEntity(state, "heavy-harvester", 0, tileCenter(8, 13));
    h.order = { type: "harvest", depositId: null };
    h.cargo = 200;
    expect(describeOrder(h)).toBe("Colhendo · 200/300 carregados");
    h.cargo = 300;
    expect(describeOrder(h)).toBe("Retornando recursos · 300/300 carregados");
  });
});

describe("manual Return cargo status label", () => {
  it("shows a full ordinary Harvester's cargo and capacity", () => {
    const state = createGame();
    const h = spawnEntity(state, "harvester", 0, tileCenter(8, 13));
    h.order = { type: "return-cargo", depositId: null };
    h.cargo = 100;
    expect(describeOrder(h)).toBe("Retornando carga · 100/100 carregados");
  });

  it("shows a partly loaded Harvester's cargo and capacity", () => {
    const state = createGame();
    const h = spawnEntity(state, "harvester", 0, tileCenter(8, 13));
    h.order = { type: "return-cargo", depositId: null };
    h.cargo = 35;
    expect(describeOrder(h)).toBe("Retornando carga · 35/100 carregados");
  });

  it("uses the Heavy Harvester's own capacity", () => {
    const state = createGame();
    const h = spawnEntity(state, "heavy-harvester", 0, tileCenter(8, 13));
    h.order = { type: "return-cargo", depositId: null };
    h.cargo = 200;
    expect(describeOrder(h)).toBe("Retornando carga · 200/300 carregados");
  });
});
