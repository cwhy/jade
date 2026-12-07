// SPDX-License-Identifier: MPL-2.0
import { documentView } from "../document/read.js";
import { apply, gapAt } from "../model/engine.js";
import { planBoundaryParagraph as plan } from "./boundary-plan.js";
export const planBoundaryParagraph = (state, range, op, options) =>
  plan(
    state,
    range,
    {
      action: op.id,
      view: documentView,
      apply: (current, intent) => apply(current, { ...op, intent }),
      gapAt,
    },
    options,
  );
