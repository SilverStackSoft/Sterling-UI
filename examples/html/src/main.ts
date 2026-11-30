const params = new URLSearchParams(location.search);
const fixture = params.get('fixture') ?? 'hello';
const host = document.getElementById('surface-host')!;

async function load(): Promise<void> {
  const res = await fetch(`/fixtures/${encodeURIComponent(fixture)}.json`);
  if (!res.ok) {
    host.textContent = `Fixture "${fixture}" not found`;
    return;
  }
  await res.json();
  host.dataset.fixture = fixture;
}

void load();
