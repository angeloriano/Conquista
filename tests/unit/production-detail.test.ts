import { expect, test } from "vitest";
import {
  chooseDetail,
  detailMarkup,
  idleMarkup,
  movedPointer,
} from "../../apps/web/src/ui/production-detail";

test("the detail line names the unit, describes it and gives the blocking reason", () => {
  expect(detailMarkup(null, "")).toBe(
    "Aponte ou navegue até uma unidade para ver detalhes.",
  );
  expect(detailMarkup("tank", "")).toBe(
    "<strong>Tanque</strong> Unidade blindada pesada",
  );
  expect(detailMarkup("soldier", "Créditos insuficientes.")).toBe(
    "<strong>Sentinela</strong> Unidade básica de combate<em>Créditos insuficientes.</em>",
  );
  // A reason is text, never markup.
  expect(detailMarkup("tank", "<b>&")).toContain("<em>&lt;b&gt;&amp;</em>");
});

test("with nothing pointed at, the line prompts, then lists blocked units by reason", () => {
  const prompt = "Aponte ou navegue até uma unidade para ver detalhes.";
  const free = { soldier: "", tank: "", harvester: "" };
  expect(idleMarkup(free)).toBe(prompt);
  expect(
    idleMarkup({
      soldier: "",
      tank: "Créditos insuficientes.",
      harvester: "Créditos insuficientes.",
    }),
  ).toBe(`${prompt}<em>Tanque, Colheitadeira: Créditos insuficientes.</em>`);
  // One reason for every unit is said once, without the list of names.
  expect(
    idleMarkup({
      soldier: "Retome a partida para produzir unidades.",
      tank: "Retome a partida para produzir unidades.",
    }),
  ).toBe(`${prompt}<em>Retome a partida para produzir unidades.</em>`);
  expect(
    idleMarkup({
      soldier: "Fila cheia.",
      tank: "Créditos insuficientes.",
      harvester: "",
    }),
  ).toBe(
    `${prompt}<em>Sentinela: Fila cheia.</em><em>Tanque: Créditos insuficientes.</em>`,
  );
});

test("the latest input decides which tile the line describes", () => {
  // Hover Sentinel, then Tab to Tank with the pointer still resting there.
  expect(chooseDetail("soldier", null, "pointer")).toBe("soldier");
  expect(chooseDetail("soldier", "tank", "focus")).toBe("tank");
  // Moving the pointer again takes the line back.
  expect(chooseDetail("harvester", "tank", "pointer")).toBe("harvester");
  // Pointer outside the grid: focus is shown whichever came last.
  expect(chooseDetail(null, "tank", "pointer")).toBe("tank");
  // Focus left the grid: the resting pointer is shown.
  expect(chooseDetail("soldier", null, "focus")).toBe("soldier");
  expect(chooseDetail(null, null, "focus")).toBeNull();
});

test("a remembered tile the current producer does not show is never described (#403)", () => {
  // The reasons list only the tiles shown: base units at the headquarters,
  // ships at a Port.
  const atHeadquarters = { soldier: "", tank: "Not enough credits." };
  const atPort = { gunboat: "" };
  // The pointer rested on Gunboat at the Port, then a control-group key
  // selected the headquarters without moving it: no Gunboat details.
  expect(chooseDetail("gunboat", null, "pointer", atHeadquarters)).toBeNull();
  // The other way: Tab focused Tank at the headquarters, then the Port.
  expect(chooseDetail(null, "tank", "focus", atPort)).toBeNull();
  // A stale input gives way to the other one when that tile is shown.
  expect(chooseDetail("gunboat", "tank", "pointer", atHeadquarters)).toBe(
    "tank",
  );
  expect(chooseDetail("soldier", "gunboat", "focus", atHeadquarters)).toBe(
    "soldier",
  );
  // Shown tiles behave as before.
  expect(chooseDetail("soldier", "tank", "focus", atHeadquarters)).toBe("tank");
  expect(chooseDetail("gunboat", null, "pointer", atPort)).toBe("gunboat");
});

test("a pointer event at the cursor's last position is not a move", () => {
  // Content scrolling or reflowing under a resting cursor fires pointer
  // events at the same spot; only a real change of position is a move.
  expect(movedPointer(null, 10, 20)).toBe(true);
  expect(movedPointer({ x: 10, y: 20 }, 10, 20)).toBe(false);
  expect(movedPointer({ x: 10, y: 20 }, 11, 20)).toBe(true);
  expect(movedPointer({ x: 10, y: 20 }, 10, 19)).toBe(true);
});
