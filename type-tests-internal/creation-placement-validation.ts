// SPDX-License-Identifier: MPL-2.0
import {
  creationPlacementPath,
  orderedCreationPlacements,
} from "../packages/document-core/src/model/creation-placement-model.js";
import {
  validateCreationPlacements,
  type CreationPlacementReviewState,
} from "../packages/document-core/src/model/creation-placement-validation.js";
import type {
  CreationProjectionState,
  PlacementInverse,
  PlacementPathRecord,
} from "../packages/document-core/src/model/creation-placement-state.js";

declare const raw: CreationPlacementReviewState;
declare const working: CreationProjectionState;
declare const opaqueInverse: unknown;

validateCreationPlacements(raw);
// @ts-expect-error Raw placement rows need path admission before traversal.
creationPlacementPath(raw);

const metadata = {
  id: "placement",
  creations: ["birth"],
  acceptedAt: 3,
  active: true,
  predecessor: null,
  intent: { kind: "creationParagraphExit", root: "paragraph" },
  inverse: opaqueInverse,
} as const satisfies PlacementPathRecord & { readonly inverse: unknown };
const path = creationPlacementPath({
  creationPlacements: { placement: metadata },
});
const first = path.records[0];
if (first) {
  const id: "placement" = first.id;
  // @ts-expect-error An admitted path cannot certify an opaque inverse.
  const replay: PlacementInverse = first.inverse;
  void [id, replay];
}
// @ts-expect-error Reviewed path membership is read-only.
path.required.add("other");
const typedRecord = orderedCreationPlacements(working)[0];
if (typedRecord) {
  const replay: PlacementInverse = typedRecord.inverse;
  void replay;
}
