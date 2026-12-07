// SPDX-License-Identifier: MPL-2.0
// Build consumers must distinguish type declarations from executable imports.
export function exportTargets(entry) {
  const targets = typeof entry === "string" ? [entry] : Object.values(entry);
  if (!targets.length || targets.some((target) => typeof target !== "string"))
    throw Error("Expected explicit flat package export targets");
  return targets;
}
export function runtimeExportTarget(entry) {
  exportTargets(entry);
  const target =
    typeof entry === "string" ? entry : (entry.import ?? entry.default);
  if (typeof target !== "string" || !target.endsWith(".js"))
    throw Error("Package export has no JavaScript runtime target");
  return target;
}
