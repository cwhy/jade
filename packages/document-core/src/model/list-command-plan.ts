// SPDX-License-Identifier: MPL-2.0
import { structuralPlan } from "./structural-plan.js";
import { appendItemPlacement } from "./item-placement.js";
import { treeParent } from "./tree.js";
import {
  isNonEmpty,
  mapNonEmpty,
  lastNonEmpty,
} from "../collections/non-empty.js";
import type { CreatedItemMove } from "./item-placement.js";
import type {
  DocumentTopology,
  DocumentTopologyNode,
} from "../types/document.js";
import type { BlockId } from "../types/text.js";
import type {
  TextSelection,
  StableGap,
  TextPoint,
} from "../types/selection.js";
import type { TreeCommand } from "../types/commands.js";
import type { NonEmpty } from "../types/content.js";
import type { ListKind } from "../types/list-presentation.js";
type ListNode = Extract<
  DocumentTopologyNode,
  { type: "ordered_list" | "bullet_list" }
>;
type ListReadNode = DocumentTopologyNode & { readonly creation?: string };
interface ListContext {
  readonly p: Extract<ListReadNode, { type: "paragraph" }>;
  readonly item: Extract<ListReadNode, { type: "list_item" }>;
  readonly owner: ListNode;
}
export interface ListCommandState extends DocumentTopology {
  readonly nodes: Readonly<Record<string, ListReadNode>>;
  readonly listFamilies: Readonly<
    Record<
      string,
      {
        readonly id: string;
        readonly cuts: Readonly<
          Record<string, { readonly id: string; readonly wrapper?: BlockId }>
        >;
      }
    >
  >;
}
export interface ListEnterCommand {
  readonly kind: "listEnter";
  readonly at: StableGap;
  readonly marker?: ListKind;
}
export interface ListBoundaryHold {
  readonly kind: "listHold";
  readonly family: string;
  readonly boundary: string;
}
// Selection token IDs remain read-side witnesses; applying the command owns
// their admission. This is not a certificate for physical character identity.
type RangeDeletion = {
  readonly kind: "delete";
  readonly ids: NonEmpty<string>;
};
type ListStep =
  TreeCommand | ListBoundaryHold | ListEnterCommand | RangeDeletion;
export type ListPlanIntent =
  | CreatedItemMove
  | ListEnterCommand
  | { readonly kind: "batch"; readonly intents: NonEmpty<ListStep> };
export type ListPlanResult<S> =
  | {
      readonly intent: null;
      readonly state: S;
      readonly after: StableGap;
      readonly selection?: never;
    }
  | {
      readonly intent: ListPlanIntent;
      readonly state: S;
      readonly after: StableGap;
      readonly selection?: Pick<TextSelection, "epoch" | "anchor" | "focus">;
    };
interface ListOperation {
  readonly id: string;
}
export interface ListCommandPort<S, O extends ListOperation> {
  apply(state: S, operation: O & { readonly intent: ListPlanIntent }): S;
  validate(state: S, range: TextSelection): void;
  resolve(state: S, gap: StableGap): TextPoint;
  gap(state: S, block: BlockId, offset: number): StableGap;
  length(state: S, block: BlockId): number;
  placements(state: S): readonly {
    readonly id: string;
    readonly active: boolean;
    readonly creations: readonly string[];
  }[];
  suffix(state: S, blocks: readonly BlockId[]): boolean;
  marker(state: S, item: BlockId, offset: number): ListKind;
  fail(message: string): Error;
}
// Internal constructor for the block created by this command's accepted Enter.
const tailOf = (action: string): BlockId => `${action}:list-tail` as BlockId;
const list = (node: DocumentTopologyNode | undefined): node is ListNode =>
  node?.type === "bullet_list" || node?.type === "ordered_list";
function builder<S extends ListCommandState, O extends ListOperation>(
  state: S,
  op: O,
  initial: readonly ListBoundaryHold[],
  host: ListCommandPort<S, O>,
) {
  const current = isNonEmpty(initial)
    ? host.apply(state, { ...op, intent: { kind: "batch", intents: initial } })
    : state;
  const projected = { ...current, nodes: { ...current.nodes } };
  const plan = structuralPlan(projected, op.id, (m) => host.fail(m), {
    offset: initial.length,
  });
  const { node, parent, place, wrap, prune, unwrap } = plan;
  const finish = (range: TextSelection): ListPlanResult<S> => {
    const intents = [...initial, ...plan.intents];
    if (!isNonEmpty(intents))
      return { intent: null, state, after: range.start };
    const intent: ListPlanIntent = { kind: "batch", intents },
      next = host.apply(state, { ...op, intent });
    return {
      intent,
      state: next,
      selection: {
        epoch: range.epoch,
        anchor: range.anchor,
        focus: range.focus,
      },
      after: range.start,
    };
  };
  return {
    node,
    parent,
    place,
    wrap,
    prune,
    unwrap,
    finish,
  };
}
function context<S extends ListCommandState, O extends ListOperation>(
  state: S,
  block: BlockId,
  host: ListCommandPort<S, O>,
): ListContext {
  const p = state.nodes[block],
    item = treeParent(state, block),
    owner = item && treeParent(state, item.id);
  if (p?.type !== "paragraph" || item?.type !== "list_item" || !list(owner))
    throw host.fail("Select paragraph text in a list item");
  return { p, item, owner };
}
function selectedItems<S extends ListCommandState, O extends ListOperation>(
  state: S,
  range: TextSelection,
  host: ListCommandPort<S, O>,
) {
  const entries = mapNonEmpty(range.slices, (s) =>
      context(state, s.block, host),
    ),
    ids = [...new Set(entries.map((e) => e.item.id))];
  if (!isNonEmpty(ids)) throw host.fail("Select paragraph text in a list item");
  // Ancestors move with descendants. The initial bounded multi-selection only
  // accepts siblings in one list; cross-container selections require review.
  const owner = entries[0].owner;
  if (entries.some((e) => e.owner.id !== owner.id))
    throw host.fail("Select sibling items in one list for this operation");
  const at = owner.children.indexOf(ids[0]);
  if (ids.some((id, i) => owner.children[at + i] !== id))
    throw host.fail("List items must be adjacent");
  return { ids, owner };
}
export function planListIndent<
  S extends ListCommandState,
  O extends ListOperation,
>(
  state: S,
  range: TextSelection,
  op: O,
  host: ListCommandPort<S, O>,
  {
    outdent: lift = false,
    adopt = true,
  }: { outdent?: boolean; adopt?: boolean } = {},
): ListPlanResult<S> {
  host.validate(state, range);
  const { ids, owner } = selectedItems(state, range, host);
  const root = state.nodes[ids[0]];
  if (!root) throw host.fail("List item is unavailable");
  if (adopt && ids.length === 1 && root.creation) {
    if (!lift && owner.children[0] === ids[0])
      return { intent: null, state, after: range.start };
    const intent: CreatedItemMove = {
      kind: "creationItemMove",
      root: root.id,
      creation: root.creation,
      outdent: lift,
      basis:
        host
          .placements(state)
          .filter((p) => p.active && p.creations[0] === root.creation)
          .at(-1)?.id ?? null,
    };
    const next = host.apply(state, { ...op, intent });
    return { intent, state: next, after: range.start };
  }
  const holds: ListBoundaryHold[] = [];
  for (const f of Object.values(state.listFamilies))
    for (const c of Object.values(f.cuts))
      if (c.wrapper !== undefined && ids.includes(c.wrapper))
        holds.push({ kind: "listHold", family: f.id, boundary: c.id });
  const b = builder(state, op, holds, host);
  if (!lift && owner.children[0] === ids[0])
    return { intent: null, state, after: range.start };
  appendItemPlacement(b, ids, owner, lift);
  return b.finish(range);
}
export function planListEnter<
  S extends ListCommandState,
  O extends ListOperation,
>(
  state: S,
  range: TextSelection,
  op: O,
  host: ListCommandPort<S, O>,
): ListPlanResult<S> {
  host.validate(state, range);
  if (!range.collapsed) return planListRangeEnter(state, range, op, host);
  const at = host.resolve(state, range.start),
    { p, item } = context(state, at.block, host);
  if (item.children[0] !== p.id)
    throw host.fail("List Enter in a continuation block is not qualified yet");
  const size = host.length(state, p.id),
    childId = item.children[1],
    child = childId === undefined ? undefined : state.nodes[childId];
  if (!size && item.children.length === 1)
    return planListIndent(state, range, op, host, {
      outdent: true,
      adopt: false,
    });
  if (
    at.offset > 0 &&
    item.children.length > 1 &&
    !list(child) &&
    !host.suffix(state, item.children.slice(1))
  )
    throw host.fail(
      "List Enter beside mixed attachments needs a structural review",
    );
  const intent: ListEnterCommand = {
      kind: "listEnter",
      at: range.start,
      marker: host.marker(state, item.id, at.offset),
    },
    next = host.apply(state, { ...op, intent }),
    tail = tailOf(op.id);
  return { intent, state: next, after: host.gap(next, tail, 0) };
}
export function planListBackspace<
  S extends ListCommandState,
  O extends ListOperation,
>(
  state: S,
  range: TextSelection,
  op: O,
  host: ListCommandPort<S, O>,
): ListPlanResult<S> {
  const at = host.resolve(state, range.start),
    { item } = context(state, at.block, host);
  if (!range.collapsed || at.offset !== 0 || item.children[0] !== at.block)
    throw host.fail("Not a list-item start");
  return planListIndent(state, range, op, host, {
    outdent: true,
    adopt: false,
  });
}

// LS-02a: selection Enter is its own command, never collapsed empty-item exit.
// Capture selected identities; split before erasure so Undo restores origin
// affiliations before retiring the cut. Do not recreate text or list wrappers.
function planListRangeEnter<
  S extends ListCommandState,
  O extends ListOperation,
>(
  state: S,
  range: TextSelection,
  op: O,
  host: ListCommandPort<S, O>,
): ListPlanResult<S> {
  const entries = mapNonEmpty(range.slices, (s) =>
    context(state, s.block, host),
  );
  const first = entries[0],
    last = lastNonEmpty(entries);
  if (entries.some((e) => e.item.children[0] !== e.p.id))
    throw host.fail("List range in continuation text is not qualified");
  const simple = (e: ListContext) => e.item.children.length === 1;
  const parentOnly = (e: ListContext) => {
    const child = e.item.children[1];
    return (
      e.item.children.length === 2 &&
      child !== undefined &&
      list(state.nodes[child])
    );
  };
  const single = entries.length === 1;
  if (single) {
    if (!simple(first) && !parentOnly(first))
      throw host.fail("List range beside mixed attachments is not qualified");
  } else {
    const siblings =
      entries.length === 2 &&
      simple(first) &&
      simple(last) &&
      first.owner.id === last.owner.id &&
      first.owner.children[first.owner.children.indexOf(first.item.id) + 1] ===
        last.item.id;
    const child =
      entries.length === 2 &&
      parentOnly(first) &&
      simple(last) &&
      first.item.children[1] === last.owner.id &&
      last.owner.children[0] === last.item.id;
    if (!siblings && !child)
      throw host.fail("This list selection shape is not qualified");
  }
  const ids = range.slices.flatMap((s) => s.atoms.map((a) => a.id));
  // Two existing paragraphs already supply the required boundary; their wrappers
  // and all unselected descendants stay untouched. No join-and-recreate step.
  const intents: ListStep[] = single
    ? [{ kind: "listEnter", at: range.start }]
    : [];
  if (isNonEmpty(ids)) intents.push({ kind: "delete", ids });
  if (!isNonEmpty(intents)) return { intent: null, state, after: range.end };
  const intent: ListPlanIntent = { kind: "batch", intents },
    next = host.apply(state, { ...op, intent });
  const block = single ? tailOf(`${op.id}:part:0`) : last.p.id;
  return { intent, state: next, after: host.gap(next, block, 0) };
}
