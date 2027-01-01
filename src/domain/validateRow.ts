import { isCountryCode, PORTUGAL } from "../rules/countries";
import type { Column, DateElements, Table, YearRules } from "../rules/types";
import { parseAmount } from "./money";
import type { Cells, ReportRow } from "./rows";

export type ProblemCode =
  | "missing"
  | "unknownCode"
  | "unknownCountry"
  | "portugalNotAllowed"
  | "invalidAmount"
  | "negativeAmount"
  | "invalidHolder"
  | "invalidAnswer"
  | "invalidDate"
  | "saleOutsideYear"
  | "boughtAfterSale";

export interface Problem {
  element: string;
  code: ProblemCode;
}

function checkColumn(column: Column, cells: Cells): ProblemCode | null {
  const value = cells[column.element] ?? "";
  if (!value) return isRequired(column, cells) ? "missing" : null;

  switch (column.kind) {
    case "code":
      return value in column.codes ? null : "unknownCode";
    case "country":
      if (!isCountryCode(value)) return "unknownCountry";
      return column.excludesPortugal && value === PORTUGAL
        ? "portugalNotAllowed"
        : null;
    case "amount":
    case "signedAmount": {
      const cents = parseAmount(value);
      if (cents === null) return "invalidAmount";
      return cents < 0 && column.kind === "amount" ? "negativeAmount" : null;
    }
    case "holder":
      return /^[A-Z]{1,2}\d{0,2}$/.test(value) ? null : "invalidHolder";
    case "yesNo":
      return value === "S" || value === "N" ? null : "invalidAnswer";
    case "datePart":
      return /^\d{1,4}$/.test(value) ? null : "invalidDate";
  }
}

function isRequired(column: Column, cells: Cells): boolean {
  if (column.kind !== "yesNo") return true;
  return column.appliesTo.values.includes(
    cells[column.appliesTo.element] ?? "",
  );
}

/** Returns a sortable YYYYMMDD number, or null when the day does not exist. */
function readDate(elements: DateElements, cells: Cells): number | null {
  const [year, month, day] = elements.map((name) => Number(cells[name]));
  if (!year || !month || !day) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  const exists =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
  return exists ? year * 10000 + month * 100 + day : null;
}

function checkDates(table: Table, cells: Cells, incomeYear: number): Problem[] {
  if (!table.dates) return [];
  const { sale, purchase } = table.dates;
  const saleDate = readDate(sale, cells);
  const purchaseDate = readDate(purchase, cells);

  if (saleDate === null) return [{ element: sale[2], code: "invalidDate" }];
  if (purchaseDate === null) {
    return [{ element: purchase[2], code: "invalidDate" }];
  }
  if (Math.floor(saleDate / 10000) !== incomeYear) {
    return [{ element: sale[0], code: "saleOutsideYear" }];
  }
  return purchaseDate > saleDate
    ? [{ element: purchase[0], code: "boughtAfterSale" }]
    : [];
}

/** Lists everything that stops a row from going into the declaration. */
export function validateRow(row: ReportRow, rules: YearRules): Problem[] {
  const table = rules.tables[row.tableId];
  const columnProblems = table.columns.flatMap((column) => {
    const code = checkColumn(column, row.cells);
    return code ? [{ element: column.element, code }] : [];
  });
  return columnProblems.length > 0
    ? columnProblems
    : checkDates(table, row.cells, rules.incomeYear);
}
