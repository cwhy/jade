// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { DocumentTopologyNode, ContainerNode } from "../types/document.js";
import type { ContentRetirement } from "../types/retained.js";
import type { TreeInverse } from "../types/commands.js";
// Read capabilities for creation lineage, not the complete creation ledger.
export interface CreationExtentRecord {
  readonly id: string;
  readonly kind?: string;
  readonly root: BlockId;
  readonly parent: BlockId;
  readonly scope: BlockId;
  readonly members: readonly BlockId[];
  readonly children: readonly BlockId[];
}
export interface CreationFamily {
  readonly id: string;
  readonly kind?: string;
  readonly source: BlockId;
  readonly cuts: Readonly<
    Record<string, { readonly id: string; readonly block: BlockId }>
  >;
  readonly layout: {
    readonly blocks: readonly BlockId[];
    readonly parentItems?: readonly BlockId[];
    readonly childItems?: readonly BlockId[];
    readonly home?: number;
  };
  readonly regions?: readonly { readonly kind: string }[];
  readonly homeItem?: BlockId;
  readonly list?: BlockId;
  readonly childList?: BlockId | null;
  readonly generatedChildList?: boolean;
  readonly rest?: readonly BlockId[];
}
export interface CreationQueryState {
  readonly nodes: Readonly<
    Record<
      string,
      DocumentTopologyNode & ContentRetirement & { readonly creation?: string }
    >
  >;
  readonly listFamilies: Readonly<Record<string, CreationFamily>>;
  readonly creations: Readonly<Record<string, CreationExtentRecord>>;
  readonly creationPlacements: Readonly<
    Record<
      string,
      {
        readonly creations: readonly string[];
        readonly intent: { readonly kind: string };
        readonly destination?: BlockId;
      }
    >
  >;
}
export interface CreationExtent<Family extends CreationFamily = CreationFamily> {
  readonly f: Family | null;
  readonly roots: readonly BlockId[];
  readonly members: readonly BlockId[];
  readonly children: readonly BlockId[];
  readonly cutMembers: readonly BlockId[];
  readonly lineageMembers: readonly BlockId[];
}
export type CreationProseOwner = Extract<
  ContainerNode,
  { type: "doc" | "cell" | "list_item" }
>;
export type WrapperRestoration = Extract<TreeInverse, { mode: "wrap" }>;

// Read capabilities for retained creation checks, not the complete birth ledger.
export interface CreationScopeRecord extends Pick<
  CreationExtentRecord,
  "scope" | "parent" | "members"
> {
  readonly clearOwner: string | null;
  readonly holds: Readonly<Record<string, boolean>>;
}
export interface CreationPlacementRead extends CreationQueryState {
  readonly nodes: Readonly<
    Record<
      string,
      CreationQueryState["nodes"][string] & {
        readonly clearOwner?: string;
        readonly creationHidden?: string;
      }
    >
  >;
}
