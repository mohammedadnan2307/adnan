/**
 * What Chromium browsers report about the connection (`navigator.connection`). Safari and
 * Firefox report nothing, so for them the background step always runs (spec 5.1, rule 4).
 */
export interface ConnectionInfo {
  readonly saveData?: boolean | undefined;
  readonly effectiveType?: string | undefined;
}

const SLOW_CONNECTIONS = new Set(['2g', 'slow-2g']);

/** True when the visitor has Data Saver on or is on a 2G connection. */
export function prefersLessData(connection: ConnectionInfo | null | undefined): boolean {
  if (!connection) return false;
  return connection.saveData === true || SLOW_CONNECTIONS.has(connection.effectiveType ?? '');
}
