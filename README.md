# form-my-form

[![npm version](https://img.shields.io/npm/v/form-my-form)](https://www.npmjs.com/package/form-my-form)

`form-my-form` is a customizable form component for React 19 and Vue 3 (including Nuxt), written in TypeScript. Both versions share the same configuration, validation, and styles. It supports text inputs, selects, multi-selects, radio groups, grouped fields, labels, configurable validation timing, translatable messages, async submission, and a configurable color palette.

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

Put fields in an array to display them side by side. The `colors` property accepts any subset of these CSS color values:

| Color                | Controls                                          |
| -------------------- | ------------------------------------------------- |
| `formBackground`     | Form surface                                      |
| `formBorder`         | Form outline                                      |
| `text`               | Main form text                                    |
| `mutedText`          | Subtitle                                          |
| `fieldBackground`    | Input and select surfaces                         |
| `fieldText`          | Input, select, and multi-select text              |
| `fieldBorder`        | Input, select, and option group outlines          |
| `primary`            | Submit button, focus outline, and choice controls |
| `primaryText`        | Submit button text                                |
| `error`              | Validation messages                               |
| `dropdownBackground` | Multi-select menu                                 |

Any omitted color uses the built-in default. `FormSetup`, `FormColors`, `FormField`, `FormMessages`, `FormValues`, and the other public types are exported for typed configuration and submit handlers.

## Vue and Nuxt

The Vue component takes the same `setup` and `initialValues`. Bind the submit handler with `@submit`; as in React, returning a promise keeps the button disabled until it settles.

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

## Styling

All class names use the `fmf-` prefix (for example `.fmf-form`, `.fmf-input`, `.fmf-button`, `.fmf-error`), and the stylesheet does not style anything outside the form.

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

## Contributing

See [AGENTS.md](./AGENTS.md) for repository guidance for AI coding agents and contributors. Changes should include appropriate tests and keep public TypeScript types and documentation in sync.
