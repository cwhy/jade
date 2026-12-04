// SPDX-License-Identifier: MPL-2.0
import { structuralStyleShape } from "./table-format.js";
import { executeTableColumn as execute } from "../../dist/model/table-column-lifecycle.js";
export {
  columnView,
  columnIds,
  columnIdentity,
  registerColumnRow,
  checkRowColumns,
  validateTableColumns,
} from "../../dist/model/table-column-lifecycle.js";
const shape = (n) => {
  const { live, retiredBy, ...content } = n;
  return structuralStyleShape(content);
};
const logicalShape = (n) => {
  const { text, ...content } = shape(n);
  return content;
};
export function executeTableColumn(state, intent, action, host) {
  return execute(state, intent, action, host, { shape, logicalShape });
}
