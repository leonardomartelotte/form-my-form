import type { ReactNode } from "react";

export const errorId = (fieldId: string) => `${fieldId}-error`;
export const labelId = (fieldId: string) => `${fieldId}-label`;

/** Common props received by every input field component. */
export interface FieldProps<TField, TValue> {
  field: TField;
  value: TValue;
  error?: string;
  onChange: (name: string, value: TValue) => void;
  onBlur: (name: string) => void;
}

interface FieldShellProps {
  fieldId: string;
  label?: string;
  error?: string;
  children: ReactNode;
}

/** Wraps a field with its optional visible label and its error message. */
export default function FieldShell({
  fieldId,
  label,
  error,
  children,
}: FieldShellProps) {
  return (
    <div className="fmf-field">
      {label && (
        <label className="fmf-label" htmlFor={fieldId} id={labelId(fieldId)}>
          {label}
        </label>
      )}
      {children}
      {error && (
        <p className="fmf-error" id={errorId(fieldId)}>
          {error}
        </p>
      )}
    </div>
  );
}
