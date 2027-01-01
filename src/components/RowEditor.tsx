import type { Cells } from "../domain/rows";
import { useMessages } from "../i18n";
import type { Table } from "../rules/types";
import { columnOptions } from "./columnOptions";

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
        const options = columnOptions(column, language, messages);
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
