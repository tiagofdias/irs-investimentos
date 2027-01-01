import { AppError } from "../domain/errors";

/** Reads one field: quoted, with doubled quotes inside, or plain. */
const FIELD = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/y;

function parseLines(text: string): string[][] {
  const lines: string[][] = [];
  let line: string[] = [];
  FIELD.lastIndex = 0;
  while (FIELD.lastIndex < text.length) {
    const match = FIELD.exec(text);
    if (!match) throw new AppError("csvUnreadable");
    line.push((match[1]?.replaceAll('""', '"') ?? match[2] ?? "").trim());
    if (match[3] !== ",") {
      lines.push(line);
      line = [];
    }
  }
  // A file that ends in a comma leaves its last line open.
  if (line.length > 0) lines.push(line);
  return lines;
}

/** Returns each line with its values keyed by the column names. */
export function parseCsv(text: string): Record<string, string>[] {
  const [header = [], ...lines] = parseLines(text.replace(/^\uFEFF/, ""));
  return lines
    .filter((line) => line.some((value) => value !== ""))
    .map((line) =>
      Object.fromEntries(
        header.map((name, index) => [name, line[index] ?? ""]),
      ),
    );
}
