// SPDX-License-Identifier: MPL-2.0
import { selectionStructure } from "../selection/structure.js";
import { tableContext as query } from "./table-query.js";
export const tableContext = (state, range) =>
  query(state, selectionStructure(state), range);
