// SPDX-License-Identifier: MPL-2.0
import { conversionEffectBatch } from "./conversion-effects.js";
import { isNonEmpty, mapNonEmpty } from "../collections/non-empty.js";
import type { UnreviewedConversionShape } from "./conversion-command-shape.js";
import type { NonEmpty } from "../types/content.js";
import type { BlockId } from "../types/text.js";
import type { SourceWindow } from "../types/retained.js";
import type {
  ConversionReviewSource,
  FormattingLoss,
} from "./conversion-content.js";
import {
  listScopeLeaves,
  captureListItems,
  listScopeSections,
  scopeProjection,
  selectedListLeaves,
} from "./list-scope-query.js";
import type { ListScopeProjectionState } from "./list-scope-query.js";
import {
  captureConversionNumbering,
  validateConversionNumbering,
} from "./conversion-numbering.js";
import type {
  ConversionNumberingState,
  ConversionMarkerSlot,
} from "./conversion-numbering.js";

export type ListConversionState = ListScopeProjectionState &
  ConversionNumberingState;
export type CapturedListPart = ConversionReviewSource & {
  readonly kind: "textConvert";
  readonly loss?: readonly FormattingLoss[];
  readonly scope: BlockId;
  readonly target: "code";
};
export interface ListCodeConversion {
  readonly kind: "listCodeConvert";
  readonly parent: BlockId;
  readonly scope: BlockId;
  readonly parts: NonEmpty<CapturedListPart>;
  readonly numbering: readonly ConversionMarkerSlot[];
  readonly partial?: true;
}
export interface ListConversionPort<S> {
  capture(
    state: S,
    parent: BlockId,
    blocks: NonEmpty<BlockId>,
    scope: BlockId,
  ): CapturedListPart;
  loss(state: S, part: CapturedListPart): readonly FormattingLoss[];
  extent(state: S, block: BlockId): SourceWindow;
  review(
    state: S,
    input: unknown,
  ): ConversionReviewSource & UnreviewedConversionShape;
  members(state: S, part: ConversionReviewSource): readonly BlockId[];
  fail(message: string): never;
}
export function captureListCode<S extends ListConversionState>(
  state: S,
  parent: BlockId,
  scope: BlockId,
  host: ListConversionPort<S>,
  { items }: { readonly items?: readonly BlockId[] } = {},
): ListCodeConversion {
  const leaves =
    items === undefined
      ? listScopeLeaves(state, parent, scope)
      : captureListItems(state, parent, scope, items);
  const parts = listScopeSections(state, parent, scope, leaves).map(
    (blocks) => {
      const part = host.capture(state, parent, blocks, scope),
        loss = host.loss(state, part);
      return { ...part, ...(loss.length ? { loss } : {}) };
    },
  );
  if (!isNonEmpty(parts)) host.fail("Select list text");
  const numberingItems = items ?? state.nodes[scope]?.children;
  if (!numberingItems) host.fail("List conversion scope changed");
  return {
    kind: "listCodeConvert",
    parent,
    scope,
    parts,
    numbering: captureConversionNumbering(
      state,
      scope,
      numberingItems,
      (state, block) => host.extent(state, block),
    ),
    ...(items === undefined ? {} : { partial: true }),
  };
}
function nodeIdentity(state: ListConversionState, id: string): id is BlockId {
  return !!state.nodes[id];
}
function envelope(input: unknown, fail: (message: string) => never) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    !Object.keys(input).every((key) =>
      ["kind", "parent", "scope", "parts", "partial", "numbering"].includes(
        key,
      ),
    ) ||
    !("kind" in input) ||
    input.kind !== "listCodeConvert" ||
    ("partial" in input &&
      input.partial !== undefined &&
      input.partial !== true) ||
    !("parent" in input) ||
    typeof input.parent !== "string" ||
    !("scope" in input) ||
    typeof input.scope !== "string" ||
    !("parts" in input) ||
    !Array.isArray(input.parts)
  )
    return fail("Invalid list conversion");
  const parts: readonly unknown[] = input.parts;
  if (!isNonEmpty(parts)) return fail("Invalid list conversion");
  return {
    parent: input.parent,
    scope: input.scope,
    parts,
    partial: "partial" in input && input.partial === true,
    numbering: "numbering" in input ? input.numbering : undefined,
  };
}
export function reviewListCode<S extends ListConversionState>(
  state: S,
  input: unknown,
  host: ListConversionPort<S>,
): ReviewedListCode {
  const {
    parent,
    scope,
    parts: inputs,
    partial,
    numbering,
  } = envelope(input, (message) => host.fail(message));
  if (!nodeIdentity(state, parent) || !nodeIdentity(state, scope))
    throw Error("List conversion scope changed");
  const projected = scopeProjection(state, parent, scope),
    windows: unknown[] = [];
  for (const input of inputs) {
    if (!input || typeof input !== "object")
      host.fail("Invalid list conversion");
    const extents = "windows" in input ? input.windows : undefined;
    if (Array.isArray(extents)) windows.push(...extents);
    else if (extents) windows.push(extents);
  }
  validateConversionNumbering(state, scope, numbering, windows, {
    review: true,
  });
  // Review once, then reuse the resulting source membership for selection and
  // order checks. All intervening operations are read-only queries.
  const parts = mapNonEmpty(inputs, (input) => host.review(state, input));
  const sources = parts.map((part) => host.members(state, part));
  const selected = new Set<BlockId>();
  for (const id of sources.flat()) {
    const owner = projected.owner.get(id);
    if (owner !== undefined) selected.add(owner);
  }
  const leaves = partial
    ? selectedListLeaves(state, parent, scope, selected).leaves
    : listScopeLeaves(state, parent, scope);
  const sections = listScopeSections(state, parent, scope, leaves);
  if (sections.length !== parts.length)
    host.fail("List media sections changed; review conversion again");
  const checked = mapNonEmpty(parts, (part, i) => {
    assertListPartOwner(part, parent, scope, host.fail);
    const section = sections[i],
      ids = sources[i];
    if (!section || !ids)
      host.fail("List selection changed; review conversion again");
    const expected = section.flatMap((id) => projected.sources.get(id) || [id]);
    if (
      ids.length !== expected.length ||
      ids.some((id, index) => id !== expected[index])
    )
      host.fail("List selection changed; review conversion again");
    return part;
  });
  return { parts: checked, numbering };
}

export type ReviewedListPart = ConversionReviewSource &
  Extract<UnreviewedConversionShape, { readonly target: "code" }> & {
    readonly parent: BlockId;
    readonly scope: BlockId;
  };
export interface ReviewedListCode {
  readonly parts: NonEmpty<ReviewedListPart>;
  readonly numbering: NonEmpty<ConversionMarkerSlot>;
}
function assertListPartOwner(
  part: ConversionReviewSource & UnreviewedConversionShape,
  parent: BlockId,
  scope: BlockId,
  fail: (message: string) => never,
): asserts part is ReviewedListPart {
  if (part.parent !== parent || part.scope !== scope || part.target !== "code")
    fail("List conversion source mismatch");
}
export function validateListCode<S extends ListConversionState>(
  state: S,
  input: unknown,
  host: ListConversionPort<S>,
): void {
  reviewListCode(state, input, host);
}
export interface ListExecutionPort<S, I> extends ListConversionPort<S> {
  execute(
    part: ReviewedListPart,
    action: string,
    group: string,
    numbering: readonly ConversionMarkerSlot[] | undefined,
  ): I;
}
export function executeListCode<S extends ListConversionState, I>(
  state: S,
  input: unknown,
  action: string,
  host: ListExecutionPort<S, I>,
): { readonly kind: "batch"; readonly intents: readonly I[] } {
  const reviewed = reviewListCode(state, input, host);
  return conversionEffectBatch(reviewed.parts, action, (part, id, index) =>
    host.execute(
      part,
      id,
      action,
      index === 0 ? reviewed.numbering : undefined,
    ),
  );
}
