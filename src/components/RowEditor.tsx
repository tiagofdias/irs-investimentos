import type { Cells } from "../domain/rows";
import { type Language, useMessages } from "../i18n";
import type { Messages } from "../i18n/pt";
import { COUNTRIES, PORTUGAL } from "../rules/countries";
import type { Column, Table } from "../rules/types";

interface Props {
  table: Table;
  cells: Cells;
  onChange: (cells: Cells) => void;
}

export function RowEditor({ table, cells, onChange }: Props) {
  const { language, messages } = useMessages();
  return (
    <div className="row-editor">
      {table.columns.map((column) => {
        const options = optionsFor(column, language, messages);
        const field = {
          value: cells[column.element] ?? "",
          onChange: ({ target }: { target: { value: string } }) =>
            onChange({ ...cells, [column.element]: target.value.trim() }),
        };
        return (
          <label key={column.element}>
            {column.label[language]}
            {options ? (
              <select {...field}>
                <option value="">{messages.review.choose}</option>
                {options.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            ) : (
              <input type="text" autoComplete="off" {...field} />
            )}
          </label>
        );
      })}
    </div>
  );
}

/** The values to choose from, or null when the column takes free text. */
function optionsFor(
  column: Column,
  language: Language,
  messages: Messages,
): [value: string, label: string][] | null {
  switch (column.kind) {
    case "code":
      return Object.entries(column.codes).map(([code, text]) => [
        code,
        `${code}: ${text[language]}`,
      ]);
    case "country":
      return COUNTRIES.filter(
        ({ code }) => !column.excludesPortugal || code !== PORTUGAL,
      )
        .map((country): [string, string] => [country.code, country[language]])
        .sort(([, a], [, b]) => a.localeCompare(b, language));
    case "yesNo":
      return [
        ["S", messages.review.yes],
        ["N", messages.review.no],
      ];
    default:
      return null;
  }
}
