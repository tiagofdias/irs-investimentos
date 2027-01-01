import { AppError } from "../domain/errors";
import { formatCents, parseAmount } from "../domain/money";
import type { Cells, ReportRow } from "../domain/rows";
import { validateRow } from "../domain/validateRow";
import { TABLE_IDS } from "../rules";
import type { Column, Table } from "../rules/types";
import {
  type Declaration,
  findAnnex,
  findTable,
  readLines,
} from "./readDeclaration";
import { childNamed, createChild, serializeXml } from "./xml";

function requireAmount(text: string): number {
  const cents = parseAmount(text);
  if (cents === null) throw new AppError("xmlInvalidAmount", text);
  return cents;
}

function formatCell(column: Column, value: string): string {
  return column.kind === "amount" || column.kind === "signedAmount"
    ? formatCents(requireAmount(value))
    : value;
}

function highestNumber(values: (string | null | undefined)[]): number {
  return Math.max(0, ...values.map((value) => Number(value) || 0));
}

function appendRows(tableElement: Element, table: Table, rows: Cells[]): void {
  const lines = readLines(tableElement, table);
  let position = highestNumber(
    lines.map((line) => line.getAttribute("numero")),
  );
  let lineNumber = Math.max(
    (table.firstLine ?? 1) - 1,
    highestNumber(lines.map((line) => childNamed(line, "NLinha")?.textContent)),
  );

  for (const cells of rows) {
    const line = createChild(tableElement, `${table.element}-Linha`);
    line.setAttribute("numero", String(++position));
    if (table.firstLine !== undefined) {
      line.append(createChild(line, "NLinha", String(++lineNumber)));
    }
    for (const column of table.columns) {
      const value = cells[column.element];
      if (!value) continue;
      line.append(createChild(line, column.element, formatCell(column, value)));
    }
    tableElement.append(line);
  }
}

/** Writes each column total right after the table, in the schema's order. */
function updateTotals(tableElement: Element, table: Table): void {
  const section = tableElement.parentElement;
  if (!section) return;
  const lines = readLines(tableElement, table);
  let previous = tableElement;

  for (const column of table.columns) {
    if (!("sumElement" in column)) continue;
    const total = lines.reduce((sum, line) => {
      const value = childNamed(line, column.element)?.textContent?.trim();
      return value ? sum + requireAmount(value) : sum;
    }, 0);

    let sum = childNamed(section, column.sumElement);
    if (!sum) {
      sum = createChild(section, column.sumElement);
      previous.after(sum);
    }
    sum.textContent = formatCents(total);
    previous = sum;
  }
}

/**
 * Returns the declaration's XML with the rows added. Everything else in the
 * declaration stays as it was, and the original document is not changed.
 */
export function fillDeclaration(
  declaration: Declaration,
  rows: readonly ReportRow[],
  holder: string,
): string {
  const { rules } = declaration;
  if (rows.some((row) => validateRow(row, rules).length > 0)) {
    throw new AppError("rowsIncomplete");
  }

  const document = declaration.document.cloneNode(true) as Document;
  for (const tableId of TABLE_IDS) {
    const table = rules.tables[tableId];
    const tableRows = rows.filter((row) => row.tableId === tableId);
    if (tableRows.length === 0) continue;

    const annex = findAnnex(document, table.annex, holder);
    const tableElement = annex && findTable(annex, table);
    if (!tableElement) throw new AppError("xmlAnnexMissing", table.annex);

    appendRows(
      tableElement,
      table,
      tableRows.map(({ cells }) => cells),
    );
    updateTotals(tableElement, table);
  }
  return serializeXml(document);
}
