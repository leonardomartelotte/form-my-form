import { describe, expect, it } from "vitest";
import {
  defaultColors,
  defaultSizes,
  partProps,
  toCssVariableName,
  toCssVariables,
} from "./core";
import stylesheet from "./index.css?raw";

describe("stylesheet tokens", () => {
  const defaults: Record<string, string> = {
    ...defaultColors,
    ...defaultSizes,
  };
  const tokens = new Map(
    Object.entries(defaults).map(([name, value]) => [
      toCssVariableName(name),
      value,
    ]),
  );
  const usages = [
    ...stylesheet.matchAll(/var\((--form-[a-z-]+)(?:,\s*([^)]+))?\)/g),
  ];

  it("uses every color and size token", () => {
    const used = new Set(usages.map(([, name]) => name));
    expect([...tokens.keys()].filter((name) => !used.has(name))).toEqual([]);
  });

  it("gives every variable a known token and its default as fallback", () => {
    // The small-screen padding intentionally falls back to a tighter value.
    const exceptions = new Set(["--form-form-padding:18px"]);
    usages.forEach(([usage, name, fallback]) => {
      expect(tokens.has(name), usage).toBe(true);
      if (exceptions.has(`${name}:${fallback}`)) return;
      expect(fallback, usage).toBe(tokens.get(name));
    });
  });
});

describe("toCssVariables", () => {
  it("includes only the colors and sizes passed in setup", () => {
    expect(
      toCssVariables({
        title: "",
        fields: [],
        colors: { primary: "#123456", formBackground: "" },
        sizes: { fieldRadius: "12px" },
      }),
    ).toEqual({ "--form-primary": "#123456", "--form-field-radius": "12px" });
  });

  it("returns no variables without overrides", () => {
    expect(toCssVariables({ title: "", fields: [] })).toEqual({});
  });
});

describe("partProps", () => {
  it("keeps the built-in class first and appends modifiers and custom classes", () => {
    expect(
      partProps({ classNames: { multiSelect: "rounded-xl" } }, "multiSelect", [
        "fmf-multi-select--invalid",
        false,
      ]),
    ).toEqual({
      className: "fmf-multi-select fmf-multi-select--invalid rounded-xl",
      style: undefined,
    });
  });

  it("merges the styles of several parts in order", () => {
    expect(
      partProps(
        {
          classNames: { error: "text-sm", formError: "mt-4" },
          styles: {
            error: { color: "red", fontSize: "14px" },
            formError: { color: "darkred" },
          },
        },
        ["error", "formError"],
      ),
    ).toEqual({
      className: "fmf-error fmf-form-error text-sm mt-4",
      style: { color: "darkred", fontSize: "14px" },
    });
  });
});
