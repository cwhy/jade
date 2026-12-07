// SPDX-License-Identifier: MPL-2.0
import type { MarkType } from "../text/marks.js";
import type { Piece, CharacterId } from "./text.js";
// Historical storage marks are not normalized clipboard marks. In particular,
// older highlight attributes must survive byte-preserving history/replay.
export type StoredMark =
  | string
  | {
      readonly type: string;
      readonly attrs?: Readonly<Record<string, unknown>>;
      readonly [key: string]: unknown;
    };
export interface FormatLayer {
  readonly id: string;
  readonly property: MarkType;
  readonly value: StoredMark | null;
  readonly active: boolean;
}
export interface FormatCell {
  readonly base: readonly StoredMark[];
  readonly layers: readonly FormatLayer[];
}
export interface FormatSpan extends Piece {
  readonly value: number;
}
export interface CompactFormatStore {
  readonly version: 1;
  readonly values: readonly FormatCell[];
  readonly spans: readonly FormatSpan[];
}
export type LegacyFormatStore = Readonly<Record<string, FormatCell>>;
export type FormatStore = CompactFormatStore | LegacyFormatStore;

// Stored formatting reads shared by commands and retained-content review.
export interface FormattingAtom {
  readonly id: CharacterId;
  readonly marks: readonly StoredMark[];
}
