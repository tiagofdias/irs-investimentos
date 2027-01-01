import { parseAmount } from "../domain/money";
import type { ReportRow, RowNote } from "../domain/rows";
import { findCountryCode } from "../rules/countries";
import type { BrokerReader, UnreadLine } from "./types";

const CYPRUS = "196";
const AMOUNT = String.raw`€ ?([\d.,]+)`;

const INTEREST = new RegExp(
  `(?:Interest on cash|Juros sobre capital) ${AMOUNT}`,
  "i",
);
const LENDING = new RegExp(
  `(?:Share lending interest|Juros de empr[eé]stimo de a[cç][oõ]es) ${AMOUNT}`,
  "i",
);

const TABLE_NAME =
  "Dividends|Dividendos|Distributions?|Distribui[çc](?:[ãa]o|[õo]es)";

/** From the title of a table by country to the title of the next table. */
const COUNTRY_TABLE = new RegExp(
  String.raw`(${TABLE_NAME}) (?:by country|por pa[ií]s) (.*?)(?:(?:${TABLE_NAME}) (?:by instrument|por instrumento)|$)`,
  "gis",
);

const INSTRUMENT_TABLE = new RegExp(
  `(?:${TABLE_NAME}) (?:by instrument|por instrumento)`,
  "gi",
);

const TABLE_HEADER =
  /^.*(?:NET AMOUNT \(EUR\)|VALOR L[ÍI]QUIDO(?: \(EUR\))?)/is;

const COUNTRY_ROW =
  /(\p{L}[\p{L} .'()-]*?) €? ?([\d.,]+) (?:[\d.,]+ ?%|-) €? ?([\d.,]+|-) €? ?([\d.,]+)(?!\S)/gu;

interface Income {
  code: string;
  country: string;
  gross: string;
  tax: string;
  page: number;
  notes: RowNote[];
}

function toRow({ code, country, gross, tax, page, notes }: Income): ReportRow {
  return {
    tableId: "J8A",
    cells: {
      CodRendimento: code,
      CodPais: country,
      RendimentoBruto: gross,
      ImpostoPagoEstrangeiroPaisFonte: tax,
    },
    page,
    notes,
  };
}

/** Interest is paid by the Trading 212 company named in the statement. */
function readInterest(text: string, page: number, entity: string): ReportRow[] {
  const entityNotes: RowNote[] = entity ? [] : ["checkEntityCountry"];
  const sources = [
    { pattern: INTEREST, code: "E21", notes: entityNotes },
    {
      pattern: LENDING,
      code: "",
      notes: [...entityNotes, "checkLendingIncomeCode" as const],
    },
  ];
  return sources.flatMap(({ pattern, code, notes }) => {
    const gross = pattern.exec(text)?.[1];
    if (!gross || parseAmount(gross) === 0) return [];
    return [toRow({ code, country: entity, gross, tax: "0.00", page, notes })];
  });
}

function readCountryTable(
  table: string,
  isFund: boolean,
  page: number,
): { rows: ReportRow[]; unreadLines: UnreadLine[] } {
  const rows: ReportRow[] = [];
  const unreadLines: UnreadLine[] = [];

  const rest = table.replace(
    COUNTRY_ROW,
    (line, name: string, gross: string, withheld: string, net: string) => {
      const tax = withheld === "-" ? "0.00" : withheld;
      if (!addsUp(gross, tax, net)) {
        unreadLines.push({ page, text: line });
        return "";
      }
      const country = findCountryCode(name) ?? "";
      const notes: RowNote[] = [];
      if (!country) notes.push("checkCountryName");
      if (isFund) notes.push("checkFundIncomeCode");
      const code = isFund ? "" : "E11";
      rows.push(toRow({ code, country, gross, tax, page, notes }));
      return "";
    },
  );

  // Whatever holds a number and was not read as a row must be shown.
  if (/\d/.test(rest)) unreadLines.push({ page, text: rest.trim() });
  return { rows, unreadLines };
}

/** Each amount is rounded on its own, so the sum may be one cent off. */
function addsUp(gross: string, tax: string, net: string): boolean {
  const amounts = [gross, tax, net].map(parseAmount);
  const [grossCents, taxCents, netCents] = amounts;
  if (grossCents == null || taxCents == null || netCents == null) return false;
  return Math.abs(grossCents - taxCents - netCents) <= 1;
}

/** Finds the page that holds a position of the pages joined by a space. */
function pageAt(pages: readonly string[], position: number): number {
  let end = 0;
  const index = pages.findIndex((text) => {
    end += text.length + 1;
    return position < end;
  });
  return index + 1;
}

export const trading212: BrokerReader = {
  name: "Trading 212",
  matches: (text) => /Trading ?212/i.test(text),
  findYear: (text) => {
    const year = /(?:Annual Statement|Extrato Anual) ?[-–] ?(\d{4})/i.exec(
      text,
    );
    return year ? Number(year[1]) : undefined;
  },
  read: (pages) => {
    const text = pages.join(" ");
    const entity = /Trading 212 Markets/i.test(text) ? CYPRUS : "";
    const rows = pages.flatMap((pageText, index) =>
      readInterest(pageText, index + 1, entity),
    );
    const unreadLines: UnreadLine[] = [];

    // Tables may continue on the next page, so they are read from all pages.
    const tables = [...text.matchAll(COUNTRY_TABLE)];
    for (const { 1: name = "", 2: content = "", index } of tables) {
      const isFund = /^Distribu/i.test(name);
      const page = pageAt(pages, index);
      const result = readCountryTable(
        content.replace(TABLE_HEADER, ""),
        isFund,
        page,
      );
      rows.push(...result.rows);
      unreadLines.push(...result.unreadLines);
    }

    const instrumentTables = [...text.matchAll(INSTRUMENT_TABLE)];
    for (const { 0: title, index } of instrumentTables.slice(tables.length)) {
      unreadLines.push({ page: pageAt(pages, index), text: title });
    }
    return { rows, unreadLines, warnings: ["trading212SalesNotRead"] };
  },
};
