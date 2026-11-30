# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Sterling UI is an open-source, agent-first UI library. An AI agent composes task-focused screens
live as **A2UI v1.0** messages (Google's declarative agent-UI format); `<sterling-surface>` renders
them with the Sterling component catalog, and user actions flow back to the agent. The point is to
escape grid-only enterprise screens: **one task, one screen**. Keep the library generic — no
business/domain logic. Design: `docs/superpowers/specs/2026-11-30-sterling-ui-design.md`;
plans per phase in `docs/superpowers/plans/` (roadmap in README).

## Commands

```bash
npm install && npx playwright install chromium   # first time
npm run dev                  # playground: http://localhost:5173/?fixture=project-overview
npm run test:unit            # Vitest in every workspace (catalog, core, mcp)
npm run mcp                  # Sterling MCP server over stdio (npm run mcp:http → :3333/mcp)
npm run test:browser         # Playwright, real Chromium; starts the playground via webServer
npx playwright test tests/browser/table.spec.ts          # one spec file
npx playwright test -g "sorts rows"                      # one test by name
npm run test:unit -w @sterling-ui/core -- conflicts      # one Vitest file
```

There is no build or lint step yet; packages point `main`/`types` at `src/*.ts` and Vite compiles
them. Use `-w @sterling-ui/<name>` (package name, not folder path — the path form fails on Windows).

## Working rule: prove every change in a real browser

Every change gets a Playwright test that renders it from a fixture, and you open the screenshot it
saves (`test-results/screens/<name>.png`, via `shot(page, name)` in `tests/browser/helpers.ts`)
and look at it before calling the work done — light, dark (`page.emulateMedia`) and 375px where
layout matters. CI (`.github/workflows/ci.yml`) runs both suites and uploads the screenshots.

## Architecture

- **`packages/catalog`** (DOM-free): one Zod component API per file in `src/components/`
  (`{ name, schema }` using `CommonSchemas` from `@a2ui/web_core/v1_0`), plus `lint.ts` — design
  lint rules phrased *to the agent* (collection-only, no-summary, multiple-tables,
  actions-only-via-navigation). Schema `.describe()` text is agent-facing guidance (when to use /
  when not to) served by the MCP server. Also DOM-free and shared by browser + Node:
  `catalog.ts` (`STERLING_CATALOG_ID`, `STERLING_APIS`, `createSchemaCatalog()`), `validate.ts`
  (`validateScreen` — A2UI envelope + per-component schema + root/dangling-child checks + lint),
  `guidance.ts` (`DESIGN_GUIDANCE`, `componentGuide()`), `examples/*.json` (`SCREEN_EXAMPLES`).
  A new Sterling component must be added to `STERLING_APIS` too.
- **`packages/mcp`**: stateless MCP server (`createSterlingServer()` in `src/server.ts`, official
  TS SDK) wrapping the catalog package; `src/cli.ts` serves stdio or `--http <port>`. Run with
  `tsx` (source imports use `.js` specifiers, so plain Node type-stripping won't resolve them).
  Unit tests use the SDK's `InMemoryTransport`; `tests/browser/mcp.spec.ts` spawns the real CLI.
- **`packages/core`**: Lit elements implementing those APIs, `createSterlingCatalog()` (derives
  A2UI's basic v1 catalog and appends Sterling entries — new components are registered in the
  `STERLING_COMPONENTS` list in `src/catalog.ts` and exported from the catalog `index.ts`), and
  `SterlingSurface` (`src/surface.ts`).
- **`examples/html`**: Vite playground. `?fixture=<name>` loads
  `public/fixtures/<name>.json` (an array of A2UI messages), `?example=<name>` loads a catalog
  example, and `window.sterlingPlayground.show(messages)` swaps the screen; `#action-log` shows outbound
  actions/conflicts, `#lint` shows lint warnings (`data-count`, `li[data-rule]`). Browser tests
  drive this page.

### Things that are not obvious

- **Components extend `SterlingElement`** (`components/base.ts`), which renders into a shadow
  root. A2UI's default is light DOM with regex-scoped styles that drop at-rules like `@container`.
  Read props via `this.controller?.props`; render missing values with `str()` (never "undefined").
- **Two-way binding**: A2UI generates setters for dynamic props bound with `{"@path": ...}` —
  e.g. `props.setValue(v)`, `props.setSelected(k)`. Action props resolve to closures: call
  `props.action()` (after the setter, so action `context` reads the new value).
- **Tokens**: public `--sterling-*` tokens are only *read*; `theme/tokens.ts` resolves them into
  private `--st-*` vars with light/dark defaults on the surface `:host`. Components must use
  `--st-*` only. `a2uiBridge` maps A2UI's `--a2ui-*` vars onto the tokens.
- **Surface robustness**: before handing messages to A2UI, each component is validated against
  its catalog schema; unknown types or bad props become an internal `SterlingError` node (and a
  `sterling-error` event) instead of A2UI blanking the whole screen. `@`-prefixed envelope keys
  are skipped during validation.
- **Conflict layer** (`conflicts.ts` + surface): `revision` bumps per applied agent message and
  per user edit (user edits detected by wrapping the surface `dataModel.set` while not applying
  agent messages). Outbound actions are stamped with
  `metadata.extensions.sterling = { revision, edits }`. Agents opt in by passing
  `processMessages(msgs, { baseRevision })`; a stale update touching a user-edited path is dropped
  and `sterling-conflict` fires. A2UI 1.0 only allows `metadata` on `createSurface`, so Sterling
  metadata on update bodies is stripped before A2UI sees it.
- **A2UI quirks verified in this repo**: every `updateComponents` entry needs `component`
  (A2UI reports `VALIDATION_FAILED` otherwise); root component id is `root`; basic `Text.variant`
  is only `caption|body`; `Row` doesn't wrap.
- **Lit reactive fields use `declare`** (Vite compiles with define semantics, which would shadow
  Lit's accessors).
