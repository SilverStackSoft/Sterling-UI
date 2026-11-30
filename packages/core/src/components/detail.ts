import { html, css, nothing } from 'lit';
import { SterlingElement } from './base.js';
import { DetailApi } from '@sterling-ui/catalog';
import { str } from './text.js';

export class SterlingDetailElement extends SterlingElement<typeof DetailApi> {
  protected readonly api = DetailApi;
  static styles = css`
    :host { display: block; font-family: var(--st-font); color: var(--st-text); }
    [part='title'] { font-weight: 600; font-size: 15px; margin: 0 0 8px; }
    dl { display: grid; grid-template-columns: minmax(96px, max-content) 1fr; gap: 6px 16px; margin: 0; }
    dt { color: var(--st-text-muted); font-size: 13px; }
    dd { margin: 0; font-size: 14px; overflow-wrap: anywhere; }
  `;
  render() {
    const p = this.controller?.props;
    if (!p) return nothing;
    const items = (p.items ?? []) as { label: unknown; value: unknown }[];
    return html`${p.title ? html`<div part="title">${str(p.title)}</div>` : nothing}
      <dl part="list">
        ${items.map((i) => html`<dt>${str(i.label)}</dt><dd>${str(i.value)}</dd>`)}
      </dl>`;
  }
}

export const DetailEntry = { ...DetailApi, tagName: 'sterling-detail', element: SterlingDetailElement };
