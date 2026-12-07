// SPDX-License-Identifier: MPL-2.0
import type { Atom, BlockId, Piece } from "../types/text.js";
import type { TextNodeKind } from "../types/document.js";
import type { StableGap } from "../types/selection.js";
import type { StoredMark } from "../types/formatting.js";
import type { NonEmpty } from "../types/content.js";
import type {
  PlainTextInsert,
  DeleteCharacters,
} from "../types/text-commands.js";
import type { FieldState, FieldNode } from "./text-fields-state.js";

export type ReplacementState = FieldState & {
  readonly nodes: Readonly<
    Record<string, FieldNode & { readonly language?: string }>
  >;
};
export type ReplacementAtom = Omit<Atom, "marks"> & {
  readonly marks: readonly StoredMark[];
};
export interface ReplacementReadPort<S> {
  read(state: S, block: BlockId): readonly ReplacementAtom[];
  order(state: S): readonly BlockId[];
}
export interface ReplacementHost<S> extends ReplacementReadPort<S> {
  gap(state: S, block: BlockId, offset: number): StableGap;
  fail(message: string): Error;
}
// Review admission certifies the envelope, not its target witnesses. Targets are
// matched against a fresh read before any text commands can be produced.
export type TextReplacementReview = {
  readonly kind: "textReplace";
  readonly query: string;
  readonly replacement: string;
  readonly matchCase: boolean;
} & (
  | { readonly scope: "one"; readonly targets: readonly [unknown] }
  | { readonly scope: "all"; readonly targets: NonEmpty<unknown> }
);
export type ReplacementWitness = {
  readonly block: BlockId;
  readonly pieces: readonly Piece[];
  readonly marks: readonly (readonly [number, readonly StoredMark[]])[];
} & (
  | { readonly type: "code"; readonly language: string | null }
  | { readonly type: Exclude<TextNodeKind, "code">; readonly language?: never }
);
export interface ReplacementMatch {
  readonly block: BlockId;
  readonly from: number;
  readonly to: number;
  readonly first: Atom["id"];
  readonly text: string;
  readonly atoms: NonEmpty<ReplacementAtom>;
  readonly witness: ReplacementWitness;
}
export type ReplacementInsert = Omit<PlainTextInsert, "marks"> & {
  readonly marks: readonly StoredMark[];
};
export interface ReplacementOrigin {
  readonly part: number;
  readonly start: StableGap;
  readonly end: StableGap;
  readonly length: number;
}
export interface PreparedTextReplacement {
  readonly intent: {
    readonly kind: "batch";
    // Inserts use live reviewed identities; the single deletion claim comes last.
    readonly intents: readonly [...ReplacementInsert[], DeleteCharacters];
  };
  readonly origins: readonly ReplacementOrigin[];
}
