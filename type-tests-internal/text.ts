import type {
  BlockId,
  ReplicaId,
  CharacterId,
  Atom,
} from "../packages/document-core/src/types/text.js";
import {
  createReplica,
  spliceReplica,
} from "../packages/document-core/src/text/pieces.js";
import { immutable } from "@cwhy/jade-core/immutability";
declare const block: BlockId;
declare const replica: ReplicaId;
declare const character: CharacterId;
const value = createReplica(replica, block, [], "seed");
spliceReplica(value, 0, 0);
// @ts-expect-error A block identity is not a text replica identity.
createReplica(block, replica, [], "seed");
// @ts-expect-error A character identity cannot replace its owning block.
const wrong: BlockId = character;
declare const atom: Atom;
// @ts-expect-error Opaque backing marks must be validated before accessing properties.
atom.marks[0].type;
const snapshot = immutable({ value });
// @ts-expect-error Frozen nested state cannot be edited through a read view.
snapshot.value.pieces.push({});
