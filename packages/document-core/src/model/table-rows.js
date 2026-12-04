// SPDX-License-Identifier: MPL-2.0
import { structuralStyleShape } from "./table-format.js";
import { executeTableRow as execute } from "../../dist/model/table-row-lifecycle.js";
export { rowIds, validateTableRows } from "../../dist/model/table-row-lifecycle.js";
const shape = (node) => {
  const { live, rowLifecycle, retiredBy, ...content } = node;
  return structuralStyleShape(content);
};
export function executeTableRow(state, intent, action, host) {
  return execute(state, intent, action, host, shape);
}
