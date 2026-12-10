import type { CSSProperties } from "react";
import { dataFlag } from "../../core";
import type { ButtonField } from "../../types";
import { usePart } from "./appearance";

interface ButtonProps {
  field: ButtonField;
  submitting: boolean;
}

export default function Button({ field, submitting }: ButtonProps) {
  const { className, style } = usePart()("button");
  return (
    <button
      aria-busy={submitting}
      className={className}
      data-submitting={dataFlag(submitting)}
      disabled={submitting}
      id={field.id}
      // The button's own `design` overrides the form-wide `styles.button`.
      style={
        field.design || style
          ? { ...style, ...(field.design as CSSProperties | undefined) }
          : undefined
      }
      type="submit"
    >
      {submitting ? (field.submittingCaption ?? field.caption) : field.caption}
    </button>
  );
}
