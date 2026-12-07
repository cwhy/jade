// SPDX-License-Identifier: MPL-2.0
import type { NonEmpty } from "./content.js";
import type { RetainedTextReadState, ProjectedJoin } from "./retained.js";
import type { LanguageReadFields } from "./code-language.js";
import type { Atom, BlockId } from "./text.js";
import type {
  DocumentTopologyNode,
  DocumentReadView,
  BlockSelectionView,
} from "./document.js";
import type { StableGap, TextPoint } from "./selection.js";
// A projected separator is a boundary identity, not an owned text character.
export interface DisplayBoundary {
  readonly id: string;
  readonly right: BlockId;
  readonly hidden?: boolean;
}
export type DisplayToken =
  | (Atom & { readonly boundary?: never; readonly source?: BlockId })
  | (DisplayBoundary & {
      readonly boundary: true;
      readonly char: "\n";
      readonly marks: readonly [];
    });
export type ListMarker = {
  readonly id: BlockId;
  readonly continuation?: boolean;
} & (
  | { readonly type: "ordered_list"; readonly number: number }
  | { readonly type: "bullet_list"; readonly number?: never }
);
// Metadata consumed by projection. Other retained ledgers are deliberately not
// declared here. Language reads expose contributions, not the writable ledger.
interface ViewMetadata extends LanguageReadFields {
  readonly codeConversion?: string;
  readonly fields?: Readonly<Record<string, BlockId>>;
  readonly sourceContainer?: BlockId;
  readonly sourceList?: BlockId;
  readonly markers?: readonly ListMarker[];
  readonly projectionNodes?: Readonly<Record<string, DocumentViewNode>>;
}
export type DocumentViewNode = DocumentTopologyNode & ViewMetadata;
export type ViewContainer = Extract<
  DocumentViewNode,
  { readonly children: readonly BlockId[] }
>;
export interface DisplayGroup {
  readonly id: BlockId;
  readonly type: DocumentTopologyNode["type"];
  readonly blocks: NonEmpty<BlockId>;
  readonly boundaries: readonly DisplayBoundary[];
  readonly node?: DocumentViewNode;
  readonly conversion?: string;
  readonly projectedParent?: boolean;
}
export interface DocumentViewState extends RetainedTextReadState {
  readonly root: BlockId;
  readonly nodes: Readonly<Record<string, DocumentViewNode>>;
  readonly listFamilies: object;
  readonly joinProjection: readonly ProjectedJoin[];
  readonly formats: unknown;
}
// Legacy storage/projection reducers bind these operations; this interface does
// not certify their implementations or expose their complete stored schema.
export interface DocumentReadPort<S extends DocumentViewState> {
  layout(state: S, parent: BlockId): readonly DisplayGroup[];
  storedText(state: S, block: BlockId): readonly Atom[];
  conversionTokens(state: S, group: DisplayGroup): readonly DisplayToken[];
  storedGap(
    state: S,
    block: BlockId,
    offset: number,
    affinity: "left" | "right",
  ): StableGap;
  storedResolve(state: S, gap: StableGap): TextPoint;
  listMarkers(state: S, list: BlockId): readonly ListMarker[];
  conversionLanguage(state: S, conversion: string): LanguageReadFields;
}
export interface LogicalDocumentView
  extends DocumentReadView, BlockSelectionView {
  readonly root: BlockId;
  node(id: BlockId): DocumentViewNode | undefined;
  parent(id: BlockId): ViewContainer | undefined;
  sourceId(id: BlockId): BlockId | undefined;
  group(id: BlockId): DisplayGroup;
  listMarkers(id: BlockId): readonly ListMarker[];
  signature(id: BlockId): readonly unknown[];
  stats(): {
    readonly materializedLeaves: number;
    readonly reusedTopology: boolean;
  };
}
