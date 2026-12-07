// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "./text.js";
import type { ColumnSizeWitness, ColumnSizeValue } from "./table-appearance.js";
export interface DistributionWitness {
  readonly table: BlockId;
  readonly columns: readonly ColumnSizeWitness[];
}
export interface DistributeColumnsCommand {
  readonly kind: "tableDistributeColumns";
  readonly table: BlockId;
  readonly expected: DistributionWitness;
}
export interface RestoreDistributedWidths {
  readonly kind: "restoreDistributedWidths";
  readonly table: BlockId;
  readonly expected: DistributionWitness;
  readonly values: readonly (readonly ColumnSizeValue[])[];
}
