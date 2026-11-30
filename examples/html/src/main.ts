import '@sterling-ui/core';

const params = new URLSearchParams(location.search);
const fixture = params.get('fixture') ?? 'hello';
const host = document.getElementById('surface-host')!;
const actionLog = document.getElementById('action-log')!;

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
  host.appendChild(surface);
  surface.processMessages(messages);
  host.dataset.fixture = fixture;
}

void load();
