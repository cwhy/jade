// SPDX-License-Identifier: MPL-2.0
import { apply } from "../model/engine.js";
import { cellWitness, cellsAlreadyEmpty } from "../model/cell-clear.js";
import { selectionStructure } from "../selection/structure.js";
import { planClearCells as plan } from "./table-plan.js";
export const planClearCells = (state, range, op) =>
  plan(state, range, {
    view: selectionStructure,
    alreadyEmpty: cellsAlreadyEmpty,
    witness: cellWitness,
    apply: (current, intent) => apply(current, { ...op, intent }),
  });
