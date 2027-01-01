import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateXML } from "xmllint-wasm";
import { fillDeclaration } from "../src/declaration/fillDeclaration";
import {
  hasAnnexGReferences,
  readAnnexGSales,
  readDeclaration,
  readDeclaredRows,
} from "../src/declaration/readDeclaration";
import type { ReportRow } from "../src/domain/rows";

const HOLDER = "123456789";
const encode = (text: string) => new TextEncoder().encode(text);
const readFile = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

const original = readFile("fixtures/declaration-2025.xml");

const dividend: ReportRow = {
  tableId: "J8A",
  cells: {
    CodRendimento: "E11",
    CodPais: "840",
    RendimentoBruto: "1 110,8900",
    ImpostoPagoEstrangeiroPaisFonte: "0.57",
  },
  page: 1,
  notes: [],
};

const sale: ReportRow = {
  tableId: "J92A",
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
  },
  page: 1,
  notes: [],
};

const gain: ReportRow = {
  tableId: "J92B",
  cells: {
    CodRendimento: "G30",
    CodPais: "372",
    RendimentoLiquido: "-25.32",
    ImpostoPagoEstrangeiro: "0.00",
    CodPaisContraparte: "620",
  },
  page: 1,
  notes: [],
};

const derivative: ReportRow = {
  tableId: "G13",
  cells: {
    CodigoOperacao: "G51",
    Titular: "A",
    RendimentoLiquido: "-43.94",
    PaisContraparte: "620",
  },
  page: 1,
  notes: [],
};

function fill(xml: string, rows: ReportRow[]): string {
  return fillDeclaration(readDeclaration(encode(xml)), rows, HOLDER);
}

async function schemaErrors(xml: string) {
  const { errors } = await validateXML({
    xml: { fileName: "declaration.xml", contents: xml },
    schema: [readFile("schema/Modelo3IRSv2026.xsd")],
    preload: [
      { fileName: "types.xsd", contents: readFile("schema/types.xsd") },
    ],
  });
  return errors;
}

describe("fillDeclaration", () => {
  it("writes every table in the official format", async () => {
    const xml = fill(original, [dividend, sale, gain, derivative]);

    expect(await schemaErrors(xml)).toEqual([]);
    expect(xml).toContain("<RendimentoBruto>1110.89</RendimentoBruto>");
    expect(xml).toContain("<AnexoGq13T01SomaC01>-43.94</AnexoGq13T01SomaC01>");
    expect(xml).toContain(
      "<RespeitaValoresMobiliarios>S</RespeitaValoresMobiliarios>",
    );
  });

  it("continues after the rows that were already there", async () => {
    const xml = fill(fill(original, [dividend]), [dividend]);

    expect(await schemaErrors(xml)).toEqual([]);
    expect(xml.match(/<NLinha>\d+/g)).toEqual(["<NLinha>801", "<NLinha>802"]);
    expect(xml.match(/numero="\d+"/g)).toEqual(['numero="1"', 'numero="2"']);
    expect(xml).toContain(
      "<AnexoJq08AT01SomaC01>2221.78</AnexoJq08AT01SomaC01>",
    );
    expect(xml.match(/AnexoJq08AT01SomaC01>/g)).toHaveLength(2);
  });

  it("changes nothing when there are no rows", () => {
    expect(fill(original, []).replace(/\s+/g, "")).toBe(
      original.replace(/'/g, '"').replace(/\s+/g, ""),
    );
  });

  it("only fills the annex of the chosen person", () => {
    const annex = /<AnexoJ [\s\S]*<\/AnexoJ>/.exec(original)?.[0] ?? "";
    const spouse = annex.replace(HOLDER, "987654321");
    const xml = fill(original.replace(annex, spouse + annex), [dividend]);

    const declaration = readDeclaration(encode(xml));
    expect(declaration.foreignIncomeHolders).toEqual(["987654321", HOLDER]);
    expect(readDeclaredRows(declaration, "987654321")).toEqual([]);
    expect(readDeclaredRows(declaration, HOLDER)).toHaveLength(1);
  });

  it("refuses rows with missing answers", () => {
    const unanswered = {
      ...sale,
      cells: { ...sale.cells, RespeitaValoresMobiliarios: "" },
    };
    expect(() => fill(original, [unanswered])).toThrow("rowsIncomplete");
  });

  it("refuses a declaration without the annex it needs", () => {
    const withoutG = original.replace(/<AnexoG>[\s\S]*<\/AnexoG>/, "");
    expect(() => fill(withoutG, [derivative])).toThrow("xmlAnnexMissing");
  });
});

describe("readDeclaration", () => {
  it.each([
    ["broken XML", "<Modelo3IRSv2026>", "xmlUnreadable"],
    ["another document", "<html/>", "xmlNotDeclaration"],
    [
      "income from a year that is not supported",
      original.replace("2025</Q02C01>", "2026</Q02C01>"),
      "xmlUnsupportedYear",
    ],
    [
      "a newer form",
      original.replaceAll("Modelo3IRSv2026", "Modelo3IRSv2027"),
      "xmlUnsupportedYear",
    ],
  ])("refuses %s", (_, xml, code) => {
    expect(() => readDeclaration(encode(xml))).toThrow(
      expect.objectContaining({ code }),
    );
  });
});

describe("sales in Anexo G", () => {
  const line = (number: number, value: string) =>
    `<AnexoGq09T01-Linha numero="${number}"><NLinha>${9000 + number}</NLinha>` +
    `<ValorRealizacao>${value}</ValorRealizacao></AnexoGq09T01-Linha>`;
  const withSales = original.replace(
    "<AnexoGq09T01/>",
    `<AnexoGq09T01>${line(1, "105.84")}${line(2, "50.00")}</AnexoGq09T01>` +
      "<AnexoGq09T01SomaC01>155.84</AnexoGq09T01SomaC01>",
  );

  it("are read from the declaration", () => {
    expect(readAnnexGSales(readDeclaration(encode(withSales)))).toEqual([
      { NLinha: "9001", ValorRealizacao: "105.84" },
      { NLinha: "9002", ValorRealizacao: "50.00" },
    ]);
    expect(readAnnexGSales(readDeclaration(encode(original)))).toEqual([]);
  });

  it("are deleted, with the rest renumbered and added up again", async () => {
    const xml = fillDeclaration(
      readDeclaration(encode(withSales)),
      [sale],
      HOLDER,
      [0],
    );

    expect(await schemaErrors(xml)).toEqual([]);
    expect(readAnnexGSales(readDeclaration(encode(xml)))).toEqual([
      { NLinha: "9001", ValorRealizacao: "50.00" },
    ]);
    expect(xml).toContain("<AnexoGq09T01SomaC01>50.00</AnexoGq09T01SomaC01>");
    expect(xml.match(/AnexoGq09T01SomaC01>/g)).toHaveLength(2);
  });

  it("cannot be deleted when another table points to them", () => {
    const reference =
      '<AnexoGq09AT01><AnexoGq09AT01-Linha numero="1">' +
      "<CampoQ9>9002</CampoQ9></AnexoGq09AT01-Linha></AnexoGq09AT01>";
    const referenced = withSales.replace("<AnexoGq09AT01/>", reference);
    expect(hasAnnexGReferences(readDeclaration(encode(withSales)))).toBe(false);
    expect(hasAnnexGReferences(readDeclaration(encode(referenced)))).toBe(true);
  });
});
