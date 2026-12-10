import type { ChangeEvent, FocusEvent } from "react";
import type { OptionField } from "../../types";
import { dataFlag } from "../../core";
import { usePart } from "./appearance";
import FieldShell, { errorId } from "./FieldShell";
import type { FieldProps } from "./FieldShell";

export default function Option({
  field,
  value,
  error,
  onChange,
  onBlur,
}: FieldProps<OptionField, string>) {
  const part = usePart();
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(field.name, event.currentTarget.value);
  };

  const handleBlur = (event: FocusEvent<HTMLFieldSetElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) onBlur(field.name);
  };

  return (
    <FieldShell error={error} field={field}>
      <fieldset
        aria-describedby={error ? errorId(field.id) : undefined}
        {...part("options")}
        data-invalid={dataFlag(Boolean(error))}
        id={field.id}
        onBlur={handleBlur}
      >
        <legend {...part("optionsTitle")}>{field.title}</legend>
        {field.options.map((option) => (
          <label
            {...part("option")}
            data-checked={dataFlag(value === option.value)}
            key={option.value}
          >
            <input
              aria-invalid={Boolean(error)}
              checked={value === option.value}
              name={field.name}
              onChange={handleChange}
              required={field.isRequired}
              type="radio"
              value={option.value}
            />
            {option.text}
          </label>
        ))}
      </fieldset>
    </FieldShell>
  );
}
