import { html, css, nothing } from 'lit';
import { SterlingElement } from './base.js';
import { SplitApi } from '@sterling-ui/catalog';

export class SterlingSplitElement extends SterlingElement<typeof SplitApi> {
  protected readonly api = SplitApi;
  static styles = css`
    :host { display: block; container-type: inline-size; }
    .split { display: grid; gap: var(--st-gap); grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; }
    .r21 { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); }
    .r12 { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); }
    @container (max-width: 719px) {
      .split, .r21, .r12 { grid-template-columns: minmax(0, 1fr); }
    }
    [part='primary'], [part='secondary'] { min-width: 0; }
  `;
  render() {
    const p = this.controller?.props;
    if (!p) return nothing;
    const cls = p.ratio === '2:1' ? 'r21' : p.ratio === '1:2' ? 'r12' : '';
    return html`<div class="split ${cls}">
      <div part="primary">${p.primary ? this.renderNode(p.primary) : nothing}</div>
      <div part="secondary">${p.secondary ? this.renderNode(p.secondary) : nothing}</div>
    </div>`;
  }
}

export const SplitEntry = { ...SplitApi, tagName: 'sterling-split', element: SterlingSplitElement };
