# Sterling UI Foundation Implementation Plan (Plan 1 of 7)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A working `<sterling-surface>` that renders A2UI v1.0 messages using a Sterling catalog (A2UI basic + first Sterling components), with design lint, a plain-HTML playground, and a real-browser test for every piece.

**Architecture:** npm-workspaces monorepo. `@sterling-ui/catalog` holds DOM-free component APIs (Zod, A2UI v1.0) and the design-lint rules. `@sterling-ui/core` implements those APIs as Lit elements on top of `@a2ui/lit` + `@a2ui/web_core`, builds the runtime catalog, and exposes `<sterling-surface>`. `examples/html` is a Vite playground that loads JSON fixtures; Playwright drives it in Chromium.

**Tech Stack:** TypeScript 5, Lit 3, `@a2ui/lit@0.16.0`, `@a2ui/web_core@0.16.1` (protocol `version: "1.0"`), Zod 3, Vite, Vitest (unit), `@playwright/test` (browser), Node 26, npm workspaces.

**Spec:** `docs/superpowers/specs/2026-11-30-sterling-ui-design.md`

**Roadmap (later plans, each written when the previous lands):** 2 — Chart, Timeline, Table, InlineEdit, ActionBar + conflict layer · 3 — Sterling MCP server · 4 — React/Angular wrappers + example backend with replay adapter · 5 — MCP Apps bundle · 6 — WebMCP adapter · 7 — GitHub Pages site + repo hygiene.

## Global Constraints

- No business/domain logic anywhere; fixtures use a generic projects/tasks/budgets dataset.
- A2UI is the wire format; no new message types. Sterling-only data goes in A2UI `metadata`/`extensions` fields.
- Reuse A2UI basic-catalog names/shapes where an equivalent exists (Text, Button, Card, Row, Column, List, Tabs, Badge, Divider, Icon, Image, TextField, CheckBox, ChoicePicker, DateTimeInput, Slider, Modal).
- Sterling catalog id: `https://silverstacksoft.github.io/Sterling-UI/catalogs/sterling/v1.json`.
- Theming via CSS custom properties prefixed `--sterling-`; light + dark; host-overridable.
- **Every task ends with a Playwright test in Chromium and a screenshot the implementer opens and looks at** before committing.
- MIT license; TypeScript strict mode.

## Review Focus

- Agent sends an unknown component type → surface shows an inline error box for that node and emits `sterling-error`; rest of screen still renders. (Task 2)
- Agent sends a value bound to a missing data-model path → component renders an empty value, not `undefined`/crash. (Task 4)
- Narrow viewport (375px) → `Split` stacks vertically, no horizontal scroll. (Task 6)
- Dark mode (`prefers-color-scheme: dark`) → all components read tokens; no hard-coded light colors. (Task 3)
- `processMessages` called before the element is connected → messages queue and render on connect. (Task 2)

---

### Task 1: Monorepo, playground and browser-test harness

**Files:**
- Create: `package.json` (workspaces `packages/*`, `examples/*`; scripts `build`, `test:unit`, `test:browser`, `dev`), `tsconfig.base.json`, `.gitignore`, `playwright.config.ts`
- Create: `packages/catalog/package.json`, `packages/catalog/src/index.ts`, `packages/core/package.json`, `packages/core/src/index.ts`
- Create: `examples/html/package.json`, `examples/html/index.html`, `examples/html/src/main.ts`, `examples/html/fixtures/hello.json`
- Test: `tests/browser/playground.spec.ts`

**Interfaces:**
- Produces: playground URL `/?fixture=<name>` loads `examples/html/fixtures/<name>.json` (an array of A2UI messages). Page elements: `#surface-host`, `#action-log` (`<pre>`, one JSON line per outbound message), `#lint` (`<ul>`, one `<li>` per lint warning). Playwright `webServer` starts `npm run dev -w examples/html` on port 5173.
- Produces: test helper `tests/browser/helpers.ts` → `openFixture(page, name): Promise<void>` and `shot(page, name): Promise<void>` (saves `test-results/screens/<name>.png`, full page).

- [ ] **Step 1:** Write `tests/browser/playground.spec.ts`: `test('playground loads fixture name')` — `openFixture(page,'hello')`, expect `page.locator('[data-fixture="hello"]')` visible; `shot(page,'playground')`.
- [ ] **Step 2:** Run `npx playwright test tests/browser/playground.spec.ts` — Expected: FAIL (no server/page).
- [ ] **Step 3:** Scaffold workspaces, Vite playground that reads `fixture` query param, fetches the JSON, sets `data-fixture` on `#surface-host`. Install deps; `npx playwright install chromium`.
- [ ] **Step 4:** Run the test — Expected: PASS. Open `test-results/screens/playground.png` and look at it.
- [ ] **Step 5:** Commit `chore: monorepo, playground and browser test harness`.

### Task 2: `<sterling-surface>` renders A2UI and emits actions

**Files:**
- Create: `packages/core/src/surface.ts`, `packages/core/src/catalog.ts`
- Modify: `packages/core/src/index.ts`, `examples/html/src/main.ts`
- Create: `examples/html/fixtures/basic.json`, `examples/html/fixtures/unknown-type.json`
- Test: `tests/browser/surface.spec.ts`

**Interfaces:**
- Produces: `class SterlingSurface extends LitElement`, tag `sterling-surface`.
  - `processMessages(messages: AgentToRendererMessage[]): void` — queues if not connected.
  - property `messages: AgentToRendererMessage[]` — setting it resets the surface and processes them.
  - attribute/property `surface-id` (default: first `createSurface.surfaceId` seen).
  - events (bubbling, composed): `sterling-action` (`detail: RendererToAgentMessage` — the A2UI outbound message, via `MessageProcessor` `outboundListener` + `unifiedOutbound: true`); `sterling-error` (`detail: { surfaceId: string; componentId?: string; message: string }`).
- Produces: `createSterlingCatalog(extra: LitCatalogEntry[] = []): Catalog` and `STERLING_CATALOG_ID` in `packages/core/src/catalog.ts` — derives from `@a2ui/web_core/catalogs/basic/v1` `basicCatalog` with all basic components plus `extra`. Later tasks register their components by adding to the list in this file.
- Uses: `A2uiSurface` from `@a2ui/lit`, `MessageProcessor` from `@a2ui/web_core`.

- [ ] **Step 1:** Write tests: `renders basic fixture` (fixture `basic.json` = `createSurface` + `updateComponents` with a `Column` holding `Text "Hello Sterling"` and `Button` with action name `greet`; expect text visible inside the surface); `button click emits sterling-action` (click; expect `#action-log` contains `"name":"greet"` and `"sourceComponentId"`); `unknown type renders error box, rest still renders` (fixture has a `Bogus` node next to a `Text`; expect `[part="sterling-error"]` visible and the Text visible). Each test calls `shot`.
- [ ] **Step 2:** Run — Expected: FAIL.
- [ ] **Step 3:** Implement `SterlingSurface` and `createSterlingCatalog`; playground appends one line to `#action-log` per `sterling-action`. If the A2UI processor rejects a whole `updateComponents` for one bad node, pre-validate per node against the catalog and replace bad nodes with an internal error placeholder before passing on.
- [ ] **Step 4:** Add test `queues messages before connect` (create element via `page.evaluate`, call `processMessages`, then append to DOM; expect text visible). Run all — Expected: PASS. Look at the screenshots.
- [ ] **Step 5:** Commit `feat(core): sterling-surface renders A2UI v1.0 and emits actions`.

### Task 3: Design tokens and theming

**Files:**
- Create: `packages/core/src/theme/tokens.ts` (exports `tokens: CSSResult` with `:host` light defaults and `@media (prefers-color-scheme: dark)` overrides), `packages/core/src/theme/sterling.css` (same tokens on `:root` for hosts)
- Modify: `packages/core/src/surface.ts` (adopt tokens; map A2UI theme hooks to tokens)
- Test: `tests/browser/theme.spec.ts`

**Interfaces:**
- Produces tokens (consumed by every component): `--sterling-bg`, `--sterling-surface`, `--sterling-text`, `--sterling-text-muted`, `--sterling-border`, `--sterling-accent`, `--sterling-positive`, `--sterling-negative`, `--sterling-warning`, `--sterling-radius`, `--sterling-gap`, `--sterling-font`.

- [ ] **Step 1:** Write tests: `light tokens applied` (computed `background-color` of surface equals light `--sterling-surface`); `dark tokens applied` (`page.emulateMedia({colorScheme:'dark'})`, value differs and matches dark token); `host override wins` (set `--sterling-accent: rgb(255, 0, 0)` on `#surface-host`; Button background is `rgb(255, 0, 0)`). Screenshots light + dark.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. **Step 4:** Run — PASS; look at both screenshots.
- [ ] **Step 5:** Commit `feat(core): design tokens with light and dark themes`.

### Task 4: `Stat` component

**Files:**
- Create: `packages/catalog/src/components/stat.ts` (API), `packages/core/src/components/stat.ts` (Lit element `sterling-stat`)
- Modify: `packages/catalog/src/index.ts`, `packages/core/src/catalog.ts`
- Create: `examples/html/fixtures/stat.json`
- Test: `tests/browser/stat.spec.ts`

**Interfaces:**
- Produces `StatApi = { name: 'Stat', schema: z.object({ label: DynamicString, value: DynamicString, delta: DynamicString.optional(), trend: z.enum(['up','down','flat']).optional(), caption: DynamicString.optional() }) }` (DynamicString = `CommonSchemas.DynamicString` from `@a2ui/web_core/v1_0`).
- Pattern every later component follows: API in `packages/catalog/src/components/<name>.ts` exported from `packages/catalog/src/index.ts`; element in `packages/core/src/components/<name>.ts` extending `A2uiLitElement<typeof Api>`, exporting `<Name>Entry = { ...Api, tagName, element }`; added to the list in `createSterlingCatalog`.

- [ ] **Step 1:** Write tests with fixture `stat.json` (three Stats in a Row; one binds `value` to data path `/budget/spent` set via `updateDataModel`): `renders label and literal value`; `renders bound value from data model` (expects `"R 1.2m"`); `trend up uses positive color` (computed color = `--sterling-positive`); `missing path renders empty, not "undefined"` (text does not contain `undefined`). Screenshot.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. **Step 4:** Run — PASS; look at screenshot.
- [ ] **Step 5:** Commit `feat: Stat component`.

### Task 5: `Detail` and `Callout` components

**Files:** API + element + fixture + spec per component, following Task 4's pattern: `detail`, `callout`; `tests/browser/detail-callout.spec.ts`.

**Interfaces:**
- `DetailApi = { name: 'Detail', schema: z.object({ title: DynamicString.optional(), items: z.array(z.object({ label: DynamicString, value: DynamicString })) }) }` — renders a two-column key/value list (`<dl>`).
- `CalloutApi = { name: 'Callout', schema: z.object({ tone: z.enum(['info','success','warning','danger']), title: DynamicString, body: DynamicString.optional(), action: CommonSchemas.Action.optional(), actionLabel: DynamicString.optional() }) }` — action renders a button that triggers the A2UI action.

- [ ] **Step 1:** Write tests: `detail renders label/value pairs as dl`; `callout tone warning uses --sterling-warning border`; `callout action emits sterling-action with its name`. Screenshot.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement both. **Step 4:** Run — PASS; look at screenshot.
- [ ] **Step 5:** Commit `feat: Detail and Callout components`.

### Task 6: `Split` and `Section` layout components

**Files:** following Task 4's pattern: `split`, `section`; `tests/browser/layout.spec.ts`.

**Interfaces:**
- `SplitApi = { name: 'Split', schema: z.object({ primary: CommonSchemas.ComponentId, secondary: CommonSchemas.ComponentId, ratio: z.enum(['1:1','2:1','1:2']).optional() }) }` — side by side; stacks vertically when the surface is narrower than 720px (container query on the surface, not viewport).
- `SectionApi = { name: 'Section', schema: z.object({ title: DynamicString, description: DynamicString.optional(), child: CommonSchemas.ComponentId }) }`.
- Child ids must be declared as child refs (A2UI `componentId`/`markChildRef` helpers) so the renderer resolves them.

- [ ] **Step 1:** Write tests: `split renders primary and secondary side by side at 1280px` (bounding boxes: secondary.x > primary.x); `ratio 2:1 gives primary ~2x width` (±10%); `split stacks at 375px with no horizontal scroll` (secondary.y > primary.y; `scrollWidth <= clientWidth`); `section shows title and child`. Screenshots at both widths.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement. **Step 4:** Run — PASS; look at screenshots.
- [ ] **Step 5:** Commit `feat: Split and Section layout components`.

### Task 7: Design lint

**Files:**
- Create: `packages/catalog/src/lint.ts`, `packages/catalog/test/lint.test.ts`
- Modify: `packages/catalog/src/index.ts`, `examples/html/src/main.ts` (render lint warnings into `#lint`)
- Create: `examples/html/fixtures/list-only.json`
- Test: `tests/browser/lint.spec.ts`

**Interfaces:**
- Produces `lintScreen(messages: AgentToRendererMessage[]): LintWarning[]`, `type LintWarning = { rule: LintRule; componentId?: string; message: string; suggestion: string }`, `type LintRule = 'collection-only' | 'no-summary' | 'multiple-tables' | 'actions-only-via-navigation'`. Operates on the final component set per surface after applying all `updateComponents`.
- Rules: `collection-only` — the only content components are `List`/`Table` (layout wrappers ignored); `no-summary` — no `Stat`/`Callout` among the first three content components in document order; `multiple-tables` — more than one `Table`; `actions-only-via-navigation` — `Tabs` present and every `Button`/`Callout.action` is inside a non-first tab. Messages are phrased to the agent ("This screen is only a list. Lead with a Stat summary…").

- [ ] **Step 1:** Write Vitest unit tests, one per rule firing + one clean screen returning `[]`. Write browser test `lint panel shows collection-only warning for list-only fixture` + `no warnings for stat fixture`. Screenshot.
- [ ] **Step 2:** Run `npm run test:unit -w packages/catalog` and the browser test — FAIL.
- [ ] **Step 3:** Implement. **Step 4:** Run both — PASS; look at screenshot.
- [ ] **Step 5:** Commit `feat(catalog): design lint rules`.

### Task 8: Reference "project overview" screen

**Files:**
- Create: `examples/html/fixtures/project-overview.json` — one task screen from the generic dataset: Section "Project Atlas" → Row of 3 Stats (budget spent, tasks done, days left) → Callout warning "2 tasks blocked" with action `review_blocked` → Split(primary: List of tasks, secondary: Detail of selected project).
- Test: `tests/browser/reference.spec.ts`
- Modify: `README.md` (add "Try it" section: `npm install`, `npm run dev`, open `/?fixture=project-overview`).

- [ ] **Step 1:** Write tests: `reference screen renders all parts` (3 stats, callout, list, detail visible); `reference screen has zero lint warnings`; `review_blocked action round-trips to action log`; screenshots at 1280px light, 1280px dark, 375px.
- [ ] **Step 2:** Run — FAIL (fixture missing). **Step 3:** Write fixture + README section. **Step 4:** Run full suite `npm run test:unit && npm run test:browser` — all PASS; look at all three screenshots.
- [ ] **Step 5:** Commit `feat: reference project overview screen`.
