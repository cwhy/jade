// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ReplicaId } from "./text.js";
import type { DisplayToken } from "./read-view.js";
import type { StableGap, TextPoint } from "./selection.js";
// The topology capability shared by model operations and read-side queries.
// Retained storage ledgers are intentionally not represented by a catch-all bag.
// Presentation metadata is outside this capability: a Body paragraph may retain
// its prior code language, unlike a normalized transferable paragraph.
interface NodeIdentity {
  readonly id: BlockId;
  readonly live: boolean;
  readonly placement?: string | null;
}
interface Leaf extends NodeIdentity {
  readonly children?: never;
}
interface Container extends NodeIdentity {
  readonly children: readonly BlockId[];
  readonly text?: never;
}
export type TextNodeKind = "paragraph" | "code" | "text_field";
export type DocumentTopologyNode =
  | (Leaf & {
      readonly type: "paragraph";
      readonly text?: ReplicaId;
    })
  | (Leaf & {
      readonly type: "code";
      readonly text?: ReplicaId;
    })
  | (Leaf & {
      readonly type: "text_field";
      readonly text?: ReplicaId;
    })
  | (Leaf & { readonly type: "image"; readonly text?: never })
  | (Container & { readonly type: "doc" })
  | (Container & { readonly type: "ordered_list" })
  | (Container & { readonly type: "bullet_list" })
  | (Container & { readonly type: "list_item" })
  | (Container & { readonly type: "table" })
  | (Container & { readonly type: "row" })
  | (Container & {
      readonly type: "cell";
      readonly colspan?: number;
      readonly rowspan?: number;
    });
export type ContainerNode = Extract<
  DocumentTopologyNode,
  { readonly children: readonly BlockId[] }
>;
export type TextNode = Extract<
  DocumentTopologyNode,
  { readonly type: TextNodeKind }
>;
export type NodeMap = Record<string, DocumentTopologyNode>;
export interface DocumentTopology {
  readonly nodes: Readonly<NodeMap>;
}
// A lazy read capability, not a declaration that the legacy projection engine
// or its complete storage state has already been migrated.
export interface DocumentReadView {
  readonly order: readonly BlockId[];
  node(id: BlockId): DocumentTopologyNode | undefined;
  parent(id: BlockId): ContainerNode | undefined;
  position(id: BlockId): number | undefined;
  isField(id: BlockId): boolean;
  changed(id: BlockId): boolean;
  length(id: BlockId): number;
  text(id: BlockId): readonly DisplayToken[];
  gapAt(id: BlockId, offset: number, affinity?: "left" | "right"): StableGap;
  resolveGap(gap: StableGap): TextPoint;
}

// Displayed block membership can differ from retained storage after conversion.
// Only the metadata needed to capture those identities is part of this port.
export interface BlockSelectionView extends Pick<DocumentReadView, "parent"> {
  node(
    id: BlockId,
  ):
    | (DocumentTopologyNode & { readonly sourceContainer?: BlockId })
    | undefined;
  group(id: BlockId): { readonly blocks: readonly BlockId[] };
}
