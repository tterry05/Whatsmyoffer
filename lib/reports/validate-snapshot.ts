export function isReportSnapshotStructurallyValid(
  snapshot: unknown
): snapshot is Record<string, unknown> {
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    return false;
  }
  const s = snapshot as Record<string, unknown>;
  return Array.isArray(s.rankings) || Array.isArray(s.offers);
}
