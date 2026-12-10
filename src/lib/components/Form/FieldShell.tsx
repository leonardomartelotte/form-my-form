import type { ReactNode } from "react";
import { dataFlag, errorId, labelId } from "../../core";
import type { InputFormField } from "../../types";
import { usePart } from "./appearance";

export { errorId, labelId };

/** Common props received by every input field component. */
export interface FieldProps<TField, TValue> {
  field: TField;
  value: TValue;
  error?: string;
  onChange: (name: string, value: TValue) => void;
  onBlur: (name: string) => void;
}

interface FieldShellProps {
  field: InputFormField;
  label?: string;
  error?: string;
  children: ReactNode;
}

/** Wraps a field with its optional visible label and its error message. */
export default function FieldShell({
  field,
  label,
  error,
  children,
}: FieldShellProps) {
  const part = usePart();
  return (
    <div
      {...part("field")}
      data-invalid={dataFlag(Boolean(error))}
      data-kind={field.kind}
      data-required={dataFlag(field.isRequired)}
    >
      {label && (
        <label {...part("label")} htmlFor={field.id} id={labelId(field.id)}>
          {label}
        </label>
      )}
      {children}
      {error && (
        <p {...part("error")} id={errorId(field.id)}>
          {error}
        </p>
      )}
    </div>
  );
}
