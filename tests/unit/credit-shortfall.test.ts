import { expect, test } from "vitest";
import { shortfallText } from "../../apps/web/src/ui/credit-shortfall";
import { detailMarkup } from "../../apps/web/src/ui/production-detail";

// #604: the detail line says how many credits are missing and roughly how
// long the current income takes to cover them.

test("says nothing when no credits are missing", () => {
  expect(shortfallText(0, 1500)).toBe("");
  expect(shortfallText(-20, 1500)).toBe("");
});

test("gives only the missing amount while there is no income", () => {
  expect(shortfallText(338, 0)).toBe("Faltam 338 créditos");
  expect(shortfallText(1, 0)).toBe("Faltam 1 crédito");
  expect(shortfallText(2500, 0)).toBe("Faltam 2.500 créditos");
});

test("adds a rounded-up wait at the current income", () => {
  // 338 credits at 1,500 per minute: 13.52 s, shown as 14 s.
  expect(shortfallText(338, 1500)).toBe(
    "Faltam 338 créditos · cerca de 14 s na renda atual",
  );
  // Two minutes or more is shown in whole minutes, rounded up.
  expect(shortfallText(2500, 1000)).toBe(
    "Faltam 2.500 créditos · cerca de 3 min na renda atual",
  );
});

test("the detail line shows the shortfall under the reason, as text", () => {
  expect(
    detailMarkup("soldier", "Créditos insuficientes.", "Faltam 30 créditos"),
  ).toBe(
    "<strong>Sentinela</strong> Unidade básica de combate<em>Créditos insuficientes.</em>" +
      '<small class="credit-shortfall">Faltam 30 créditos</small>',
  );
  // No shortfall without a blocking reason, and never markup.
  expect(detailMarkup("soldier", "", "Faltam 30 créditos")).not.toContain(
    "credit-shortfall",
  );
  expect(detailMarkup("tank", "Créditos insuficientes.", "<b>")).toContain(
    '<small class="credit-shortfall">&lt;b&gt;</small>',
  );
});
