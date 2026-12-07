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
  errorId,
  getFieldError,
  getInputFields,
  isPromiseLike,
  labelId,
  moveOptionFocus,
  optionsId,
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
  FormField,
  FormSetup,
  FormSubmitHandler,
  FormValue,
  FormValues,
  MultiSelectField,
  OptionField,
  SelectField,
  TextField,
} from "../types";

interface FieldHandlers {
  change: (name: string, value: FormValue) => void;
  blur: (name: string) => void;
}

const targetValue = (event: Event) =>
  (event.target as HTMLInputElement | HTMLSelectElement).value;

const fieldShell = (
  fieldId: string,
  label: string | undefined,
  error: string | undefined,
  control: VNode,
) =>
  h("div", { class: "fmf-field" }, [
    label
      ? h(
          "label",
          { class: "fmf-label", for: fieldId, id: labelId(fieldId) },
          label,
        )
      : null,
    control,
    error ? h("p", { class: "fmf-error", id: errorId(fieldId) }, error) : null,
  ]);

const errorAttributes = (fieldId: string, error: string | undefined) => ({
  "aria-describedby": error ? errorId(fieldId) : undefined,
  "aria-invalid": error ? "true" : "false",
});

const renderInput = (
  field: TextField,
  value: string,
  error: string | undefined,
  handlers: FieldHandlers,
) =>
  fieldShell(
    field.id,
    field.label,
    error,
    h("input", {
      ...errorAttributes(field.id, error),
      "aria-label": field.label ? undefined : field.placeholder,
      "aria-required": field.isRequired ? "true" : undefined,
      class: "fmf-input",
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
  field: SelectField,
  value: string,
  error: string | undefined,
  defaultPlaceholder: string,
  handlers: FieldHandlers,
) => {
  const placeholder = field.placeholder ?? defaultPlaceholder;
  return fieldShell(
    field.id,
    field.label,
    error,
    h(
      "select",
      {
        ...errorAttributes(field.id, error),
        "aria-label": field.label ? undefined : placeholder,
        "aria-required": field.isRequired ? "true" : undefined,
        class: "fmf-select",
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
  field: OptionField,
  value: string,
  error: string | undefined,
  handlers: FieldHandlers,
) =>
  fieldShell(
    field.id,
    undefined,
    error,
    h(
      "fieldset",
      {
        "aria-describedby": error ? errorId(field.id) : undefined,
        class: "fmf-options",
        id: field.id,
        onFocusout: (event: FocusEvent) => {
          const fieldset = event.currentTarget as HTMLElement;
          if (!fieldset.contains(event.relatedTarget as Node | null)) {
            handlers.blur(field.name);
          }
        },
      },
      [
        h("legend", { class: "fmf-options-title" }, field.title),
        ...field.options.map((option) =>
          h("label", { class: "fmf-option", key: option.value }, [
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
          ]),
        ),
      ],
    ),
  );

const renderButton = (field: ButtonField, submitting: boolean) =>
  h(
    "button",
    {
      "aria-busy": submitting ? "true" : "false",
      class: "fmf-button",
      disabled: submitting,
      id: field.id,
      style: field.design as StyleValue,
      type: "submit",
    },
    submitting ? (field.submittingCaption ?? field.caption) : field.caption,
  );

const MultiSelect = defineComponent({
  name: "FormMyFormMultiSelect",
  props: {
    field: { type: Object as PropType<MultiSelectField>, required: true },
    value: { type: Array as PropType<string[]>, required: true },
    error: { type: String, default: undefined },
    defaultPlaceholder: { type: String, required: true },
    handlers: { type: Object as PropType<FieldHandlers>, required: true },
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

      return fieldShell(
        field.id,
        field.label,
        error,
        h(
          "div",
          {
            class: [
              "fmf-multi-select",
              { "fmf-multi-select--invalid": Boolean(error) },
            ],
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
                class: "fmf-multi-select-trigger",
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
                    class: ["fmf-arrow", { "fmf-arrow--open": open.value }],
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
                    class: "fmf-multi-select-options",
                    id: listId,
                    ref: options,
                    role: "group",
                    onKeydown: handleOptionsKeyDown,
                  },
                  field.options.map((option) =>
                    h(
                      "label",
                      { class: "fmf-multi-select-option", key: option.value },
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
        return renderButton(field, submitting.value);
      }

      const value = formData.value[field.name];
      const error = fieldErrors.value[field.name];
      const stringValue = typeof value === "string" ? value : "";

      switch (field.kind) {
        case "text":
          return renderInput(field, stringValue, error, handlers);
        case "select":
          return renderSelect(
            field,
            stringValue,
            error,
            messages.value.selectPlaceholder,
            handlers,
          );
        case "multi-select":
          return h(MultiSelect, {
            defaultPlaceholder: messages.value.multiSelectPlaceholder,
            error,
            field,
            handlers,
            key: field.id,
            value: Array.isArray(value) ? value : [],
          });
        case "option":
          return renderOption(field, stringValue, error, handlers);
      }
    };

    return () =>
      h("div", { class: "fmf-form", style: toCssVariables(props.setup) }, [
        h("div", { class: "fmf-header" }, [
          h("h2", { class: "fmf-title", id: titleId }, props.setup.title),
          props.setup.subtitle
            ? h("p", { class: "fmf-subtitle" }, props.setup.subtitle)
            : null,
        ]),
        h(
          "form",
          {
            "aria-busy": submitting.value ? "true" : "false",
            "aria-labelledby": titleId,
            class: "fmf-body",
            noValidate: true,
            onSubmit: handleSubmit,
          },
          props.setup.fields.map((group, index) =>
            Array.isArray(group)
              ? h(
                  "div",
                  { class: "fmf-field-group", key: `group-${index}` },
                  group.map(renderField),
                )
              : renderField(group),
          ),
        ),
        generalError.value
          ? h(
              "p",
              { class: "fmf-error fmf-form-error", role: "alert" },
              generalError.value,
            )
          : null,
      ]);
  },
});
