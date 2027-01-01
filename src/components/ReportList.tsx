import type { BrokerReport } from "../brokers/types";
import { describeError, useMessages } from "../i18n";

export type ReportFile = { id: string; fileName: string } & (
  { report: BrokerReport } | { error: unknown }
);

interface Props {
  files: readonly ReportFile[];
  onRemove: (id: string) => void;
}

export function ReportList({ files, onRemove }: Props) {
  const { messages } = useMessages();
  return (
    <ul className="reports">
      {files.map((file) => (
        <li key={file.id}>
          <div className="report-header">
            <strong>{file.fileName}</strong>
            {"report" in file && (
              <span>
                {file.report.broker},{" "}
                {messages.reports.rows(file.report.rows.length)}
              </span>
            )}
            <button
              type="button"
              className="link"
              aria-label={`${messages.reports.remove} ${file.fileName}`}
              onClick={() => onRemove(file.id)}
            >
              {messages.reports.remove}
            </button>
          </div>
          {"report" in file ? (
            <ReportDetails report={file.report} />
          ) : (
            <p className="problem">{describeError(file.error, messages)}</p>
          )}
        </li>
      ))}
    </ul>
  );
}

function ReportDetails({ report }: { report: BrokerReport }) {
  const { messages } = useMessages();
  return (
    <>
      {report.warnings.map((warning) => (
        <p key={warning} className="note">
          {messages.warnings[warning]}
        </p>
      ))}
      {report.unreadLines.length > 0 && (
        <div className="problem">
          <p>{messages.reports.unread}</p>
          <ul>
            {report.unreadLines.map(({ page, text, reason }, index) => (
              <li key={index}>
                <code>{text}</code>
                {page && ` (${messages.reports.page(page)})`}
                {reason && ` ${messages.unreadReasons[reason]}`}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
