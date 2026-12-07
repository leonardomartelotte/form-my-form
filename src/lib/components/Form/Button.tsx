import type { CSSProperties } from "react";
import type { ButtonField } from "../../types";

interface ButtonProps {
  field: ButtonField;
  submitting: boolean;
}

export default function Button({ field, submitting }: ButtonProps) {
  return (
    <button
      aria-busy={submitting}
      className="fmf-button"
      disabled={submitting}
      id={field.id}
      style={field.design as CSSProperties | undefined}
      type="submit"
    >
      {submitting ? (field.submittingCaption ?? field.caption) : field.caption}
    </button>
  );
}
