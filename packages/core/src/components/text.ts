/** Render a resolved dynamic value as text; missing values render as empty. */
export function str(value: unknown): string {
  return value === undefined || value === null ? '' : String(value);
}
