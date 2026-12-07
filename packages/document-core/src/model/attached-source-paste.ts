// SPDX-License-Identifier: MPL-2.0
import { isNonEmpty } from "../collections/non-empty.js";
import { publishAttachedPaste } from "./attached-paste-content.js";
import { promoteFlowFamily } from "./flow-promotion.js";
import { tailOf } from "./list-command-plan.js";
import { itemMarker, listMarkers } from "./list-marker.js";
import { treeParent } from "./tree.js";
import type { TreeCommand } from "../types/commands.js";
import type { RichSlice } from "../types/content.js";
import type { CreationActive } from "../types/creation.js";
import type { ContainerNode, DocumentTopologyNode } from "../types/document.js";
import type { RetainedTextReadState } from "../types/retained.js";
import type { TextPoint } from "../types/selection.js";
import type { BlockId } from "../types/text.js";
import type {
  AttachedPasteHost,
  AttachedPastePublication,
  AttachedPasteState,
} from "./attached-paste-content.js";
import type { FlowPromotionSource } from "./flow-promotion.js";
import type { ListEnterCommand } from "./list-command-plan.js";
import type { ListNumberingCandidate } from "./list-numbering.js";
import type { ListPresentationState } from "./list-presentation-state.js";

type AttachedScope = AttachedPastePublication["scope"];
interface AttachedSourceQueryState {
  readonly nodes: Readonly<
    Record<
      string,
      ListPresentationState["nodes"][string] & Pick<AttachedScope, "clearOwner">
    >
  >;
}
type AttachedSource = Pick<AttachedPastePublication, "source" | "content"> & {
  readonly destination: Extract<ContainerNode, { type: "list_item" }>;
  readonly list: Extract<ContainerNode, { type: "ordered_list" }>;
  readonly scope: Extract<ContainerNode, { type: "doc" | "cell" }> &
    AttachedScope;
};

// The working draft supplies marker presentation and the promoted family
// fields; saved state and clipboard admission stay with their existing readers.
export type AttachedSourceState = AttachedPasteState &
  AttachedSourceQueryState & {
    readonly replicas: RetainedTextReadState["replicas"];
    readonly listFamilies: Readonly<Record<string, FlowPromotionSource>>;
  };
type AttachedSourceStep =
  | ListEnterCommand
  | Extract<TreeCommand, { kind: "treeWrap" | "treePlace" | "treeUnwrap" }>
  | ListNumberingCandidate;
export type AttachedSourceHost = AttachedPasteHost & {
  readonly execute: (intent: AttachedSourceStep, action: string) => unknown;
  readonly write: (field: "listFamilies") => Record<string, FlowPromotionSource>;
};

// This route accepts only the single ordered item with one attachment. The
// validator has already normalized the slice and certified its first paragraph.
export function attachedSourcePaste(
  state: AttachedSourceQueryState,
  slice: RichSlice,
  parent: DocumentTopologyNode | null | undefined,
): AttachedSource | null {
  const list = parent && treeParent(state, parent.id);
  const scope = list && treeParent(state, list.id);
  const [source] = slice.blocks;
  if (
    parent?.type !== "list_item" ||
    parent.children.length !== 1 ||
    list?.type !== "ordered_list" ||
    (scope?.type !== "doc" && scope?.type !== "cell") ||
    itemMarker(state, parent.id) !== "ordered_list" ||
    slice.blocks.length !== 1 ||
    source.type !== "ordered_list" ||
    source.children.length !== 1
  )
    return null;
  const [item] = source.children;
  const [paragraph, attachment] = item.children;
  if (
    item.children.length !== 2 ||
    (attachment?.type !== "code" && attachment?.type !== "image")
  )
    return null;
  return {
    source,
    content: [paragraph, attachment],
    destination: parent,
    list,
    scope,
  };
}

// The caller resolves the point and admits its destination on this draft.
// Nested steps materialize the intermediate source identities in that draft.
export function executeAttachedSourcePaste(
  state: AttachedSourceState,
  paste: AttachedSource,
  at: TextPoint,
  action: string,
  host: AttachedSourceHost,
): CreationActive<false> {
  const { destination, list, scope } = paste;
  const inverse: unknown[] = [];
  const step = (intent: AttachedSourceStep, id: string) => {
    inverse.unshift(host.execute(intent, id));
  };
  const placement = (id: BlockId) => {
    const node = state.nodes[id];
    if (!node) throw host.fail("Attached paste source placement changed");
    return node.placement ?? null;
  };
  const text = state.nodes[at.block]?.text;
  const replica = text === undefined ? undefined : state.replicas[text];
  if (!replica) throw host.fail("Attached paste text target is unavailable");
  const middle = at.offset > 0 && at.offset < replica.length;
  const destinationIndex = list.children.indexOf(destination.id);
  const originalNext = list.children[destinationIndex + 1] ?? null;
  let before =
    at.offset === 0 ? (list.children[destinationIndex] ?? null) : originalNext;

  if (middle) {
    const cut = action + ":cut";
    step(
      {
        kind: "listEnter",
        at: host.gap(at.block, at.offset),
        marker: "ordered_list",
      },
      cut,
    );
    const suffix = tailOf(cut);
    const wrapper = treeParent(state, suffix);
    const owner = wrapper && treeParent(state, wrapper.id);
    if (!wrapper || !owner)
      throw host.fail("Attached paste suffix placement is unavailable");
    const following = owner.children.slice(
      owner.children.indexOf(wrapper.id) + 1,
    );
    let outside = scope.children[scope.children.indexOf(owner.id) + 1] ?? null;
    if (isNonEmpty(following)) {
      const marker = listMarkers(state, owner.id).find(
        (item) => item.id === following[0],
      );
      if (!marker)
        throw host.fail("Attached paste follower marker is unavailable");
      const order = marker.number;
      const trailing = (action + ":following-list") as BlockId;
      step(
        {
          kind: "treeWrap",
          id: trailing,
          type: "ordered_list",
          nodes: following,
          from: owner.id,
          expected: following.map(placement),
        },
        action + ":wrap-following",
      );
      step(
        {
          kind: "treePlace",
          node: trailing,
          from: owner.id,
          parent: scope.id,
          before: outside,
          expected: placement(trailing),
        },
        action + ":place-following",
      );
      // A bullet follower has no number. The existing numbering validator
      // rejects this nested step after the wrapper and placement are staged.
      step(
        { kind: "listNumbering", list: trailing, start: order },
        action + ":following-number",
      );
      outside = trailing;
    }
    step(
      {
        kind: "treePlace",
        node: wrapper.id,
        from: owner.id,
        parent: scope.id,
        before: outside,
        expected: wrapper.placement ?? null,
      },
      action + ":lift-suffix",
    );
    step(
      {
        kind: "treeUnwrap",
        node: wrapper.id,
        expected: placement(wrapper.id),
      },
      action + ":unwrap-suffix",
    );
    before = null;
    const original = Object.values(state.listFamilies).find((family) =>
      family.layout.blocks.includes(suffix),
    );
    if (!original)
      throw host.fail("Attached paste source family is unavailable");
    const family = promoteFlowFamily(state, original, () => scope.id, host);
    host.write("listFamilies")[family.id] = family;
  }
  return publishAttachedPaste(
    state,
    {
      content: paste.content,
      source: paste.source,
      list: list.id,
      scope,
      insertionBefore: before,
      after: at.offset === 0 ? null : destination.id,
      before: at.offset === 0 ? destination.id : originalNext,
      sourceSteps: inverse,
    },
    action,
    host,
  );
}
