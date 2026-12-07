// SPDX-License-Identifier: MPL-2.0
import type {
  BlockId,
  ReplicaId,
  DocumentTopologyNode,
  DocumentReadView,
  EditorSelection,
  CellSelection,
  BlockSelection,
  StableGap,
  TreeCommand,
} from "@cwhy/jade-core/types";
declare const id: BlockId, replica: ReplicaId, view: DocumentReadView;
// Topology is a capability, not a clipboard schema. Body may remember a prior
// code language through conversion; its metadata must not be forbidden here.
const rememberedBody = {
  id,
  live: true,
  type: "paragraph",
  text: replica,
  language: "python",
} as const;
const retainedTopology: DocumentTopologyNode = rememberedBody;
void retainedTopology;
const leaf = { id, live: true, type: "paragraph", children: [id] } as const;
// @ts-expect-error A text leaf cannot own structural children.
const wrongLeaf: DocumentTopologyNode = leaf;
const table = { id, live: true, type: "table" } as const;
// @ts-expect-error A structural container requires its child identities.
const emptyContainer: DocumentTopologyNode = table;
const image = { id, live: true, type: "image", text: replica } as const;
// @ts-expect-error Images cannot own text replicas.
const wrongImage: DocumentTopologyNode = image;
declare const selection: EditorSelection;
switch (selection.kind) {
  case "cells": {
    const cells: CellSelection = selection;
    void cells.cells;
    break;
  }
  case "blocks": {
    if (selection.version === 2) {
      const first: BlockId = selection.sources[0];
      void first;
    }
    break;
  }
  case "boundary": {
    const table: BlockId = selection.before;
    void table;
    break;
  }
  case undefined: {
    const gap: StableGap = selection.start;
    const textKind = selection.slices[0].type;
    void [gap, textKind];
    break;
  }
  default: {
    const impossible: never = selection;
    void impossible;
  }
}
declare const cells: CellSelection;
// @ts-expect-error A cell selection is not a text range.
cells.start;
const projected = {
  kind: "blocks",
  version: 2,
  epoch: 1,
  parent: id,
  anchor: id,
  focus: id,
  backwards: false,
  blocks: [id],
} as const;
// @ts-expect-error Projected block selections require retained source identities.
const missingSources: BlockSelection = projected;
const boundary = { codec: 3, boundary: "empty", text: replica } as const;
// @ts-expect-error An empty boundary cannot masquerade as a text-replica gap.
const mixedGap: StableGap = boundary;
const wrap = {
  kind: "treeWrap",
  id,
  type: "code",
  nodes: [id],
  from: id,
  expected: [null],
} as const;
// @ts-expect-error Only structural wrappers can be created by this command.
const wrongWrap: TreeCommand = wrap;
const move = {
  kind: "treePlace",
  node: id,
  from: id,
  before: null,
  expected: null,
} as const;
// @ts-expect-error Moving a node requires its destination parent.
const missingParent: TreeCommand = move;
const internalUndo = {
  kind: "treeRestore",
  mode: "unwrap",
  node: id,
  expected: null,
  children: [],
} as const;
// @ts-expect-error Private restoration payloads are not public structural commands.
const notPublic: TreeCommand = internalUndo;
// @ts-expect-error Read-view order cannot be mutated by a selection consumer.
view.order.push(id);

// Stored source extents remain readonly through the installed public gap type.
declare const retainedGap: import('@cwhy/jade-core/types').StableGap;
// @ts-expect-error A saved gap cannot mutate a backing piece through its before list.
if(retainedGap.codec === 2 && retainedGap.before[0])retainedGap.before[0].length=1;
declare const retainedAtom: import('@cwhy/jade-core/types').Atom;
// @ts-expect-error Text readers cannot rewrite a returned atom's identity.
retainedAtom.id=retainedAtom.id;
