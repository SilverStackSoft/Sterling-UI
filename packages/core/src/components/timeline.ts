import { html, css, nothing } from 'lit';
import { TimelineApi } from '@sterling-ui/catalog';
import { SterlingElement } from './base.js';
import { str } from './text.js';

type Item = { time: unknown; title: unknown; body?: unknown; tone?: string };

export class SterlingTimelineElement extends SterlingElement<typeof TimelineApi> {
  protected readonly api = TimelineApi;
  static styles = css`
    :host { display: block; font-family: var(--st-font); color: var(--st-text); }
    [part='title'] { font-weight: 600; font-size: 14px; margin: 0 0 8px; }
    ol { list-style: none; margin: 0; padding: 0; }
    [part='item'] { position: relative; padding: 0 0 14px 22px; }
    [part='item']::before {
      content: ''; position: absolute; left: 5px; top: 14px; bottom: 0; width: 2px; background: var(--st-border);
    }
    [part='item']:last-child::before { display: none; }
    [part='dot'] {
      position: absolute; left: 0; top: 4px; width: 12px; height: 12px; border-radius: 50%;
      background: var(--st-text-muted); box-shadow: 0 0 0 3px var(--st-surface);
    }
    .info [part='dot'] { background: var(--st-accent); }
    .success [part='dot'] { background: var(--st-positive); }
    .warning [part='dot'] { background: var(--st-warning); }
    .danger [part='dot'] { background: var(--st-negative); }
    [part='time'] { font-size: 12px; color: var(--st-text-muted); }
    [part='heading'] { font-size: 14px; font-weight: 500; }
    [part='body'] { font-size: 13px; color: var(--st-text-muted); margin-top: 2px; }
  `;
  render() {
    const p = this.controller?.props;
    if (!p) return nothing;
    const items = (p.items ?? []) as Item[];
    return html`${p.title ? html`<div part="title">${str(p.title)}</div>` : nothing}
      <ol part="timeline">
        ${items.map(
          (i) => html`<li part="item" class=${i.tone ?? 'neutral'}>
            <span part="dot" aria-hidden="true"></span>
            <div part="time">${str(i.time)}</div>
            <div part="heading">${str(i.title)}</div>
            ${i.body ? html`<div part="body">${str(i.body)}</div>` : nothing}
          </li>`,
        )}
      </ol>`;
  }
}

export const TimelineEntry = { ...TimelineApi, tagName: 'sterling-timeline', element: SterlingTimelineElement };
