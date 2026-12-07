// SPDX-License-Identifier: MPL-2.0
import {
  reviewPartitionStart,
  startPartitionFamily,
} from "../packages/document-core/src/model/list-family-start.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";
declare const context: ReturnType<typeof reviewPartitionStart>;
declare const seed: ReturnType<typeof startPartitionFamily>;
if (context.kind === "list") {
  const list: "ordered_list" | "bullet_list" = context.list.type;
  const item: "list_item" = context.owner.type;
  void [list, item];
} else {
  const owner: "doc" | "cell" | "list_item" = context.owner.type;
  void owner;
  // @ts-expect-error Prose context does not invent a list owner.
  context.list;
}
if (seed.kind !== "prose" && seed.generatedChildList) {
  const child: BlockId = seed.childList;
  void child;
}
// @ts-expect-error A fresh family has no cuts; execution constructs them separately.
seed.cuts["new"] = { active: true };
// @ts-expect-error Initial order is read-only and begins with home.
seed.order.push("cut");
declare const host: Parameters<typeof startPartitionFamily>[3];
// @ts-expect-error Creating wrappers cannot rewrite saved text.
host.write("replicas");

import type { PartitionCommand } from "../packages/document-core/src/model/flow-family-query.js";
import type { StableGap } from "../packages/document-core/src/types/selection.js";
declare const gap: StableGap;
const logical: PartitionCommand = {
  kind: "logicalEnter",
  at: gap,
  conversion: "witness",
};
// @ts-expect-error Logical Enter requires its conversion witness.
const missingWitness: PartitionCommand = { kind: "logicalEnter", at: gap };
void [logical, missingWitness];
