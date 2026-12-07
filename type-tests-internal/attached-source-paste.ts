// SPDX-License-Identifier: MPL-2.0
import {
  attachedSourcePaste,
  executeAttachedSourcePaste,
  type AttachedSourceHost,
  type AttachedSourceState,
} from "../packages/document-core/src/model/attached-source-paste.js";
import type { AttachedPasteHost } from "../packages/document-core/src/model/attached-paste-content.js";
import type { RichSlice } from "../packages/document-core/src/types/content.js";
import type { CreationActive } from "../packages/document-core/src/types/creation.js";
import type { DocumentTopologyNode } from "../packages/document-core/src/types/document.js";
import type {
  StableGap,
  TextPoint,
} from "../packages/document-core/src/types/selection.js";
import type { TreeInverse } from "../packages/document-core/src/types/commands.js";

declare const state: AttachedSourceState;
declare const host: AttachedSourceHost;
declare const publisherHost: AttachedPasteHost;
declare const slice: RichSlice;
declare const unknownClipboard: unknown;
declare const parent: DocumentTopologyNode;
declare const point: TextPoint;
declare const gap: StableGap;

const paste = attachedSourcePaste(state, slice, parent);
if (paste) {
  const inverse: CreationActive<false> = executeAttachedSourcePaste(
    state,
    paste,
    point,
    "birth",
    host,
  );
  void inverse;
  // @ts-expect-error Source cuts consume a resolved point.
  executeAttachedSourcePaste(state, paste, gap, "birth", host);
  // @ts-expect-error The publisher alone cannot execute the cut or publish its family.
  executeAttachedSourcePaste(state, paste, point, "birth", publisherHost);
}
// @ts-expect-error Clipboard normalization precedes source matching.
attachedSourcePaste(state, unknownClipboard, parent);
// @ts-expect-error Execution requires the matched content and its destination.
executeAttachedSourcePaste(state, slice, point, "birth", host);

const cutInverse = host.execute(
  { kind: "listEnter", at: gap, marker: "ordered_list" },
  "birth:cut",
);
// @ts-expect-error The source host preserves opaque inverse steps.
const structural: TreeInverse = cutInverse;
const numberingCandidate = {
  kind: "listNumbering",
  list: point.block,
  start: undefined,
} as const;
host.execute(numberingCandidate, "birth:following-number");
// @ts-expect-error The publisher authors only numeric numbering commands.
publisherHost.execute(numberingCandidate, "birth:source-number");
void structural;
