import { createContext, useContext } from "react";
import type { CSSProperties } from "react";
import { partProps } from "../../core";
import type { FormAppearanceProps, FormPart } from "../../types";

/** The form's `classNames` and `styles`, shared with every field component. */
export const AppearanceContext = createContext<FormAppearanceProps>({});

/** Returns the `className` and `style` of one or more form parts. */
export const usePart = () => {
  const appearance = useContext(AppearanceContext);
  return (
    parts: FormPart | FormPart[],
    modifiers?: Array<string | false | undefined>,
  ) => {
    const { className, style } = partProps(appearance, parts, modifiers);
    return { className, style: style as CSSProperties | undefined };
  };
};
