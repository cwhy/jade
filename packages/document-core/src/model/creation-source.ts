// SPDX-License-Identifier: MPL-2.0
import { attachCreation, detachCreation } from "./creation-geometry.js";
import {
  resumeCreationPlacements,
  suspendCreationPlacements,
} from "./creation-placement-model.js";
import { heldCreation, reviewCreationScope } from "./creation-queries.js";
import type { CreationActivityRecord } from "./creation-activity.js";
import type {
  CreationGeometryHost,
  CreationGeometryRead,
  CreationGeometryRecord,
} from "./creation-geometry.js";
import type {
  CreationProjectionHost,
  CreationProjectionState,
} from "./creation-placement-state.js";
import type { CreationScopeRecord } from "./creation-query-state.js";

export type CreationSourceRecord<Inverse> = CreationGeometryRecord &
  CreationActivityRecord &
  CreationScopeRecord & {
    readonly sourceApplied: boolean;
    readonly sourceInverse: Inverse;
  };

export type CreationSourceState<Inverse> = Omit<
  CreationGeometryRead & CreationProjectionState,
  "creations"
> & {
  readonly creations: Readonly<Record<string, CreationSourceRecord<Inverse>>>;
};

export type CreationSourceHost<Inverse> = CreationGeometryHost &
  CreationProjectionHost & {
    readonly action: string;
    // The existing dispatcher interprets retained payloads from older codecs.
    readonly hasSourceSteps: (inverse: Inverse) => boolean;
    readonly replaySource: (inverse: Inverse, action: string) => Inverse;
    write(field: "creations"): Record<string, CreationSourceRecord<Inverse>>;
  };

export function reconcileCreationSource<Inverse>(
  state: CreationSourceState<Inverse>,
  id: string,
  host: CreationSourceHost<NoInfer<Inverse>>,
): void {
  const record = state.creations[id];
  if (!record) throw host.fail("Creation ownership changed");
  const desired = record.active;
  if (record.sourceApplied === desired) return;
  // Source layout tracks creator activity even while a placement holds content.
  if (!host.hasSourceSteps(record.sourceInverse)) {
    host.write("creations")[id] = { ...record, sourceApplied: desired };
    return;
  }

  reviewCreationScope(state, record, host.fail);
  const placements = suspendCreationPlacements(state, host);
  detachCreation(state, record, host);
  const inverse = host.replaySource(
    record.sourceInverse,
    `${host.action}:source:${id}`,
  );
  const current = state.creations[id];
  if (!current) throw host.fail("Creation ownership changed");
  const next = {
    ...current,
    sourceApplied: desired,
    sourceInverse: inverse,
  };
  host.write("creations")[id] = next;
  if (next.active || heldCreation(next)) attachCreation(state, next, host);
  resumeCreationPlacements(state, placements, host);
}
