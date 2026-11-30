import { html, css, nothing } from 'lit';
import { TableApi } from '@sterling-ui/catalog';
import { SterlingElement } from './base.js';
import { str } from './text.js';

type Row = Record<string, unknown>;
type Column = { key: string; label: string; align?: 'start' | 'end' };

function compare(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return str(a).localeCompare(str(b), undefined, { numeric: true, sensitivity: 'base' });
}

export class SterlingTableElement extends SterlingElement<typeof TableApi> {
  protected readonly api = TableApi;
  static properties = { sortKey: { state: true }, sortDir: { state: true } };
  declare sortKey?: string;
  declare sortDir?: 'ascending' | 'descending';

  static styles = css`
    :host { display: block; font-family: var(--st-font); color: var(--st-text); min-width: 0; overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    caption { text-align: start; font-weight: 600; padding: 0 0 8px; }
    th {
      text-align: start; font-weight: 500; font-size: 12px; color: var(--st-text-muted);
      padding: 6px 10px; border-bottom: 1px solid var(--st-border); cursor: pointer; user-select: none; white-space: nowrap;
    }
    th[aria-sort='ascending']::after { content: ' ▲'; font-size: 9px; }
    th[aria-sort='descending']::after { content: ' ▼'; font-size: 9px; }
    td { padding: 8px 10px; border-bottom: 1px solid var(--st-border); }
    .end { text-align: end; font-variant-numeric: tabular-nums; }
    tbody tr { cursor: pointer; outline: none; }
    tbody tr:hover, tbody tr:focus-visible { background: color-mix(in srgb, var(--st-accent) 6%, transparent); }
    tbody tr[aria-selected='true'] { background: color-mix(in srgb, var(--st-accent) 14%, transparent); }
    [part='empty'] { text-align: center; color: var(--st-text-muted); padding: 16px; cursor: default; }
  `;

  private sorted(rows: { row: Row; index: number }[]): { row: Row; index: number }[] {
    if (!this.sortKey) return rows;
    const k = this.sortKey;
    const dir = this.sortDir === 'descending' ? -1 : 1;
    return [...rows].sort((a, b) => dir * compare(a.row[k], b.row[k]));
  }

  private sortBy(key: string): void {
    this.sortDir = this.sortKey === key && this.sortDir === 'ascending' ? 'descending' : 'ascending';
    this.sortKey = key;
  }

  private select(key: string): void {
    const p = this.controller?.props;
    if (!p) return;
    p.setSelected?.(key);
    void p.action?.();
  }

  render() {
    const p = this.controller?.props;
    if (!p) return nothing;
    const columns = (p.columns ?? []) as Column[];
    const rows = Array.isArray(p.rows) ? (p.rows as Row[]) : [];
    const keyField = p.rowKey ?? 'id';
    const selected = str(p.selected);
    return html`<table part="table">
      ${p.caption ? html`<caption>${str(p.caption)}</caption>` : nothing}
      <thead>
        <tr>
          ${columns.map(
            (c) => html`<th
              class=${c.align === 'end' ? 'end' : ''}
              aria-sort=${this.sortKey === c.key ? this.sortDir! : 'none'}
              tabindex="0"
              @click=${() => this.sortBy(c.key)}
              @keydown=${(e: KeyboardEvent) => e.key === 'Enter' && this.sortBy(c.key)}
            >${c.label}</th>`,
          )}
        </tr>
      </thead>
      <tbody>
        ${rows.length === 0
          ? html`<tr><td part="empty" colspan=${columns.length}>${p.emptyText ?? 'Nothing to show'}</td></tr>`
          : this.sorted(rows.map((row, index) => ({ row, index }))).map(({ row: r, index }) => {
              const key = str(r[keyField] ?? index);
              return html`<tr
                part="row"
                tabindex="0"
                aria-selected=${selected !== '' && selected === key ? 'true' : 'false'}
                @click=${() => this.select(key)}
                @keydown=${(e: KeyboardEvent) => e.key === 'Enter' && this.select(key)}
              >
                ${columns.map((c) => html`<td class=${c.align === 'end' ? 'end' : ''}>${str(r[c.key])}</td>`)}
              </tr>`;
            })}
      </tbody>
    </table>`;
  }
}

export const TableEntry = { ...TableApi, tagName: 'sterling-table', element: SterlingTableElement };
