import { describe, expect, it } from "vitest";
import { formatCents, parseAmount } from "../src/domain/money";

describe("parseAmount", () => {
  it.each([
    ["105.84", 10584],
    ["105,84", 10584],
    ["3", 300],
    ["€ 1,234.56", 123456],
    ["1.234,56", 123456],
    ["1 768,00", 176800],
    ["110,8900", 11089],
    ["0,0050", 1],
    ["-43.94", -4394],
    ["-0.00", 0],
  ])("reads %s", (text, cents) => {
    expect(parseAmount(text)).toBe(cents);
  });

  it.each(["", "-", "abc", "1.234", "1,23,456.00", "1.2.3", "12-3"])(
    "refuses %s",
    (text) => {
      expect(parseAmount(text)).toBeNull();
    },
  );
});

describe("formatCents", () => {
  it("writes two decimals", () => {
    expect(formatCents(-4394)).toBe("-43.94");
    expect(formatCents(5)).toBe("0.05");
  });
});
