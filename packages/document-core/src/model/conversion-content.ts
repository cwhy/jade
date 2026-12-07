// SPDX-License-Identifier: MPL-2.0
import { retainedWindowsContain } from "./source-edge-query.js";
import type { SourceFamilyRead } from "./source-edge-query.js";
import type { Contribution } from "../types/contribution.js";
import { conversionHasBasis } from "./conversion-bases.js";
import type { ConversionBasisRead } from "./conversion-bases.js";
import { originScopes } from "./conversion-origin-plan.js";
import { retainedSourceSpans } from "./retained-source-spans.js";
import type { JoinedSourceState } from "./retained-source-spans.js";
import type {
  OriginScopes,
  ConversionProjection,
} from "./conversion-origin-plan.js";
import type { SourceWindow } from "../types/retained.js";
import type { BlockId, CharacterId } from "../types/text.js";
import type { StoredMark, FormattingAtom } from "../types/formatting.js";
import { propertyOf } from "../text/formatting-contributions.js";
import { compactIdentities } from "../text/identity-spans.js";
import type { CompactedIdentities } from "../text/identity-spans.js";

// Read capabilities for retained contributions, not their entire storage grammar.
export interface ConversionSource extends OriginScopes {
  readonly parent: BlockId;
  readonly windows: readonly SourceWindow[];
}
export interface ConversionMembershipState {
  readonly nodes: Readonly<
    Record<
      string,
      | {
          readonly live: boolean;
          readonly type: string;
        }
      | undefined
    >
  >;
}
export interface ConversionContentState extends JoinedSourceState {
  readonly nodes: Readonly<
    Record<
      string,
      JoinedSourceState["nodes"][string] & {
        readonly live: boolean;
        readonly type: string;
      }
    >
  >;
}
export interface ConversionMembershipPort<S> {
  projection(state: S, entry: ConversionSource): ConversionProjection;
  members(state: S, extent: SourceWindow): readonly BlockId[];
  fail(message: string): never;
}
export type FormattingLoss = CompactedIdentities<CharacterId> & {
  readonly property: string;
  readonly value: StoredMark;
};
export interface ConversionReviewSource extends ConversionSource {
  readonly target: "code" | "paragraph";
  // Structural admission does not certify a witness against current content.
  readonly loss?: unknown;
}
export interface ConversionContentPort<S> extends ConversionMembershipPort<S> {
  text(state: S, block: BlockId): readonly FormattingAtom[];
}
export interface ConversionReviewPort<S> extends ConversionContentPort<S> {
  admit(state: S, input: unknown): ConversionReviewSource;
}
function selectedSources<S>(
  state: S,
  entry: ConversionSource,
  host: ConversionMembershipPort<S>,
): BlockId[] {
  return [
    ...new Set(entry.windows.flatMap((extent) => host.members(state, extent))),
  ];
}
function membersInProjection<S extends ConversionMembershipState>(
  state: S,
  entry: ConversionSource,
  projection: ConversionProjection,
  host: ConversionMembershipPort<S>,
  ids: BlockId[],
): BlockId[] {
  const parent = state.nodes[entry.parent];
  if (
    !parent?.live ||
    (parent.type !== "doc" && parent.type !== "cell") ||
    ids.some((id) => !projection.owner.has(id))
  )
    host.fail("source moved or hidden");
  const positions = new Map<BlockId, number>();
  projection.children.forEach((id, i) => {
    if (!positions.has(id)) positions.set(id, i);
  });
  const position = (id: BlockId) => positions.get(id) ?? -1;
  ids.sort((a, b) => position(a) - position(b));
  let previous: number | undefined;
  for (const id of ids) {
    const kind = state.nodes[id]?.type,
      at = position(id);
    if (
      (kind !== "paragraph" && kind !== "code") ||
      (previous !== undefined && at !== previous + 1)
    )
      host.fail("source no longer contiguous text");
    previous = at;
  }
  return ids;
}
export function conversionMembers<S extends ConversionMembershipState>(
  state: S,
  entry: ConversionSource,
  host: ConversionMembershipPort<S>,
): readonly BlockId[] {
  const ids = selectedSources(state, entry, host);
  return membersInProjection(
    state,
    entry,
    host.projection(state, entry),
    host,
    ids,
  );
}
export function conversionFormattingLoss<S extends ConversionContentState>(
  state: S,
  entry: ConversionReviewSource,
  host: ConversionContentPort<S>,
): readonly FormattingLoss[] {
  if (entry.target !== "code") return [];
  const losses = new Map<
      string,
      { property: string; value: StoredMark; ids: CharacterId[] }
    >(),
    seen = new Set<CharacterId>(),
    projection = host.projection(state, entry),
    spans = retainedSourceSpans(state, projection),
    contents = new Map<BlockId, readonly FormattingAtom[]>();
  for (const id of membersInProjection(
    state,
    entry,
    projection,
    host,
    selectedSources(state, entry, host),
  )) {
    const span = spans.get(id);
    if (!span) host.fail("Missing retained text source");
    let atoms = contents.get(span.block);
    if (!atoms) {
      atoms = host.text(state, span.block);
      contents.set(span.block, atoms);
    }
    for (const atom of atoms.slice(span.from, span.to)) {
      if (seen.has(atom.id)) continue;
      seen.add(atom.id);
      for (const value of atom.marks) {
        const property = propertyOf(value),
          key = JSON.stringify([property, value]);
        let loss = losses.get(key);
        if (!loss) {
          loss = { property, value, ids: [] };
          losses.set(key, loss);
        }
        loss.ids.push(atom.id);
      }
    }
  }
  // The serialized key is also the existing stable review ordering. Compute it
  // once per observed value, rather than repeatedly serializing in the sorter.
  return [...losses.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, { ids, ...entry }]) => ({
      ...entry,
      ...compactIdentities(ids.sort(), { unordered: true }),
    }));
}
export function reviewConversionContent<S extends ConversionContentState>(
  state: S,
  input: unknown,
  host: ConversionReviewPort<S>,
): void {
  const entry = host.admit(state, input);
  if (
    JSON.stringify(conversionFormattingLoss(state, entry, host)) !==
    JSON.stringify(entry.loss || [])
  )
    host.fail(
      "Formatting changed or loss was not reviewed; review conversion again",
    );
}

// Current display membership and retained historical membership are separate
// capabilities. An inactive cut may still identify a delayed language operation.
export type RetainedConversionRead = ConversionSource &
  Contribution &
  ConversionBasisRead & {
    readonly target: string;
  };
export type RetainedConversionState = ConversionMembershipState &
  SourceFamilyRead;
export interface RetainedConversionPort<S, C extends RetainedConversionRead> {
  ledger(state: S): readonly C[];
  retired(state: S, entry: C): boolean;
  members(state: S, entry: C): readonly BlockId[];
  projection(state: S, entry: C): ConversionProjection;
  fail(message: string): never;
}
function retainedContains<
  S extends RetainedConversionState,
  C extends RetainedConversionRead,
>(
  state: S,
  entry: C,
  block: BlockId,
  host: RetainedConversionPort<S, C>,
): boolean {
  if (!state.nodes[entry.parent]?.live) return false;
  return retainedWindowsContain(
    state,
    entry.windows,
    host.projection(state, entry).owner,
    block,
  );
}
export function currentConversionFor<S, C extends RetainedConversionRead>(
  state: S,
  block: BlockId,
  host: RetainedConversionPort<S, C>,
): C | undefined {
  return host
    .ledger(state)
    .findLast(
      (entry) =>
        entry.active &&
        !host.retired(state, entry) &&
        host.members(state, entry).includes(block),
    );
}
export function retainedCodeConversion<
  S extends RetainedConversionState,
  C extends RetainedConversionRead,
>(state: S, id: string, block: BlockId, host: RetainedConversionPort<S, C>): C {
  const entry = host
    .ledger(state)
    .find((entry) => entry.id === id && entry.target === "code");
  if (!entry) host.fail("unknown code conversion");
  if (!retainedContains(state, entry, block, host))
    host.fail("code language source left its conversion");
  return entry;
}
export function readConversionSources<S, C extends RetainedConversionRead>(
  state: S,
  id: string,
  host: RetainedConversionPort<S, C>,
): { readonly entry: C; readonly sources: readonly BlockId[] } {
  const entry = host.ledger(state).find((entry) => entry.id === id);
  if (
    !entry ||
    (entry.target !== "code" && entry.target !== "paragraph") ||
    host.retired(state, entry)
  )
    host.fail("Unknown or retired text selection");
  return { entry, sources: host.members(state, entry) };
}
export function hasRetainedScopedBody<
  S extends RetainedConversionState,
  C extends RetainedConversionRead,
>(state: S, block: BlockId, host: RetainedConversionPort<S, C>): boolean {
  return host
    .ledger(state)
    .some(
      (entry) =>
        originScopes(entry).length > 0 &&
        conversionHasBasis(entry) &&
        entry.target === "paragraph" &&
        retainedContains(state, entry, block, host),
    );
}
