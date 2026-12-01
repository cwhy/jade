// SPDX-License-Identifier: MPL-2.0
import {captureContainerHome} from './model/container-home.js';
import {captureContainerSlot,rootItem} from './model/container-slot.js';
import { validate } from "./model/join-admission.js";
import { STORAGE_CODEC } from "./model/codec.js";
export { STORAGE_CODEC };
// Explicit one-way load boundary. Preserve content IDs, revision, ownership and
// operation bytes; codecs 43/44 need no invented document fields or replacement origins. Legacy witness
// arrays remain readable and convert on fresh capture. Never mutate the source.
export function upgradeStorage(state) {
  if (![43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, STORAGE_CODEC].includes(state?.storageCodec))
    throw Error("Unsupported storage codec; source retained");
  const next = structuredClone(state);
  next.storageCodec = STORAGE_CODEC;
  validate(next);
  // Old experiments did not retain a stationary slot. Establish it only when
  // the original source is still in its recorded list; never invent a lost
  // pre-move position. Saved operation payloads and receipts remain untouched.
  if(state.storageCodec!==STORAGE_CODEC){
    for(const record of Object.values(next.creations)){
      const edge=record.boundary?.containerEdge,source=record.boundary?.sourceEdge?.source;
      if(edge&&!edge.slot&&rootItem(next,edge.scope,source))edge.slot=captureContainerSlot(next,edge.scope,source);
      if(edge?.slot&&!edge.slot.home&&next.nodes[edge.parent]?.children.includes(edge.scope))edge.slot.home=captureContainerHome(next,edge.scope);
    }
    for(const parent of Object.values(next.nodes))for(const edge of parent.listInterruptions||[]){
      if(!edge.slot&&rootItem(next,edge.scope,edge.anchor))edge.slot=captureContainerSlot(next,edge.scope,edge.anchor);
      if(edge.slot&&!edge.slot.home&&parent.children.includes(edge.scope))edge.slot.home=captureContainerHome(next,edge.scope);
    }
    validate(next);
  }
  return next;
}
