import type { Table, TableId } from "../rules/types";
import { parseAmount } from "./money";

export type RowNote =
  | "alreadyInDeclaration"
  | "possibleDuplicate"
  | "checkFundIncomeCode"
  | "checkLendingIncomeCode"
  | "checkEntityCountry"
  | "checkCountryName";

/** Values are keyed by the XML element they fill. An empty one is unanswered. */
export type Cells = Record<string, string>;

export interface ReportRow {
  tableId: TableId;
  cells: Cells;
  page: number;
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
