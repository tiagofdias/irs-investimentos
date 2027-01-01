import { useEffect, useState } from "react";
import { BROKER_NAMES, readReport } from "./brokers";
import { readTrading212History } from "./brokers/trading212History";
import type { BrokerReport } from "./brokers/types";
import { AnnexGSales } from "./components/AnnexGSales";
import { DownloadStep } from "./components/DownloadStep";
import { FileButton } from "./components/FileButton";
import { type ReportFile, ReportList } from "./components/ReportList";
import { ReviewTable } from "./components/ReviewTable";
import { Step } from "./components/Step";
import {
  type Declaration,
  hasAnnexGReferences,
  readAnnexGSales,
  readDeclaration,
  readDeclaredRows,
} from "./declaration/readDeclaration";
import {
  flagAnnexGSales,
  flagDuplicates,
  includeMovedSales,
  type TaxRow,
} from "./domain/rows";
import {
  describeError,
  type Language,
  LanguageContext,
  useMessages,
} from "./i18n";
import { TABLE_IDS } from "./rules";
import type { YearRules } from "./rules/types";

export function App() {
  const [language, setLanguage] = useState<Language>("pt");

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext value={language}>
      <Page
        onToggleLanguage={() => setLanguage(language === "pt" ? "en" : "pt")}
      />
    </LanguageContext>
  );
}

function Page({ onToggleLanguage }: { onToggleLanguage: () => void }) {
  const { messages } = useMessages();
  const [declaration, setDeclaration] = useState<Declaration | null>(null);
  const [declarationError, setDeclarationError] = useState<unknown>(null);
  const [holder, setHolder] = useState("");
  const [files, setFiles] = useState<ReportFile[]>([]);
  const [rows, setRows] = useState<TaxRow[]>([]);
  const [removedSales, setRemovedSales] = useState<number[]>([]);
  const [isReading, setIsReading] = useState(false);

  const annexGSales = declaration ? readAnnexGSales(declaration) : [];
  const mayRepeatAnnexG =
    annexGSales.length > 0 && rows.some(({ tableId }) => tableId === "J92A");

  function keepSales(removed: readonly number[]) {
    return annexGSales.filter((_, position) => !removed.includes(position));
  }

  function removeSales(removed: number[]) {
    setRemovedSales(removed);
    setRows(includeMovedSales(rows, keepSales(removed)));
  }

  /** Rows are compared with one person's annex, so a new one starts over. */
  function clearReports() {
    setFiles([]);
    setRows([]);
    setRemovedSales([]);
  }

  async function chooseDeclaration([file]: File[]) {
    if (!file) return;
    clearReports();
    try {
      const chosen = readDeclaration(new Uint8Array(await file.arrayBuffer()));
      setDeclaration(chosen);
      setHolder(chosen.foreignIncomeHolders[0] ?? "");
      setDeclarationError(null);
    } catch (error) {
      setDeclaration(null);
      setDeclarationError(error);
    }
  }

  function chooseHolder(chosen: string) {
    clearReports();
    setHolder(chosen);
  }

  async function addReports(chosen: File[]) {
    if (!declaration) return;
    setIsReading(true);
    // FIFO needs every purchase, so the exports chosen together are one history.
    const exports = chosen.filter(isCsv);
    const added = await Promise.all([
      ...chosen
        .filter((file) => !isCsv(file))
        .map((file) =>
          openReport([file], () => readPdfReport(file, declaration.rules)),
        ),
      ...(exports.length > 0
        ? [openReport(exports, () => readHistory(exports, declaration.rules))]
        : []),
    ]);
    const declaredRows = readDeclaredRows(declaration, holder);
    const allRows = added.reduce((known, { rows: newRows }) => {
      return [
        ...known,
        ...flagDuplicates(
          includeMovedSales(
            flagAnnexGSales(newRows, annexGSales),
            keepSales(removedSales),
          ),
          known,
          declaredRows,
          declaration.rules.tables,
        ),
      ];
    }, rows);
    setFiles([...files, ...added.map(({ file }) => file)]);
    setRows(allRows);
    setIsReading(false);
  }

  function removeReport(id: string) {
    setFiles(files.filter((file) => file.id !== id));
    setRows(rows.filter((row) => row.fileId !== id));
  }

  return (
    <>
      <header>
        <div>
          <h1>{messages.title}</h1>
          <p>{messages.intro}</p>
          <p className="privacy">{messages.privacy}</p>
        </div>
        <button type="button" className="link" onClick={onToggleLanguage}>
          {messages.otherLanguage}
        </button>
      </header>
      <main>
        <p className="note">{messages.beta}</p>
        <Step
          number={1}
          title={messages.declaration.title}
          help={messages.declaration.help}
        >
          <FileButton
            label={messages.declaration.choose}
            accept=".xml"
            onChoose={chooseDeclaration}
          />
          {declarationError !== null && (
            <p className="problem" role="alert">
              {describeError(declarationError, messages)}
            </p>
          )}
          {declaration && (
            <p role="status">
              {messages.declaration.loaded(declaration.rules.incomeYear)}
            </p>
          )}
          {declaration && declaration.foreignIncomeHolders.length > 1 && (
            <label>
              {messages.declaration.holder}{" "}
              <select
                value={holder}
                onChange={({ target }) => chooseHolder(target.value)}
              >
                {declaration.foreignIncomeHolders.map((taxNumber) => (
                  <option key={taxNumber}>{taxNumber}</option>
                ))}
              </select>
            </label>
          )}
        </Step>

        <Step
          number={2}
          title={messages.reports.title}
          help={messages.reports.help(BROKER_NAMES.join(", "))}
        >
          <FileButton
            label={
              isReading ? messages.reports.reading : messages.reports.choose
            }
            accept=".pdf,.csv"
            multiple
            disabled={!declaration || isReading}
            onChoose={addReports}
          />
          <ReportList files={files} onRemove={removeReport} />
        </Step>

        <Step
          number={3}
          title={messages.review.title}
          help={rows.length > 0 ? messages.review.help : messages.review.empty}
        >
          {declaration && mayRepeatAnnexG && (
            <AnnexGSales
              sales={annexGSales}
              rows={rows}
              removed={removedSales}
              isLocked={hasAnnexGReferences(declaration)}
              onChange={removeSales}
            />
          )}
          {declaration &&
            TABLE_IDS.map((tableId) => {
              const tableRows = rows.filter((row) => row.tableId === tableId);
              if (tableRows.length === 0) return null;
              return (
                <ReviewTable
                  key={tableId}
                  table={declaration.rules.tables[tableId]}
                  rules={declaration.rules}
                  rows={tableRows}
                  onChange={(changed) =>
                    setRows(
                      rows.map(
                        (row) => changed.find(({ id }) => id === row.id) ?? row,
                      ),
                    )
                  }
                />
              );
            })}
        </Step>

        {declaration && rows.length > 0 && (
          <DownloadStep
            declaration={declaration}
            holder={holder}
            rows={rows}
            removedAnnexGSales={mayRepeatAnnexG ? removedSales : []}
            hasUnreadLines={files.some(
              (file) => "report" in file && file.report.unreadLines.length > 0,
            )}
          />
        )}
      </main>
      <footer>
        {declaration && (
          <>
            <p>{messages.footer.sources(declaration.rules.checkedOn)}</p>
            <ul>
              {declaration.rules.sources.map(({ title, url }) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noreferrer">
                    {title}
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
        <p>{messages.footer.disclaimer}</p>
      </footer>
    </>
  );
}

function isCsv(file: File): boolean {
  return file.name.toLowerCase().endsWith(".csv");
}

async function readPdfReport(
  file: File,
  rules: YearRules,
): Promise<BrokerReport> {
  // The PDF library is large, so it only loads once a report is chosen.
  const { readPdfPages } = await import("./pdf/readPdfPages");
  return readReport(await readPdfPages(file), rules.incomeYear);
}

async function readHistory(
  files: readonly File[],
  rules: YearRules,
): Promise<BrokerReport> {
  const texts = await Promise.all(files.map((file) => file.text()));
  return readTrading212History(texts, rules.incomeYear);
}

async function openReport(
  files: readonly File[],
  read: () => Promise<BrokerReport>,
): Promise<{ file: ReportFile; rows: TaxRow[] }> {
  const id = crypto.randomUUID();
  const fileName = files.map(({ name }) => name).join(" + ");
  try {
    const report = await read();
    const rows = report.rows.map((row, index) => ({
      ...row,
      id: `${id}-${index}`,
      fileId: id,
      fileName,
      included: true,
    }));
    return { file: { id, fileName, report }, rows };
  } catch (error) {
    return { file: { id, fileName, error }, rows: [] };
  }
}
