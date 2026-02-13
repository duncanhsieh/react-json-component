# Copilot Instructions for `json-component`

## Project Purpose
- This repo is a **React 19 JSON-driven component engine**.
- Core API is `JsonComponent(templateJson, options)` in `src/lib/JsonComponent.tsx`.
- The engine renders a JSON AST into React elements using `renderNode` (no JSX runtime parsing in render path).

## Architecture You Must Understand
- `src/lib/JsonComponent.tsx`
  - Compiles action strings once via `compileActions`.
  - Creates an instance-scoped Zustand store using `zustand/middleware/immer`.
  - Injects action scope: `state`, `setState`, `props`, `contexts`, `startTransition`.
  - Uses lifecycle model: `onMount` may return a cleanup function; cleanup is run on unmount.
  - Exposes `isPending` (from `useTransition`) to template bindings.
- `src/lib/renderNode.ts`
  - Recursively renders template nodes.
  - Supports slot node: `{ type: 'slot', name: 'children' }`.
  - Resolves bindings through `resolveBinding`.
  - Event props (`on*`) are ignored with warning unless resolved value is a function.
- `src/lib/jsxJsonConverter.ts`
  - `jsxToJson` and `jsonToJsx` helper utilities.
  - `JSXSpreadAttribute` is currently skipped in JSX->JSON conversion.

## Data and State Conventions
- `setState` supports two patterns:
  1. object patch: `setState({ count: 1 })`
  2. immer draft updater: `setState((draft) => { draft.count = 1 })`
- String bindings use `{{...}}` for props/state/contexts/actions (see `resolveBinding`).
- Use `type: 'React.Fragment'` + `components` map (`'React.Fragment': Fragment`) for fragment rendering.

## Demo and Integration Patterns
- `src/demo/App.tsx` uses `DemoSlice` three-column layout:
  1. rendered result,
  2. JSON shown in CodeMirror,
  3. JSX string from `jsonToJsx`.
- Example templates live in `src/demo/examples/`.
- Headless UI integration pattern is via `options.components` mapping (see tabs demo).

## Build, Test, and Validation Workflow
- Preferred commands:
  - `npm run dev` (demo app)
  - `npm run test:run` (full vitest suite)
  - `npm run build` (types + library build)
- Tests are in `src/__tests__/` and include:
  - unit tests for binding/compiler/converter,
  - integration tests for JsonComponent lifecycle, transitions, and component mapping.
- Some tests intentionally log warnings/errors (e.g., missing action binding, error boundary behavior); treat these as expected unless assertions fail.

## Editing Guidelines for Agents
- Keep changes localized to `src/lib` for engine behavior and `src/demo` for showcase behavior.
- Preserve current lifecycle contract (`onMount` return cleanup) unless explicitly requested.
- Preserve action scope names and order in `compileActions` when extending scope.
- If changing binding/render semantics, update both converter tests and JsonComponent integration tests.
