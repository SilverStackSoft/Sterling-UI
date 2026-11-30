# Sterling UI

**Agent-first UI. Screens built by AI, not grids.**

Most business apps are grids, so a single task ends up spread over three screens.
Sterling UI lets an AI agent build **one screen per task**, live, from the data it
already has. It shows a summary, a chart, the detail and the actions together, and it
keeps working with the screen as the user clicks and edits.

> Status: early design. Nothing is published yet. See the
> [design spec](docs/superpowers/specs/2026-11-30-sterling-ui-design.md).

## Try it

```bash
npm install
npm run dev
# open http://localhost:5173/?fixture=project-overview
```

Every fixture in `examples/html/public/fixtures` is a list of A2UI messages, the kind
an agent would send. The playground shows the actions the screen sends back and the
design-lint warnings. Run the tests with `npm run test:unit` and `npm run test:browser`
(Playwright drives a real Chromium).

## How it works

```
 user ──asks──▶ agent ──calls──▶ any MCP servers (your data)
                  │
                  ├──calls──▶ Sterling MCP   (components, design rules, validation)
                  │
                  └──A2UI───▶ <sterling-surface>  ──user actions──▶ agent
```

- **Speaks A2UI.** Sterling uses the open [A2UI](https://github.com/google/A2UI) format
  instead of a new one, and adds an enterprise component catalog on top.
- **Design language included.** The Sterling MCP gives the agent rules for building good
  screens and checks each screen it builds. It warns on grid-only screens.
- **Two-way.** User edits and actions go back to the agent. If the agent and the user
  change the same thing, Sterling detects the conflict instead of silently overwriting.

## Runs everywhere

| Where | How |
|---|---|
| React / Angular / plain HTML | embed `<sterling-surface>` (web components) |
| Claude, ChatGPT, VS Code, Cursor… | MCP Apps: the Sterling MCP ships its own UI |
| In-browser agents | WebMCP: the screen exposes tools the agent can call (experimental) |

## Packages (planned)

| Package | What |
|---|---|
| `@sterling-ui/catalog` | A2UI component catalog + design lint rules |
| `@sterling-ui/core` | Lit web components + `<sterling-surface>` |
| `@sterling-ui/react` · `@sterling-ui/angular` | thin wrappers |
| `@sterling-ui/mcp` | the Sterling MCP server |
| `@sterling-ui/mcp-apps` | the MCP App bundle |
| `@sterling-ui/webmcp` | WebMCP adapter |

## Principles

- One task, one screen.
- Use a table only when the user is comparing many rows.
- No business logic. Sterling is generic and you bring your own data MCPs.
- Works with any framework and any agent that speaks MCP.

## License

MIT
