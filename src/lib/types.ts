/** Input `type` values for text fields. */
export type TextInputType =
  | "color"
  | "date"
  | "datetime-local"
  | "email"
  | "month"
  | "number"
  | "password"
  | "search"
  | "tel"
  | "text"
  | "time"
  | "url"
  | "week"
  | (string & {});

type CssPropertyName = {
  [Key in keyof CSSStyleDeclaration]: CSSStyleDeclaration[Key] extends string
    ? Key
    : never;
}[keyof CSSStyleDeclaration] &
  string;

/** Inline styles written as camelCase CSS properties, e.g. `{ fontWeight: 600 }`. */
export type FormStyle = Partial<Record<CssPropertyName, string | number>>;

export interface FormColors {
  formBackground: string;
  formBorder: string;
  text: string;
  mutedText: string;
  fieldBackground: string;
  fieldText: string;
  fieldBorder: string;
  primary: string;
  primaryText: string;
  error: string;
  dropdownBackground: string;
}

export type FormColorOverrides = Partial<FormColors>;

export interface FormOption {
  text: string;
  value: string;
}

interface BaseField {
  id: string;
  name: string;
  /** Visible label rendered above the field. */
  label?: string;
  isRequired?: boolean;
  /** Replaces the default required and invalid-format messages for this field. */
  errorMessage?: string;
}

export interface TextField extends BaseField {
  kind: "text";
  type: TextInputType;
  placeholder?: string;
  regexPattern?: RegExp;
}

export interface SelectField extends BaseField {
  kind: "select";
  placeholder?: string;
  options: FormOption[];
}

export interface MultiSelectField extends BaseField {
  kind: "multi-select";
  placeholder?: string;
  options: FormOption[];
}

export interface OptionField extends BaseField {
  kind: "option";
  title: string;
  options: FormOption[];
}

export interface ButtonField {
  kind: "button";
  id: string;
  caption: string;
  /** Caption shown while an asynchronous submit handler is running. */
  submittingCaption?: string;
  design?: FormStyle;
}

export type FormField =
  TextField | SelectField | MultiSelectField | OptionField | ButtonField;

export type InputFormField = Exclude<FormField, ButtonField>;
export type FormFieldGroup = FormField | FormField[];
export type FormValue = string | string[];
export type FormValues = Record<string, FormValue>;

/**
 * When fields are validated before submission.
 * - `change`: on every change (default).
 * - `blur`: when focus leaves the field.
 * - `submit`: only on submit.
 *
 * After a failed submit, fields are revalidated on every change so errors
 * clear as soon as they are fixed.
 */
export type ValidateOn = "change" | "blur" | "submit";

export interface FormMessages {
  /** Shown when a required field is empty. */
  required: string;
  /** Shown when a text field does not match its `regexPattern`. */
  invalid: string;
  /** Shown below the form when submission is blocked by errors. */
  general: string;
  /** Default placeholder for select fields. */
  selectPlaceholder: string;
  /** Default placeholder for multi-select fields. */
  multiSelectPlaceholder: string;
}

export interface FormSetup {
  title: string;
  subtitle?: string;
  /** @deprecated Use `messages.general` instead. */
  generalErrorMessage?: string;
  messages?: Partial<FormMessages>;
  validateOn?: ValidateOn;
  colors?: FormColorOverrides;
  fields: FormFieldGroup[];
}

/**
 * Called with the valid form values. Return a promise to keep the submit
 * button disabled until it settles.
 */
export type FormSubmitHandler = (data: FormValues) => void | Promise<unknown>;

interface BaseFormProps {
  setup: FormSetup;
  initialValues?: FormValues;
}

export type FormProps = BaseFormProps &
  (
    | { onSubmit: FormSubmitHandler; submittedData?: never }
    | {
        /** @deprecated Use `onSubmit` instead. */
        submittedData: FormSubmitHandler;
        onSubmit?: never;
      }
  );
