import type { ChangeEvent } from "react";
import type { TextField } from "../../types";
import { dataFlag } from "../../core";
import { usePart } from "./appearance";
import FieldShell, { errorId } from "./FieldShell";
import type { FieldProps } from "./FieldShell";

export default function Input({
  field,
  value,
  error,
  onChange,
  onBlur,
}: FieldProps<TextField, string>) {
  const part = usePart();
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(field.name, event.currentTarget.value);
  };

  return (
    <FieldShell error={error} field={field} label={field.label}>
      <input
        aria-describedby={error ? errorId(field.id) : undefined}
        aria-invalid={Boolean(error)}
        aria-label={field.label ? undefined : field.placeholder}
        aria-required={field.isRequired}
        {...part("input")}
        data-invalid={dataFlag(Boolean(error))}
        id={field.id}
        name={field.name}
        onBlur={() => onBlur(field.name)}
        onChange={handleChange}
        placeholder={field.placeholder}
        type={field.type}
        value={value}
      />
    </FieldShell>
  );
}
