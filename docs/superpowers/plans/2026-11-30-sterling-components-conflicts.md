# Sterling UI Components + Conflict Layer Implementation Plan (Plan 2 of 7)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Chart, Timeline, Table, InlineEdit and ActionBar to the Sterling catalog, plus the conflict layer that stops an agent update from silently overwriting what the user just edited.

**Architecture:** Same pattern as Plan 1: API (Zod, A2UI v1.0) in `packages/catalog`, shadow-DOM `SterlingElement` in `packages/core`, registered in `createSterlingCatalog`, proven by a Playwright fixture + spec. Two-way editing uses A2UI's generated setters (`props.setValue(x)` writes the bound `@path`). The conflict layer lives in `SterlingSurface`: it tracks a `revision`, records user writes to the data model, stamps outbound actions, and rejects agent messages whose `baseRevision` is stale for paths the user edited.

**Tech Stack:** As Plan 1. Charts are hand-written inline SVG (no chart library: zero deps, shadow-DOM safe).

**Spec:** `docs/superpowers/specs/2026-11-30-sterling-ui-design.md`

## Global Constraints

- All Plan 1 constraints (no domain logic, A2UI wire format, `--st-*` tokens only, light/dark/375px browser tests with screenshots looked at).
- Sterling conflict data travels in A2UI's `metadata.extensions.sterling` (extension keys must be UAX#31 identifiers; `sterling` is).
- Agent → renderer: any update body may carry `metadata: { extensions: { sterling: { baseRevision: number } } }`.
- Renderer → agent: every outbound `action` gets `metadata.extensions.sterling = { revision: number, edits: Record<path, value> }` (current values of every user-edited path).

## Review Focus

- Agent update with **no** `baseRevision` → applied as today (last writer wins); conflict layer is opt-in. (Task 6)
- Agent `updateDataModel` on a **parent** path of a user edit (`/project` vs `/project/name`) with stale `baseRevision` → treated as a conflict. (Task 6)
- Table with **zero rows** → shows an empty-state row, not a blank box. (Task 3)
- Chart with **negative values or all zeros** → renders without NaN in SVG attributes. (Task 1)
- InlineEdit **Escape** → restores the original value and writes nothing. (Task 4)

---

### Task 1: Chart (line, bar, area, donut)

**Files:** `packages/catalog/src/components/chart.ts`, `packages/core/src/components/chart.ts`, chart palette tokens in `packages/core/src/theme/tokens.ts`, fixture `chart.json`, spec `tests/browser/chart.spec.ts`.

**Interfaces:**
- `ChartApi = { name: 'Chart', schema: z.object({ type: z.enum(['line','bar','area','donut']), title: DynamicString.optional(), labels: z.array(z.string()), series: z.array(z.object({ name: z.string(), values: z.array(z.number()) })).min(1), unit: z.string().optional() }) }`.
- Tokens `--sterling-chart-1` … `--sterling-chart-6` (light + dark defaults), read as `--st-chart-N`.
- Element renders `<svg part="chart" role="img" aria-label=title>`; bars `[part="bar"]`, lines `[part="line"]`, area fills `[part="area"]`, donut slices `[part="slice"]`; legend `[part="legend"]`; a visually hidden `<table part="data">` with the numbers.

- [ ] **Step 1:** Tests: `bar chart renders one bar per label per series` (3 labels × 2 series = 6); `line chart renders one path per series`; `donut renders one slice per label and a legend`; `negative and zero values produce no NaN` (no SVG attribute contains `NaN`); `series use palette tokens in dark mode` (first bar fill = dark `--st-chart-1`). Screenshots light + dark.
- [ ] **Step 2:** Run — FAIL. **Step 3:** Implement (scale from min(0, min) to max(0, max); all-zero → flat at baseline). **Step 4:** Run — PASS; look at screenshots.
- [ ] **Step 5:** Commit `feat: Chart component`.

### Task 2: Timeline

**Files:** catalog + core `timeline.ts`, fixture `timeline.json`, spec `tests/browser/timeline.spec.ts`.

**Interfaces:** `TimelineApi = { name: 'Timeline', schema: z.object({ title: DynamicString.optional(), items: z.array(z.object({ time: DynamicString, title: DynamicString, body: DynamicString.optional(), tone: z.enum(['neutral','info','success','warning','danger']).optional() })) }) }`. Renders `<ol part="timeline">` with `<li part="item">`, dot `[part="dot"]` coloured by tone.

- [ ] **Step 1:** Tests: `renders items in order with time and title`; `tone danger colours the dot --st-negative`. Screenshot.
- [ ] **Step 2–4:** FAIL → implement → PASS; look at screenshot. **Step 5:** Commit `feat: Timeline component`.

### Task 3: Table

**Files:** catalog + core `table.ts`, fixtures `table.json`, `table-empty.json`, spec `tests/browser/table.spec.ts`.

**Interfaces:** `TableApi = { name: 'Table', schema: z.object({ caption: DynamicString.optional(), columns: z.array(z.object({ key: z.string(), label: z.string(), align: z.enum(['start','end']).optional() })), rows: CommonSchemas.DynamicValue (array of row objects, literal or `@path`), rowKey: z.string().optional() /* default 'id' */, selected: DynamicString.optional() /* two-way */, action: CommonSchemas.Action.optional() /* fired after a row is selected */, emptyText: z.string().optional() }) }`.
- Behaviour: header click sorts that column (asc → desc), `aria-sort` set; row click or Enter selects: `props.setSelected(key)` then `props.action?.()`; selected row has `aria-selected="true"`; zero rows → one `[part="empty"]` row showing `emptyText` (default "Nothing to show").

- [ ] **Step 1:** Tests: `renders columns and rows from data model path`; `clicking a header sorts rows`; `selecting a row writes selected path and emits action with context` (fixture action context `{ taskId: { '@path': '/selectedTask' } }` → action log contains the row key); `empty rows show empty state`. Screenshot.
- [ ] **Step 2–4:** FAIL → implement → PASS; look at screenshot. **Step 5:** Commit `feat: Table component`.

### Task 4: InlineEdit

**Files:** catalog + core `inline-edit.ts`, fixture `inline-edit.json`, spec `tests/browser/inline-edit.spec.ts`.

**Interfaces:** `InlineEditApi = { name: 'InlineEdit', schema: z.object({ label: DynamicString, value: DynamicString /* bind with @path to make it editable */, inputType: z.enum(['text','number']).optional(), placeholder: z.string().optional(), action: CommonSchemas.Action.optional() /* fired after commit */ }) }`.
- Behaviour: shows label + value as a button `[part="display"]`; click/Enter → `<input part="input">` focused; Enter or blur commits (`props.setValue(v)` then `props.action?.()`); Escape cancels with no write.

- [ ] **Step 1:** Tests: `click to edit, Enter commits and updates bound text elsewhere` (a Text bound to the same path updates); `commit emits action`; `Escape restores original and emits nothing`. Screenshot of edit mode.
- [ ] **Step 2–4:** FAIL → implement → PASS; look at screenshot. **Step 5:** Commit `feat: InlineEdit component`.

### Task 5: ActionBar

**Files:** catalog + core `action-bar.ts`, fixture `action-bar.json`, spec `tests/browser/action-bar.spec.ts`.

**Interfaces:** `ActionBarApi = { name: 'ActionBar', schema: z.object({ actions: z.array(z.object({ label: DynamicString, action: CommonSchemas.Action, variant: z.enum(['primary','secondary','danger']).optional() })).min(1), align: z.enum(['start','end']).optional() }) }`. Buttons `[part="button"]` with class = variant; wraps on narrow widths.

- [ ] **Step 1:** Tests: `each button emits its own action name`; `primary uses accent background, danger uses negative`; `wraps at 375px without horizontal scroll`. Screenshot.
- [ ] **Step 2–4:** FAIL → implement → PASS; look at screenshot. **Step 5:** Commit `feat: ActionBar component`.

### Task 6: Conflict layer

**Files:** `packages/core/src/conflicts.ts` (pure logic), `packages/core/test/conflicts.test.ts` (Vitest), modify `packages/core/src/surface.ts`, `examples/html/src/main.ts` (log `sterling-conflict` to `#action-log` as `{"conflict":…}`), fixture `conflict.json`, spec `tests/browser/conflict.spec.ts`.

**Interfaces:**
- `class EditTracker { revision: number; bump(): number; recordUserEdit(path: string): void; editedSince(rev: number): string[]; }`
- `pathsTouched(message): string[]` — `updateDataModel.path` (default `/`), plus every absolute `@path` inside `updateComponents` components.
- `overlaps(a: string, b: string): boolean` — equal, or one is a `/`-bounded prefix of the other.
- `findConflict(message, tracker): string[]` — edited paths overlapping `pathsTouched`, only when the body has `metadata.extensions.sterling.baseRevision` < `tracker.revision`.
- `SterlingSurface`: `readonly revision: number`; wraps the surface's `dataModel.set` to record user edits (writes made while applying agent messages are not user edits); each applied agent message bumps revision; outbound `action` messages get `metadata.extensions.sterling = { revision, edits }`; a conflicting message is not applied and fires `sterling-conflict` with `detail: { surfaceId, baseRevision, revision, paths, message }`.

- [ ] **Step 1:** Vitest tests for `overlaps`, `pathsTouched`, `findConflict` (no baseRevision → none; parent path → conflict; unrelated path → none; baseRevision ≥ revision → none). Browser tests: `action carries revision and edits`; `stale agent update on edited path is rejected and user value kept`; `stale agent update on other path applies`; `update without baseRevision applies (last writer wins)`. Screenshot of conflict in the action log.
- [ ] **Step 2–4:** FAIL → implement → PASS; look at screenshot. **Step 5:** Commit `feat(core): conflict layer for agent vs user edits`.

### Task 7: Lint + reference screen + docs

**Files:** modify `packages/catalog/src/lint.ts` (+ tests): `ActionBar` and `InlineEdit` count as inline actions; `Chart`/`Timeline` are content. Modify `project-overview.json`: add a Chart (budget burn), Timeline (recent activity), ActionBar, InlineEdit for owner, keep zero lint warnings. Update README component list and roadmap tick.

- [ ] **Step 1:** Tests: unit `ActionBar in first tab satisfies actions rule`; browser reference tests extended (`chart and timeline visible`, still `data-count=0`, 375px no horizontal scroll). Screenshots light/dark/375.
- [ ] **Step 2–4:** FAIL → implement → PASS; look at screenshots. **Step 5:** Commit `feat: reference screen uses new components`.
