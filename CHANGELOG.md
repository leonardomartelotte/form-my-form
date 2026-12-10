# Changelog

All notable changes to this project are documented in this file. The project follows [Semantic Versioning](https://semver.org/).

## 2.2.0 — 2026-12-10

This release makes the form easy to style with any CSS approach (plain CSS, Sass, Tailwind, Bootstrap, CSS Modules, CSS-in-JS, or a component library's theme) without adding any dependency. Everything is available in both `form-my-form` (React) and `form-my-form/vue`. See [Customizing the appearance](./README.md#customizing-the-appearance) in the README.

### Added

- **Size tokens.** `setup.sizes` sets the form radius (`formRadius`), form padding (`formPadding`), spacing (`gap`), field radius (`fieldRadius`), field height (`fieldHeight`), and button radius (`buttonRadius`). Each one is also a CSS variable, such as `--form-field-radius`.
- **`classNames` and `styles` props.** Add your own classes and inline styles to any of the 21 parts of the form (`form`, `title`, `field`, `label`, `input`, `select`, `button`, `error`, and more). Your classes are added after the built-in `fmf-*` class, which is always kept.
- **State attributes.** `data-kind` and `data-required` on each field wrapper; `data-invalid` on the field wrapper and its control; `data-open` on the multi-select; `data-checked` on selected options; and `data-submitting` on the form and the submit button while an async submit runs. Use them from CSS (`.fmf-input[data-invalid]`) or with Tailwind variants (`data-invalid:border-red-500`).
- New exported types: `FormSizes`, `FormSizeOverrides`, `FormPart`, `FormClassNames`, `FormStyles`, and `FormAppearanceProps`.
- README guide for each styling approach, including the cascade layer import for Tailwind CSS v4 and load order for other CSS frameworks.

### Changed

- **The `--form-*` variables can now be set from CSS.** Default colors and sizes moved from the form's inline `style` into the stylesheet, as `var()` fallbacks. Only the values passed in `setup.colors` and `setup.sizes` are written inline. You can now theme the form from any stylesheet, on the form or on an ancestor such as `:root`, including dark mode with `prefers-color-scheme`. Values passed in `setup` still win over values set in CSS.
- The form's root element no longer has a `style` attribute when no colors, sizes, or `styles.form` are passed.
- The button's `design` is merged over the new `styles.button`, so existing buttons look the same.

### Upgrade notes

No code changes are needed. Check these cases:

- **CSS that previously had no effect now applies.** If your stylesheet sets a `--form-*` variable on `.fmf-form` or an ancestor, it was overridden by the inline defaults before 2.2.0 and now takes effect.
- **Custom stylesheets that read the variables.** If you do not import `form-my-form/style.css` and your own CSS uses `var(--form-primary)` (or another `--form-*` variable) without a fallback, the default values are no longer set. Add a fallback, such as `var(--form-primary, #087ea4)`, or set the variables yourself. The defaults are listed in the README.
- **DOM snapshot tests** need to be updated: the root `style` attribute is shorter (or gone) and the new `data-*` attributes appear.

## 2.1.0 — 2026-12-07

### Added

- Vue 3 version of the form, published as `form-my-form/vue`, with the same setup, markup, styles, validation, and async submit. It supports Nuxt and server-side rendering.
- React and Vue are now optional peer dependencies.

## 2.0.0 — 2026-12-07

- Per-field error messages, visible labels, async submission, configurable validation timing (`validateOn`), and translatable `messages`.
