import { useState } from "react";
import { fillDeclaration } from "../declaration/fillDeclaration";
import type { Declaration } from "../declaration/readDeclaration";
import type { TaxRow } from "../domain/rows";
import { validateRow } from "../domain/validateRow";
import { describeError, useMessages } from "../i18n";
import { Step } from "./Step";

interface Props {
  declaration: Declaration;
  holder: string;
  rows: readonly TaxRow[];
  removedAnnexGSales: readonly number[];
  hasUnreadLines: boolean;
}

function saveFile(contents: string, fileName: string) {
  const url = URL.createObjectURL(
    new Blob([contents], { type: "application/xml" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function DownloadStep({
  declaration,
  holder,
  rows,
  removedAnnexGSales,
  hasUnreadLines,
}: Props) {
  const { messages } = useMessages();
  const [isAcknowledged, setIsAcknowledged] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const { rules } = declaration;
  const includedRows = rows.filter(({ included }) => included);
  const incompleteCount = includedRows.filter(
    (row) => validateRow(row, rules).length > 0,
  ).length;
  const isReady =
    includedRows.length > 0 &&
    incompleteCount === 0 &&
    (isAcknowledged || !hasUnreadLines);

  function download() {
    try {
      const xml = fillDeclaration(
        declaration,
        includedRows,
        holder,
        removedAnnexGSales,
      );
      saveFile(xml, `irs-${rules.incomeYear}-investimentos.xml`);
      setError(null);
    } catch (caught) {
      setError(caught);
    }
  }

  return (
    <Step
      number={4}
      title={messages.download.title}
      help={messages.download.help}
    >
      {hasUnreadLines && (
        <label className="acknowledge">
          <input
            type="checkbox"
            checked={isAcknowledged}
            onChange={({ target }) => setIsAcknowledged(target.checked)}
          />
          {messages.download.acknowledge}
        </label>
      )}
      {removedAnnexGSales.length > 0 && (
        <p className="note">
          {messages.download.removed(removedAnnexGSales.length)}
        </p>
      )}
      {incompleteCount > 0 && (
        <p className="problem">
          {messages.download.incomplete(incompleteCount)}
        </p>
      )}
      {error !== null && (
        <p className="problem" role="alert">
          {describeError(error, messages)}
        </p>
      )}
      <button
        type="button"
        className="button"
        disabled={!isReady}
        onClick={download}
      >
        {messages.download.button(includedRows.length)}
      </button>
    </Step>
  );
}
