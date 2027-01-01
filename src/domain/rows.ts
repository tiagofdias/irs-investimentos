import type { Table, TableId } from "../rules/types";
import { parseAmount } from "./money";

export type RowNote =
  | "alreadyInDeclaration"
  | "possibleDuplicate"
  | "alreadyInAnnexG"
  | "checkFundIncomeCode"
  | "checkLendingIncomeCode"
  | "checkEntityCountry"
  | "checkCountryName";

/** Values are keyed by the XML element they fill. An empty one is unanswered. */
export type Cells = Record<string, string>;

export interface ReportRow {
  tableId: TableId;
  cells: Cells;
  /** Where the row is in a PDF report. */
  page?: number;
  /** The security sold, when the report names it. */
  security?: string;
  notes: RowNote[];
}

export interface TaxRow extends ReportRow {
  id: string;
  fileId: string;
  fileName: string;
  included: boolean;
}

/**
 * Identifies the operation a row describes. Yes/no answers are left out because
 * the same operation may be answered in one file and blank in another.
 */
function signature(table: Table, cells: Cells): string {
  const values = table.columns
    .filter(({ kind }) => kind !== "yesNo")
    .map(({ element, kind }) => {
      const value = cells[element] ?? "";
      if (kind === "amount" || kind === "signedAmount") {
        return parseAmount(value) ?? value;
      }
      return value;
    });
  return JSON.stringify([table.id, values]);
}

/** Marks rows that the declaration or another report already contains. */
export function flagDuplicates(
  newRows: TaxRow[],
  otherRows: readonly ReportRow[],
  declaredRows: readonly ReportRow[],
  tables: Record<TableId, Table>,
): TaxRow[] {
  const signaturesOf = (rows: readonly ReportRow[]) =>
    new Set(rows.map((row) => signature(tables[row.tableId], row.cells)));
  const declared = signaturesOf(declaredRows);
  const reported = signaturesOf(otherRows);

  return newRows.map((row) => {
    const key = signature(tables[row.tableId], row.cells);
    if (declared.has(key)) {
      const notes: RowNote[] = [...row.notes, "alreadyInDeclaration"];
      return { ...row, notes, included: false };
    }
    if (reported.has(key)) {
      return { ...row, notes: [...row.notes, "possibleDuplicate"] };
    }
    return row;
  });
}

/** Both annexes use these element names for the same sale. */
const SALE_DATES = [
  "AnoRealizacao",
  "MesRealizacao",
  "DiaRealizacao",
  "AnoAquisicao",
  "MesAquisicao",
  "DiaAquisicao",
];
const SALE_AMOUNTS = ["ValorRealizacao", "ValorAquisicao"];

function saleSignature(cells: Cells): string {
  return JSON.stringify([
    ...SALE_DATES.map((element) => Number(cells[element])),
    ...SALE_AMOUNTS.map((element) => parseAmount(cells[element] ?? "")),
  ]);
}

export function hasSameSale(
  rows: readonly ReportRow[],
  annexGSale: Cells,
): boolean {
  const key = saleSignature(annexGSale);
  return rows.some(
    ({ tableId, cells }) => tableId === "J92A" && saleSignature(cells) === key,
  );
}

/**
 * Marks sales that Anexo G already has. The tax authority can pre-fill them
 * there, and declaring them in Anexo J as well would tax them twice.
 */
export function flagAnnexGSales(
  rows: TaxRow[],
  annexGSales: readonly Cells[],
): TaxRow[] {
  const declared = new Set(annexGSales.map(saleSignature));
  return rows.map((row) =>
    row.tableId === "J92A" && declared.has(saleSignature(row.cells))
      ? { ...row, notes: [...row.notes, "alreadyInAnnexG"], included: false }
      : row,
  );
}

/** Includes a marked sale only once Anexo G no longer keeps it. */
export function includeMovedSales(
  rows: TaxRow[],
  keptAnnexGSales: readonly Cells[],
): TaxRow[] {
  const kept = new Set(keptAnnexGSales.map(saleSignature));
  return rows.map((row) =>
    row.notes.includes("alreadyInAnnexG") &&
    !row.notes.includes("alreadyInDeclaration")
      ? { ...row, included: !kept.has(saleSignature(row.cells)) }
      : row,
  );
}
