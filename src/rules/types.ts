export interface Text {
  pt: string;
  en: string;
}

export type TableId = "J8A" | "J92A" | "J92B" | "G13";
export type AnnexName = "AnexoJ" | "AnexoG";

interface ColumnBase {
  /** Name of the XML element this column fills. */
  element: string;
  label: Text;
}

export type Column = ColumnBase &
  (
    | { kind: "code"; codes: Record<string, Text> }
    | { kind: "country"; excludesPortugal: boolean }
    | { kind: "amount" | "signedAmount"; sumElement: string }
    | { kind: "holder" | "datePart" }
    | {
        kind: "yesNo";
        /** The answer is only required for these values of another column. */
        appliesTo: { element: string; values: string[] };
      }
  );

/** The elements that hold the year, month and day of one date. */
export type DateElements = readonly [string, string, string];

export interface Table {
  id: TableId;
  title: Text;
  annex: AnnexName;
  section: string;
  element: string;
  /** First official line number. Tables without one have no line numbers. */
  firstLine?: number;
  /** In the order the official schema requires. */
  columns: Column[];
  dates?: { sale: DateElements; purchase: DateElements };
}

/** A column and the element that holds its total. */
export interface ColumnSum {
  element: string;
  sumElement: string;
}

/** Where a table is in the XML. */
export type TableLocation = Pick<Table, "annex" | "section" | "element">;

export interface YearRules {
  incomeYear: number;
  rootElement: string;
  namespace: string;
  incomeYearPath: readonly string[];
  checkedOn: string;
  sources: { title: string; url: string }[];
  tables: Record<TableId, Table>;
  /** Sales in Anexo G, which the app can delete but never adds. */
  annexGSales: TableLocation & {
    firstLine: number;
    sums: ColumnSum[];
    /** Element other tables use to point to a line of this one. */
    lineReference: string;
  };
}
