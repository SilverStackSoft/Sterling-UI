import { html, css, nothing } from 'lit';
import { SterlingElement } from './base.js';
import { SectionApi } from '@sterling-ui/catalog';
import { str } from './text.js';

export class SterlingSectionElement extends SterlingElement<typeof SectionApi> {
  protected readonly api = SectionApi;
  static styles = css`
    :host { display: block; font-family: var(--st-font); color: var(--st-text); }
    header { margin-bottom: 12px; }
    [part='title'] { font-size: 20px; font-weight: 600; margin: 0; }
    [part='description'] { color: var(--st-text-muted); font-size: 14px; margin: 4px 0 0; }
  `;
  render() {
    const p = this.controller?.props;
    if (!p) return nothing;
    return html`<section>
      <header>
        <h2 part="title">${str(p.title)}</h2>
        ${p.description ? html`<p part="description">${str(p.description)}</p>` : nothing}
      </header>
      ${p.child ? this.renderNode(p.child) : nothing}
    </section>`;
  }
}

export const SectionEntry = { ...SectionApi, tagName: 'sterling-section', element: SterlingSectionElement };
