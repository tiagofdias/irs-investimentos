import { AppError } from "../domain/errors";
import { formatCents, parseAmount } from "../domain/money";
import type { Cells, ReportRow } from "../domain/rows";
import { validateRow } from "../domain/validateRow";
import { TABLE_IDS } from "../rules";
import type { Column, ColumnSum, Table, YearRules } from "../rules/types";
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
function updateTotals(
  tableElement: Element,
  lines: readonly Element[],
  sums: readonly ColumnSum[],
): void {
  const section = tableElement.parentElement;
  if (!section) return;
  let previous = tableElement;

  for (const { element, sumElement } of sums) {
    const total = lines.reduce((sum, line) => {
      const value = childNamed(line, element)?.textContent?.trim();
      return value ? sum + requireAmount(value) : sum;
    }, 0);

    let sum = childNamed(section, sumElement);
    if (!sum) {
      sum = createChild(section, sumElement);
      previous.after(sum);
    }
    sum.textContent = formatCents(total);
    previous = sum;
  }
}

/** Deletes lines by position and renumbers the ones that stay. */
function removeAnnexGSales(
  document: Document,
  { annexGSales }: YearRules,
  positions: readonly number[],
): void {
  const annex = findAnnex(document, annexGSales.annex, "");
  const tableElement = annex && findTable(annex, annexGSales);
  if (!tableElement) throw new AppError("xmlAnnexMissing", annexGSales.annex);

  const lines = readLines(tableElement, annexGSales);
  for (const position of positions) lines[position]?.remove();

  const keptLines = readLines(tableElement, annexGSales);
  keptLines.forEach((line, index) => {
    line.setAttribute("numero", String(index + 1));
    const number = childNamed(line, "NLinha");
    if (number) number.textContent = String(annexGSales.firstLine + index);
  });
  updateTotals(tableElement, keptLines, annexGSales.sums);
}

/**
 * Returns the declaration's XML with the rows added and the chosen sales
 * deleted from Anexo G. Everything else in the declaration stays as it was,
 * and the original document is not changed.
 */
export function fillDeclaration(
  declaration: Declaration,
  rows: readonly ReportRow[],
  holder: string,
  removedAnnexGSales: readonly number[] = [],
): string {
  const { rules } = declaration;
  if (rows.some((row) => validateRow(row, rules).length > 0)) {
    throw new AppError("rowsIncomplete");
  }

  const document = declaration.document.cloneNode(true) as Document;
  if (removedAnnexGSales.length > 0) {
    removeAnnexGSales(document, rules, removedAnnexGSales);
  }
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
    updateTotals(
      tableElement,
      readLines(tableElement, table),
      table.columns.filter((column) => "sumElement" in column),
    );
  }
  return serializeXml(document);
}
