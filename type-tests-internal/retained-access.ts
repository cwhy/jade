// SPDX-License-Identifier: MPL-2.0
import type {
  BlockId,
  CharacterId,
} from "../packages/document-core/src/types/text.js";
import type { StableGap } from "../packages/document-core/src/types/selection.js";
import type {
  RetainedAccess,
  RetainedTarget,
} from "../packages/document-core/src/types/retained.js";
import type {
  PresentationRecord,
  PresentationState,
} from "../packages/document-core/src/model/source-lifecycle.js";
import { cellPresentationWitness } from "../packages/document-core/src/model/source-lifecycle.js";
declare const block: BlockId, character: CharacterId, gap: StableGap;
const access: RetainedAccess = {
  kind: "inspect",
  targets: [
    { kind: "block", block },
    { kind: "gap", gap },
    { kind: "list-family", family: "family" },
    { kind: "join", boundary: "join" },
  ],
  characters: [character],
};
const windowed: PresentationRecord = {
  parent: block,
  active: true,
  windows: [{ source: block }],
};
const joined: PresentationRecord = {
  parent: block,
  active: true,
  left: { extent: { source: block } },
  right: { extent: { source: block } },
};
type Conversion = typeof windowed & {
  readonly marker: "conversion";
  readonly payload: readonly string[];
};
type Join = typeof joined & { readonly marker: "join" };
declare const state: PresentationState<Conversion, Join>;
const witness = cellPresentationWitness(state, [block]);
const payload: readonly string[] | undefined = witness?.conversions[0]?.payload;
void [access, payload];
// @ts-expect-error Inspection requires an explicit character collection.
const incomplete: RetainedAccess = { kind: "inspect", targets: [] };
// @ts-expect-error Deferred lifecycle checks cannot carry ordinary target fields.
const mixed: RetainedAccess = { kind: "deferred", targets: [], characters: [] };
// @ts-expect-error Block references cannot use character identities.
const wrongIdentity: RetainedTarget = { kind: "block", block: character };
// @ts-expect-error Gap targets require an actual stable gap.
const wrongTarget: RetainedTarget = { kind: "gap", block };
// @ts-expect-error Joined-source records must identify both endpoints.
const missingEndpoint: PresentationRecord = {
  parent: block,
  active: true,
  left: { extent: { source: block } },
};
// @ts-expect-error A record cannot mix joined endpoints and windowed-source representation.
const ambiguous: PresentationRecord = {
  ...joined,
  windows: [{ source: block }],
};
// @ts-expect-error Conversion metadata remains distinct from join metadata.
const wrongJoin: Join | undefined = witness?.conversions[0];
// @ts-expect-error Read capability cannot mutate retained state.
state.nodes[block] = { live: true };
