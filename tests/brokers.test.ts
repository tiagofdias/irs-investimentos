import { describe, expect, it } from "vitest";
import { readReport } from "../src/brokers";

const SALE = "951 372 G20 2025 6 16 105.84 2024 6 26 104.04 0.50 0.00 196";

describe("XTB", () => {
  it("reads the four tables", () => {
    const report = readReport(
      [
        `XTB Quadro 9.2 A ${SALE} SIM 991 G30 372 25.32 0.00 620`,
        "13001 G51 A -43,94 620 801 E11 840 3.71 0.57",
      ],
      2025,
    );

    expect(report.broker).toBe("XTB");
    expect(report.unreadLines).toEqual([]);
    expect(report.warnings).toEqual(["yearUnknown"]);
    expect(report.rows.map(({ tableId, page }) => [tableId, page])).toEqual([
      ["J92A", 1],
      ["J92B", 1],
      ["G13", 2],
      ["J8A", 2],
    ]);
    expect(report.rows[0]?.cells).toEqual({
      CodPais: "372",
      Codigo: "G20",
      AnoRealizacao: "2025",
      MesRealizacao: "6",
      DiaRealizacao: "16",
      ValorRealizacao: "105.84",
      AnoAquisicao: "2024",
      MesAquisicao: "6",
      DiaAquisicao: "26",
      ValorAquisicao: "104.04",
      DespesasEncargos: "0.50",
      ImpostoPagoNoEstrangeiro: "0.00",
      CodPaisContraparte: "196",
      RespeitaValoresMobiliarios: "S",
    });
    expect(report.rows[2]?.cells.RendimentoLiquido).toBe("-43,94");
  });

  it("does not mistake a country for the next line number", () => {
    const { rows, unreadLines } = readReport(
      ["XTB 991 G98 372 25.32 0.00 620 992 G98 372 10.00 0.00 620"],
      2025,
    );
    expect(rows).toHaveLength(2);
    expect(unreadLines).toEqual([]);
  });

  it("reports rows it cannot read", () => {
    const { rows, unreadLines } = readReport(
      [`XTB ${SALE} 952 840 G01 2025 6 broken`],
      2025,
    );
    expect(rows).toHaveLength(1);
    expect(unreadLines).toEqual([
      { page: 1, text: "952 840 G01 2025 6 broken" },
    ]);
  });
});

describe("Trade Republic", () => {
  it("leaves the answer blank when both options are printed", () => {
    const { rows } = readReport(
      [
        "Trade Republic Tax Report 2025 801 E21 (28%) 276 110,8900 0,0000 " +
          "951 528 G01 2025 10 2 1 768,00 2024 1 24 1 560,00 2,00 0,0000 276Sim Não",
      ],
      2025,
    );

    expect(rows[0]?.cells.RendimentoBruto).toBe("110,8900");
    expect(rows[1]?.cells).toMatchObject({
      ValorRealizacao: "1 768,00",
      ValorAquisicao: "1 560,00",
      CodPaisContraparte: "276",
      RespeitaValoresMobiliarios: "",
    });
  });
});

describe("Trading 212", () => {
  const STATEMENT =
    "Annual Statement - 2025 Trading 212 Markets Ltd Interest on cash €1,133.37 " +
    "Share lending interest €0.02 Dividends by country ISSUING COUNTRY " +
    "GROSS AMOUNT (EUR) WHT RATE WHT (EUR) NET AMOUNT (EUR) " +
    "Germany 0.29 26% 0.08 0.21 United Kingdom 2.89 - - 2.89";
  const INSTRUMENTS =
    " Dividends by instrument INSTRUMENT NET AMOUNT (EUR) Apple 1.00 15% 0.15 0.85";

  it("reads interest and dividends by country, across pages", () => {
    const { rows, unreadLines, warnings } = readReport(
      [STATEMENT, `France 3.28 25% 0.82 2.46${INSTRUMENTS}`],
      2025,
    );

    expect(unreadLines).toEqual([]);
    expect(warnings).toEqual(["trading212SalesNotRead"]);
    expect(rows.map(({ cells }) => Object.values(cells))).toEqual([
      ["E21", "196", "1,133.37", "0.00"],
      ["", "196", "0.02", "0.00"],
      ["E11", "276", "0.29", "0.08"],
      ["E11", "826", "2.89", "0.00"],
      ["E11", "250", "3.28", "0.82"],
    ]);
  });

  it("reads a statement in Portuguese and asks for the fund income code", () => {
    const { rows } = readReport(
      [
        "Extrato Anual - 2025 Trading 212 Juros sobre capital €127.11 " +
          "Dividendos por país VALOR LÍQUIDO Estados Unidos €24.01 15% €3.60 €20.41 " +
          "Dividendos por instrumento X Distribuição por país VALOR LÍQUIDO " +
          "Irlanda €2.20 - - €2.20 Distribuição por instrumento",
      ],
      2025,
    );

    expect(rows[0]).toMatchObject({
      cells: { CodPais: "" },
      notes: ["checkEntityCountry"],
    });
    expect(rows[1]?.cells.CodPais).toBe("840");
    expect(rows[2]).toMatchObject({
      cells: { CodRendimento: "", CodPais: "372" },
      notes: ["checkFundIncomeCode"],
    });
  });

  it("reports rows whose amounts do not add up", () => {
    const text = STATEMENT.replace("0.08 0.21", "0.08 0.25") + INSTRUMENTS;
    const { rows, unreadLines } = readReport([text], 2025);
    expect(rows).toHaveLength(3);
    expect(unreadLines).toEqual([
      { page: 1, text: "Germany 0.29 26% 0.08 0.25" },
    ]);
  });

  it("reports dividends that have no table by country", () => {
    const { unreadLines } = readReport(
      [`Trading 212 Interest on cash €1.00${INSTRUMENTS}`],
      2025,
    );
    expect(unreadLines).toEqual([{ page: 1, text: "Dividends by instrument" }]);
  });
});

describe("readReport", () => {
  it.each([
    ["an unknown report", "Some other document", "reportNotRecognised"],
    ["a report with no rows", "XTB nothing here", "reportEmpty"],
    [
      "a report from another year",
      "Trade Republic Tax Report 2024 801 E21 276 1,00 0,00",
      "reportWrongYear",
    ],
  ])("refuses %s", (_, text, code) => {
    expect(() => readReport([text], 2025)).toThrow(
      expect.objectContaining({ code }),
    );
  });
});
