/**
 * Framework-agnostic form logic shared by the React and Vue components.
 */
import type {
  FormAppearanceProps,
  FormColors,
  FormMessages,
  FormPart,
  FormSizes,
  FormStyle,
  FormSetup,
  FormValue,
  FormValues,
  InputFormField,
  ValidateOn,
} from "./types";

export const defaultColors: FormColors = {
  formBackground: "#eeeeee",
  formBorder: "#cccccc",
  text: "#222222",
  mutedText: "#666666",
  fieldBackground: "#ffffff",
  fieldText: "#222222",
  fieldBorder: "#cccccc",
  primary: "#087ea4",
  primaryText: "#ffffff",
  error: "#d32f2f",
  dropdownBackground: "#ffffff",
};

/**
 * Default size tokens. Like the colors, they live in the stylesheet as
 * `var()` fallbacks; these values document them and keep tests in sync.
 */
export const defaultSizes: FormSizes = {
  formRadius: "8px",
  formPadding: "24px",
  gap: "12px",
  fieldRadius: "5px",
  fieldHeight: "44px",
  buttonRadius: "5px",
};

export const defaultMessages: FormMessages = {
  required: "This field is required.",
  invalid: "Enter a valid value.",
  general: "Please check the required fields.",
  selectPlaceholder: "Select an option",
  multiSelectPlaceholder: "Select options",
};

export type FieldErrors = Record<string, string>;

export const errorId = (fieldId: string) => `${fieldId}-error`;
export const labelId = (fieldId: string) => `${fieldId}-label`;
export const optionsId = (fieldId: string) => `${fieldId}-options`;

export const resolveMessages = (setup: FormSetup): FormMessages => ({
  ...defaultMessages,
  ...(setup.generalErrorMessage && { general: setup.generalErrorMessage }),
  ...setup.messages,
});

/** Converts a token name such as `fieldBorder` to `--form-field-border`. */
export const toCssVariableName = (name: string) =>
  `--form-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;

/**
 * Converts the colors and sizes passed in `setup` to `--form-*` CSS custom
 * properties. Defaults are not included: they live in the stylesheet as
 * `var()` fallbacks, so the variables can also be set from CSS.
 */
export const toCssVariables = (setup: FormSetup): Record<string, string> =>
  Object.fromEntries(
    Object.entries({ ...setup.colors, ...setup.sizes })
      .filter(
        (entry): entry is [string, string] =>
          typeof entry[1] === "string" && entry[1].trim() !== "",
      )
      .map(([name, value]) => [toCssVariableName(name), value]),
  );

/** Built-in class of each form part. */
export const partClasses: Record<FormPart, string> = {
  form: "fmf-form",
  header: "fmf-header",
  title: "fmf-title",
  subtitle: "fmf-subtitle",
  body: "fmf-body",
  fieldGroup: "fmf-field-group",
  field: "fmf-field",
  label: "fmf-label",
  input: "fmf-input",
  select: "fmf-select",
  multiSelect: "fmf-multi-select",
  multiSelectTrigger: "fmf-multi-select-trigger",
  arrow: "fmf-arrow",
  multiSelectOptions: "fmf-multi-select-options",
  multiSelectOption: "fmf-multi-select-option",
  options: "fmf-options",
  optionsTitle: "fmf-options-title",
  option: "fmf-option",
  button: "fmf-button",
  error: "fmf-error",
  formError: "fmf-form-error",
};

/**
 * Builds the class name and inline style of one or more form parts: the
 * built-in classes first, then any modifier classes, then the caller's
 * classes. Styles of later parts override earlier ones.
 */
export const partProps = (
  appearance: FormAppearanceProps,
  parts: FormPart | FormPart[],
  modifiers: Array<string | false | undefined> = [],
): { className: string; style: FormStyle | undefined } => {
  const list = Array.isArray(parts) ? parts : [parts];
  const className = [
    ...list.map((part) => partClasses[part]),
    ...modifiers,
    ...list.map((part) => appearance.classNames?.[part]),
  ]
    .filter((name): name is string => Boolean(name && name.trim()))
    .join(" ");
  const styles = list
    .map((part) => appearance.styles?.[part])
    .filter((style): style is FormStyle => Boolean(style));
  return {
    className,
    style: styles.length > 0 ? Object.assign({}, ...styles) : undefined,
  };
};

/** Renders a boolean state as a present (`""`) or absent `data-*` attribute. */
export const dataFlag = (value: boolean | undefined) =>
  value ? "" : undefined;

export const getInputFields = (fields: FormSetup["fields"]) =>
  fields
    .flatMap((group) => (Array.isArray(group) ? group : [group]))
    .filter((field): field is InputFormField => field.kind !== "button");

export const getFieldError = (
  field: InputFormField,
  value: FormValue | undefined,
  messages: FormMessages,
) => {
  if (field.isRequired) {
    const isEmpty = Array.isArray(value)
      ? value.length === 0
      : typeof value !== "string" || value.trim().length === 0;
    if (isEmpty) return field.errorMessage ?? messages.required;
  }

  if (
    field.kind === "text" &&
    field.regexPattern &&
    typeof value === "string" &&
    value.length > 0
  ) {
    field.regexPattern.lastIndex = 0;
    if (!field.regexPattern.test(value)) {
      return field.errorMessage ?? messages.invalid;
    }
  }
  return undefined;
};

export const validateAll = (
  fields: InputFormField[],
  values: FormValues,
  messages: FormMessages,
): FieldErrors => {
  const errors: FieldErrors = {};
  fields.forEach((field) => {
    const error = getFieldError(field, values[field.name], messages);
    if (error) errors[field.name] = error;
  });
  return errors;
};

/** Returns the errors with the given field's error set or removed. */
export const withFieldError = (
  errors: FieldErrors,
  name: string,
  error: string | undefined,
): FieldErrors => {
  if (errors[name] === error) return errors;
  const nextErrors = { ...errors };
  if (error) nextErrors[name] = error;
  else delete nextErrors[name];
  return nextErrors;
};

export const shouldValidateOnChange = (
  validateOn: ValidateOn,
  submitAttempted: boolean,
  hasError: boolean,
) => validateOn === "change" || submitAttempted || hasError;

/** Moves focus to the next or previous checkbox within a multi-select. */
export const moveOptionFocus = (
  container: HTMLElement,
  target: EventTarget | null,
  key: string,
) => {
  const inputs = Array.from(container.querySelectorAll("input"));
  const current = inputs.findIndex((input) => input === target);
  const step = key === "ArrowDown" ? 1 : -1;
  inputs[(current + step + inputs.length) % inputs.length]?.focus();
};

export const toggleValue = (values: string[], value: string) =>
  values.includes(value)
    ? values.filter((selected) => selected !== value)
    : [...values, value];

export const isPromiseLike = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as PromiseLike<unknown>).then === "function";

/** Copies initial values so the form never mutates the caller's object. */
export const cloneValues = (values: FormValues | undefined): FormValues =>
  JSON.parse(JSON.stringify(values ?? {})) as FormValues;
