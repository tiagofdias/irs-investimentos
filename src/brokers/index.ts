import { AppError } from "../domain/errors";
import { tradeRepublic } from "./tradeRepublic";
import { trading212 } from "./trading212";
import type { BrokerReader, BrokerReport } from "./types";
import { xtb } from "./xtb";

const READERS: readonly BrokerReader[] = [trading212, tradeRepublic, xtb];

export const BROKER_NAMES = READERS.map(({ name }) => name);

/** Finds which broker wrote the report and reads its tax rows. */
export function readReport(
  pages: readonly string[],
  incomeYear: number,
): BrokerReport {
  const text = pages.join(" ");
  const reader = READERS.find(({ matches }) => matches(text));
  if (!reader) throw new AppError("reportNotRecognised");

  const reportYear = reader.findYear(text);
  if (reportYear !== undefined && reportYear !== incomeYear) {
    throw new AppError("reportWrongYear", String(reportYear));
  }

  const report = reader.read(pages);
  if (report.rows.length === 0 && report.unreadLines.length === 0) {
    throw new AppError("reportEmpty", reader.name);
  }
  return {
    broker: reader.name,
    ...report,
    warnings: [
      ...report.warnings,
      ...(reportYear === undefined ? (["yearUnknown"] as const) : []),
    ],
  };
}
