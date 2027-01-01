import { AppError } from "../domain/errors";
import type { Cells, ReportRow } from "../domain/rows";
import { SUPPORTED_YEARS, TABLE_IDS } from "../rules";
import type { AnnexName, TableLocation, YearRules } from "../rules/types";
import { childNamed, childrenNamed, parseXml } from "./xml";

export interface Declaration {
  document: Document;
  rules: YearRules;
  /** Tax numbers that have an Anexo J, one annex for each person. */
  foreignIncomeHolders: string[];
}

function readText(root: Element, path: readonly string[]): string {
  let element: Element | undefined = root;
  for (const name of path) element = element && childNamed(element, name);
  return element?.textContent?.trim() ?? "";
}

export function readDeclaration(bytes: Uint8Array): Declaration {
  const document = parseXml(bytes);
  const root = document.documentElement;
  if (!root.localName.startsWith("Modelo3IRS")) {
    throw new AppError("xmlNotDeclaration");
  }

  const rules = SUPPORTED_YEARS.find(
    (year) =>
      year.rootElement === root.localName &&
      year.namespace === root.namespaceURI &&
      String(year.incomeYear) === readText(root, year.incomeYearPath),
  );
  if (!rules) throw new AppError("xmlUnsupportedYear", root.localName);

  const foreignIncomeHolders = childrenNamed(root, "AnexoJ").map(
    (annex) => annex.getAttribute("id") ?? "",
  );
  return { document, rules, foreignIncomeHolders };
}

/** Anexo J is filled in per person, so it also needs the holder's tax number. */
export function findAnnex(
  document: Document,
  name: AnnexName,
  holder: string,
): Element | undefined {
  const annexes = childrenNamed(document.documentElement, name);
  return name === "AnexoJ"
    ? annexes.find((annex) => annex.getAttribute("id") === holder)
    : annexes[0];
}

export function findTable(
  annex: Element,
  table: TableLocation,
): Element | undefined {
  const section = childNamed(annex, table.section);
  return section && childNamed(section, table.element);
}

export function readLines(
  tableElement: Element,
  table: TableLocation,
): Element[] {
  return childrenNamed(tableElement, `${table.element}-Linha`);
}

/** Rows the user already has in the declaration. */
export function readDeclaredRows(
  { document, rules }: Declaration,
  holder: string,
): ReportRow[] {
  return TABLE_IDS.flatMap((tableId) => {
    const table = rules.tables[tableId];
    const annex = findAnnex(document, table.annex, holder);
    const tableElement = annex && findTable(annex, table);
    if (!tableElement) return [];
    return readLines(tableElement, table).map((line) => ({
      tableId,
      cells: Object.fromEntries(
        table.columns.map(({ element }) => [
          element,
          readText(line, [element]),
        ]),
      ),
      page: 0,
      notes: [],
    }));
  });
}

/** Sales the declaration has in Anexo G, often pre-filled. */
export function readAnnexGSales({ document, rules }: Declaration): Cells[] {
  const annex = childNamed(document.documentElement, "AnexoG");
  const tableElement = annex && findTable(annex, rules.annexGSales);
  if (!tableElement) return [];
  return readLines(tableElement, rules.annexGSales).map((line) =>
    Object.fromEntries(
      [...line.children].map(({ localName, textContent }) => [
        localName,
        textContent?.trim() ?? "",
      ]),
    ),
  );
}

/** Whether another table points to a sale in Anexo G by its line number. */
export function hasAnnexGReferences({ document, rules }: Declaration) {
  const { lineReference } = rules.annexGSales;
  return document.getElementsByTagNameNS("*", lineReference).length > 0;
}
