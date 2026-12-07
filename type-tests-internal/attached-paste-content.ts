// SPDX-License-Identifier: MPL-2.0
import { publishAttachedPaste } from "../packages/document-core/src/model/attached-paste-content.js";
import { registerCreation } from "../packages/document-core/src/model/creation-registration.js";
import type {
  AttachedPasteHost,
  AttachedPastePublication,
  AttachedPasteState,
} from "../packages/document-core/src/model/attached-paste-content.js";
import type { AdjacentBirth } from "../packages/document-core/src/model/adjacent-creation-state.js";
import type { PendingAttachedBirth } from "../packages/document-core/src/model/creation-registration.js";
import type { CreationActive } from "../packages/document-core/src/types/creation.js";
import type { StableGap } from "../packages/document-core/src/types/selection.js";
import type { TextDeletionClaim } from "../packages/document-core/src/types/text-commands.js";

declare const state: AttachedPasteState;
declare const paste: AttachedPastePublication;
declare const host: AttachedPasteHost;
declare const gap: StableGap;
declare const adjacent: AdjacentBirth;
declare const pending: PendingAttachedBirth;

const undo: CreationActive<false> = publishAttachedPaste(
  state,
  paste,
  "birth",
  host,
);
const inverse: TextDeletionClaim = host.execute(
  { kind: "insert", at: gap, runs: [{ text: "example", marks: [] }] },
  "text",
);
registerCreation(state, adjacent, host);
registerCreation(state, pending, host);
const duplicateParagraph = {
  ...paste,
  content: [paste.content[0], paste.content[0]] as const,
};
// @ts-expect-error The second block must be a code or image attachment.
publishAttachedPaste(state, duplicateParagraph, "birth", host);
const finalized = {
  ...pending,
  contentInverse: { kind: "batch", intents: [] } as const,
};
// @ts-expect-error An attached birth must register its pending content before finalization.
registerCreation(state, finalized, host);
// @ts-expect-error The publisher cannot author a source cut.
host.execute({ kind: "listEnter", at: gap, marker: "ordered_list" }, "cut");
// @ts-expect-error Family publication belongs to source preparation.
host.write("listFamilies");
void [undo, inverse];
