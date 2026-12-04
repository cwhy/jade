// SPDX-License-Identifier: MPL-2.0
import { rowPlanPort } from "./table-insertion.js";
import { planNavigateCell as plan } from "./table-plan.js";
export const planNavigateCell = (state, range, op, options) =>
  plan(state, range, rowPlanPort(op), options);
