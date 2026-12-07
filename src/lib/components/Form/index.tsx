import { useEffect, useId, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import Button from "./Button";
import Input from "./Input";
import MultiSelect from "./MultiSelect";
import Option from "./Option";
import Select from "./Select";
import type {
  FormColors,
  FormField,
  FormMessages,
  FormProps,
  FormSetup,
  FormValue,
  FormValues,
  InputFormField,
} from "../../types";

const defaultColors: FormColors = {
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

const defaultMessages: FormMessages = {
  required: "This field is required.",
  invalid: "Enter a valid value.",
  general: "Please check the required fields.",
  selectPlaceholder: "Select an option",
  multiSelectPlaceholder: "Select options",
};

const getInputFields = (fields: FormSetup["fields"]) =>
  fields
    .flatMap((group) => (Array.isArray(group) ? group : [group]))
    .filter((field): field is InputFormField => field.kind !== "button");

const getFieldError = (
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

const isPromiseLike = (value: unknown): value is PromiseLike<unknown> =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as PromiseLike<unknown>).then === "function";

const toCssVariables = (colors: FormColors) =>
  Object.fromEntries(
    Object.entries(colors).map(([name, value]) => [
      `--form-${name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`,
      value,
    ]),
  ) as CSSProperties;

export default function Form(props: FormProps) {
  const { setup, initialValues } = props;
  const submitHandler = props.onSubmit ?? props.submittedData;
  const validateOn = setup.validateOn ?? "change";

  const [formData, setFormData] = useState<FormValues>(initialValues ?? {});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState("");
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const titleId = useId();

  const fields = useMemo(() => getInputFields(setup.fields), [setup.fields]);
  const messages: FormMessages = {
    ...defaultMessages,
    ...(setup.generalErrorMessage && { general: setup.generalErrorMessage }),
    ...setup.messages,
  };
  const colorStyles = toCssVariables({ ...defaultColors, ...setup.colors });

  // Compare by content so an inline `initialValues` object does not reset the
  // form on every parent render.
  const initialValuesKey = JSON.stringify(initialValues ?? {});
  useEffect(() => {
    setFormData(JSON.parse(initialValuesKey) as FormValues);
    setFieldErrors({});
    setGeneralError("");
    setSubmitAttempted(false);
  }, [initialValuesKey]);

  const validateField = (name: string, value: FormValue | undefined) => {
    const field = fields.find((candidate) => candidate.name === name);
    if (!field) return;
    const error = getFieldError(field, value, messages);
    setFieldErrors((currentErrors) => {
      if (currentErrors[name] === error) return currentErrors;
      const nextErrors = { ...currentErrors };
      if (error) nextErrors[name] = error;
      else delete nextErrors[name];
      return nextErrors;
    });
  };

  const handleChange = (name: string, value: FormValue) => {
    setFormData((currentData) => ({ ...currentData, [name]: value }));
    if (validateOn === "change" || submitAttempted || fieldErrors[name]) {
      validateField(name, value);
    }
  };

  const handleBlur = (name: string) => {
    if (validateOn === "blur") validateField(name, formData[name]);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: Record<string, string> = {};
    fields.forEach((field) => {
      const error = getFieldError(field, formData[field.name], messages);
      if (error) nextErrors[field.name] = error;
    });

    setSubmitAttempted(true);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setGeneralError(messages.general);
      return;
    }

    setGeneralError("");
    const result = submitHandler?.(formData);
    if (isPromiseLike(result)) {
      setSubmitting(true);
      const done = () => setSubmitting(false);
      result.then(done, (error: unknown) => {
        done();
        throw error;
      });
    }
  };

  const renderField = (field: FormField) => {
    if (field.kind === "button") {
      return <Button field={field} key={field.id} submitting={submitting} />;
    }

    const value = formData[field.name];
    const shared = {
      error: fieldErrors[field.name],
      onBlur: handleBlur,
      onChange: handleChange,
    };
    const stringValue = typeof value === "string" ? value : "";

    switch (field.kind) {
      case "text":
        return (
          <Input {...shared} key={field.id} field={field} value={stringValue} />
        );
      case "select":
        return (
          <Select
            {...shared}
            key={field.id}
            defaultPlaceholder={messages.selectPlaceholder}
            field={field}
            value={stringValue}
          />
        );
      case "multi-select":
        return (
          <MultiSelect
            {...shared}
            key={field.id}
            defaultPlaceholder={messages.multiSelectPlaceholder}
            field={field}
            value={Array.isArray(value) ? value : []}
          />
        );
      case "option":
        return (
          <Option
            {...shared}
            key={field.id}
            field={field}
            value={stringValue}
          />
        );
    }
  };

  return (
    <div className="fmf-form" style={colorStyles}>
      <div className="fmf-header">
        <h2 className="fmf-title" id={titleId}>
          {setup.title}
        </h2>
        {setup.subtitle && <p className="fmf-subtitle">{setup.subtitle}</p>}
      </div>
      <form
        aria-busy={submitting}
        aria-labelledby={titleId}
        className="fmf-body"
        noValidate
        onSubmit={handleSubmit}
      >
        {setup.fields.map((group, index) =>
          Array.isArray(group) ? (
            <div className="fmf-field-group" key={`group-${index}`}>
              {group.map(renderField)}
            </div>
          ) : (
            renderField(group)
          ),
        )}
      </form>
      {generalError && (
        <p className="fmf-error fmf-form-error" role="alert">
          {generalError}
        </p>
      )}
    </div>
  );
}
