import { Fragment, useState } from "react";
import type { Cells, TaxRow } from "../domain/rows";
import { type Problem, validateRow } from "../domain/validateRow";
import { useMessages } from "../i18n";
import type { Column, Table, YearRules } from "../rules/types";
import { columnOptions } from "./columnOptions";
import { RowEditor } from "./RowEditor";

interface Props {
  table: Table;
  rules: YearRules;
  rows: readonly TaxRow[];
  onChange: (rows: TaxRow[]) => void;
}

export function ReviewTable({ table, rules, rows, onChange }: Props) {
  const { language, messages } = useMessages();
  const [editedId, setEditedId] = useState<string | null>(null);

  function updateRow(id: string, changes: Partial<TaxRow>) {
    onChange(rows.map((row) => (row.id === id ? { ...row, ...changes } : row)));
  }

  return (
    <div className="review-table">
      <h3>{table.title[language]}</h3>
      {table.columns.map((column) => (
        <BlankAnswers
          key={column.element}
          column={column}
          rules={rules}
          rows={rows}
          onChange={onChange}
        />
      ))}
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">{messages.review.include}</th>
              <td />
              {table.columns.map(({ element, label }) => (
                <th key={element} scope="col">
                  {label[language]}
                </th>
              ))}
              <th scope="col">{messages.review.source}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const problems = row.included ? validateRow(row, rules) : [];
              const isEdited = row.id === editedId;
              return (
                <Fragment key={row.id}>
                  <tr className={row.included ? undefined : "excluded"}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={messages.review.include}
                        checked={row.included}
                        onChange={({ target }) =>
                          updateRow(row.id, { included: target.checked })
                        }
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="link"
                        aria-expanded={isEdited}
                        onClick={() => setEditedId(isEdited ? null : row.id)}
                      >
                        {isEdited ? messages.review.done : messages.review.edit}
                      </button>
                    </td>
                    {table.columns.map((column) => (
                      <ValueCell
                        key={column.element}
                        column={column}
                        cells={row.cells}
                        problems={problems}
                      />
                    ))}
                    <td>
                      {[
                        row.fileName,
                        row.page && messages.reports.page(row.page),
                        row.security,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </td>
                  </tr>
                  {(isEdited ||
                    problems.length > 0 ||
                    row.notes.length > 0) && (
                    <tr>
                      <td colSpan={table.columns.length + 3}>
                        <RowMessages
                          table={table}
                          row={row}
                          problems={problems}
                        />
                        {isEdited && (
                          <RowEditor
                            table={table}
                            cells={row.cells}
                            onChange={(cells) => updateRow(row.id, { cells })}
                          />
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface ValueCellProps {
  column: Column;
  cells: Cells;
  problems: readonly Problem[];
}

function ValueCell({ column, cells, problems }: ValueCellProps) {
  const { messages } = useMessages();
  const value = cells[column.element] ?? "";
  const hasProblem = problems.some(({ element }) => element === column.element);
  const answers: Record<string, string> = {
    S: messages.review.yes,
    N: messages.review.no,
  };
  return (
    <td className={hasProblem ? "problem-cell" : undefined}>
      {column.kind === "yesNo" ? (answers[value] ?? value) : value}
    </td>
  );
}

interface RowMessagesProps {
  table: Table;
  row: TaxRow;
  problems: readonly Problem[];
}

function RowMessages({ table, row, problems }: RowMessagesProps) {
  const { language, messages } = useMessages();
  return (
    <ul className="row-messages">
      {problems.map(({ element, code }) => {
        const column = table.columns.find((item) => item.element === element);
        return (
          <li key={element} className="problem">
            <strong>{column?.label[language]}</strong> {messages.problems[code]}
          </li>
        );
      })}
      {row.notes.map((note) => (
        <li key={note} className="note">
          {messages.notes[note]}
        </li>
      ))}
    </ul>
  );
}

interface BlankAnswersProps {
  column: Column;
  rules: YearRules;
  rows: readonly TaxRow[];
  onChange: (rows: TaxRow[]) => void;
}

/** Fills in a value for every row where it is still missing. */
function BlankAnswers({ column, rules, rows, onChange }: BlankAnswersProps) {
  const { language, messages } = useMessages();
  const options = columnOptions(column, language, messages);
  if (!options) return null;

  const blankIds = rows
    .filter(
      (row) =>
        row.included &&
        validateRow(row, rules).some(
          ({ element, code }) =>
            element === column.element && code === "missing",
        ),
    )
    .map(({ id }) => id);
  if (blankIds.length < 2) return null;

  function answer(value: string) {
    onChange(
      rows.map((row) =>
        blankIds.includes(row.id)
          ? { ...row, cells: { ...row.cells, [column.element]: value } }
          : row,
      ),
    );
  }

  return (
    <label className="blank-answers">
      {messages.review.fillAnswers(column.label[language], blankIds.length)}
      <select value="" onChange={({ target }) => answer(target.value)}>
        <option value="">{messages.review.choose}</option>
        {options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
