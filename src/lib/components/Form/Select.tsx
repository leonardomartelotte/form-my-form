import type { ChangeEvent } from "react";
import type { SelectField } from "../../types";
import { dataFlag } from "../../core";
import { usePart } from "./appearance";
import FieldShell, { errorId } from "./FieldShell";
import type { FieldProps } from "./FieldShell";

interface SelectProps extends FieldProps<SelectField, string> {
  defaultPlaceholder: string;
}

export default function Select({
  field,
  value,
  error,
  onChange,
  onBlur,
  defaultPlaceholder,
}: SelectProps) {
  const part = usePart();
  const placeholder = field.placeholder ?? defaultPlaceholder;
  const handleChange = (event: ChangeEvent<HTMLSelectElement>) => {
    onChange(field.name, event.currentTarget.value);
  };

  return (
    <FieldShell error={error} field={field} label={field.label}>
      <select
        aria-describedby={error ? errorId(field.id) : undefined}
        aria-invalid={Boolean(error)}
        aria-label={field.label ? undefined : placeholder}
        aria-required={field.isRequired}
        {...part("select")}
        data-invalid={dataFlag(Boolean(error))}
        id={field.id}
        name={field.name}
        onBlur={() => onBlur(field.name)}
        onChange={handleChange}
        value={value}
      >
        <option value="">{placeholder}</option>
        {field.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.text}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}
