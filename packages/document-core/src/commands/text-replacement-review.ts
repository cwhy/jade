// SPDX-License-Identifier: MPL-2.0
import {
  textReplacementMatches,
  replacementMarks,
  validateTextReplacement,
} from "../model/text-replacement-plan.js";
import type {
  ReplacementMatch,
  ReplacementState,
  ReplacementReadPort,
  TextReplacementReview,
} from "../model/text-replacement-state.js";
import type { BlockId, CharacterId } from "../types/text.js";
import type { TextNodeKind } from "../types/document.js";
import type { NonEmpty } from "../types/content.js";
import type { StoredMark } from "../types/formatting.js";

export type ReplacementReviewOptions = {
  readonly query: string;
  readonly replacement: string;
  readonly matchCase?: boolean;
} & (
  | { readonly scope?: "all"; readonly target?: never }
  | {
      readonly scope: "one";
      readonly target: { readonly block: BlockId; readonly first: CharacterId };
    }
);
export interface ReplacementPreview {
  readonly block: BlockId;
  readonly type: TextNodeKind;
  readonly from: number;
  readonly to: number;
  readonly before: string;
  readonly after: string;
  readonly marks: readonly StoredMark[];
}
export interface ReplacementReviewResult {
  readonly intent: TextReplacementReview;
  readonly changed: number;
  readonly preview: NonEmpty<ReplacementPreview>;
}

export function reviewTextReplacement<S extends ReplacementState>(
  state: S,
  {
    query,
    replacement,
    matchCase = false,
    scope = "all",
    target,
  }: ReplacementReviewOptions,
  host: ReplacementReadPort<S>,
): ReplacementReviewResult | null {
  const matches = textReplacementMatches(state, query, matchCase, host),
    selected =
      scope === "one"
        ? matches.filter(
            (match) =>
              match.block === target?.block && match.first === target?.first,
          )
        : matches;
  const first = selected[0];
  if (!first) return null;
  const intent = {
    kind: "textReplace",
    query,
    replacement,
    matchCase,
    scope,
    targets: selected.map((match) => match.witness),
  };
  validateTextReplacement(intent);
  const previewOf = (match: ReplacementMatch): ReplacementPreview => ({
    block: match.block,
    type: match.witness.type,
    from: match.from,
    to: match.to,
    before: match.text,
    after: replacement,
    marks: replacementMarks(match.witness.type, match.atoms),
  });
  const preview: [ReplacementPreview, ...ReplacementPreview[]] = [
    previewOf(first),
  ];
  let changed = Number(first.text !== replacement);
  for (let i = 1; i < selected.length; i++) {
    const match = selected[i]!;
    preview.push(previewOf(match));
    if (match.text !== replacement) changed++;
  }
  return { intent, changed, preview };
}
