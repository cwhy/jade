// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "./text.js";
import type { NonEmpty } from "./content.js";
export type Placement = string | null;
export type WrapperKind = "ordered_list" | "bullet_list" | "list_item";
export interface StructuralLocation {
  readonly id: BlockId;
  readonly parent: BlockId;
  readonly before: BlockId | null;
  readonly placement: Placement;
}
export type TreeCommand =
  | {
      readonly kind: "treePlace";
      readonly node: BlockId;
      readonly from: BlockId;
      readonly parent: BlockId;
      readonly before: BlockId | null;
      readonly expected: Placement;
    }
  | {
      readonly kind: "treeWrap";
      readonly id: BlockId;
      readonly type: WrapperKind;
      readonly nodes: NonEmpty<BlockId>;
      readonly from: BlockId;
      readonly expected: readonly Placement[];
      readonly revive?: boolean;
    }
  | {
      readonly kind: "treeUnwrap";
      readonly node: BlockId;
      readonly expected: Placement;
    }
  | {
      readonly kind: "treePrune";
      readonly node: BlockId;
      readonly expected: Placement;
    };
interface RestoreBase {
  readonly kind: "treeRestore";
  readonly node: BlockId;
  readonly expected: Placement;
}
export type TreeInverse = RestoreBase &
  (
    | ({ readonly mode: "place" } & StructuralLocation)
    | {
        readonly mode: "unwrap";
        readonly children: readonly StructuralLocation[];
        readonly childExpected?: readonly Placement[];
      }
    | {
        readonly mode: "wrap";
        readonly location: StructuralLocation;
        readonly children: readonly StructuralLocation[];
        readonly childExpected?: readonly Placement[];
      }
  );
export type TreeIntent = TreeCommand | TreeInverse;

export interface StructuralCommandBatch {
  readonly kind: "batch";
  readonly intents: NonEmpty<TreeCommand>;
}
