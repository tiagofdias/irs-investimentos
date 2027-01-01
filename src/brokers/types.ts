import type { ReportRow } from "../domain/rows";

export type ReportWarning = "yearUnknown" | "trading212SalesNotRead";

export interface UnreadLine {
  page: number;
  text: string;
}

export interface BrokerReport {
  broker: string;
  rows: ReportRow[];
  /** Lines that look like tax rows but could not be read. */
  unreadLines: UnreadLine[];
  warnings: ReportWarning[];
}

export interface BrokerReader {
  name: string;
  matches: (text: string) => boolean;
  /** The income year printed in the report, when it has one. */
  findYear: (text: string) => number | undefined;
  /** Each page is one line of text with single spaces. */
  read: (pages: readonly string[]) => Omit<BrokerReport, "broker">;
}
