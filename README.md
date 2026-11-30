# Sterling UI

[![CI](https://github.com/SilverStackSoft/Sterling-UI/actions/workflows/ci.yml/badge.svg)](https://github.com/SilverStackSoft/Sterling-UI/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

**Agent-first UI. Screens built by AI, not grids.**

Most business apps are grids, so a single task ends up spread over three screens.
Sterling UI lets an AI agent build **one screen per task**, live, from the data it
already has. It shows a summary, a chart, the detail and the actions together, and it
keeps working with the screen as the user clicks and edits.

> **Status: early (pre-1.0).** The foundation is in place: the renderer, the first
> components, design lint and the playground. The MCP server, React/Angular wrappers,
> MCP Apps and WebMCP are next (see the [roadmap](#roadmap)). Nothing is on npm yet.

## Try it

```bash
npm install
npm run dev
# open http://localhost:5173/?fixture=project-overview
```

Every fixture in `examples/html/public/fixtures` is a list of A2UI messages, the kind
an agent would send. Example screens are at `?example=overview`, `review-approve`,
`compare` and `edit-in-place`. The playground shows the actions the screen sends back and
the design-lint warnings. Run the tests with `npm run test:unit` and `npm run test:browser`
(Playwright drives a real Chromium).

## Use with an agent (Sterling MCP)

The Sterling MCP server teaches an agent the components and design rules, checks its
screens, and returns valid A2UI messages. It keeps no state.

```bash
npm run -s mcp       # stdio (-s keeps npm's banner off stdout, which belongs to MCP)
npm run mcp:http     # streamable HTTP at http://localhost:3333/mcp
```

Claude Code: `claude mcp add sterling -- npx tsx /path/to/Sterling-UI/packages/mcp/src/cli.ts`

Claude Desktop (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "sterling": { "command": "npx", "args": ["tsx", "/path/to/Sterling-UI/packages/mcp/src/cli.ts"] }
  }
}
```

The server's tools are:
- `list_components`
- `get_component_schema`
- `get_design_guidance`
- `validate_screen`
- `render_screen`
- `update_screen`: pass the user's last `revision` as `baseRevision`
- `get_screen_examples`

It also provides a `design_screen` prompt and a `sterling://guidance` resource. Until the
MCP Apps bundle ships, your app renders the messages that `render_screen` returns with
`<sterling-surface>`.

Your app connects the two sides. It passes the screen to the surface, and passes user
actions and conflicts back to the agent:

```js
// render_screen / update_screen result → screen
surface.processMessages(result.structuredContent.messages, {
  baseRevision: result.structuredContent.baseRevision, // update_screen only
});
// user action → agent (carries metadata.extensions.sterling = { revision, edits })
surface.addEventListener('sterling-action', (e) => sendToAgent(e.detail));
// the agent's update would have overwritten a user edit; it was dropped
surface.addEventListener('sterling-conflict', (e) => sendToAgent({ conflict: e.detail }));
```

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

## Roadmap

- [x] Foundation: `<sterling-surface>`, tokens, Stat / Detail / Callout / Split / Section, design lint
- [x] Chart, Timeline, Table, InlineEdit, ActionBar, plus handling for agent and user editing the same thing
- [x] Sterling MCP server (catalog, design guidance, validation)
- [ ] React and Angular wrappers, example agent backend
- [ ] MCP Apps bundle
- [ ] WebMCP adapter
- [ ] Docs site with a live demo

The design is in [`docs/superpowers/specs`](docs/superpowers/specs/2026-11-30-sterling-ui-design.md).

## Contributing

Ideas, issues and PRs are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) and
please follow the [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues
privately, as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
