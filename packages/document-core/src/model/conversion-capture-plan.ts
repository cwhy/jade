// SPDX-License-Identifier: MPL-2.0
import { originScopes, subsetOrigins } from "./conversion-origin-plan.js";
import type {
  ConversionOrigin,
  ConversionProjection,
} from "./conversion-origin-plan.js";
import type { BlockId } from "../types/text.js";
import type { SourceWindow } from "../types/retained.js";
import type { UnreviewedConversionShape } from "./conversion-command-shape.js";
import type { LanguageSource } from "./effective-language.js";
import type { CapturedLanguageOrigin } from "./language-owner.js";
export interface ConversionCaptureContext {
  readonly scope: string | null;
  readonly basis: string | readonly string[] | null;
  readonly origins: readonly ConversionOrigin[] | null | undefined;
}
// This object has not yet passed command shape/current-state admission.
export interface PendingConversionCapture {
  readonly kind: "textConvert";
  readonly parent: BlockId;
  readonly target: "code" | "paragraph";
  readonly windows: readonly SourceWindow[];
  readonly edges: readonly string[];
  readonly scope?: string;
  readonly origins?: readonly ConversionOrigin[];
  readonly basis?: string;
  readonly bases?: readonly string[];
  readonly languageSource?: LanguageSource;
  readonly languageOrigins?: readonly CapturedLanguageOrigin[];
}
export type CapturedTextConversion = UnreviewedConversionShape & {
  readonly parent: BlockId;
};
function sharedBasis(
  value: ConversionCaptureContext["basis"],
): value is readonly string[] {
  return Array.isArray(value);
}
export interface ConversionCapturePort<S> {
  projection(
    state: S,
    parent: BlockId,
    context: ConversionCaptureContext,
  ): ConversionProjection;
  extent(state: S, block: BlockId): SourceWindow;
  boundary(state: S, block: BlockId): string;
  ledger(
    state: S,
  ): readonly {
    readonly id: string;
    readonly scope?: string | null | undefined;
  }[];
  source(
    state: S,
    parent: BlockId,
    blocks: readonly BlockId[],
  ): LanguageSource | null;
  memories(
    state: S,
    parent: BlockId,
    blocks: readonly BlockId[],
    context: ConversionCaptureContext,
  ): readonly CapturedLanguageOrigin[] | null;
  admit(state: S, intent: PendingConversionCapture): CapturedTextConversion;
  members(state: S, intent: UnreviewedConversionShape): readonly BlockId[];
  fail(message: string): never;
}
export function captureTextConversion<S>(
  state: S,
  parent: BlockId,
  selected: readonly BlockId[],
  target: "code" | "paragraph",
  context: ConversionCaptureContext,
  host: ConversionCapturePort<S>,
): CapturedTextConversion {
  if (
    !Array.isArray(selected) ||
    !selected.length ||
    new Set(selected).size !== selected.length
  )
    host.fail("select ordinary paragraphs");
  const chosen: readonly BlockId[] = selected;
  const projected = host.projection(state, parent, context),
    blocks = chosen.flatMap((block) => projected.sources.get(block) || [block]);
  const windows: {
    source: BlockId;
    left: string | null;
    right: string | null;
  }[] = [];
  for (const block of blocks) {
    const next = host.extent(state, block),
      previous = windows.at(-1);
    if (
      previous &&
      previous.source === next.source &&
      previous.right !== null &&
      previous.right === next.left
    )
      previous.right = next.right;
    else windows.push({ ...next });
  }
  let { origins, basis } = context;
  if (origins) {
    origins = subsetOrigins(origins, windows);
    if (sharedBasis(basis) && basis.length) {
      const scopes = new Set(originScopes({ origins })),
        stored = host.ledger(state),
        byId = new Map<string, string | null | undefined>();
      for (const entry of stored)
        if (!byId.has(entry.id)) byId.set(entry.id, entry.scope);
      basis = basis.filter((id) => {
        const scope = byId.get(id);
        return scope !== undefined && scope !== null && scopes.has(scope);
      });
    }
    if (sharedBasis(basis) && !basis.length) basis = null;
  }
  const pending: PendingConversionCapture = {
    kind: "textConvert",
    ...(context.scope ? { scope: context.scope } : {}),
    ...(origins ? { origins } : {}),
    ...(basis
      ? typeof basis === "string"
        ? { basis }
        : { bases: basis }
      : {}),
    parent,
    target,
    windows,
    edges:
      target === "paragraph"
        ? blocks.slice(1).map((block) => host.boundary(state, block))
        : [],
  };
  const memory = target === "code" ? host.source(state, parent, blocks) : null;
  let intent: PendingConversionCapture = pending;
  if (target === "code") {
    if (memory) intent = { ...pending, languageSource: memory };
    else {
      const memories = host.memories(state, parent, blocks, {
        scope: context.scope,
        basis,
        origins,
      });
      if (memories) intent = { ...pending, languageOrigins: memories };
    }
  }
  const admitted = host.admit(state, intent),
    members = host.members(state, admitted);
  if (
    members.length !== blocks.length ||
    members.some((id, index) => id !== blocks[index])
  )
    host.fail("select in document order");
  return admitted;
}
