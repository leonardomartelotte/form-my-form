import type { ChangeEvent, FocusEvent } from "react";
import type { OptionField } from "../../types";
import FieldShell, { errorId } from "./FieldShell";
import type { FieldProps } from "./FieldShell";

export default function Option({
  field,
  value,
  error,
  onChange,
  onBlur,
}: FieldProps<OptionField, string>) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(field.name, event.currentTarget.value);
  };

  const handleBlur = (event: FocusEvent<HTMLFieldSetElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) onBlur(field.name);
  };

  return (
    <FieldShell error={error} fieldId={field.id}>
      <fieldset
        aria-describedby={error ? errorId(field.id) : undefined}
        className="fmf-options"
        id={field.id}
        onBlur={handleBlur}
      >
        <legend className="fmf-options-title">{field.title}</legend>
        {field.options.map((option) => (
          <label className="fmf-option" key={option.value}>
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
