// SPDX-License-Identifier: MPL-2.0
// Public type vocabulary for migrated capabilities, not a complete storage or SDK declaration.
export type {
  BlockId,
  ColumnId,
  ReplicaId,
  CharacterId,
  Atom,
} from "./text.js";
export type {
  DocumentTopologyNode,
  ContainerNode,
  TextNode,
  DocumentTopology,
  DocumentReadView,
  BlockSelectionView,
} from "./document.js";
export type {
  StableGap,
  TextPoint,
  RangeSlice,
  TextSelection,
  CellSelection,
  BoundarySelection,
  BlockSelection,
  EditorSelection,
} from "./selection.js";
export type { TreeCommand } from "./commands.js";
export type {
  MoveDirection,
  MoveAvailability,
  BlockMoveCommand,
  BlockMovePreview,
  BlockMovePlan,
} from "./movement.js";

export type {
  DisplayToken,
  DisplayBoundary,
  ListMarker,
  DocumentViewNode,
  DisplayGroup,
  LogicalDocumentView,
} from "./read-view.js";
export type {
  BlockDeletePreview,
  BlockDeleteCommand,
  BlockDeletePlan,
} from "./deletion.js";

export type {
  TableEditSelection,
  CreateTableCommand,
  RowSide,
  ColumnSide,
  CellDirection,
  InsertRowCommand,
  InsertColumnCommand,
  ClearCellsCommand,
  PasteCellsCommand,
  CaretCommandPlan,
  SelectionCommandPlan,
  CellNavigationPlan,
} from "./table-commands.js";

export type {
  RowSizeWitness,
  ColumnSizeValue,
  ColumnSizeWitness,
  ResizeRowCommand,
  ResizeColumnCommand,
  CellStylePatch,
  HeaderStylePatch,
  TableStylePatch,
  FormatTableCommand,
} from "./table-appearance.js";

export type {
  ImageMime,
  ImageInsert,
  ImageComplete,
  ImageDelete,
  ImagePresence,
  MediaCommand,
  MediaIntent,
  MediaInverse,
  PendingImage,
} from "./media.js";

export type {
  ListKind,
  ListNumberingCommand,
  ListNumberingActive,
  RunStartCommand,
  RunStartActive,
  ListMarkerCommand,
  ListMarkerActive,
  PresentedMarker,
} from "./list-presentation.js";

export type {
  ImageSizeWitness,
  ImageResizeCommand,
  RestoreImageSize,
} from "./media.js";

export type {
  CodeLanguage,
  CodeLanguageCommand,
  CodeLanguageAuto,
  CodeLanguageActive,
  CodeLanguageIntent,
  CodeLanguageView,
} from "./code-language.js";

export type {
  DistributionWitness,
  DistributeColumnsCommand,
  RestoreDistributedWidths,
} from "./table-distribution.js";

export type {
  TableAxis,
  TableOrderWitness,
  TableMoveCommand,
  RestoreTableOrder,
} from "./table-order.js";

export type {
  TableDeletionAxis,
  TableGeometry,
  TableDeletionScope,
  TableDeletionPlan,
  TableDeleteCommand,
} from "./table-deletion.js";

export type {
  PlainTextInsert,
  DeleteCharacters,
  TextDeleteDirection,
} from "./text-commands.js";

export type {
  InlineFormatOptions,
  CellFormatOptions,
  FormatSummary,
  InlineFormatProperty,
  ToggleFormatProperty,
} from "./text-formatting.js";

export type { CreationActive } from "./creation.js";
