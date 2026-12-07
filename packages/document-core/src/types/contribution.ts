// SPDX-License-Identifier: MPL-2.0
// Accepted contributions retain their identity through independent Undo/Redo.
export interface Contribution {
  readonly id: string;
  readonly active: boolean;
}
