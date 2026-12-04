// SPDX-License-Identifier: MPL-2.0
import { apply, gapAt } from "../model/engine.js";
import { columnView, columnIds } from "../model/table-columns.js";
import { selectionStructure } from "../selection/structure.js";
import { planInsertColumn as plan } from "./table-plan.js";
export const planInsertColumn = (state, range, op, options) =>
  plan(
    state,
    range,
    {
      view: selectionStructure,
      gapAt,
      columns: columnView,
      columnParagraph: (row) => columnIds(op.id, row).paragraph,
      apply: (current, intent) => apply(current, { ...op, intent }),
    },
    options,
  );
