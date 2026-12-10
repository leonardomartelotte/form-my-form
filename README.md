# form-my-form

[![npm version](https://img.shields.io/npm/v/form-my-form)](https://www.npmjs.com/package/form-my-form)

`form-my-form` is a customizable form component for React 19 and Vue 3 (including Nuxt), written in TypeScript. Both versions share the same configuration, validation, and styles. It supports text inputs, selects, multi-selects, radio groups, grouped fields, labels, configurable validation timing, translatable messages, and async submission.

The library has no runtime dependencies and works with any styling approach: plain CSS, Sass, Tailwind, Bootstrap, CSS Modules, CSS-in-JS, or a component library's theme. Adjust the built-in look with color and size tokens, add your own classes and styles to every part of the form, style its state through `data-*` attributes, or skip the stylesheet and style it from scratch. See [Customizing the appearance](#customizing-the-appearance).

## Requirements

- React 19, or Vue 3.5 or newer
- Node.js 22 or newer. To work on the library itself, use Node.js 22.22+, 24.15+, or 26+ (see `.nvmrc`); `npm install` stops with an error on other versions.

## Installation

```bash
npm install form-my-form
```

React and Vue are optional peer dependencies: install the one your app uses. Import the component and its stylesheet:

```tsx
// React
import { Form } from "form-my-form";
import "form-my-form/style.css";
```

```ts
// Vue and Nuxt
import { Form } from "form-my-form/vue";
import "form-my-form/style.css";
```

## Usage

```tsx
import { Form } from "form-my-form";
import type { FormSetup, FormValues } from "form-my-form";
import "form-my-form/style.css";

const setup: FormSetup = {
  title: "Register",
  subtitle: "Create an account",
  validateOn: "blur",
  messages: { general: "Please review the form." },
  colors: {
    formBackground: "#ffffff",
    formBorder: "#d8e1e8",
    text: "#172b3a",
    mutedText: "#526777",
    fieldBackground: "#ffffff",
    fieldText: "#172b3a",
    fieldBorder: "#b8c8d4",
    primary: "#087ea4",
    primaryText: "#ffffff",
    error: "#c62828",
    dropdownBackground: "#ffffff",
  },
  fields: [
    {
      kind: "text",
      type: "text",
      id: "name",
      name: "name",
      label: "Name",
      placeholder: "Jane Doe",
      isRequired: true,
      regexPattern: /^.{3,}$/,
      errorMessage: "Enter at least three characters.",
    },
    [
      {
        kind: "text",
        type: "email",
        id: "email",
        name: "email",
        placeholder: "Email",
        isRequired: true,
        regexPattern: /^\S+@\S+\.\S+$/,
        errorMessage: "Enter a valid email address.",
      },
      {
        kind: "text",
        type: "password",
        id: "password",
        name: "password",
        placeholder: "Password",
        isRequired: true,
      },
    ],
    {
      kind: "select",
      id: "country",
      name: "country",
      placeholder: "Choose a country",
      isRequired: true,
      options: [
        { text: "Canada", value: "ca" },
        { text: "United Kingdom", value: "uk" },
      ],
    },
    {
      kind: "multi-select",
      id: "interests",
      name: "interests",
      placeholder: "Choose your interests",
      options: [
        { text: "Reading", value: "reading" },
        { text: "Running", value: "running" },
      ],
    },
    {
      kind: "option",
      id: "delivery",
      name: "delivery",
      title: "Delivery preference",
      isRequired: true,
      options: [
        { text: "Home delivery", value: "home" },
        { text: "Pickup", value: "pickup" },
      ],
    },
    {
      kind: "button",
      id: "submit",
      caption: "Register",
      submittingCaption: "Registering…",
    },
  ],
};

async function handleSubmit(data: FormValues) {
  await fetch("/api/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function RegistrationForm() {
  return <Form setup={setup} onSubmit={handleSubmit} />;
}
```

Put fields in an array to display them side by side. `FormSetup`, `FormField`, `FormMessages`, `FormValues`, and the other public types are exported for typed configuration and submit handlers.

## Vue and Nuxt

The Vue component takes the same `setup`, `initialValues`, `classNames`, and `styles`. Bind the submit handler with `@submit`; as in React, returning a promise keeps the button disabled until it settles.

```vue
<script setup lang="ts">
import { Form } from "form-my-form/vue";
import type { FormSetup, FormValues } from "form-my-form/vue";
import "form-my-form/style.css";

const setup: FormSetup = {
  title: "Register",
  fields: [
    {
      kind: "text",
      type: "email",
      id: "email",
      name: "email",
      label: "Email",
      isRequired: true,
    },
    { kind: "button", id: "submit", caption: "Register" },
  ],
};

async function handleSubmit(data: FormValues) {
  await $fetch("/api/register", { method: "POST", body: data });
}
</script>

<template>
  <Form :setup="setup" @submit="handleSubmit" />
</template>
```

In Nuxt you can also load the stylesheet globally in `nuxt.config.ts` with `css: ["form-my-form/style.css"]`. The component renders on the server; field ids come from your `setup`, so the markup matches on hydration.

## Submitting

`onSubmit` (`@submit` in Vue) receives the values keyed by each field's `name` once every field is valid. Multi-select values are arrays of strings; empty fields are left out.

If `onSubmit` returns a promise, the submit button is disabled (and shows `submittingCaption`, when set) until the promise settles, and further submits are ignored. Handle request errors inside your handler: a rejected promise re-enables the button and is re-thrown.

`submittedData` is still accepted as a deprecated alias of `onSubmit` and will be removed in the next major version.

## Labels and accessibility

Set `label` on a text, select, or multi-select field to render a visible label linked to the field. Without a label, the placeholder is used as the accessible name. Radio groups use `title` as their legend.

Every field shows its own error message below it and is marked with `aria-invalid` and `aria-describedby`. The multi-select opens with the arrow keys, moves between options with the arrow keys, and closes with Escape.

## Validation

All fields support `isRequired`; text fields also support `regexPattern`. A field's `errorMessage` replaces both default messages for that field.

`validateOn` controls when fields are validated before the first submit:

| Value              | Validates                       |
| ------------------ | ------------------------------- |
| `change` (default) | On every change                 |
| `blur`             | When focus leaves the field     |
| `submit`           | Only when the form is submitted |

After a failed submit, fields are revalidated on every change so errors clear as soon as they are fixed.

## Messages

Override any built-in text through `messages`, for example to translate the form:

```tsx
const setup: FormSetup = {
  title: "Cadastro",
  messages: {
    required: "Campo obrigatório.",
    invalid: "Valor inválido.",
    general: "Revise os campos destacados.",
    selectPlaceholder: "Selecione uma opção",
    multiSelectPlaceholder: "Selecione as opções",
  },
  fields: [],
};
```

`generalErrorMessage` is still accepted as a deprecated alias of `messages.general`.

## Customizing the appearance

The form can be customized at several levels. Use only the ones you need:

| Level                                              | What you do                                                                   | Fits                                        |
| -------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------- |
| [Tokens](#color-and-size-tokens)                   | Change colors and sizes through `setup` or CSS variables                      | Quick theming, dark mode, design tokens     |
| [Classes and styles](#classes-and-styles-per-part) | Add your classes and inline styles to any part with `classNames` and `styles` | Tailwind, Bootstrap, CSS Modules, CSS-in-JS |
| [State attributes](#state-attributes)              | Style invalid, required, open, checked, and submitting states                 | Any CSS approach                            |
| [Your own stylesheet](#styling-from-scratch)       | Skip `form-my-form/style.css` and style the `fmf-*` classes yourself          | Full control                                |

The stylesheet only styles elements inside the form. Every selector is a single `fmf-*` class, so your own single-class rules can override it (see [CSS order](#css-order-and-specificity)).

### Color and size tokens

Every color and size is a `--form-*` CSS custom property. Set them through `setup.colors` and `setup.sizes`:

```tsx
const setup: FormSetup = {
  title: "Register",
  colors: { primary: "#7c3aed", fieldBorder: "#d4d4d8" },
  sizes: { fieldRadius: "12px", fieldHeight: "48px", buttonRadius: "999px" },
  fields: [],
};
```

| Color (`colors`)     | CSS variable                 | Default   | Controls                                          |
| -------------------- | ---------------------------- | --------- | ------------------------------------------------- |
| `formBackground`     | `--form-form-background`     | `#eeeeee` | Form surface                                      |
| `formBorder`         | `--form-form-border`         | `#cccccc` | Form outline                                      |
| `text`               | `--form-text`                | `#222222` | Main form text                                    |
| `mutedText`          | `--form-muted-text`          | `#666666` | Subtitle                                          |
| `fieldBackground`    | `--form-field-background`    | `#ffffff` | Input and select surfaces                         |
| `fieldText`          | `--form-field-text`          | `#222222` | Input, select, and multi-select text              |
| `fieldBorder`        | `--form-field-border`        | `#cccccc` | Input, select, and option group outlines          |
| `primary`            | `--form-primary`             | `#087ea4` | Submit button, focus outline, and choice controls |
| `primaryText`        | `--form-primary-text`        | `#ffffff` | Submit button text                                |
| `error`              | `--form-error`               | `#d32f2f` | Validation messages and invalid borders           |
| `dropdownBackground` | `--form-dropdown-background` | `#ffffff` | Multi-select menu                                 |

| Size (`sizes`) | CSS variable           | Default | Controls                                                       |
| -------------- | ---------------------- | ------- | -------------------------------------------------------------- |
| `formRadius`   | `--form-form-radius`   | `8px`   | Corner radius of the form surface                              |
| `formPadding`  | `--form-form-padding`  | `24px`  | Inner spacing of the form (`18px` on screens up to 520px wide) |
| `gap`          | `--form-gap`           | `12px`  | Spacing between the header and fields                          |
| `fieldRadius`  | `--form-field-radius`  | `5px`   | Inputs, selects, multi-selects, their menu, and option groups  |
| `fieldHeight`  | `--form-field-height`  | `44px`  | Minimum height of inputs, selects, multi-selects, and buttons  |
| `buttonRadius` | `--form-button-radius` | `5px`   | Corner radius of the submit button                             |

Values are any valid CSS value, including other variables, so you can connect the form to an existing theme:

```ts
// Tailwind CSS v4 theme variables
colors: { primary: "var(--color-violet-600)" },
sizes: { fieldRadius: "var(--radius-lg)" },

// Bootstrap 5.3
colors: { primary: "var(--bs-primary)", error: "var(--bs-form-invalid-color)" },
sizes: { fieldRadius: "var(--bs-border-radius)" },

// MUI, Chakra, Mantine, or any theme object in JavaScript
colors: { primary: theme.palette.primary.main },
```

Only the values you pass are written as inline styles on the form; the defaults live in the stylesheet. That means the variables can also be set from CSS, on the form or on any ancestor, which is the simplest way to support dark mode:

```css
:root {
  --form-primary: #7c3aed;
  --form-field-radius: 12px;
}

@media (prefers-color-scheme: dark) {
  :root {
    --form-form-background: #18181b;
    --form-form-border: #3f3f46;
    --form-text: #fafafa;
    --form-field-background: #27272a;
    --form-field-text: #fafafa;
    --form-field-border: #52525b;
  }
}
```

Values passed in `setup` are inline, so they win over values set in CSS.

### Classes and styles per part

`classNames` and `styles` add your own classes and inline styles to each part of the form. Your classes are added after the built-in `fmf-*` class, which is always kept. Both props work the same way in React and Vue.

```tsx
<Form
  setup={setup}
  onSubmit={handleSubmit}
  classNames={{
    form: "shadow-lg",
    input: "rounded-xl focus:ring-2",
    button: "uppercase tracking-wide",
  }}
  styles={{ form: { maxWidth: "480px" } }}
/>
```

```vue
<Form
  :setup="setup"
  :class-names="{ input: 'form-control', button: 'btn btn-primary' }"
  :styles="{ form: { maxWidth: '480px' } }"
  @submit="handleSubmit"
/>
```

| Part                 | Element                                                  | Built-in class             |
| -------------------- | -------------------------------------------------------- | -------------------------- |
| `form`               | Outer container                                          | `fmf-form`                 |
| `header`             | Title and subtitle wrapper                               | `fmf-header`               |
| `title`              | Title (`h2`)                                             | `fmf-title`                |
| `subtitle`           | Subtitle (`p`)                                           | `fmf-subtitle`             |
| `body`               | The `form` element                                       | `fmf-body`                 |
| `fieldGroup`         | Fields displayed side by side                            | `fmf-field-group`          |
| `field`              | Wrapper of one field, its label, and its error           | `fmf-field`                |
| `label`              | Visible label                                            | `fmf-label`                |
| `input`              | Text input                                               | `fmf-input`                |
| `select`             | Select                                                   | `fmf-select`               |
| `multiSelect`        | Multi-select container                                   | `fmf-multi-select`         |
| `multiSelectTrigger` | Button that opens the multi-select                       | `fmf-multi-select-trigger` |
| `arrow`              | Multi-select arrow                                       | `fmf-arrow`                |
| `multiSelectOptions` | Multi-select menu                                        | `fmf-multi-select-options` |
| `multiSelectOption`  | One multi-select option (`label` with a checkbox)        | `fmf-multi-select-option`  |
| `options`            | Radio group (`fieldset`)                                 | `fmf-options`              |
| `optionsTitle`       | Radio group title (`legend`)                             | `fmf-options-title`        |
| `option`             | One radio option (`label` with a radio input)            | `fmf-option`               |
| `button`             | Submit button                                            | `fmf-button`               |
| `error`              | Every error message, below each field and below the form | `fmf-error`                |
| `formError`          | General error below the form                             | `fmf-form-error`           |

The general error below the form receives both the `error` and `formError` classes and styles, with `formError` applied last. A button's own `design` overrides `styles.button`.

Styles are written as camelCase CSS properties, as in React (`{ fontWeight: 600 }`).

### State attributes

The form exposes its state through `data-*` attributes. Boolean attributes are present (with an empty value) when the state is on and absent otherwise.

| Attribute         | Elements                                                                       | When                                                  |
| ----------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------- |
| `data-kind`       | `.fmf-field`                                                                   | Always: `text`, `select`, `multi-select`, or `option` |
| `data-required`   | `.fmf-field`                                                                   | The field has `isRequired`                            |
| `data-invalid`    | `.fmf-field`, `.fmf-input`, `.fmf-select`, `.fmf-multi-select`, `.fmf-options` | The field shows an error                              |
| `data-open`       | `.fmf-multi-select`                                                            | The multi-select menu is open                         |
| `data-checked`    | `.fmf-option`, `.fmf-multi-select-option`                                      | The option is selected                                |
| `data-submitting` | `.fmf-form`, `.fmf-button`                                                     | An async submit is in progress                        |

```css
.fmf-field[data-required] .fmf-label::after {
  content: " *";
  color: var(--form-error, #d32f2f);
}

.fmf-option[data-checked] {
  font-weight: 600;
}
```

With Tailwind, use the `data-*` variants in `classNames`, for example `{ input: "data-invalid:border-red-500", option: "data-checked:font-semibold" }`. The `aria-invalid`, `aria-expanded`, and `aria-busy` attributes and the `fmf-multi-select--invalid` and `fmf-arrow--open` classes are also available.

### Styling from scratch

The stylesheet is imported separately, so you can leave out `import "form-my-form/style.css"` and style the form yourself. The component still renders the same markup, `fmf-*` classes, ARIA attributes, and state attributes, which are a stable part of the public API.

### CSS order and specificity

Every rule in the stylesheet uses a single class, such as `.fmf-input`, and it is not in a [cascade layer](https://developer.mozilla.org/docs/Web/CSS/@layer). When one of your classes sets the same property as the stylesheet, the rule that loads last wins, so load `form-my-form/style.css` before your own CSS or your CSS framework.

**Tailwind CSS v4** puts its utilities in a cascade layer, and CSS outside a layer always wins over CSS inside one. Import the stylesheet into the `components` layer from your main CSS file, so your utilities in `classNames` override it:

```css
@import "tailwindcss";
@import "form-my-form/style.css" layer(components);
```

In this case, do not also import `form-my-form/style.css` from JavaScript.

**Tailwind CSS v3** does not use native cascade layers: import `form-my-form/style.css` before the file that contains `@tailwind utilities`.

**Bootstrap, Bulma, and other CSS frameworks**: load `form-my-form/style.css` before the framework, then pass its classes through `classNames`, for example `{ input: "form-control", select: "form-select", button: "btn btn-primary", error: "invalid-feedback d-block" }`. To use only the framework's look, leave out the form-my-form stylesheet.

**CSS Modules, Sass, and CSS-in-JS** (Emotion, vanilla-extract, Panda, StyleX, and similar): pass the generated class names through `classNames`. Libraries that inject styles at runtime usually add them after your bundled CSS, so their rules win; with build-time libraries, load `form-my-form/style.css` first.

## Editing existing data

Pass values keyed by each field's `name` through `initialValues`. Text, select, and radio fields use strings; multi-select fields use arrays of strings:

```tsx
const initialValues: FormValues = {
  name: "Morgan",
  country: "ca",
  interests: ["reading"],
};

<Form setup={setup} initialValues={initialValues} onSubmit={handleSubmit} />;
```

For data loaded asynchronously, start with the values you have (or `{}`) and update `initialValues` when the backend response arrives. The form will populate the fields with the new values and clear any previous validation errors. Values are compared by content, so passing an inline object that has the same values on every render does not reset what the user typed.

## Development

```bash
npm install
npm run dev
npm test
npm run typecheck
npm run build
```

The library build writes JavaScript, CSS, and TypeScript declarations to `dist/`. The demo site is built into `demo-dist/`.

## Changelog

See [CHANGELOG.md](https://github.com/leonardomartelotte/form-my-form/blob/main/CHANGELOG.md) for the changes in each version.

## Contributing

See [AGENTS.md](./AGENTS.md) for repository guidance for AI coding agents and contributors. Changes should include appropriate tests and keep public TypeScript types and documentation in sync.
