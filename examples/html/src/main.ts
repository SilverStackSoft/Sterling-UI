import '@sterling-ui/core';
import { lintScreen, SCREEN_EXAMPLES } from '@sterling-ui/catalog';

type SurfaceEl = HTMLElement & { processMessages(m: unknown[]): void; messages: unknown[] };

const params = new URLSearchParams(location.search);
const example = params.get('example');
const fixture = params.get('fixture') ?? 'hello';
const host = document.getElementById('surface-host')!;
const actionLog = document.getElementById('action-log')!;
const lint = document.getElementById('lint')!;

function renderLint(messages: unknown[]): void {
  const warnings = lintScreen(messages as never);
  lint.replaceChildren(
    ...warnings.map((w) => {
      const li = document.createElement('li');
      li.dataset.rule = w.rule;
      li.textContent = `${w.rule}: ${w.message} ${w.suggestion}`;
      return li;
    }),
  );
  lint.dataset.count = String(warnings.length);
}

function createSurface(): SurfaceEl {
  const surface = document.createElement('sterling-surface') as SurfaceEl;
  surface.addEventListener('sterling-action', (e) => {
    actionLog.textContent += JSON.stringify((e as CustomEvent).detail) + '\n';
  });
  surface.addEventListener('sterling-conflict', (e) => {
    actionLog.textContent += JSON.stringify({ conflict: (e as CustomEvent).detail }) + '\n';
  });
  host.appendChild(surface);
  return surface;
}

async function loadMessages(): Promise<{ name: string; messages: unknown[] } | undefined> {
  if (example) {
    const ex = SCREEN_EXAMPLES[example];
    return ex ? { name: example, messages: ex.messages } : undefined;
  }
  const res = await fetch(`/fixtures/${encodeURIComponent(fixture)}.json`);
  return res.ok ? { name: fixture, messages: await res.json() } : undefined;
}

async function load(): Promise<void> {
  const loaded = await loadMessages();
  if (!loaded) {
    host.textContent = `"${example ?? fixture}" not found`;
    return;
  }
  const surface = createSurface();
  surface.processMessages(loaded.messages);
  renderLint(loaded.messages);
  host.dataset.fixture = loaded.name;

  /** Test hook: replace the screen with messages from elsewhere (e.g. the MCP server). */
  (window as unknown as { sterlingPlayground: unknown }).sterlingPlayground = {
    show(messages: unknown[]) {
      actionLog.textContent = '';
      surface.messages = messages;
      renderLint(messages);
    },
  };
}

void load();
