import '@sterling-ui/core';
import { lintScreen } from '@sterling-ui/catalog';

const params = new URLSearchParams(location.search);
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

async function load(): Promise<void> {
  const res = await fetch(`/fixtures/${encodeURIComponent(fixture)}.json`);
  if (!res.ok) {
    host.textContent = `Fixture "${fixture}" not found`;
    return;
  }
  const messages = await res.json();
  const surface = document.createElement('sterling-surface') as HTMLElement & {
    processMessages(m: unknown[]): void;
  };
  surface.addEventListener('sterling-action', (e) => {
    actionLog.textContent += JSON.stringify((e as CustomEvent).detail) + '\n';
  });
  surface.addEventListener('sterling-conflict', (e) => {
    actionLog.textContent += JSON.stringify({ conflict: (e as CustomEvent).detail }) + '\n';
  });
  host.appendChild(surface);
  surface.processMessages(messages);
  renderLint(messages);
  host.dataset.fixture = fixture;
}

void load();
