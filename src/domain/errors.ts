export type ErrorCode =
  | "fileTooLarge"
  | "pdfUnreadable"
  | "pdfWithoutText"
  | "reportNotRecognised"
  | "reportEmpty"
  | "reportWrongYear"
  | "csvUnreadable"
  | "csvNotRecognised"
  | "historyWithoutSales"
  | "xmlUnreadable"
  | "xmlNotDeclaration"
  | "xmlUnsupportedYear"
  | "xmlAnnexMissing"
  | "xmlInvalidAmount"
  | "rowsIncomplete";

/** An expected failure that the interface explains to the user. */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly detail: string;

  constructor(code: ErrorCode, detail = "") {
    super(detail ? `${code}: ${detail}` : code);
    this.name = "AppError";
    this.code = code;
    this.detail = detail;
  }
}
