import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  watch,
} from "vue";
import type { PropType, StyleValue, VNode } from "vue";
import {
  cloneValues,
  dataFlag,
  errorId,
  getFieldError,
  getInputFields,
  isPromiseLike,
  labelId,
  moveOptionFocus,
  optionsId,
  partProps,
  resolveMessages,
  shouldValidateOnChange,
  toCssVariables,
  toggleValue,
  validateAll,
  withFieldError,
} from "../core";
import type { FieldErrors } from "../core";
import type {
  ButtonField,
  FormAppearanceProps,
  FormClassNames,
  FormField,
  FormPart,
  FormSetup,
  FormStyles,
  FormSubmitHandler,
  FormValue,
  FormValues,
  InputFormField,
  MultiSelectField,
  OptionField,
  SelectField,
  TextField,
} from "../types";

interface FieldHandlers {
  change: (name: string, value: FormValue) => void;
  blur: (name: string) => void;
}

/** Returns the `class` and `style` of one or more form parts. */
const part = (
  appearance: FormAppearanceProps,
  parts: FormPart | FormPart[],
  modifiers?: Array<string | false | undefined>,
) => {
  const { className, style } = partProps(appearance, parts, modifiers);
  // Leave `style` out when empty: Vue's server renderer would print `style=""`.
  return style
    ? { class: className, style: style as StyleValue }
    : { class: className };
};

const targetValue = (event: Event) =>
  (event.target as HTMLInputElement | HTMLSelectElement).value;

const fieldShell = (
  appearance: FormAppearanceProps,
  field: InputFormField,
  label: string | undefined,
  error: string | undefined,
  control: VNode,
) =>
  h(
    "div",
    {
      ...part(appearance, "field"),
      "data-invalid": dataFlag(Boolean(error)),
      "data-kind": field.kind,
      "data-required": dataFlag(field.isRequired),
    },
    [
      label
        ? h(
            "label",
            {
              ...part(appearance, "label"),
              for: field.id,
              id: labelId(field.id),
            },
            label,
          )
        : null,
      control,
      error
        ? h("p", { ...part(appearance, "error"), id: errorId(field.id) }, error)
        : null,
    ],
  );

const errorAttributes = (fieldId: string, error: string | undefined) => ({
  "aria-describedby": error ? errorId(fieldId) : undefined,
  "aria-invalid": error ? "true" : "false",
});

const invalidFlag = (error: string | undefined) => ({
  "data-invalid": dataFlag(Boolean(error)),
});

const renderInput = (
  appearance: FormAppearanceProps,
  field: TextField,
  value: string,
  error: string | undefined,
  handlers: FieldHandlers,
) =>
  fieldShell(
    appearance,
    field,
    field.label,
    error,
    h("input", {
      ...errorAttributes(field.id, error),
      "aria-label": field.label ? undefined : field.placeholder,
      "aria-required": field.isRequired ? "true" : undefined,
      ...part(appearance, "input"),
      ...invalidFlag(error),
      id: field.id,
      name: field.name,
      placeholder: field.placeholder,
      type: field.type,
      value,
      onInput: (event: Event) =>
        handlers.change(field.name, targetValue(event)),
      onBlur: () => handlers.blur(field.name),
    }),
  );

const renderSelect = (
  appearance: FormAppearanceProps,
  field: SelectField,
  value: string,
  error: string | undefined,
  defaultPlaceholder: string,
  handlers: FieldHandlers,
) => {
  const placeholder = field.placeholder ?? defaultPlaceholder;
  return fieldShell(
    appearance,
    field,
    field.label,
    error,
    h(
      "select",
      {
        ...errorAttributes(field.id, error),
        "aria-label": field.label ? undefined : placeholder,
        "aria-required": field.isRequired ? "true" : undefined,
        ...part(appearance, "select"),
        ...invalidFlag(error),
        id: field.id,
        name: field.name,
        value,
        onChange: (event: Event) =>
          handlers.change(field.name, targetValue(event)),
        onBlur: () => handlers.blur(field.name),
      },
      [
        h("option", { value: "" }, placeholder),
        ...field.options.map((option) =>
          h("option", { key: option.value, value: option.value }, option.text),
        ),
      ],
    ),
  );
};

const renderOption = (
  appearance: FormAppearanceProps,
  field: OptionField,
  value: string,
  error: string | undefined,
  handlers: FieldHandlers,
) =>
  fieldShell(
    appearance,
    field,
    undefined,
    error,
    h(
      "fieldset",
      {
        "aria-describedby": error ? errorId(field.id) : undefined,
        ...part(appearance, "options"),
        ...invalidFlag(error),
        id: field.id,
        onFocusout: (event: FocusEvent) => {
          const fieldset = event.currentTarget as HTMLElement;
          if (!fieldset.contains(event.relatedTarget as Node | null)) {
            handlers.blur(field.name);
          }
        },
      },
      [
        h("legend", part(appearance, "optionsTitle"), field.title),
        ...field.options.map((option) =>
          h(
            "label",
            {
              ...part(appearance, "option"),
              "data-checked": dataFlag(value === option.value),
              key: option.value,
            },
            [
              h("input", {
                "aria-invalid": error ? "true" : "false",
                checked: value === option.value,
                name: field.name,
                required: field.isRequired,
                type: "radio",
                value: option.value,
                onChange: (event: Event) =>
                  handlers.change(field.name, targetValue(event)),
              }),
              option.text,
            ],
          ),
        ),
      ],
    ),
  );

const renderButton = (
  appearance: FormAppearanceProps,
  field: ButtonField,
  submitting: boolean,
) => {
  const { className, style } = partProps(appearance, "button");
  return h(
    "button",
    {
      "aria-busy": submitting ? "true" : "false",
      class: className,
      "data-submitting": dataFlag(submitting),
      disabled: submitting,
      id: field.id,
      // The button's own `design` overrides the form-wide `styles.button`.
      ...(field.design || style
        ? { style: { ...style, ...field.design } as StyleValue }
        : {}),
      type: "submit",
    },
    submitting ? (field.submittingCaption ?? field.caption) : field.caption,
  );
};

const MultiSelect = defineComponent({
  name: "FormMyFormMultiSelect",
  props: {
    field: { type: Object as PropType<MultiSelectField>, required: true },
    value: { type: Array as PropType<string[]>, required: true },
    error: { type: String, default: undefined },
    defaultPlaceholder: { type: String, required: true },
    handlers: { type: Object as PropType<FieldHandlers>, required: true },
    appearance: {
      type: Object as PropType<FormAppearanceProps>,
      required: true,
    },
  },
  setup(props) {
    const open = ref(false);
    const container = ref<HTMLDivElement>();
    const trigger = ref<HTMLButtonElement>();
    const options = ref<HTMLDivElement>();

    const handleDocumentMouseDown = (event: MouseEvent) => {
      if (
        container.value &&
        event.target instanceof Node &&
        !container.value.contains(event.target)
      ) {
        open.value = false;
      }
    };
    onMounted(() =>
      document.addEventListener("mousedown", handleDocumentMouseDown),
    );
    onBeforeUnmount(() =>
      document.removeEventListener("mousedown", handleDocumentMouseDown),
    );

    const openAndFocusFirstOption = async () => {
      open.value = true;
      await nextTick();
      options.value?.querySelector("input")?.focus();
    };

    const handleTriggerKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        void openAndFocusFirstOption();
      }
    };

    const handleOptionsKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      moveOptionFocus(
        event.currentTarget as HTMLElement,
        event.target,
        event.key,
      );
    };

    const handleContainerKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && open.value) {
        event.preventDefault();
        open.value = false;
        trigger.value?.focus();
      }
    };

    const handleContainerFocusOut = (event: FocusEvent) => {
      const related = event.relatedTarget as Node | null;
      // A null relatedTarget usually means a click on something that does not
      // take focus (for example a checkbox in Safari); click-outside handles it.
      if (!related || container.value?.contains(related)) return;
      open.value = false;
      props.handlers.blur(props.field.name);
    };

    return () => {
      const { field, value, error } = props;
      const placeholder = field.placeholder ?? props.defaultPlaceholder;
      const listId = optionsId(field.id);
      const { appearance } = props;

      return fieldShell(
        appearance,
        field,
        field.label,
        error,
        h(
          "div",
          {
            ...part(appearance, "multiSelect", [
              error && "fmf-multi-select--invalid",
            ]),
            ...invalidFlag(error),
            "data-open": dataFlag(open.value),
            ref: container,
            onKeydown: handleContainerKeyDown,
            onFocusout: handleContainerFocusOut,
          },
          [
            h(
              "button",
              {
                ...errorAttributes(field.id, error),
                "aria-controls": open.value ? listId : undefined,
                "aria-expanded": open.value ? "true" : "false",
                "aria-labelledby": field.label
                  ? `${labelId(field.id)} ${field.id}`
                  : undefined,
                "aria-required": field.isRequired ? "true" : undefined,
                ...part(appearance, "multiSelectTrigger"),
                id: field.id,
                ref: trigger,
                type: "button",
                onClick: () => {
                  open.value = !open.value;
                },
                onKeydown: handleTriggerKeyDown,
              },
              [
                h(
                  "span",
                  value.length > 0
                    ? `${placeholder} (${value.length})`
                    : placeholder,
                ),
                h(
                  "span",
                  {
                    "aria-hidden": "true",
                    ...part(appearance, "arrow", [
                      open.value && "fmf-arrow--open",
                    ]),
                  },
                  "▾",
                ),
              ],
            ),
            open.value
              ? h(
                  "div",
                  {
                    "aria-label": field.label ?? placeholder,
                    ...part(appearance, "multiSelectOptions"),
                    id: listId,
                    ref: options,
                    role: "group",
                    onKeydown: handleOptionsKeyDown,
                  },
                  field.options.map((option) =>
                    h(
                      "label",
                      {
                        ...part(appearance, "multiSelectOption"),
                        "data-checked": dataFlag(value.includes(option.value)),
                        key: option.value,
                      },
                      [
                        h("input", {
                          checked: value.includes(option.value),
                          name: field.name,
                          type: "checkbox",
                          value: option.value,
                          onChange: (event: Event) =>
                            props.handlers.change(
                              field.name,
                              toggleValue(value, targetValue(event)),
                            ),
                        }),
                        option.text,
                      ],
                    ),
                  ),
                )
              : null,
          ],
        ),
      );
    };
  },
});

/**
 * Vue version of the form. Takes the same `setup` and `initialValues` as the
 * React component; listen with `@submit` to receive the valid values.
 */
export default defineComponent({
  name: "FormMyForm",
  props: {
    setup: { type: Object as PropType<FormSetup>, required: true },
    initialValues: { type: Object as PropType<FormValues>, default: undefined },
    /** Extra class names per form part, added after the `fmf-*` classes. */
    classNames: {
      type: Object as PropType<FormClassNames>,
      default: undefined,
    },
    /** Extra inline styles per form part. */
    styles: { type: Object as PropType<FormStyles>, default: undefined },
    /**
     * Called with the valid form values (bind it with `@submit`). Return a
     * promise to keep the submit button disabled until it settles.
     */
    onSubmit: {
      type: Function as PropType<FormSubmitHandler>,
      default: undefined,
    },
  },
  setup(props) {
    const formData = ref<FormValues>(cloneValues(props.initialValues));
    const fieldErrors = ref<FieldErrors>({});
    const generalError = ref("");
    const submitAttempted = ref(false);
    const submitting = ref(false);
    const titleId = useId();

    const fields = computed(() => getInputFields(props.setup.fields));
    const messages = computed(() => resolveMessages(props.setup));
    const validateOn = computed(() => props.setup.validateOn ?? "change");
    const appearance = computed<FormAppearanceProps>(() => ({
      classNames: props.classNames,
      styles: props.styles,
    }));

    // Compare by content so a new object with the same values does not reset
    // what the user typed.
    watch(
      () => JSON.stringify(props.initialValues ?? {}),
      (key) => {
        formData.value = cloneValues(JSON.parse(key) as FormValues);
        fieldErrors.value = {};
        generalError.value = "";
        submitAttempted.value = false;
      },
    );

    const validateField = (name: string, value: FormValue | undefined) => {
      const field = fields.value.find((candidate) => candidate.name === name);
      if (!field) return;
      fieldErrors.value = withFieldError(
        fieldErrors.value,
        name,
        getFieldError(field, value, messages.value),
      );
    };

    const handlers: FieldHandlers = {
      change: (name, value) => {
        formData.value = { ...formData.value, [name]: value };
        if (
          shouldValidateOnChange(
            validateOn.value,
            submitAttempted.value,
            name in fieldErrors.value,
          )
        ) {
          validateField(name, value);
        }
      },
      blur: (name) => {
        if (validateOn.value === "blur") {
          validateField(name, formData.value[name]);
        }
      },
    };

    const handleSubmit = (event: Event) => {
      event.preventDefault();
      if (submitting.value) return;

      const nextErrors = validateAll(
        fields.value,
        formData.value,
        messages.value,
      );
      submitAttempted.value = true;
      fieldErrors.value = nextErrors;
      if (Object.keys(nextErrors).length > 0) {
        generalError.value = messages.value.general;
        return;
      }

      generalError.value = "";
      const result = props.onSubmit?.(cloneValues(formData.value));
      if (isPromiseLike(result)) {
        submitting.value = true;
        const done = () => {
          submitting.value = false;
        };
        result.then(done, (error: unknown) => {
          done();
          throw error;
        });
      }
    };

    const renderField = (field: FormField): VNode => {
      if (field.kind === "button") {
        return renderButton(appearance.value, field, submitting.value);
      }

      const value = formData.value[field.name];
      const error = fieldErrors.value[field.name];
      const stringValue = typeof value === "string" ? value : "";

      switch (field.kind) {
        case "text":
          return renderInput(
            appearance.value,
            field,
            stringValue,
            error,
            handlers,
          );
        case "select":
          return renderSelect(
            appearance.value,
            field,
            stringValue,
            error,
            messages.value.selectPlaceholder,
            handlers,
          );
        case "multi-select":
          return h(MultiSelect, {
            appearance: appearance.value,
            defaultPlaceholder: messages.value.multiSelectPlaceholder,
            error,
            field,
            handlers,
            key: field.id,
            value: Array.isArray(value) ? value : [],
          });
        case "option":
          return renderOption(
            appearance.value,
            field,
            stringValue,
            error,
            handlers,
          );
      }
    };

    return () => {
      const ui = appearance.value;
      const formPart = partProps(ui, "form");
      const rootStyle = { ...toCssVariables(props.setup), ...formPart.style };

      return h(
        "div",
        {
          class: formPart.className,
          "data-submitting": dataFlag(submitting.value),
          ...(Object.keys(rootStyle).length > 0
            ? { style: rootStyle as StyleValue }
            : {}),
        },
        [
          h("div", part(ui, "header"), [
            h("h2", { ...part(ui, "title"), id: titleId }, props.setup.title),
            props.setup.subtitle
              ? h("p", part(ui, "subtitle"), props.setup.subtitle)
              : null,
          ]),
          h(
            "form",
            {
              "aria-busy": submitting.value ? "true" : "false",
              "aria-labelledby": titleId,
              ...part(ui, "body"),
              noValidate: true,
              onSubmit: handleSubmit,
            },
            props.setup.fields.map((group, index) =>
              Array.isArray(group)
                ? h(
                    "div",
                    { ...part(ui, "fieldGroup"), key: `group-${index}` },
                    group.map(renderField),
                  )
                : renderField(group),
            ),
          ),
          generalError.value
            ? h(
                "p",
                { ...part(ui, ["error", "formError"]), role: "alert" },
                generalError.value,
              )
            : null,
        ],
      );
    };
  },
});
