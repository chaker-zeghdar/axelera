/**
 * Wraps a value in Unicode first-strong isolates (FSI … PDI), so "$1.59" or "79%" keeps its
 * own direction inside an Arabic (RTL) sentence instead of being reordered to "1.59$".
 */
export function isolate(value: string): string {
  return `\u2068${value}\u2069`;
}
