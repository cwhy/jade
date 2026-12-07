// SPDX-License-Identifier: MPL-2.0
import { rewritePartitionSiblings } from "./partition-siblings.js";
import { retainedScopedBody } from "./text-conversion.js";
import {
  creationProseParent,
} from "./creation-extent.js";
import { creationGapAfterStart } from "./creation-queries.js";

export { paragraphForEnter } from "./boundary-retention.js";
import { executeBoundaryActivity, executeBoundaryHold } from "./boundary-retention.js";
// Legacy layout projection stays here; ownership bookkeeping is checked separately.
export function executeListBoundary(state, intent, action, host) {
  return intent.kind === "listBoundaryActive"
    ? executeBoundaryActivity(state, intent, host, (next) => projectListBoundary(state, next, action, host))
    : projectListBoundary(state, intent, action, host);
}
export function executeListHold(state, intent, action, host) {
  return executeBoundaryHold(state, intent, action, host, (next) => projectListBoundary(state, next, action, host));
}
import { needsFlow, executeFlowBoundary } from "./flow-boundary.js";
import { compareErasedBoundaries } from "./boundaries.js";
// Shared paragraph partitions. A cut has identity and activation independent
// of prose adjacency or a list wrapper. The registry/Undo names are retained
// internally; family.kind distinguishes prose from legacy list families.
import { publishBoundaryStarts } from "./boundary-recording.js";
import { publishListPartition } from "./list-publication.js";
import { planPartitionEnter } from "./boundary-enter-plan.js";
import { planBoundaryRepartition } from "./boundary-repartition-plan.js";
import { indexPartitionText } from "./partition-text-index.js";
import { reviewPartitionStart, startPartitionFamily } from "./list-family-start.js";
import { reviewListBoundaryPlacement, reviewProseBoundaryPlacement } from "./list-placement-review.js";
function projectListBoundary(state, intent, action, host) {
  const { resolve, fail, write, remember, repartition } = host;
  if (needsFlow(state, intent, host.parent, resolve))
    return executeFlowBoundary(
      state,
      intent,
      action,
      host,
      executeListBoundary,
    );
  // All parent queries below precede topology publication. Build one read-only
  // index for this projection instead of rescanning the whole forest per sibling.
  // It never escapes this invocation or participates in a nested flow projection.
  let parents;
  const parent = (id) => {
    if (!parents) {
      parents = new Map();
      for (const node of Object.values(state.nodes))
        if (node.live) for (const child of node.children || []) parents.set(child, node.id);
    }
    return state.nodes[parents.get(id)];
  };
  const node = (id) => {
    const n = state.nodes[id];
    if (!n?.live) throw fail("List partition target is unavailable");
    return n;
  };
  const set = (id, patch) => {
    write("nodes")[id] = { ...state.nodes[id], ...patch };
  };
  const children = (id, ids) => set(id, { children: ids });
  let family, cut;
  if (intent.kind === "listBoundaryActive") {
    const original = state.listFamilies[intent.family];
    if (!original) throw fail("Unknown logical list family");
    family = structuredClone(original);
    cut = family.cuts[intent.boundary];
    if (!cut || cut.active === intent.active)
      throw fail("List boundary activation changed");
  } else {
    const at = resolve(intent.at), p = node(at.block);
    const context = reviewPartitionStart(state, intent.kind, p, {
      parent, fail, scopedBody: block => retainedScopedBody(state, block),
    });
    const existing = Object.values(state.listFamilies).find((f) =>
      f.layout.blocks.includes(p.id),
    );
    if (existing) {
      if ((existing.kind === "prose") !== (context.kind === "prose"))
        throw fail("Paragraph family grammar changed");
      family = structuredClone(existing);
    } else family = startPartitionFamily(state, context, action, host);
  }
  if (family.kind === "prose") {
    const owner = creationProseParent(state, family, parent);
    if (owner) family.parent = owner.id;
  }
  const layout = family.layout,
    textIndex = indexPartitionText(state, layout.blocks, node, fail, "List cut left its partition lineage"),
    { nodes: sourceNodes, total, absolute } = textIndex;
  // Check only participating topology. Unrelated siblings and all descendant
  // text may change. A real competing move/attachment produces a conflict.
  const prose = family.kind === "prose";
  const list = prose ? reviewProseBoundaryPlacement(
    state, family, sourceNodes,
    intent.kind === "listBoundaryActive" && !intent.active ? cut.block : null,
    { parent, fail, scopedBody: block => retainedScopedBody(state, block) },
  ) : null;
  if (!prose) reviewListBoundaryPlacement(state, family, { parent, fail });
  if (intent.kind === "listBoundaryActive") cut.active = intent.active;
  else {
    const at = resolve(intent.at),
      part = layout.blocks.indexOf(at.block);
    if (part < 0) throw fail("List Enter left its source partitions");
    const position = textIndex.position(at),
      beforeHome = !prose &&
        (part < layout.home || (part === layout.home && at.offset === 0 &&
          !creationGapAfterStart(state, intent.at)));
    const id = `${action}:cut`,
      marker = `${action}:${prose ? "prose" : "list"}-cut`;
    remember(marker, at.block, at.offset, intent.at);
    const index = planPartitionEnter(family, part, position, beforeHome, {
      absolute, compare: prior => compareErasedBoundaries(state, prior, marker), fail,
    });
    cut = {
      id,
      marker,
      block: prose ? `${action}:paragraph` : `${action}:list-tail`,
      ...(prose ? {} : { wrapper: `${action}:list-item` }),
      active: true,
    };
    family.cuts[id] = cut;
    family.order.splice(index, 0, id);
  }
  const pieces = textIndex.pieces(),
    plan = planBoundaryRepartition(family, pieces, total, absolute, fail, "List boundary order changed"),
    { blocks } = plan;
  for (const block of blocks)
    if (!state.nodes[block])
      write("nodes")[block] = { id: block, type: family.textType || "paragraph", live: false };
  repartition(layout.blocks, plan.segments, action, plan.markers);
  // An active cut is the structural start of its right partition, not a
  // right-affine text cursor. Insertions in that partition must stay after it.
  // Inactive cuts become ordinary retained positions until reactivation.
  publishBoundaryStarts(state, family.cuts, plan.activeBlocks, write, fail);
  const blockSet = new Set(blocks);
  for (const block of layout.blocks)
    if (!blockSet.has(block)) set(block, { live: false });
  if (prose) {
    // Rewrite only family members, preserving every interleaved sibling at its
    // existing slot. New cuts belong immediately after their preceding member.
    children(family.parent, rewritePartitionSiblings(layout.blocks, blocks, list.children, fail));
    family.layout = { blocks, home: 0 };
  } else {
    const publication = publishListPartition(state, family, plan, action, host);
    family.layout = publication.layout;
    family.placements = publication.placements;
  }
  write("listFamilies")[family.id] = family;
  return {
    kind: "listBoundaryActive",
    family: family.id,
    boundary: cut.id,
    active: !cut.active,
  };
}
