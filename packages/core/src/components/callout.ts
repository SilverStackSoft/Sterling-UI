import { html, css, nothing } from 'lit';
import { SterlingElement } from './base.js';
import { CalloutApi } from '@sterling-ui/catalog';
import { str } from './text.js';

export class SterlingCalloutElement extends SterlingElement<typeof CalloutApi> {
  protected readonly api = CalloutApi;
  static styles = css`
    :host { display: block; font-family: var(--st-font); }
    [part='callout'] {
      --tone: var(--st-accent);
      display: flex; gap: 12px; align-items: center; justify-content: space-between; flex-wrap: wrap;
      border: 1px solid var(--st-border);
      border-left: 4px solid var(--tone);
      border-radius: var(--st-radius);
      background: color-mix(in srgb, var(--tone) 8%, var(--st-surface));
      padding: 12px 16px;
      color: var(--st-text);
    }
    .success { --tone: var(--st-positive); }
    .warning { --tone: var(--st-warning); }
    .danger { --tone: var(--st-negative); }
    [part='title'] { font-weight: 600; font-size: 14px; }
    [part='body'] { font-size: 13px; color: var(--st-text-muted); margin-top: 2px; }
    button {
      font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
      border: 1px solid var(--tone); color: var(--st-text); background: var(--st-surface);
      border-radius: calc(var(--st-radius) - 2px); padding: 6px 12px;
    }
    button:hover { background: color-mix(in srgb, var(--tone) 15%, var(--st-surface)); }
  `;
  render() {
    const p = this.controller?.props;
    if (!p) return nothing;
    const role = p.tone === 'danger' || p.tone === 'warning' ? 'alert' : 'status';
    return html`<div part="callout" class=${p.tone} role=${role}>
      <div>
        <div part="title">${str(p.title)}</div>
        ${p.body ? html`<div part="body">${str(p.body)}</div>` : nothing}
      </div>
      ${p.action
        ? html`<button part="action" @click=${p.action}>${str(p.actionLabel) || 'Open'}</button>`
        : nothing}
    </div>`;
  }
}

export const CalloutEntry = { ...CalloutApi, tagName: 'sterling-callout', element: SterlingCalloutElement };
