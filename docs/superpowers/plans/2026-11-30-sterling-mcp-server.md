# Sterling MCP Server Implementation Plan (Plan 3 of 7)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A stateless MCP server that teaches any agent to build good Sterling screens: component catalog, design guidance, validation with agent-facing fixes, example screens, and render/update tools that return valid A2UI messages.

**Architecture:** DOM-free logic moves into `@sterling-ui/catalog` (catalog id, API list, schema-only catalog built from A2UI's basic v1 catalog, `validateScreen`, guidance text, example screens). `@sterling-ui/mcp` wraps it with the official TS SDK (`McpServer.registerTool`), over stdio (default) or streamable HTTP (`--http <port>`, stateless). The playground gains `?example=<name>` and a `window.sterlingPlayground.show(messages)` hook so browser tests can render what the server returns.

**Tech Stack:** `@modelcontextprotocol/sdk@1.32.2`, Zod 3.25, `tsx` to run TypeScript in Node, Vitest (in-memory client↔server), Playwright.

**Spec:** `docs/superpowers/specs/2026-11-30-sterling-ui-design.md` (section "Sterling MCP server").

## Global Constraints

- Plan 1/2 constraints apply (generic, A2UI wire format, browser-proven).
- Server is stateless: no screen store.
- Tool names: `list_components`, `get_component_schema`, `get_design_guidance`, `validate_screen`, `render_screen`, `update_screen`, `get_screen_examples`. Also prompt `design_screen` and resource `sterling://guidance`.
- `update_screen` takes `baseRevision` as an argument (A2UI 1.0 has no metadata on updates) and returns it beside the messages.
- `SterlingError` is internal: never listed to agents.
- Errors and warnings are phrased for the agent and include a concrete fix.

## Review Focus

- `render_screen` with a structural error → returns `isError: true` and the errors, never "valid" messages. (Task 3)
- `update_screen` that references components defined in an earlier message → not flagged as dangling. (Task 1)
- Message for a different `surfaceId` in `update_screen` → error. (Task 3)
- Agent passes messages as a JSON **string** instead of an array → accepted and parsed. (Task 3)
- Every example screen renders in the browser with zero lint warnings and no error boxes. (Task 4)

---

### Task 1: DOM-free catalog + `validateScreen`

**Files:** `packages/catalog/src/catalog.ts` (`STERLING_CATALOG_ID`, `STERLING_APIS`, `createSchemaCatalog()`), `packages/catalog/src/validate.ts`, `packages/catalog/test/validate.test.ts`; modify `packages/core/src/catalog.ts` to import the id from the catalog package.

**Interfaces:**
- `validateScreen(messages: unknown[], opts?: { partial?: boolean }): ScreenReport` where `ScreenReport = { valid: boolean; errors: ScreenIssue[]; warnings: LintWarning[] }`, `ScreenIssue = { code: 'invalid-message' | 'unknown-component' | 'invalid-props' | 'missing-root' | 'dangling-child' | 'missing-create-surface'; componentId?: string; message: string; fix: string }`.
- Checks: each message against A2UI `AgentToRendererMessageSchema`; each component type exists (excluding `SterlingError`) and props pass its schema (ignoring `@`-keys); unless `partial`: a `createSurface`, a `root` component, and every child id referenced exists. Warnings = `lintScreen`.

- [ ] **Step 1:** Vitest: one test per error code, a clean screen (`valid: true`), `partial` skips root/dangling/createSurface checks, warnings come from lint.
- [ ] **Step 2–4:** FAIL → implement → PASS (`npm run test:unit`), browser suite still green.
- [ ] **Step 5:** Commit `feat(catalog): DOM-free schema catalog and validateScreen`.

### Task 2: Guidance, component guide, example screens

**Files:** `packages/catalog/src/guidance.ts` (`DESIGN_GUIDANCE: string` markdown, `componentGuide(): { name: string; summary: string; source: 'sterling' | 'a2ui-basic' }[]`), `packages/catalog/src/examples/{overview,review-approve,compare,edit-in-place}.json` + `examples/index.ts` (`SCREEN_EXAMPLES: Record<string, { intent: string; description: string; messages: unknown[] }>`); playground `?example=<name>` and `window.sterlingPlayground.show(messages)`.

- [ ] **Step 1:** Vitest: every example passes `validateScreen` with zero errors and zero warnings; `componentGuide` has every catalog component except `SterlingError`, each with a non-empty summary. Browser: `every example renders without error boxes and with zero lint warnings` (loop over names) + screenshots.
- [ ] **Step 2–4:** FAIL → write guidance + examples (overview reuses Project Atlas) → PASS; look at screenshots.
- [ ] **Step 5:** Commit `feat(catalog): design guidance and example screens`.

### Task 3: MCP server and tools

**Files:** `packages/mcp/src/server.ts` (`createSterlingServer(): McpServer`), `packages/mcp/src/cli.ts`, `packages/mcp/test/server.test.ts` (InMemoryTransport).

**Interfaces:** tools as in Global Constraints. Every tool returns a short text summary plus `structuredContent`. `messages` input accepts an array or a JSON string. `render_screen({ messages })` → errors ⇒ `isError: true`; else `{ catalogId, messages, warnings }`. `update_screen({ surfaceId, messages, baseRevision? })` validates with `partial: true`, rejects any message for another surface, returns `{ surfaceId, baseRevision, messages, warnings }`. `get_component_schema({ name })` returns the component's JSON Schema from the catalog's `toJson()`. `get_screen_examples({ intent? })` filters by name/intent.

- [ ] **Step 1:** Vitest: lists exactly the 7 tools; each tool's happy path; Review Focus cases (render error ⇒ isError, wrong surface, JSON string input); prompt and resource readable.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat(mcp): Sterling MCP server`.

### Task 4: Real transports, proven in the browser

**Files:** `tests/browser/mcp.spec.ts`, root script `"mcp": "tsx packages/mcp/src/cli.ts"`, README "Use with an agent" section (Claude Code / Claude Desktop config snippets).

- [ ] **Step 1:** Playwright (Node side uses the SDK client): `stdio server: render_screen output renders in the browser` (spawn `tsx cli.ts`, get the overview example, render_screen, `show()` it, assert stats/table visible, zero lint, screenshot); `http server lists tools` (spawn with `--http 0`-style port, connect `StreamableHTTPClientTransport`); `validate_screen reports a broken screen` (unknown component → error with fix).
- [ ] **Step 2–4:** FAIL → implement CLI flags + README → PASS; look at screenshot.
- [ ] **Step 5:** Commit `feat(mcp): stdio and HTTP transports, browser-proven`.
