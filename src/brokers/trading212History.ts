import { AppError } from "../domain/errors";
import { type MatchedSale, matchFifo, type Trade } from "../domain/fifo";
import { formatCents, parseAmount } from "../domain/money";
import type { ReportRow } from "../domain/rows";
import { findCountryCode } from "../rules/countries";
import { parseCsv } from "./csv";
import type { BrokerReport, UnreadLine, UnreadReason } from "./types";

/**
 * Reads the account history that Trading 212 exports as CSV. Its totals are
 * in the account's currency and include the fees: a purchase costs its value
 * plus the fees, and a sale pays its value minus the fees.
 */

type Line = Record<string, string>;

const TRADE = /^(?:Market|Limit|Stop|Stop limit) (buy|sell)$/i;
const FEES = [
  "Transaction fee",
  "Finra fee",
  "Stamp duty",
  "Stamp duty reserve tax",
  "French transaction tax",
  "Currency conversion fee",
];
const SHARE_DECIMALS = 10;

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });

/** An ISIN starts with the country that issued it. */
function findIssuerCountry(isin: string): string {
  const region = /^[A-Z]{2}(?=[A-Z0-9]{9}\d$)/.exec(isin)?.[0];
  return (region && findCountryCode(regionNames.of(region) ?? "")) ?? "";
}

/** Times are in UTC, and only some exports say so. */
function readDate(line: Line): Date {
  const text = (line["Time (UTC)"] ?? line.Time ?? "").replace(" ", "T");
  return new Date(/(?:Z|[+-]\d{2}:\d{2})$/.test(text) ? text : `${text}Z`);
}

function readUnits(shares: string): bigint | null {
  const match = /^(\d+)(?:\.(\d{1,10}))?$/.exec(shares);
  if (!match) return null;
  return BigInt(match[1] + (match[2] ?? "").padEnd(SHARE_DECIMALS, "0"));
}

/** Returns cents, or null when the amount is not in euros. */
function readEuros(line: Line, column: string): number | null {
  const named = line[`${column} (EUR)`];
  if (named) return parseAmount(Number(named).toFixed(2));
  if (!line[column]) return 0;
  return line[`Currency (${column})`] === "EUR"
    ? parseAmount(Number(line[column]).toFixed(2))
    : null;
}

/** The value printed as shares, price and exchange rate, in cents. */
function calculateValue(line: Line): number {
  const isEuro = line["Currency (Price / share)"] === "EUR";
  const rate = isEuro ? 1 : Number(line["Exchange rate"]);
  const price = Number(line["Price / share"]);
  return (Number(line["No. of shares"]) * price * 100) / rate;
}

function readTrade(line: Line): Trade | null {
  const kind = TRADE.exec(line.Action ?? "")?.[1]?.toLowerCase();
  const date = readDate(line);
  const units = readUnits(line["No. of shares"] ?? "");
  const total = readEuros(line, "Total");
  const fees = FEES.map((column) => readEuros(line, column));
  if ((kind !== "buy" && kind !== "sell") || Number.isNaN(date.getTime())) {
    return null;
  }
  if (!units || !total || fees.includes(null)) return null;

  const feeTotal = fees.reduce<number>((sum, fee) => sum + (fee ?? 0), 0);
  const value = kind === "buy" ? total - feeTotal : total + feeTotal;

  // A difference means a fee or currency this reader does not know. Printed
  // prices and exchange rates are rounded, so small differences are normal.
  const difference = Math.abs(value - calculateValue(line));
  const isConsistent = difference <= 2 + value * 0.0005;
  return isConsistent ? { kind, date, units, value, fees: feeTotal } : null;
}

/** Exports may overlap, so a transaction counts once. */
function mergeExports(exports: readonly Line[][]): Line[] {
  const known = new Set<string>();
  return exports.flat().filter(({ ID: id }) => {
    if (!id) return true;
    if (known.has(id)) return false;
    known.add(id);
    return true;
  });
}

/** Dividends state the shares held, but do not change them. */
function changesShares(line: Line): boolean {
  return (
    Boolean(line.ISIN) &&
    Number(line["No. of shares"]) > 0 &&
    !/^Dividend/i.test(line.Action ?? "")
  );
}

function groupByIsin(lines: readonly Line[]): Line[][] {
  const groups = new Map<string, Line[]>();
  for (const line of lines) {
    const isin = line.ISIN ?? "";
    groups.set(isin, [...(groups.get(isin) ?? []), line]);
  }
  return [...groups.values()];
}

function dateCells(event: "Realizacao" | "Aquisicao", date: Date) {
  return {
    [`Ano${event}`]: String(date.getUTCFullYear()),
    [`Mes${event}`]: String(date.getUTCMonth() + 1),
    [`Dia${event}`]: String(date.getUTCDate()),
  };
}

function toRow(match: MatchedSale, { ISIN = "", Ticker }: Line): ReportRow {
  return {
    tableId: "J92A",
    cells: {
      CodPais: findIssuerCountry(ISIN),
      ...dateCells("Realizacao", match.sale.date),
      ValorRealizacao: formatCents(match.saleValue),
      ...dateCells("Aquisicao", match.purchase.date),
      ValorAquisicao: formatCents(match.purchaseValue),
      DespesasEncargos: formatCents(match.fees),
      ImpostoPagoNoEstrangeiro: "0.00",
    },
    security: `${Ticker} ${ISIN}`,
    notes: [],
  };
}

function readSecurity(
  lines: readonly Line[],
  incomeYear: number,
): { rows: ReportRow[]; unreadLines: UnreadLine[] } {
  const isSaleOfYear = (line: Line) =>
    /sell$/i.test(line.Action ?? "") &&
    readDate(line).getUTCFullYear() === incomeYear;
  const refuse = (reason: UnreadReason) => ({
    rows: [],
    unreadLines: lines.filter(isSaleOfYear).map((line) => ({
      text: [
        readDate(line).toISOString().slice(0, 10),
        line.Action,
        line["No. of shares"],
        line.Ticker,
        line.ISIN,
      ].join(" "),
      reason,
    })),
  });

  // Splits, spin-offs and transfers change the shares without a trade.
  if (!lines.every(({ Action = "" }) => TRADE.test(Action))) {
    return refuse("sharesChanged");
  }
  const trades = lines.map(readTrade);
  if (!trades.every((trade) => trade !== null)) return refuse("unclearTrade");

  const inOrder = trades.toSorted(
    (a, b) =>
      a.date.getTime() - b.date.getTime() || a.kind.localeCompare(b.kind),
  );
  const matches = matchFifo(inOrder);
  if (!matches) return refuse("purchasesMissing");
  return {
    rows: matches
      .filter(({ sale }) => sale.date.getUTCFullYear() === incomeYear)
      .map((match) => toRow(match, lines[0] ?? {})),
    unreadLines: [],
  };
}

/** Reads the sales of one year. The exports must cover every purchase. */
export function readTrading212History(
  texts: readonly string[],
  incomeYear: number,
): BrokerReport {
  const exports = texts.map(parseCsv);
  const isHistory = exports.every(
    ([line]) =>
      line && "Action" in line && ("Time (UTC)" in line || "Time" in line),
  );
  if (!isHistory) throw new AppError("csvNotRecognised");

  const securities = groupByIsin(mergeExports(exports).filter(changesShares));
  const results = securities.map((lines) => readSecurity(lines, incomeYear));
  const rows = results.flatMap((result) => result.rows);
  const unreadLines = results.flatMap((result) => result.unreadLines);
  if (rows.length === 0 && unreadLines.length === 0) {
    throw new AppError("historyWithoutSales", String(incomeYear));
  }
  return {
    broker: "Trading 212",
    rows,
    unreadLines,
    warnings: ["trading212HistoryComplete"],
  };
}
