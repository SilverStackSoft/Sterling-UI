# Sterling UI — Design

Date: 2026-11-30 · Status: draft for approval

## Intent and why

Enterprise web apps default to a grid-first design language: every screen is a data
grid, so a task that belongs on one screen gets split across three. Switching component
libraries (Kendo etc.) doesn't fix that — the design language is the problem.

At the same time, apps are moving to AI-first interfaces. Sterling UI is an open-source
side project that bets on that pattern: an **agent-first UI library plus an MCP server**
that work hand in hand. An AI agent, connected to any other MCP servers for its data,
composes task-focused screens live from Sterling components, and keeps working with the
screen as the user interacts with it.

## Goals

- Agent builds a whole screen live from a user request plus data it got from other MCPs.
- Two-way: user actions on the screen (click a row, edit a value, press an action) flow
  back to the agent, which can update the screen or call other MCPs.
- Works in any host: React, Angular, plain HTML.
- Works with any agent/system that speaks MCP.
- A design language that pushes toward one task-focused screen (summaries, charts,
  detail side-by-side, inline actions) instead of grid-per-entity.

## Non-goals

- No business/domain logic of any kind (no NexBase, energy, trading concepts). Generic only.
- Sterling does not run an LLM or an agent loop; the host app owns the agent.
- Sterling does not fetch data or hold credentials; data arrives inside the spec.
- Not a replacement for hand-coded app screens / a general Kendo competitor.
- No auth, persistence, or multi-user sync in v1.

## Anti-goals (failure even if it "works")

- Agents produce grid-only screens with Sterling — the old design language, re-skinned.
- Framework lock-in (React-only or Angular-only).
- A spec so loose that agents routinely produce broken or ugly screens.

## Constraints

- Open source (MIT — my call), public npm packages.
- TypeScript throughout.
- Empty repo today; nothing to build on.

## Approaches considered

1. **Web components core + JSON screen spec + MCP server** — *picked.* Framework-neutral
   by construction; one library; spec designed so it can be translated to MCP Apps /
   A2UI later.
2. React-first generative UI (Vercel AI SDK style) — fastest start, but excludes Angular,
   which violates the core goal.
3. Build only a component catalog on an emerging standard (MCP Apps / A2UI) — less
   original, and depends on specs still in flux. Rejected as the *core*, but MCP Apps and
   WebMCP are supported as delivery channels in v1 (see below); A2UI export stays later.

## Design

### Packages (monorepo, pnpm workspaces — my call)

- `@sterling-ui/spec` — the screen spec: TypeScript types + JSON Schema (generated from
  one source, e.g. zod), validator, JSON-Patch helpers. No DOM.
- `@sterling-ui/core` — Lit web components and the `<sterling-surface>` renderer.
- `@sterling-ui/react`, `@sterling-ui/angular` — thin wrappers around `<sterling-surface>`
  (props in, events out). No re-implementation of components.
- `@sterling-ui/mcp` — the Sterling MCP server (official TS MCP SDK, stdio + streamable HTTP).
- `examples/` — React host, Angular host, plain-HTML host, plus a demo "data" MCP with a
  generic fake dataset (e.g. projects/tasks/budgets) to prove the multi-MCP story.

### The screen spec

A versioned JSON tree. Each node: `{ id, type, props, children?, actions? }`.
Data is inlined in `props` (the agent already has it from other MCPs).

- **Layout primitives:** `stack`, `split` (side-by-side master/detail), `layout-grid`
  (page layout, not a data grid), `tabs`, `section`/`panel`.
- **Content components (v1):** `stat`/`metric`, `card`, `list`, `detail` (key-value),
  `chart` (line, bar, area, donut), `timeline`, `callout`/`alert`, `table` (one component
  among many, not the default), form fields + `inline-edit`, `button`/`action-bar`, `text`/`markdown`.
- **Actions:** a node declares named actions (`{ name, label, payload? }`); triggering one
  emits an event carrying `{ screenId, nodeId, action, payload, formValues? }`.
- **Updates:** the agent sends either a full spec or a JSON Patch against the current one,
  so screens change in place rather than re-rendering from scratch.
- Every spec carries `specVersion`; validator rejects unknown types with a useful error
  message aimed at the agent, so it can self-correct.

### The two-way loop

1. User asks the host app's agent something.
2. Agent calls data MCPs, then Sterling MCP (`render_screen` / `update_screen`).
3. Sterling MCP validates and returns the spec (and, later, an MCP Apps UI resource).
4. Host passes the spec to `<sterling-surface>`.
5. User interacts → surface emits a `sterling-action` DOM event (wrappers expose it as
   `onAction` / `(action)`).
6. Host forwards the event to the agent as a message; `@sterling-ui/core` ships a helper
   that serializes the event + relevant screen state into agent-readable text/JSON.
7. Agent responds with a patch or new screen, or calls other MCPs. Loop.

The host owns the agent loop; Sterling owns rendering, the spec, and the MCP.

### Three ways a screen reaches the user (all in v1 — user decision)

One spec, one `<sterling-surface>`, three delivery channels:

1. **Embedded** — an app you build embeds `<sterling-surface>` (React/Angular/HTML) and
   runs its own agent loop (the loop above).
2. **MCP Apps** — for off-the-shelf MCP clients (Claude Desktop, ChatGPT, IDE agents).
   `render_screen`/`update_screen` also return a `ui://sterling/surface` UI resource: a
   bundled, self-contained surface that renders the spec inside the client's sandboxed
   iframe. User actions go back to the agent through the MCP Apps host bridge (as a
   message/tool call), using the same action event shape.
3. **WebMCP** — for agents that live in the browser. The surface registers page-level
   tools (via `navigator.modelContext`) so a browser agent can work the screen directly,
   with no backend: `sterling_get_screen` (spec + revision + user-edited values),
   `sterling_update_screen` (patch with `baseRevision`), `sterling_trigger_action`,
   `sterling_list_components`/`sterling_get_design_guidance` (same content as the MCP server).
   Opt-in per surface (`webmcp` attribute) so hosts control exposure.

The MCP Apps and WebMCP adapters live in their own packages (`@sterling-ui/mcp-apps`,
`@sterling-ui/webmcp`) because both specs are still moving; the core and spec must not
depend on them. Same conflict rules (below) apply on every channel.

### Screen state (my call)

- The Sterling MCP server is **stateless** — no screen store, not even in memory.
  `validate_screen`/`render_screen` validate a full spec; `update_screen` validates the
  patch shape and the node types it introduces.
- The **surface in the host is the source of truth** for the current screen. It holds the
  spec plus a `revision` number that bumps on every applied change (agent patch or user edit).
- Every `sterling-action` event carries `revision` and the current values of any edited
  nodes, so the agent always knows what the user sees.
- Agent patches carry `baseRevision`. If the surface's revision is newer and the patch
  touches a node the user has edited since, the surface rejects the patch and emits a
  `sterling-conflict` event with current state; the host forwards it to the agent to retry.
  Non-overlapping patches apply.

### Design language enforcement (my call)

- `validate_screen` returns **errors** (structure, must fix) and **design warnings**
  (non-blocking lint, phrased for the agent): e.g. screen is only a `table`, no summary/
  `stat` at the top, more than one `table` on a screen, actions only reachable via navigation.
- A small eval harness (fixed prompts → validator + design lint scores, run against
  recorded or live model output) is in scope for v1 as a script, not a CI gate.

### Example agent (my call)

- Examples share one small Node backend that runs the agent loop with a pluggable model
  adapter; default adapter is Claude via the Anthropic SDK (key in server env, never in
  the browser). A second **replay adapter** plays recorded specs/patches so the demo and
  end-to-end tests run deterministically without a model or key.

### Sterling MCP server — tools and resources

- `list_components` — catalog with one-line purpose and *when to use / when not to*.
- `get_component_schema(type)` — props schema + example.
- `get_design_guidance` (also exposed as an MCP prompt/resource) — the design language:
  compose one task-focused screen; lead with what the user must decide; use `table` only
  when comparing many rows; prefer summary + detail + inline actions over navigation.
  **This guidance is the core product, not documentation.**
- `validate_screen(spec)` — returns errors phrased for the agent to fix.
- `render_screen(spec)` / `update_screen(screenId, patch)` — validate and return the
  spec/patch for the host to render.
- `get_screen_examples(intent)` — a few good example specs (overview, review-and-approve,
  compare, edit-in-place) for few-shot grounding.

### Look and theming

- Design tokens as CSS custom properties; light + dark themes; host can override tokens.
- Components are styled inside shadow DOM but themeable via tokens and `::part`.

### Definition of done for v1

The same agent conversation, against the demo data MCP, produces one task-focused screen
(summary + chart + detail + inline action) that renders identically in the React, Angular
and plain-HTML hosts, and a user action round-trips to the agent and updates the screen
via a patch. In addition: the same screen renders in an MCP Apps-capable client from the
Sterling MCP alone, and a browser agent can read and patch an embedded screen via WebMCP.

## Left to the builder

- Chart rendering library (lightweight; must work inside shadow DOM).
- Exact component prop shapes beyond the list above.
- Build tooling (Vite/tsup), test stack, docs site.
- Demo dataset contents.
- npm scope availability (fall back to another scope if `@sterling-ui` is taken).
