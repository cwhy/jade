// SPDX-License-Identifier: MPL-2.0
// Creation-ledger validation remains legacy; display queries and holds are checked.
import {boundaryHoldHost} from "./boundary-hold-host.js";
import {syncDisplayHolds as syncHolds} from "./boundary-holds.js";
export {holdDisplaySlot} from "./boundary-holds.js";
export {captureDisplaySlot,validateDisplaySlot,resolveDisplaySlot,projectDisplaySlots} from "./display-placement-query.js";
const fail=m=>{throw Error("Display boundary: "+m)};
export const syncDisplayHolds=(state,record,active,host)=>syncHolds(record,active,boundaryHoldHost(state,host));
export function validateDisplayHolds(state, record, validateHold) {
  const slot = record.boundary?.containerEdge?.display;
  if (!slot) {
    if (record.displayHolds) fail("holds without observed gap");
    return;
  }
  if (
    Object.keys(record.displayHolds || {}).some(
      (k) => !["previous", "next"].includes(k),
    )
  )
    fail("unknown observed fence");
  for (const key of ["previous", "next"]) {
    const ref = slot[key];
    validateHold(state, {
      id: `${record.id}:display-${key}`,
      boundary: ref?.edge ? { sourceEdge: ref.edge, anchor: ref.node } : {},
      boundaryHold: record.displayHolds?.[key],
    });
  }
}
