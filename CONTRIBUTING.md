# Contributing to Sterling UI

Thanks for helping. Sterling UI is early, so issues and ideas are as welcome as code.

## Ground rules

- **No business logic.** Sterling is generic. Components describe *how* to show things,
  never a specific domain.
- **One task, one screen.** New components should help an agent build task-focused
  screens, not more grids. Explain when to use a component, and when not to, in its
  schema description.
- **A2UI is the wire format.** Don't invent new message types. Sterling-only data goes in
  A2UI `@metadata` / extension fields.
- **Every change is proven in a real browser.** Add a Playwright test that renders the
  change, and look at the screenshot it saves before opening a PR.

## Setup

```bash
npm install
npx playwright install chromium
npm run dev            # playground at http://localhost:5173/?fixture=project-overview
npm run test:unit      # Vitest
npm run test:browser   # Playwright (Chromium); screenshots in test-results/screens/
```

Requires Node 22 or newer.

## Adding a component

1. Define the API (Zod, A2UI v1.0) in `packages/catalog/src/components/<name>.ts` and
   export it from `packages/catalog/src/index.ts`.
2. Write the element in `packages/core/src/components/<name>.ts`. It extends
   `SterlingElement` and reads only `--st-*` tokens.
3. Register it in `packages/core/src/catalog.ts`.
4. Add a fixture in `examples/html/public/fixtures/` and a spec in `tests/browser/`.
   Cover light, dark and 375px widths wherever layout matters.

## Pull requests

- Keep each PR focused, and describe what changed and why.
- Tests must pass in CI (unit + browser).
- Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`,
  `docs:`, `chore:`).

By contributing you agree that your contributions are licensed under the MIT License.
