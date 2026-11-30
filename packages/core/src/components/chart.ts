import { html, svg, css, nothing, type TemplateResult } from 'lit';
import { ChartApi } from '@sterling-ui/catalog';
import { SterlingElement } from './base.js';
import { str } from './text.js';

type Series = { name: string; values: number[] };

/** Charts are drawn at the element's real pixel width so text never scales up. */
const H = 200;
const PAD = { l: 52, r: 12, t: 10, b: 26 };
const color = (i: number) => `var(--st-chart-${(i % 6) + 1})`;
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const fmt = (v: number, unit = '') => {
  const n = Math.abs(v) >= 1000 ? `${Math.round(v / 100) / 10}k` : `${Math.round(v * 100) / 100}`;
  return unit ? `${n} ${unit}` : n;
};

interface Plot {
  w: number;
  pw: number;
  ph: number;
  ticks: number[];
  y(v: number): number;
}

/** A "nice" step (1, 2, 2.5 or 5 x 10^n) giving about four intervals. */
function niceStep(range: number): number {
  const raw = range / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
}

function plot(w: number, series: Series[]): Plot {
  const all = series.flatMap((s) => s.values.map(num));
  let min = Math.min(0, ...all);
  let max = Math.max(0, ...all);
  if (max === min) max = min + 1;
  const step = niceStep(max - min);
  min = Math.floor(min / step) * step;
  max = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let t = min; t <= max + step / 2; t += step) ticks.push(Math.round(t / step) * step);
  const pw = Math.max(40, w - PAD.l - PAD.r);
  const ph = H - PAD.t - PAD.b;
  return { w, pw, ph, ticks, y: (v) => PAD.t + ((max - num(v)) / (max - min)) * ph };
}

const xAt = (p: Plot, i: number, n: number) => (n <= 1 ? PAD.l + p.pw / 2 : PAD.l + (i * p.pw) / (n - 1));

function axes(p: Plot, labels: string[], unit: string | undefined, band: boolean) {
  const n = labels.length;
  const step = Math.max(1, Math.ceil((n * 56) / p.pw));
  return svg`
    ${p.ticks.map(
      (t) => svg`<line class="grid" x1=${PAD.l} x2=${p.w - PAD.r} y1=${p.y(t)} y2=${p.y(t)}></line>
        <text class="tick" x=${PAD.l - 6} y=${p.y(t) + 4} text-anchor="end">${fmt(t, unit)}</text>`,
    )}
    ${labels.map((l, i) =>
      i % step
        ? nothing
        : svg`<text class="tick" x=${band ? PAD.l + (i + 0.5) * (p.pw / n) : xAt(p, i, n)} y=${H - 6}
            text-anchor="middle">${l}</text>`,
    )}`;
}

function bars(p: Plot, labels: string[], series: Series[]) {
  const band = p.pw / Math.max(1, labels.length);
  const pad = band * 0.18;
  const bw = (band - 2 * pad) / series.length;
  const y0 = p.y(0);
  return series.map((ser, si) =>
    labels.map((_, i) => {
      const y = p.y(ser.values[i]);
      return svg`<rect part="bar" style="fill:${color(si)}" x=${PAD.l + i * band + pad + si * bw}
        y=${Math.min(y, y0)} width=${Math.max(1, bw - 2)} height=${Math.abs(y - y0)} rx="2"></rect>`;
    }),
  );
}

function lines(p: Plot, labels: string[], series: Series[], area: boolean) {
  const n = labels.length;
  const y0 = p.y(0);
  return series.map((ser, si) => {
    const d = `M${labels.map((_, i) => `${xAt(p, i, n)},${p.y(ser.values[i])}`).join(' L')}`;
    return svg`
      ${area
        ? svg`<path part="area" style="fill:${color(si)}" fill-opacity="0.18"
            d=${`${d} L${xAt(p, n - 1, n)},${y0} L${xAt(p, 0, n)},${y0} Z`}></path>`
        : nothing}
      <path part="line" style="stroke:${color(si)}" fill="none" stroke-width="2.5"
        stroke-linejoin="round" d=${d}></path>`;
  });
}

function donut(w: number, labels: string[], values: number[]) {
  const cx = w / 2;
  const cy = H / 2;
  const r = H / 2 - 8;
  const ri = r * 0.62;
  const safe = labels.map((_, i) => Math.max(0, num(values[i])));
  const total = safe.reduce((a, b) => a + b, 0) || 1;
  const at = (rad: number, a: number) => `${cx + rad * Math.cos(a)},${cy + rad * Math.sin(a)}`;
  let a0 = -Math.PI / 2;
  return safe.map((v, i) => {
    const sweep = Math.min((v / total) * Math.PI * 2, Math.PI * 2 - 1e-4);
    const a1 = a0 + sweep;
    const large = sweep > Math.PI ? 1 : 0;
    const d = `M${at(r, a0)} A${r},${r} 0 ${large} 1 ${at(r, a1)} L${at(ri, a1)} A${ri},${ri} 0 ${large} 0 ${at(ri, a0)} Z`;
    a0 = a1;
    return svg`<path part="slice" style="fill:${color(i)}" d=${d}></path>`;
  });
}

export class SterlingChartElement extends SterlingElement<typeof ChartApi> {
  protected readonly api = ChartApi;
  static properties = { width: { state: true } };
  declare width: number;
  private resizer?: ResizeObserver;

  static styles = css`
    :host { display: block; position: relative; font-family: var(--st-font); color: var(--st-text); min-width: 0; }
    [part='title'] { font-weight: 600; font-size: 14px; margin: 0 0 8px; }
    svg { width: 100%; height: ${H}px; display: block; overflow: visible; }
    .grid { stroke: var(--st-border); stroke-width: 1; }
    .tick { fill: var(--st-text-muted); font-size: 11px; }
    [part='legend'] {
      display: flex; flex-wrap: wrap; gap: 4px 16px; margin: 8px 0 0; padding: 0;
      list-style: none; font-size: 12px; color: var(--st-text-muted);
    }
    [part='legend'] li { display: flex; align-items: center; gap: 6px; }
    .swatch { width: 10px; height: 10px; border-radius: 2px; }
    [part='data'] { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  `;

  connectedCallback(): void {
    super.connectedCallback();
    this.width = this.clientWidth || 600;
    this.resizer = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      if (w > 0 && w !== this.width) this.width = w;
    });
    this.resizer.observe(this);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.resizer?.disconnect();
  }

  render() {
    const props = this.controller?.props;
    if (!props) return nothing;
    const w = this.width || 600;
    const labels = (props.labels ?? []) as string[];
    const series = ((props.series ?? []) as Series[]).map((s) => ({ name: s.name, values: s.values ?? [] }));
    const title = str(props.title);
    const isDonut = props.type === 'donut';
    const legend = isDonut ? labels : series.map((s) => s.name);
    let body: unknown;
    if (isDonut) {
      body = donut(w, labels, series[0]?.values ?? []);
    } else {
      const p = plot(w, series);
      const isBar = props.type === 'bar';
      body = svg`${axes(p, labels, props.unit, isBar)}${
        isBar ? bars(p, labels, series) : lines(p, labels, series, props.type === 'area')
      }`;
    }
    return html`${title ? html`<div part="title">${title}</div>` : nothing}
      <svg part="chart" role="img" aria-label=${title || 'Chart'} viewBox="0 0 ${w} ${H}">${body}</svg>
      ${legend.length > 1 || isDonut
        ? html`<ul part="legend">
            ${legend.map(
              (name, i) => html`<li><span class="swatch" style="background:${color(i)}"></span>${name}</li>`,
            )}
          </ul>`
        : nothing}
      ${this.dataTable(labels, series)}`;
  }

  private dataTable(labels: string[], series: Series[]): TemplateResult {
    return html`<table part="data">
      <thead>
        <tr><th></th>${series.map((s) => html`<th>${s.name}</th>`)}</tr>
      </thead>
      <tbody>
        ${labels.map(
          (l, i) => html`<tr><th>${l}</th>${series.map((s) => html`<td>${s.values[i] ?? ''}</td>`)}</tr>`,
        )}
      </tbody>
    </table>`;
  }
}

export const ChartEntry = { ...ChartApi, tagName: 'sterling-chart', element: SterlingChartElement };
