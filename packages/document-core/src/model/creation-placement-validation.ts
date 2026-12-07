// SPDX-License-Identifier: MPL-2.0
import {
  isRecord,
  isSafeInteger,
  isUnknownArray,
} from "../validation/primitives.js";
import {
  creationPlacementPath,
  placementSubject,
} from "./creation-placement-model.js";
import { creationRecords } from "./creation-validation.js";
import type {
  PlacementPathRecord,
  PlacementSubject,
} from "./creation-placement-state.js";
import type { CreationOwnershipRead } from "./creation-validation.js";

export interface CreationPlacementReviewState {
  readonly nodes: Readonly<
    Record<string, Pick<CreationOwnershipRead["nodes"][string], "type">>
  >;
  readonly revision: number;
  readonly creationPlacements: unknown;
  readonly creations: unknown;
}

type StoredPlacement = PlacementPathRecord &
  Readonly<Record<string, unknown>> & {
    readonly intent: NonNullable<PlacementSubject["intent"]> &
      Readonly<Record<string, unknown>>;
  };

// Admit exactly the fields used to order placements and follow their path.
// The prior inverse remains an opaque stored value throughout this review.
function reviewPlacementPaths(
  registry: unknown,
): asserts registry is Readonly<Record<string, StoredPlacement>> {
  if (!isRecord(registry)) throw Error("Missing creation placements");
  for (const id of Object.keys(registry)) {
    const placement = registry[id];
    if (
      !isRecord(placement) ||
      placement.id !== id ||
      !isSafeInteger(placement.acceptedAt)
    )
      throw Error("Invalid placement acceptance order");
    if (
      typeof placement.active !== "boolean" ||
      !isUnknownArray(placement.creations) ||
      placement.creations.length !== 1 ||
      typeof placement.creations[0] !== "string"
    )
      throw Error("Invalid creation placement");
    if (
      placement.predecessor !== null &&
      typeof placement.predecessor !== "string"
    )
      throw Error("Invalid accepted placement predecessor");
    const intent = placement.intent;
    if (
      !isRecord(intent) ||
      (intent.kind === "creationParagraphExit"
        ? typeof intent.root !== "string"
        : intent.kind !== "creationItemMove")
    )
      throw Error("Invalid accepted placement intent");
  }
}

export function validateCreationPlacements(
  state: CreationPlacementReviewState,
): void {
  const { creationPlacements } = state;
  reviewPlacementPaths(creationPlacements);
  const { records, required } = creationPlacementPath({ creationPlacements });
  const creations = creationRecords(state.creations);
  const seen = new Set<string>();
  const ordinals = new Set<number>();
  for (const placement of records) {
    const { id, acceptedAt, predecessor, intent } = placement;
    if (
      acceptedAt < 1 ||
      acceptedAt > state.revision ||
      ordinals.has(acceptedAt)
    )
      throw Error("Invalid placement acceptance order");
    ordinals.add(acceptedAt);
    if (
      typeof placement.projected !== "boolean" ||
      placement.projected !== required.has(id) ||
      !placement.inverse
    )
      throw Error("Invalid creation placement");
    if (predecessor !== intent.basis)
      throw Error("Placement destination basis changed");
    if (predecessor !== null) {
      const previous = creationPlacements[predecessor];
      if (
        !seen.has(predecessor) ||
        !previous ||
        placementSubject(previous) !== placementSubject(placement)
      )
        throw Error("Invalid accepted placement predecessor");
    }

    const creationId = placement.creations[0];
    const raw = creations[creationId];
    const creation = isRecord(raw) ? raw : undefined;
    if (intent.creation !== creationId)
      throw Error("Invalid accepted placement intent");
    if (intent.kind === "creationParagraphExit") {
      const destination = placement.destination;
      const parentType =
        typeof destination === "string"
          ? state.nodes[destination]?.type
          : undefined;
      const boundary = placement.boundaryInverse;
      if (
        creation?.kind !== "paragraph" ||
        state.nodes[intent.root]?.type !== "paragraph" ||
        (parentType !== "doc" &&
          parentType !== "cell" &&
          parentType !== "list_item") ||
        (boundary !== null &&
          (!isRecord(boundary) || boundary.kind !== "listHoldActive"))
      )
        throw Error("Invalid accepted placement intent");
    } else if (
      intent.root !== creation?.root ||
      typeof intent.outdent !== "boolean"
    ) {
      throw Error("Invalid accepted placement intent");
    }
    seen.add(id);
    const holds = creation?.holds;
    if (!isRecord(holds) || holds[id] !== placement.active)
      throw Error("Mismatched creation placement dependency");
  }

  for (const creation of Object.values(creations)) {
    if (
      !isRecord(creation) ||
      typeof creation.contentApplied !== "boolean" ||
      typeof creation.sourceApplied !== "boolean" ||
      !creation.contentInverse ||
      !creation.sourceInverse ||
      !isRecord(creation.holds) ||
      creation.sourceApplied !== creation.active ||
      creation.contentApplied !==
        (creation.active || Object.values(creation.holds).some(Boolean))
    )
      throw Error("Invalid creation topology lifetime");
    for (const [id, active] of Object.entries(creation.holds)) {
      const placement = seen.has(id) ? creationPlacements[id] : undefined;
      if (
        typeof active !== "boolean" ||
        !placement ||
        placement.creations[0] !== creation.id ||
        placement.active !== active
      )
        throw Error("Unknown creation placement dependency");
    }
  }
}
