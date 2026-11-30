import { html, css, nothing } from 'lit';
import { SterlingElement } from './base.js';
import { StatApi } from '@sterling-ui/catalog';
import { str } from './text.js';

export class SterlingStatElement extends SterlingElement<typeof StatApi> {
  protected readonly api = StatApi;
  static styles = css`
    :host { display: block; flex: 1 1 160px; min-width: 0; }
    .stat {
      background: var(--st-surface);
      border: 1px solid var(--st-border);
      border-radius: var(--st-radius);
      padding: 12px 16px;
      font-family: var(--st-font);
    }
    [part='label'] { color: var(--st-text-muted); font-size: 13px; }
    [part='value'] { color: var(--st-text); font-size: 28px; font-weight: 600; line-height: 1.2; margin: 4px 0; min-height: 1.2em; font-variant-numeric: tabular-nums; }
    [part='delta'] { font-size: 13px; font-weight: 500; color: var(--st-text-muted); }
    [part='delta'].up { color: var(--st-positive); }
    [part='delta'].down { color: var(--st-negative); }
    [part='caption'] { color: var(--st-text-muted); font-size: 12px; margin-top: 2px; }
  `;
  render() {
    const p = this.controller?.props;
    if (!p) return nothing;
    return html`<div class="stat" part="stat">
      <div part="label">${str(p.label)}</div>
      <div part="value">${str(p.value)}</div>
      ${p.delta ? html`<div part="delta" class=${p.trend ?? 'flat'}>${str(p.delta)}</div>` : nothing}
      ${p.caption ? html`<div part="caption">${str(p.caption)}</div>` : nothing}
    </div>`;
  }
}

export const StatEntry = { ...StatApi, tagName: 'sterling-stat', element: SterlingStatElement };
