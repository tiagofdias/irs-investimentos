import { describe, expect, it } from "vitest";
import {
  type Cells,
  flagAnnexGSales,
  flagDuplicates,
  includeMovedSales,
  type TaxRow,
} from "../src/domain/rows";
import { validateRow } from "../src/domain/validateRow";
import { income2025 } from "../src/rules/income2025";

function saleRow(changes: Cells = {}): TaxRow {
  return {
    id: "1",
    fileName: "report.pdf",
    fileId: "1",
    included: true,
    tableId: "J92A",
    page: 1,
    notes: [],
    cells: {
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
      DespesasEncargos: "0.00",
      ImpostoPagoNoEstrangeiro: "0.00",
      CodPaisContraparte: "196",
      RespeitaValoresMobiliarios: "S",
      ...changes,
    },
  };
}

describe("validateRow", () => {
  it("accepts a complete row", () => {
    expect(validateRow(saleRow(), income2025)).toEqual([]);
  });

  it("does not ask about listing for codes the question excludes", () => {
    const row = saleRow({ Codigo: "G02", RespeitaValoresMobiliarios: "" });
    expect(validateRow(row, income2025)).toEqual([]);
  });

  it.each([
    [{ RespeitaValoresMobiliarios: "" }, "missing"],
    [{ Codigo: "G99" }, "unknownCode"],
    [{ CodPais: "999" }, "unknownCountry"],
    [{ CodPais: "620" }, "portugalNotAllowed"],
    [{ ValorRealizacao: "1.234" }, "invalidAmount"],
    [{ ValorRealizacao: "-1.00" }, "negativeAmount"],
    [{ MesRealizacao: "2", DiaRealizacao: "30" }, "invalidDate"],
    [{ AnoRealizacao: "2024", MesRealizacao: "7" }, "saleOutsideYear"],
    [{ AnoAquisicao: "2025", MesAquisicao: "7" }, "boughtAfterSale"],
  ])("finds the problem in %o", (changes, code) => {
    expect(validateRow(saleRow(changes), income2025)).toEqual([
      expect.objectContaining({ code }),
    ]);
  });
});

describe("flagDuplicates", () => {
  const sameSale = saleRow({
    ValorRealizacao: "105,8400",
    RespeitaValoresMobiliarios: "",
  });

  it("leaves out rows the declaration already has", () => {
    const [row] = flagDuplicates(
      [saleRow()],
      [],
      [sameSale],
      income2025.tables,
    );
    expect(row).toMatchObject({
      included: false,
      notes: ["alreadyInDeclaration"],
    });
  });

  it("keeps but marks rows that another report has", () => {
    const [row] = flagDuplicates(
      [saleRow()],
      [sameSale],
      [],
      income2025.tables,
    );
    expect(row).toMatchObject({ included: true, notes: ["possibleDuplicate"] });
  });
});

describe("flagAnnexGSales", () => {
  const annexGSale = { ...saleRow().cells, MesRealizacao: "06" };

  it("leaves out a sale that Anexo G already has", () => {
    const [row] = flagAnnexGSales([saleRow()], [annexGSale]);
    expect(row).toMatchObject({ included: false, notes: ["alreadyInAnnexG"] });
  });

  it("keeps a sale with another purchase date", () => {
    const row = saleRow({ DiaAquisicao: "27" });
    expect(flagAnnexGSales([row], [annexGSale])).toEqual([row]);
  });
});

describe("includeMovedSales", () => {
  const sale = saleRow().cells;
  const flagged = flagAnnexGSales([saleRow()], [sale]);

  it("includes a sale once it leaves Anexo G", () => {
    expect(includeMovedSales(flagged, [])[0]?.included).toBe(true);
  });

  it("leaves it out while Anexo G keeps an identical line", () => {
    expect(includeMovedSales(flagged, [sale])[0]?.included).toBe(false);
  });

  it("never includes a sale that Anexo J already has", () => {
    const rows = flagDuplicates(flagged, [], [saleRow()], income2025.tables);
    expect(includeMovedSales(rows, [])[0]?.included).toBe(false);
  });
});
