# Sterling UI — Design

Date: 2026-11-30 · Status: draft for approval (rev 2, rebased on A2UI after industry research)

## Intent and why

Enterprise web apps default to a grid-first design language: every screen is a data
grid, so a task that belongs on one screen gets split across three. Switching component
libraries (Kendo etc.) doesn't fix that — the design language is the problem.

Apps are moving to AI-first interfaces. Sterling UI is an open-source side project that
bets on that pattern: an **agent-first UI library plus an MCP server** that work hand in
hand. An AI agent, connected to any other MCP servers for its data, composes
task-focused screens live from Sterling components, and keeps working with the screen
as the user interacts with it.

## Industry context (researched 2026-11-30)

- **A2UI 1.0** (Google, released 2026-11-11, Apache-2.0): agents describe UI as JSON
  against a JSON-Schema component catalog; renderers for React, Angular, Lit, Flutter,
  SwiftUI; two-way function calls; web renderers run inside MCP Apps. Leading declarative
  format; adopters include Atlassian, Bloomberg, Gemini.
- **MCP Apps** (`io.modelcontextprotocol/ui`, stable 2026-01-26): `ui://` HTML resources
  in a sandboxed iframe; UI→agent via `tools/call`, `ui/message`,
  `ui/update-model-context`. Hosts: Claude, ChatGPT, VS Code Copilot (flag), M365
  Copilot, Cursor, Goose, Postman.
- **WebMCP** (W3C CG draft): Chrome origin trial M149–M156, ship target M157. API is
  `document.modelContext.registerTool(...)` (`navigator.modelContext` deprecated).
- **AG-UI** is a transport that carries A2UI/MCP-UI payloads (CopilotKit, LangGraph, etc.).
- **Gaps nobody fills well:** a rich enterprise component catalog, design-language
  guidance served to the agent, validation/auto-repair as a tool, agent-vs-user edit
  conflict handling, WebMCP as a channel. **These are Sterling's product.**

## Goals

- Agent builds a whole screen live from a user request plus data from other MCPs.
- Two-way: user actions flow back to the agent, which updates the screen or calls other MCPs.
- Works in any host: React, Angular, plain HTML — and in MCP Apps clients and WebMCP
  browser agents.
- Interoperates with the A2UI ecosystem rather than competing with it.
- A design language that pushes toward one task-focused screen (summaries, charts,
  detail side-by-side, inline actions) instead of grid-per-entity.

## Non-goals

- No business/domain logic (no NexBase, energy, trading concepts). Generic only.
- No new wire format — A2UI is the format.
- Sterling does not run an LLM or agent loop; the host owns the agent.
- Sterling does not fetch data or hold credentials.
- Not a general Kendo replacement for hand-coded screens.
- No auth, persistence, or multi-user sync in v1.

## Anti-goals (failure even if it "works")

- Agents produce grid-only screens with Sterling — the old design language, re-skinned.
- Framework lock-in.
- A catalog so loose that agents routinely produce broken or ugly screens.
- Drifting into a fork of A2UI that A2UI tooling can't read.

## Constraints

- Open source, MIT for Sterling's own code (my call; A2UI itself is Apache-2.0, compatible).
- TypeScript throughout. Empty repo today.

## Approaches considered

1. **Own JSON spec + Lit renderer + MCP** — original rev 1 plan. Rejected after research:
   duplicates A2UI, loses its hosts and tooling.
2. React-first generative UI (Vercel style) — rejected: excludes Angular.
3. **Build on A2UI: Sterling = enterprise catalog + renderer + design-language MCP +
   conflict layer + three delivery channels** — *picked by the user.*

## Design

### Packages (pnpm monorepo — my call)

- `@sterling-ui/catalog` — the Sterling A2UI component catalog (JSON Schema) and TS types;
  Sterling's design-lint rules. No DOM.
- `@sterling-ui/core` — Lit web components implementing the catalog, and the
  `<sterling-surface>` element that consumes A2UI messages. Extends A2UI's Lit renderer if
  it supports custom catalogs cleanly; otherwise its own renderer conforming to A2UI 1.0.
- `@sterling-ui/react`, `@sterling-ui/angular` — thin wrappers around `<sterling-surface>`.
- `@sterling-ui/mcp` — the Sterling MCP server (official TS MCP SDK; stdio + streamable HTTP).
- `@sterling-ui/mcp-apps` — the bundled `ui://sterling/surface` MCP App.
- `@sterling-ui/webmcp` — WebMCP adapter for the surface.
- `examples/` — React, Angular, plain-HTML hosts; a demo "data" MCP with a generic fake
  dataset (e.g. projects/tasks/budgets); a shared example backend (below).

### Component catalog (v1)

- **Layout:** `stack`, `split` (master/detail side-by-side), `layout-grid` (page layout,
  not a data grid), `tabs`, `section`/`panel`.
- **Content:** `stat`/`metric`, `card`, `list`, `detail` (key-value), `chart` (line, bar,
  area, donut), `timeline`, `callout`/`alert`, `table` (one component among many, not the
  default), form fields + `inline-edit`, `button`/`action-bar`, `text`/`markdown`.
- Where A2UI's basic catalog already has an equivalent (text, button, card, etc.), reuse
  its name and shape so plain A2UI agents and Sterling agents interoperate.

### Two-way loop and state

1. User asks the agent something. 2. Agent calls data MCPs, then Sterling MCP to
validate/repair its A2UI messages. 3. Messages reach `<sterling-surface>` via the channel
in use. 4. User acts → A2UI action/function call goes back to the agent. 5. Agent sends
A2UI update messages. Loop.

**Conflict layer (Sterling extension, my call):** the surface is the source of truth and
keeps a `revision` that bumps on every applied change (agent update or user edit). Actions
sent to the agent carry `revision` and user-edited values. Agent updates carry
`baseRevision`; if they touch a node the user edited since, the surface rejects them and
emits a conflict event with current state for the agent to retry. Outbound actions carry
it in A2UI's `action.metadata.extensions.sterling`. A2UI 1.0 allows `metadata` only on
`createSurface`, so an agent's `baseRevision` travels beside the messages
(`processMessages(messages, { baseRevision })`, and a `baseRevision` argument on the MCP
tools). This keeps the messages pure A2UI. Body metadata is also accepted, and stripped
before the messages reach A2UI.

### Three delivery channels (all v1 — user decision)

1. **Embedded** — your app embeds `<sterling-surface>` and runs its own agent loop.
   Optionally fed over AG-UI.
2. **MCP Apps** — Sterling MCP tools link to `ui://sterling/surface` (`_meta.ui.resourceUri`).
   The bundled surface receives A2UI messages from `tool-input`/`tool-result`, and sends
   user actions back via `tools/call` / `ui/message`, and keeps the agent informed via
   `ui/update-model-context`. Host theme CSS variables map onto Sterling tokens.
3. **WebMCP** — opt-in per surface (`webmcp` attribute). Registers page tools via
   `document.modelContext.registerTool`: `sterling_get_screen` (current screen + revision +
   user-edited values), `sterling_update_screen` (A2UI updates with `baseRevision`),
   `sterling_trigger_action`, `sterling_get_design_guidance`. Feature-detected; no-op
   when unsupported. Treated as experimental until Chrome M157.

### Sterling MCP server

- `list_components` — catalog with purpose and *when to use / when not to*.
- `get_component_schema(type)` — props schema + example.
- `get_design_guidance` (also an MCP prompt/resource) — the design language: one
  task-focused screen; lead with what the user must decide; `table` only when comparing
  many rows; summary + detail + inline actions over navigation. **Core product.**
- `validate_screen(messages)` — A2UI schema errors (must fix) + Sterling design warnings
  (non-blocking lint, phrased for the agent: table-only screen, no summary, multiple tables,
  actions only via navigation), with suggested repairs.
- `render_screen` / `update_screen` — validate and return A2UI messages, linked to the MCP
  App resource for MCP Apps hosts.
- `get_screen_examples(intent)` — example screens (overview, review-and-approve, compare,
  edit-in-place) for few-shot grounding.
- Stateless: no screen store.

### Look and theming

Design tokens as CSS custom properties; light + dark; host-overridable; `::part` hooks.

### Example backend and evals (my call)

- Shared Node backend runs the example agent loop with a pluggable model adapter; default
  Claude via the Anthropic SDK (key in server env, never in the browser), plus a **replay
  adapter** of recorded A2UI messages for deterministic demos and e2e tests.
- Small eval script: fixed prompts → validator + design-lint scores. Not a CI gate in v1.

### Testing: every change is proven in a real browser (user decision)

- Each implementation task ships with a browser test case that renders the change in a
  real browser (Playwright, Chromium) and asserts on what the user would see and do —
  not only unit tests.
- While implementing, the builder also opens the change in a browser and screenshots it
  (Orca browser / Playwright screenshot) before calling the task done.
- WebMCP tests run in Chromium with the WebMCP flag/origin trial enabled; MCP Apps tests
  run the bundle in a sandboxed iframe harness that mimics the host bridge.

### GitHub landing (user request)

- `README.md` is the landing page: the pitch (screens built by agents, not grids), how it
  fits A2UI / MCP Apps / WebMCP, quick start, packages, status.
- A GitHub Pages site (`site/`, deployed by a GitHub Actions workflow) with the pitch, a
  live `<sterling-surface>` demo running the replay adapter (no API key), and a
  "grid screens vs one task screen" before/after.
- Repo hygiene: MIT `LICENSE`, `CONTRIBUTING.md`, issue templates.

### Definition of done for v1

Against the demo data MCP, one conversation produces one task-focused screen (summary +
chart + detail + inline action) that renders the same in the React, Angular and HTML hosts;
a user action round-trips to the agent and updates the screen. The same screen renders in
an MCP Apps client (e.g. Claude Desktop) from the Sterling MCP alone, and a browser agent
can read and update an embedded screen via WebMCP. A stock A2UI renderer shows the
basic-catalog parts of a Sterling screen without errors.

## Left to the builder

- Verify A2UI 1.0 message names, extension/metadata mechanism, and whether its Lit
  renderer supports custom catalogs — this decides "extend vs. own renderer".
- Chart library (light, works in shadow DOM).
- Exact prop shapes beyond the list above; build tooling, test stack, docs site.
- Demo dataset contents; npm scope availability.
