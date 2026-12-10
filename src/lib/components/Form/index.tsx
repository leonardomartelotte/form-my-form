import { useEffect, useId, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import Button from "./Button";
import Input from "./Input";
import MultiSelect from "./MultiSelect";
import Option from "./Option";
import Select from "./Select";
import { AppearanceContext } from "./appearance";
import {
  cloneValues,
  dataFlag,
  getFieldError,
  getInputFields,
  isPromiseLike,
  partProps,
  resolveMessages,
  shouldValidateOnChange,
  toCssVariables,
  validateAll,
  withFieldError,
} from "../../core";
import type { FieldErrors } from "../../core";
import type {
  FormAppearanceProps,
  FormField,
  FormPart,
  FormProps,
  FormValue,
  FormValues,
} from "../../types";

export default function Form(props: FormProps) {
  const { setup, initialValues, classNames, styles } = props;
  const submitHandler = props.onSubmit ?? props.submittedData;
  const validateOn = setup.validateOn ?? "change";

  const [formData, setFormData] = useState<FormValues>(initialValues ?? {});
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState("");
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const titleId = useId();

  const fields = useMemo(() => getInputFields(setup.fields), [setup.fields]);
  const messages = resolveMessages(setup);
  const appearance = useMemo<FormAppearanceProps>(
    () => ({ classNames, styles }),
    [classNames, styles],
  );
  const part = (parts: FormPart | FormPart[]) => {
    const { className, style } = partProps(appearance, parts);
    return { className, style: style as CSSProperties | undefined };
  };
  const formPart = partProps(appearance, "form");
  const rootStyle = { ...toCssVariables(setup), ...formPart.style };

  // Compare by content so an inline `initialValues` object does not reset the
  // form on every parent render.
  const initialValuesKey = JSON.stringify(initialValues ?? {});
  useEffect(() => {
    setFormData(cloneValues(JSON.parse(initialValuesKey) as FormValues));
    setFieldErrors({});
    setGeneralError("");
    setSubmitAttempted(false);
  }, [initialValuesKey]);

  const validateField = (name: string, value: FormValue | undefined) => {
    const field = fields.find((candidate) => candidate.name === name);
    if (!field) return;
    const error = getFieldError(field, value, messages);
    setFieldErrors((currentErrors) =>
      withFieldError(currentErrors, name, error),
    );
  };

  const handleChange = (name: string, value: FormValue) => {
    setFormData((currentData) => ({ ...currentData, [name]: value }));
    if (
      shouldValidateOnChange(validateOn, submitAttempted, name in fieldErrors)
    ) {
      validateField(name, value);
    }
  };

  const handleBlur = (name: string) => {
    if (validateOn === "blur") validateField(name, formData[name]);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = validateAll(fields, formData, messages);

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
    <AppearanceContext.Provider value={appearance}>
      <div
        className={formPart.className}
        data-submitting={dataFlag(submitting)}
        style={
          Object.keys(rootStyle).length > 0
            ? (rootStyle as CSSProperties)
            : undefined
        }
      >
        <div {...part("header")}>
          <h2 {...part("title")} id={titleId}>
            {setup.title}
          </h2>
          {setup.subtitle && <p {...part("subtitle")}>{setup.subtitle}</p>}
        </div>
        <form
          aria-busy={submitting}
          aria-labelledby={titleId}
          {...part("body")}
          noValidate
          onSubmit={handleSubmit}
        >
          {setup.fields.map((group, index) =>
            Array.isArray(group) ? (
              <div {...part("fieldGroup")} key={`group-${index}`}>
                {group.map(renderField)}
              </div>
            ) : (
              renderField(group)
            ),
          )}
        </form>
        {generalError && (
          <p {...part(["error", "formError"])} role="alert">
            {generalError}
          </p>
        )}
      </div>
    </AppearanceContext.Provider>
  );
}
