// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "./text.js";
import type { BlockSelection } from "./selection.js";
import type { NonEmpty } from "./content.js";
import type { Placement, TreeCommand } from "./commands.js";
export type MoveDirection = "up" | "down";
export interface SectionSource {
  readonly nodes: readonly BlockId[];
  readonly windows: readonly {
    readonly source: BlockId;
    readonly left: string | null;
    readonly right: string | null;
  }[];
}
export interface SectionMoveCommand {
  readonly kind: "sectionMove";
  readonly parent: BlockId;
  readonly group: string;
  readonly item: BlockId;
  readonly section: SectionSource;
  readonly target: SectionSource;
  readonly direction: MoveDirection;
}
export type BlockMoveCommand =
  | SectionMoveCommand
  | {
      readonly kind: "batch";
      readonly intents: NonEmpty<Extract<TreeCommand, { kind: "treePlace" }>>;
    };
export interface MoveAvailability {
  readonly up: boolean;
  readonly down: boolean;
}
interface MovePreviewBase extends MoveAvailability {
  readonly range: BlockSelection;
  readonly parent: BlockId;
}
export type BlockMovePreview = MovePreviewBase &
  (
    | {
        readonly kind: "section";
        readonly moves: Readonly<
          Record<MoveDirection, SectionMoveCommand | null>
        >;
      }
    | {
        readonly kind?: never;
        readonly roots: NonEmpty<BlockId>;
        readonly order: readonly BlockId[];
        readonly placements: readonly Placement[];
      }
  );
export interface BlockMovePlan<State> {
  readonly intent: BlockMoveCommand | null;
  readonly state: State;
  readonly selection: BlockSelection;
}
