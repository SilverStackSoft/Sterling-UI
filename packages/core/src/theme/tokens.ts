import { css, unsafeCSS } from 'lit';

/** Default values for the public `--sterling-*` tokens. Hosts override by setting the public token. */
export const lightTokens = {
  bg: '#f6f7f9',
  surface: '#ffffff',
  text: '#1f2328',
  'text-muted': '#59636e',
  border: '#d1d9e0',
  accent: '#0969da',
  positive: '#1a7f37',
  negative: '#cf222e',
  warning: '#9a6700',
  'on-accent': '#ffffff',
  'chart-1': '#0969da',
  'chart-2': '#1a7f37',
  'chart-3': '#bf8700',
  'chart-4': '#8250df',
  'chart-5': '#cf222e',
  'chart-6': '#1b7c83',
  radius: '8px',
  gap: '16px',
  font: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
} as const;

export const darkTokens: Record<keyof typeof lightTokens, string> = {
  ...lightTokens,
  bg: '#0d1117',
  surface: '#161b22',
  text: '#e6edf3',
  'text-muted': '#9198a1',
  border: '#3d444d',
  accent: '#4493f8',
  positive: '#3fb950',
  negative: '#f85149',
  warning: '#d29922',
  'on-accent': '#0d1117',
  'chart-1': '#4493f8',
  'chart-2': '#3fb950',
  'chart-3': '#d29922',
  'chart-4': '#a371f7',
  'chart-5': '#f85149',
  'chart-6': '#39c5cf',
};

/** Resolves each public token into a private `--st-*` var with a theme default. */
function resolve(values: Record<string, string>): string {
  return Object.entries(values)
    .map(([name, value]) => `--st-${name}: var(--sterling-${name}, ${value});`)
    .join('\n');
}

/**
 * Shared by the surface and every Sterling component: components read `--st-*` only.
 * Also maps A2UI basic-catalog variables onto Sterling tokens.
 */
export const tokens = css`
  :host {
    ${unsafeCSS(resolve(lightTokens))}
  }
  @media (prefers-color-scheme: dark) {
    :host {
      ${unsafeCSS(resolve(darkTokens))}
    }
  }
`;

export const a2uiBridge = css`
  :host {
    --a2ui-color-primary: var(--st-accent);
    --a2ui-color-primary-hover: color-mix(in srgb, var(--st-accent) 85%, black);
    --a2ui-color-on-primary: var(--st-on-accent);
    --a2ui-color-surface: var(--st-surface);
    --a2ui-color-on-surface: var(--st-text);
    --a2ui-color-background: var(--st-bg);
    --a2ui-color-on-background: var(--st-text);
    --a2ui-color-on-secondary: var(--st-text);
    --a2ui-color-secondary-hover: var(--st-border);
    --a2ui-color-border: var(--st-border);
    --a2ui-color-input: var(--st-surface);
    --a2ui-color-on-input: var(--st-text);
    --a2ui-text-color-text: var(--st-text);
    --a2ui-text-caption-color: var(--st-text-muted);
    --a2ui-border-radius: var(--st-radius);
  }
`;
