import type { Cells, ReportRow } from "../domain/rows";
import type { TableId } from "../rules/types";
import type { BrokerReport, UnreadLine } from "./types";

/**
 * Reads reports that already print their rows in the layout of the IRS tables,
 * such as those from XTB and Trade Republic.
 */

const LINE = String.raw`\d{3,5} `;
const COUNTRY = String.raw`\d{1,3}`;
const DATE = String.raw`(\d{4}) (\d{1,2}) (\d{1,2})`;
const AMOUNT = String.raw`-?\d{1,3}(?: \d{3})+[.,]\d+|-?\d[\d.,]*`;

/** A line number, then an income code or a country and a dated sale code. */
const ROW_START = new RegExp(
  String.raw`(?<!\S)${LINE}(?:[EG]\d{2}(?!\S)|${COUNTRY} G\d{2} \d{4}(?!\S))`,
  "g",
);

interface RowPattern {
  tableId: TableId;
  pattern: RegExp;
  elements: string[];
}

const ROW_PATTERNS: RowPattern[] = [
  {
    tableId: "J8A",
    pattern: new RegExp(
      String.raw`^${LINE}(E\d{2})(?: ?\(\d+ ?%\))? (${COUNTRY}) (${AMOUNT}) (${AMOUNT})(?!\S)`,
    ),
    elements: [
      "CodRendimento",
      "CodPais",
      "RendimentoBruto",
      "ImpostoPagoEstrangeiroPaisFonte",
    ],
  },
  {
    tableId: "J92A",
    pattern: new RegExp(
      String.raw`^${LINE}(${COUNTRY}) (G\d{2}) ${DATE} (${AMOUNT}) ${DATE} (${AMOUNT}) (${AMOUNT}) (${AMOUNT}) (\d{3})(?!\d)(.*)`,
    ),
    elements: [
      "CodPais",
      "Codigo",
      "AnoRealizacao",
      "MesRealizacao",
      "DiaRealizacao",
      "ValorRealizacao",
      "AnoAquisicao",
      "MesAquisicao",
      "DiaAquisicao",
      "ValorAquisicao",
      "DespesasEncargos",
      "ImpostoPagoNoEstrangeiro",
      "CodPaisContraparte",
      "RespeitaValoresMobiliarios",
    ],
  },
  {
    tableId: "J92B",
    pattern: new RegExp(
      String.raw`^${LINE}(G\d{2}) (${COUNTRY}) (${AMOUNT}) (${AMOUNT}) (\d{3})(?!\S)`,
    ),
    elements: [
      "CodRendimento",
      "CodPais",
      "RendimentoLiquido",
      "ImpostoPagoEstrangeiro",
      "CodPaisContraparte",
    ],
  },
  {
    tableId: "G13",
    pattern: new RegExp(
      String.raw`^${LINE}(G\d{2}) ([A-Z]{1,2}\d{0,2}) (${AMOUNT}) (\d{3})(?!\S)`,
    ),
    elements: [
      "CodigoOperacao",
      "Titular",
      "RendimentoLiquido",
      "PaisContraparte",
    ],
  },
];

/**
 * Reads the answer after a sale row. Some reports print both options with a
 * tick that is lost in the text, so two answers count as none.
 */
function readYesNo(text: string): string {
  const answer = String.raw`(SIM|S|N[ÃA]O|N)(?!\S)`;
  const match = new RegExp(`^ ?${answer}(?: ${answer})?`, "i").exec(text);
  if (!match?.[1] || match[2]) return "";
  return match[1].toUpperCase().startsWith("S") ? "S" : "N";
}

function readRow(text: string, page: number): ReportRow | null {
  for (const { tableId, pattern, elements } of ROW_PATTERNS) {
    const values = pattern.exec(text)?.slice(1);
    if (!values) continue;
    const cells: Cells = Object.fromEntries(
      elements.map((element, index) => [element, values[index] ?? ""]),
    );
    if (tableId === "J92A") {
      cells.RespeitaValoresMobiliarios = readYesNo(
        cells.RespeitaValoresMobiliarios ?? "",
      );
    }
    return { tableId, cells, page, notes: [] };
  }
  return null;
}

export function readIrsTables(
  pages: readonly string[],
): Pick<BrokerReport, "rows" | "unreadLines"> {
  const rows: ReportRow[] = [];
  const unreadLines: UnreadLine[] = [];

  pages.forEach((text, index) => {
    const page = index + 1;
    const starts = [...text.matchAll(ROW_START)].map((match) => match.index);
    starts.forEach((start, position) => {
      const line = text.slice(start, starts[position + 1]).trim();
      const row = readRow(line, page);
      if (row) rows.push(row);
      else unreadLines.push({ page, text: line.slice(0, 120) });
    });
  });
  return { rows, unreadLines };
}
