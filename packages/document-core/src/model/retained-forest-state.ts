// SPDX-License-Identifier: MPL-2.0
import type { CellMaps, CellHost } from "./cell-state.js";
// Shared mutation capability for structural retirement; text runs, formatting and
// upload ownership remain outside this port.
type RetainedForestMaps = Pick<
  CellMaps,
  "nodes" | "replicas" | "boundaries" | "listJoins"
>;
export type RetainedForestState = {
  readonly [K in keyof RetainedForestMaps]: Readonly<RetainedForestMaps[K]>;
};
export interface RetainedForestHost
  extends Pick<CellHost, "remember" | "fail"> {
  write<K extends keyof RetainedForestMaps>(key: K): RetainedForestMaps[K];
}
