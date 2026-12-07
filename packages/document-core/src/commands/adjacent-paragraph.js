// SPDX-License-Identifier: MPL-2.0
import { captureContainerEdge } from "../model/container-edge.js";
import { captureSourceEdge } from "../model/source-edge.js";
import { apply, gapAt } from "../model/engine.js";
import { documentView } from "../document/read.js";
import { planAdjacentParagraph as plan } from "./adjacent-plan.js";
export const planAdjacentParagraph = (state, block, op, options) =>
  plan(
    state,
    block,
    {
      action: op.id,
      view: documentView,
      containerEdge: captureContainerEdge,
      sourceEdge: captureSourceEdge,
      apply: (current, intent) => apply(current, { ...op, intent }),
      gapAt,
    },
    options,
  );
