// SPDX-License-Identifier: MPL-2.0
import { captureDisplayJoin, needsDisplayBoundary } from "../model/display-boundary.js";
import { apply } from "../model/engine.js";
import { documentView } from "../document/read.js";
import { boundaryJoinIntent, joinTarget } from "../model/join-ledger.js";
import { planProseJoin as plan } from "./prose-join-plan.js";
export function planProseJoin(state, range, direction, op) {
  return plan(state, range, direction, {
    view: documentView,
    join: (current, parent, left, right) => needsDisplayBoundary(current, left, right)
      ? captureDisplayJoin(current, parent, left, right)
      : boundaryJoinIntent(current, joinTarget(current, right)),
    apply: (current, intent) => apply(current, { ...op, intent }),
  });
}
