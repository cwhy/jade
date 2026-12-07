// SPDX-License-Identifier: MPL-2.0
import { isNonEmpty } from "../collections/non-empty.js";
import type { DisplayJoin } from "../types/display-join.js";
import type { Contribution } from "../types/contribution.js";
import type { DisplayGroup } from "../types/read-view.js";
import type { OriginScopes } from "./conversion-origin-plan.js";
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
  ledger(state: S): readonly {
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

// A later style keeps separate original owners while sharing their source text.
export interface ScopedCaptureEntry extends Contribution, OriginScopes {
  readonly parent: BlockId;
}
export interface ScopedCapturePort<S, E extends ScopedCaptureEntry> {
  ledger(state: S): readonly E[];
  retired(state: S, entry: E): boolean;
  retainsList(state: S, entry: E): boolean;
  layout(state: S, parent: BlockId): readonly DisplayGroup[];
  projection(
    state: S,
    parent: BlockId,
    scopes: readonly string[],
  ): ConversionProjection;
  members(state: S, entry: E): readonly BlockId[];
  originals(state: S, entry: E): readonly (E & { readonly scope: string })[];
  directOwners(state: S, parent: BlockId): ReadonlyMap<BlockId, BlockId>;
  extent(state: S, block: BlockId): SourceWindow;
  capture(
    state: S,
    parent: BlockId,
    blocks: readonly BlockId[],
    target: "code" | "paragraph",
    context: ConversionCaptureContext,
  ): CapturedTextConversion;
  fail(message: string): never;
}
export function captureScopedConversion<S, E extends ScopedCaptureEntry>(
  state: S,
  parent: BlockId,
  blocks: readonly BlockId[],
  target: "code" | "paragraph",
  host: ScopedCapturePort<S, E>,
): CapturedTextConversion | null {
  const candidates = host
    .ledger(state)
    .filter(
      (entry) =>
        entry.active &&
        ((!host.retired(state, entry) && originScopes(entry).length) ||
          host.retainsList(state, entry)) &&
        entry.parent === parent,
    );
  if (!candidates.length) return null;
  const chosen = new Set(blocks),
    selected = host
      .layout(state, parent)
      .filter((group) => group.blocks.some((id) => chosen.has(id))),
    selectedBlocks = selected.flatMap((group) => group.blocks);
  if (
    !selected.length ||
    selected.some(
      (group) => group.type !== "paragraph" && group.type !== "code",
    ) ||
    selectedBlocks.length !== blocks.length ||
    selectedBlocks.some((id, i) => id !== blocks[i]) ||
    (selected.length > 1 &&
      (target !== "code" ||
        selected.some((group) => group.type !== "paragraph")))
  )
    host.fail("Select complete converted sections with compatible text styles");
  const scopes = [...new Set(candidates.flatMap(originScopes))],
    projection = host.projection(state, parent, scopes),
    sources = blocks.flatMap((id) => projection.sources.get(id) || [id]);
  const roots = new Set<string>(),
    contexts = new Map<string | null, Set<BlockId>>(),
    members = new Map<E, readonly BlockId[]>(),
    originals = new Map<E, readonly (E & { readonly scope: string })[]>();
  const membership = (entry: E) => {
    let ids = members.get(entry);
    if (!ids) {
      ids = host.members(state, entry);
      members.set(entry, ids);
    }
    return ids;
  };
  let hasScoped = false,
    direct: ReadonlyMap<BlockId, BlockId> | undefined;
  for (const id of sources) {
    const winner = candidates.findLast((entry) =>
      membership(entry).includes(id),
    );
    let scope: string | null = null;
    if (winner) {
      let bases = originals.get(winner);
      if (!bases) {
        bases = host.originals(state, winner);
        originals.set(winner, bases);
      }
      const basis = bases.find((entry) => membership(entry).includes(id));
      if (basis) {
        roots.add(basis.id);
        scope = basis.scope;
        hasScoped = true;
      }
    }
    if (!scope && !(direct ??= host.directOwners(state, parent)).has(id))
      host.fail("Selected source has no retained conversion owner");
    let sources = contexts.get(scope);
    if (!sources) {
      sources = new Set();
      contexts.set(scope, sources);
    }
    sources.add(host.extent(state, id).source);
  }
  if (!hasScoped) return null;
  const ordered = host.ledger(state).filter((entry) => roots.has(entry.id));
  if (!isNonEmpty(ordered))
    host.fail("Selected source has no retained conversion owner");
  if (contexts.size === 1 && !contexts.has(null))
    return host.capture(state, parent, blocks, target, {
      scope: ordered[0].scope ?? null,
      basis:
        ordered.length === 1 ? ordered[0].id : ordered.map((entry) => entry.id),
      origins: null,
    });
  const origins: ConversionOrigin[] = [];
  for (const [scope, chosenSources] of contexts) {
    const sources = [...chosenSources];
    if (!isNonEmpty(sources))
      host.fail("Selected source has no retained conversion owner");
    origins.push({ scope, sources });
  }
  return host.capture(state, parent, blocks, target, {
    scope: null,
    basis: ordered.map((entry) => entry.id),
    origins,
  });
}

export interface DisplayAncestor {
  readonly id: BlockId;
  readonly type: string;
}
export type DisplayParentRead<S> = (
  state: S,
  block: BlockId,
) => DisplayAncestor | undefined;
export interface DisplayBoundaryCapturePort<S> {
  parent: DisplayParentRead<S>;
  projection(
    state: S,
    parent: BlockId,
    scope: BlockId | null,
  ): {
    readonly sources: ReadonlyMap<BlockId, readonly BlockId[]>;
  };
  extent(state: S, block: BlockId): SourceWindow;
  review(state: S, intent: DisplayJoin): void;
}
function retainedDisplayHome<S>(
  state: S,
  block: BlockId,
  parentOf: DisplayParentRead<S>,
) {
  let parent = parentOf(state, block),
    scope: BlockId | null = null;
  while (parent && parent.type !== "doc" && parent.type !== "cell") {
    scope = parent.id;
    parent = parentOf(state, parent.id);
  }
  return { parent: parent?.id, scope };
}
export function displayOriginsDiffer<S>(
  state: S,
  left: BlockId,
  right: BlockId,
  parentOf: DisplayParentRead<S>,
): boolean {
  const a = retainedDisplayHome(state, left, parentOf),
    b = retainedDisplayHome(state, right, parentOf);
  return a.parent !== b.parent || a.scope !== b.scope;
}
function capturedDisplayOrigin<S>(
  state: S,
  parent: BlockId,
  block: BlockId,
  side: "left" | "right",
  host: DisplayBoundaryCapturePort<S>,
) {
  let node = host.parent(state, block),
    scope: BlockId | null = null;
  while (node && node.id !== parent) {
    scope = node.id;
    node = host.parent(state, node.id);
  }
  if (!node) throw Error("Display source left its visible parent");
  const sources = host.projection(state, parent, scope).sources.get(block) || [
    block,
  ];
  const source = side === "left" ? sources.at(-1) : sources[0];
  if (source === undefined) throw Error("Missing displayed source extent");
  return { scope, extent: host.extent(state, source) };
}
export function captureDisplayBoundary<S>(
  state: S,
  parent: BlockId,
  left: BlockId,
  right: BlockId,
  host: DisplayBoundaryCapturePort<S>,
): DisplayJoin {
  const a = capturedDisplayOrigin(state, parent, left, "left", host),
    b = capturedDisplayOrigin(state, parent, right, "right", host);
  // Each side keeps its exterior cut only; never mutate a borrowed extent.
  const intent: DisplayJoin = {
    kind: "displayJoin",
    parent,
    left: { ...a, extent: { ...a.extent, left: null } },
    right: { ...b, extent: { ...b.extent, right: null } },
  };
  host.review(state, intent);
  return intent;
}
