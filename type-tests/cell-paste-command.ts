// SPDX-License-Identifier: MPL-2.0
import type {
  ClearCellsCommand,
  PasteCellsCommand,
  CellSelection,
  TextSelection,
} from "@cwhy/jade-core/types";
declare const range: CellSelection,
  text: TextSelection,
  witness: { readonly version: 2; readonly owner: string };
const clear: ClearCellsCommand<typeof witness> = {
  kind: "clearCells",
  range,
  witness,
};
const paste: PasteCellsCommand<typeof witness> = {
  kind: "pasteCells",
  range,
  witness,
  fragment: {
    version: 1,
    rows: [
      [
        [
          {
            type: "code",
            language: "python",
            content: [{ text: "print(1)", marks: [] }],
          },
        ],
      ],
    ],
  },
};
void clear;
void paste;
// @ts-expect-error Cell paste requires a cell rectangle, not a text selection.
const textPaste: PasteCellsCommand<typeof witness> = { ...paste, range: text };
// @ts-expect-error Paste must provide content; it is not a clear operation.
const noContent: PasteCellsCommand<typeof witness> = {
  kind: "pasteCells",
  range,
  witness,
};
const wrongWitness: PasteCellsCommand<typeof witness> = {
  ...paste,
  // @ts-expect-error The captured authority witness keeps its type through planning.
  witness: { version: 1, owner: "owner" },
};
const body: PasteCellsCommand<typeof witness> = {
  ...paste,
  fragment: {
    version: 1,
  // @ts-expect-error Body paragraphs cannot smuggle in code-only clipboard attributes.
    rows: [[[{ type: "paragraph", language: "python", content: [] }]]],
  },
};
