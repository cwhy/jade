// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { ContainerNode } from "../types/document.js";
import type { BlockSelection } from "../types/selection.js";
import type { LogicalDocumentView } from "../types/read-view.js";
import type {
  BlockDeletionState,
  BlockDeletionReadPort,
  OwnedBlockPlan,
  DeletionLocation,
  DeletionPresentation,
  BlockDeletionWitness,
  OriginalBlockDeletion,
  PreparedBlockDeletion,
} from "./block-deletion-state.js";
import { treeParent, withTreeParents } from "./tree.js";
import { mediaContentShape } from "./media.js";
import { forestContentWitness } from "./cell-content.js";
import { storedCellNode } from "./cell-state.js";
import { liveForestIds } from "./live-forest.js";
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
const lists = new Set<string>(["ordered_list", "bullet_list"]);
function presentation(
  state: BlockDeletionState,
  ids: readonly BlockId[],
  view: LogicalDocumentView,
  missing: string,
): Record<string, DeletionPresentation> {
  const owned = new Set(ids),
    result: Record<string, DeletionPresentation> = {};
  for (const id of ids) {
    if (!storedCellNode(state, id).text) continue;
    const visible = view.sourceId(id);
    if (!visible) throw Error(missing);
    const group = view.group(visible),
      node = view.node(visible);
    if (!node || group.blocks.some((block) => !owned.has(block)))
      throw Error("Select the complete joined block before deleting");
    result[visible] = {
      type: node.type,
      language: node.language ?? null,
      codeLanguages: node.codeLanguages ?? null,
      blocks: group.blocks,
      boundaries: group.boundaries,
    };
  }
  return result;
}
function ancestry(
  state: BlockDeletionState,
  parents: Iterable<ContainerNode>,
): BlockDeletionWitness["ancestry"] {
  const result: [BlockId, string | null][] = [];
  for (const parent of parents)
    for (
      let node: ContainerNode | undefined = parent;
      node;
      node = treeParent(state, node.id)
    )
      result.push([node.id, node.placement ?? null]);
  return result;
}
export function blockDeletionPlan<S extends BlockDeletionState>(
  state: S,
  selection: BlockSelection,
  port: BlockDeletionReadPort<S>,
): OwnedBlockPlan {
  return withTreeParents(state, () => {
    const range = port.resolveRange(state, selection);
    if (range.version === 2)
      return sourceForestPlan(state, range.sources, range, port);
    let roots: readonly BlockId[] = range.blocks,
      parent = state.nodes[range.parent];
    while (parent && lists.has(parent.type) && same(roots, parent.children)) {
      roots = [parent.id];
      parent = treeParent(state, parent.id);
    }
    if (
      !parent ||
      !parent.children ||
      !["doc", "cell", "list_item", "ordered_list", "bullet_list"].includes(
        parent.type,
      )
    )
      throw Error("Choose blocks in one editable container");
    const ids = liveForestIds(state, roots, "Block content is unavailable"),
      view = port.view(state),
      shown = presentation(
        state,
        ids,
        view,
        "Selected text has no visible block",
      );
    const at = parent.children.indexOf(roots[0]!);
    const location = {
      parent: parent.id,
      roots,
      previous: parent.children[at - 1] ?? null,
      next: parent.children[at + roots.length] ?? null,
    };
    return {
      range,
      location,
      ids,
      witness: {
        ...forestContentWitness(state, ids),
        ancestry: ancestry(state, [parent]),
        placements: ids.map(
          (id) => [id, storedCellNode(state, id).placement ?? null] as const,
        ),
        presentation: shown,
      },
    };
  });
}
function sourceForestPlan<S extends BlockDeletionState>(
  state: S,
  sources: readonly BlockId[],
  range: BlockSelection,
  port: BlockDeletionReadPort<S>,
): OwnedBlockPlan {
  const selected = new Set(sources),
    roots = new Set(sources);
  for (const id of sources) {
    let parent = treeParent(state, id);
    while (
      parent &&
      !["doc", "cell"].includes(parent.type) &&
      parent.children.every((child) => selected.has(child))
    ) {
      for (const child of parent.children) roots.delete(child);
      selected.add(parent.id);
      roots.add(parent.id);
      parent = treeParent(state, parent.id);
    }
  }
  const parents = new Map<BlockId, ContainerNode>();
  for (const id of roots) {
    const parent = treeParent(state, id);
    if (!parent?.live) throw Error("Deletion parent is unavailable");
    parents.set(parent.id, parent);
  }
  const locations: DeletionLocation[] = [];
  for (const parent of parents.values()) {
    let i = 0;
    while (i < parent.children.length) {
      if (!roots.has(parent.children[i]!)) {
        i++;
        continue;
      }
      const start = i;
      while (i < parent.children.length && roots.has(parent.children[i]!)) i++;
      locations.push({
        parent: parent.id,
        roots: parent.children.slice(start, i),
        previous: parent.children[start - 1] ?? null,
        next: parent.children[i] ?? null,
      });
    }
  }
  const ids = liveForestIds(
      state,
      locations.flatMap((location) => location.roots),
      "Block content is unavailable",
    ),
    view = port.view(state);
  const shown = presentation(
    state,
    ids,
    view,
    "Select the complete joined block before deleting",
  );
  return {
    range,
    locations,
    ids,
    witness: {
      ...forestContentWitness(state, ids),
      ancestry: ancestry(state, parents.values()),
      placements: ids.map(
        (id) => [id, storedCellNode(state, id).placement ?? null] as const,
      ),
      presentation: shown,
    },
  };
}
export function validateBlockDelete<S extends BlockDeletionState>(
  state: S,
  intent: OriginalBlockDeletion,
  port: BlockDeletionReadPort<S>,
): OwnedBlockPlan {
  const plan = blockDeletionPlan(state, intent.range, port);
  const content = (w: BlockDeletionWitness) => ({
    ...w,
    nodes: w.nodes.map(mediaContentShape),
  });
  if (!same(content(plan.witness), content(intent.witness)))
    throw Error("Selected block content changed; review deletion again");
  return plan;
}
export function prepareBlockDeletion<S extends BlockDeletionState>(
  state: S,
  original: OriginalBlockDeletion,
  port: BlockDeletionReadPort<S>,
): PreparedBlockDeletion {
  const plan = validateBlockDelete(state, original, port),
    owned = new Set(plan.ids);
  for (const projection of [...state.joinProjection].reverse()) {
    const join = state.listJoins[projection.boundary];
    if (!join) throw Error("Retained join is unavailable");
    const marker = state.boundaries["projection-cut:" + join.id];
    if (marker && owned.has(marker.block)) owned.add(join.right);
  }
  return {
    original,
    ...(plan.locations
      ? { locations: plan.locations }
      : { location: plan.location }),
    owned: [...owned],
  };
}
export function expandedBlockDeletion<S extends BlockDeletionState>(
  state: S,
  prepared: PreparedBlockDeletion,
  port: BlockDeletionReadPort<S>,
): OwnedBlockPlan {
  return withTreeParents(state, () => {
    if (prepared.locations)
      return sourceForestPlan(
        state,
        prepared.owned.filter(
          (id) => state.nodes[id]?.text || state.nodes[id]?.type === "image",
        ),
        prepared.original.range,
        port,
      );
    const owned = new Set(prepared.owned),
      parent = storedCellNode(state, prepared.location.parent),
      roots = new Set(prepared.location.roots);
    if (!parent.children) throw Error("Deletion parent is unavailable");
    const leafCache = new Map<BlockId, readonly BlockId[]>();
    function leaves(id: BlockId): readonly BlockId[] {
      const cached = leafCache.get(id);
      if (cached) return cached;
      const node = storedCellNode(state, id),
        result =
          node.text || node.type === "image"
            ? [id]
            : (node.children || []).flatMap(leaves);
      leafCache.set(id, result);
      return result;
    }
    const checkedRoots = new Set<BlockId>();
    for (const id of owned) {
      let node = state.nodes[id];
      if (!node?.live || (!node.text && node.type !== "image")) continue;
      while (node && treeParent(state, node.id)?.id !== parent.id)
        node = treeParent(state, node.id);
      if (node && checkedRoots.has(node.id)) continue;
      if (!node || leaves(node.id).some((leaf) => !owned.has(leaf)))
        throw Error(
          "Joined block crosses an unselected subtree; select its complete container",
        );
      checkedRoots.add(node.id);
      roots.add(node.id);
    }
    const ordered = parent.children.filter((id) => roots.has(id));
    if (!ordered.length) throw Error("Deletion sources are unavailable");
    const range = port.captureRange(state, ordered[0]!, ordered.at(-1)!);
    if (!same(range.blocks, ordered))
      throw Error("Joined deletion would cross unselected blocks");
    return blockDeletionPlan(state, range, port);
  });
}
