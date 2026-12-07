// SPDX-License-Identifier: MPL-2.0
import { creationProseContainer } from "./creation-queries.js";
import { continuationItem } from "./list-continuation.js";
import { isRetainedListSuffix } from "./list-suffix.js";
import type {
  CreationQueryState,
  CreationProseOwner,
} from "./creation-query-state.js";
import type { ContainerNode, DocumentTopologyNode } from "../types/document.js";
import type { BlockId } from "../types/text.js";
import type { PartitionCommand } from "./flow-family-query.js";

type Paragraph = Extract<DocumentTopologyNode, { type: "paragraph" | "code" }>;
type List = Extract<ContainerNode, { type: "bullet_list" | "ordered_list" }>;
type Item = Extract<ContainerNode, { type: "list_item" }>;
type StartContext =
  | {
      readonly kind: "prose";
      readonly source: Paragraph;
      readonly owner: CreationProseOwner;
    }
  | {
      readonly kind: "list";
      readonly source: Paragraph;
      readonly owner: Item;
      readonly list: List;
    };
interface StartReviewHost {
  parent(id: BlockId): DocumentTopologyNode | null | undefined;
  scopedBody(id: BlockId): boolean;
  fail(message: string): Error;
}
const isList = (node: DocumentTopologyNode | null | undefined): node is List =>
  node?.type === "bullet_list" || node?.type === "ordered_list";
// Review editing context before consulting an existing partition family.
// Relationship checks do not turn this context into a persisted-state certificate.
export function reviewPartitionStart(
  state: CreationQueryState,
  kind: Exclude<PartitionCommand, { kind: "listBoundaryActive" }>["kind"],
  source: DocumentTopologyNode,
  { parent, scopedBody, fail }: StartReviewHost,
): StartContext {
  const owner = parent(source.id),
    list = owner && parent(owner.id);
  const scoped = kind === "logicalEnter" && scopedBody(source.id);
  const prose =
    (kind === "proseEnter" || kind === "logicalEnter") &&
    !(scoped && owner?.type === "list_item" && owner.children[0] === source.id);
  if (
    source.type !== "paragraph" &&
    !(kind === "logicalEnter" && source.type === "code")
  )
    throw fail("Paragraph Enter context changed");
  if (prose) {
    if (
      !owner ||
      (owner.type !== "doc" &&
        owner.type !== "cell" &&
        owner.type !== "list_item") ||
      !(
        owner.type === "doc" ||
        owner.type === "cell" ||
        creationProseContainer(state, source.id, owner) ||
        continuationItem(state, source.id, owner) ||
        (scoped && owner.type === "list_item")
      )
    )
      throw fail("Paragraph Enter context changed");
    return { kind: "prose", source, owner };
  }
  if (
    owner?.type !== "list_item" ||
    !isList(list) ||
    owner.children[0] !== source.id
  )
    throw fail("Paragraph Enter context changed");
  return { kind: "list", source, owner, list };
}
interface Seed {
  readonly id: string;
  readonly source: BlockId;
  readonly order: readonly ["home"];
  readonly cuts: Readonly<Record<string, never>>;
}
type ProseSeed = Seed & {
  readonly kind: "prose";
  readonly textType?: "code";
  readonly parent: BlockId;
  readonly layout: { readonly blocks: readonly [BlockId]; readonly home: 0 };
};
type ListSeed = Seed & {
  readonly kind?: never;
  readonly homeItem: BlockId;
  readonly list: BlockId;
  readonly rest: readonly BlockId[];
  readonly layout: {
    readonly blocks: readonly [BlockId];
    readonly home: 0;
    readonly parentItems: readonly [BlockId];
    readonly childItems: readonly [];
  };
  readonly placements: Readonly<Record<string, string | null>>;
} & (
    | { readonly generatedChildList: true; readonly childList: BlockId }
    | {
        readonly generatedChildList?: never;
        readonly childList: BlockId | null;
      }
  );
interface StartWriteHost {
  write(field: "nodes"): Record<string, DocumentTopologyNode>;
  fail(message: string): Error;
}
// A fresh family has no cuts. Its inferred grammar and required ownership fields
// are constructed together; generated attachment children are staged once.
export function startPartitionFamily(
  state: Pick<CreationQueryState, "nodes">,
  context: StartContext,
  action: string,
  { write, fail }: StartWriteHost,
): ProseSeed | ListSeed {
  const { source, owner } = context;
  const seed: Seed = {
    id: `${action}:family`,
    source: source.id,
    order: ["home"],
    cuts: {},
  };
  if (context.kind === "prose")
    return {
      ...seed,
      kind: "prose",
      ...(source.type === "code" ? { textType: "code" as const } : {}),
      parent: owner.id,
      layout: { blocks: [source.id], home: 0 },
    };
  const childId = owner.children[1],
    child = childId === undefined ? undefined : state.nodes[childId];
  const attachments = owner.children.slice(1),
    generated = attachments.length > 0 && !isList(child);
  if (generated && !isRetainedListSuffix(state, attachments))
    throw fail("List Enter beside mixed content requires review");
  const generatedId = `${action}:attachment-children` as BlockId;
  if (generated) {
    if (state.nodes[generatedId])
      throw fail("Attachment child identity reused");
    write("nodes")[generatedId] = {
      id: generatedId,
      type: context.list.type,
      live: false,
      children: [],
    };
  }
  return {
    ...seed,
    homeItem: owner.id,
    list: context.list.id,
    ...(generated
      ? { generatedChildList: true, childList: generatedId }
      : { childList: isList(child) ? child.id : null }),
    rest: attachments,
    layout: {
      blocks: [source.id],
      parentItems: [owner.id],
      childItems: [],
      home: 0,
    },
    placements: { [owner.id]: owner.placement ?? null },
  };
}
