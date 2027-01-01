import type { ChangeEvent } from "react";

interface Props {
  label: string;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  onChoose: (files: File[]) => void;
}

export function FileButton({
  label,
  accept,
  multiple = false,
  disabled = false,
  onChoose,
}: Props) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    // Clearing the input lets the same file be chosen again.
    event.target.value = "";
    if (files.length > 0) onChoose(files);
  }

  return (
    <label className="button file-button">
      {label}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={handleChange}
      />
    </label>
  );
}
