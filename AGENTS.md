# Agent Guide

## Project overview

`form-my-form` is a form component library for React 19 and Vue 3. Shared types live in `src/lib/types.ts` and framework-agnostic logic (validation, messages, colors) in `src/lib/core.ts`. The React component lives in `src/lib/components/` (entry `src/lib/index.ts`) and the Vue component in `src/lib/vue/` (entry `src/lib/vue/index.ts`, published as `form-my-form/vue`). `src/App.tsx` is the local React demo. Vite builds the library and demo, and TypeScript emits the package declarations.

## Development commands

The project supports Node.js 22.22+, 24.15+, and 26+ (enforced by `devEngines`); CI runs on Node 22, 24, and 26. When adding a release line or a dependency with a stricter `engines` range, keep `devEngines`, the CI matrix, `.nvmrc`, and the README in sync.

- `npm run dev` starts the Vite demo.
- `npm test` runs the Vitest suite once.
- `npm run typecheck` checks the application, library, and tests.
- `npm run build` type-checks and builds the library and demo.

## Implementation guidance

- Write all source code, comments, documentation, and user-facing strings in English.
- Use TypeScript, React function components, and Vue components written with `defineComponent` and render functions (no SFC build step). Keep public configuration types exported from both `src/lib/index.ts` and `src/lib/vue/index.ts`.
- Put behavior that both frameworks need in `src/lib/core.ts`, and keep the React and Vue components rendering the same markup, classes, and ARIA attributes. Shared types must not import from `react` or `vue`.
- Add or update tests for both frameworks when changing validation, field interactions, submission data, or color behavior.
- Keep the library stylesheet in `src/lib/index.css`. Consumers import the published stylesheet separately with `import "form-my-form/style.css"`.
- Keep `FormColors`, `FormSizes`, the `defaultColors`/`defaultSizes` in `src/lib/core.ts`, the `var()` fallbacks in `src/lib/index.css`, the examples, and the README token tables aligned when changing theme tokens (`src/lib/core.test.ts` checks the stylesheet against the defaults).
- Default token values live only in the stylesheet as `var()` fallbacks; inline styles carry only the values passed in `setup`, so the variables stay overridable from CSS.
- Every styled element is a `FormPart`: render its class and style through `partProps` so `classNames` and `styles` apply, keep its `fmf-*` class, and keep the `data-*` state attributes identical in React and Vue. The `fmf-*` classes and `data-*` attributes are public API; renaming or removing one is a breaking change.
- Treat field `kind` as a discriminant and validate form data without evaluating strings or constructing executable code.
- Use `npm run build` to validate both the package output and the demo before considering a change complete.

## Package boundaries

- React and Vue are optional peer dependencies; do not bundle either in the published library, and never import one framework from the other's entry.
- Only `dist/` and `README.md` are included in the npm package.
- The package exports ESM, CommonJS, and TypeScript declarations for `.` (React) and `./vue`, plus `./style.css`.
