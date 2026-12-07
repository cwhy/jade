// SPDX-License-Identifier: MPL-2.0
import type { DisplayGroup } from "../types/read-view.js";
import type { SourceWindow } from "../types/retained.js";
import type { BlockId } from "../types/text.js";
import type { DisplayedSourceFamily } from "./source-edge-query.js";
import type { LanguageSource } from "./effective-language.js";
// A read capability, not a complete retained conversion/node schema. Stored
// references remain unknown until their shape has been checked on each hop.
export interface LanguageOwnerRecord {
  readonly languageSource?: unknown;
  readonly type?: unknown;
  readonly target?: unknown;
}
export interface LanguageOwnerReadPort<S, R extends LanguageOwnerRecord> {
  block(state: S, id: string): R | undefined;
  conversion(state: S, id: string): R | undefined;
  fail(message: string): never;
}
interface SourceReference {
  readonly kind: "block" | "conversion";
  readonly id: string;
}
function assertReference(
  input: unknown,
  host: { fail(message: string): never },
): asserts input is SourceReference {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    !Object.keys(input).every((key) => key === "kind" || key === "id") ||
    !("id" in input) ||
    typeof input.id !== "string" ||
    !("kind" in input) ||
    (input.kind !== "block" && input.kind !== "conversion")
  )
    host.fail("Invalid language source");
}
export function resolveLanguageOwner<S, R extends LanguageOwnerRecord>(
  state: S,
  record: R,
  host: LanguageOwnerReadPort<S, R>,
): R {
  const seen = new Set<string>();
  while (record.languageSource) {
    const ref = record.languageSource;
    assertReference(ref, host);
    const key = ref.kind + ":" + ref.id;
    if (seen.has(key)) host.fail("Cyclic language source");
    seen.add(key);
    const next =
      ref.kind === "block"
        ? host.block(state, ref.id)
        : host.conversion(state, ref.id);
    if (
      !next ||
      (ref.kind === "block" ? next.type !== "code" : next.target !== "code")
    )
      host.fail("Missing language source");
    record = next;
  }
  return record;
}

// Language-memory queries read identity and extents only. These are not full
// stored conversion/node records and grant no authority to copy owned history.
export interface NativeLanguageMemory {
  readonly id: BlockId;
  readonly type: string;
  readonly kind?: never;
}
export interface ConversionLanguageMemory {
  readonly kind: "textConvert";
  readonly id: string;
  readonly parent: BlockId;
  readonly target: "code" | "paragraph";
}
export type LanguageMemoryRecord =
  NativeLanguageMemory | ConversionLanguageMemory;
export interface LanguageMemoryState {
  readonly nodes: Readonly<Record<string, NativeLanguageMemory | undefined>>;
}
export interface LanguageMemoryPort<S> {
  ledger(state: S): readonly ConversionLanguageMemory[];
  members(state: S, entry: ConversionLanguageMemory): readonly BlockId[];
  owner(state: S, entry: ConversionLanguageMemory): LanguageMemoryRecord;
  family(
    state: S,
    block: BlockId,
  ):
    | (Pick<DisplayedSourceFamily, "source" | "layout"> & {
        readonly textType?: string;
      })
    | undefined;
}
type ExtentPort<S> = Pick<LanguageMemoryPort<S>, "members" | "family">;
function readExtent<S>(
  state: S,
  owner: LanguageMemoryRecord,
  host: ExtentPort<S>,
): readonly BlockId[] {
  if (owner.kind === "textConvert") return host.members(state, owner);
  const family = host.family(state, owner.id);
  return family?.source === owner.id ? family.layout.blocks : [owner.id];
}
function extentReader<S>(state: S, host: ExtentPort<S>) {
  const cached = new Map<LanguageMemoryRecord, readonly BlockId[]>();
  return (owner: LanguageMemoryRecord): readonly BlockId[] => {
    const found = cached.get(owner);
    if (found) return found;
    const source = readExtent(state, owner, host);
    cached.set(owner, source);
    return source;
  };
}
function sameExtent(
  source: readonly BlockId[],
  ids: readonly BlockId[],
  subset: boolean,
): boolean {
  const contains = new Set(subset ? source : ids);
  return subset
    ? ids.every((id) => contains.has(id))
    : source.length === ids.length && source.every((id) => contains.has(id));
}
export function matchesLanguageExtent<S>(
  state: S,
  owner: LanguageMemoryRecord,
  ids: readonly BlockId[],
  host: ExtentPort<S>,
  subset = false,
): boolean {
  return sameExtent(readExtent(state, owner, host), ids, subset);
}
export function rememberedCodeLanguage<S extends LanguageMemoryState>(
  state: S,
  parent: BlockId,
  blocks: readonly BlockId[],
  host: LanguageMemoryPort<S>,
  subset = false,
): LanguageSource | null {
  const entries = host.ledger(state),
    extent = extentReader(state, host);
  for (let i = entries.length - 1; i >= 0; i--) {
    const entry = entries[i];
    if (!entry) throw Error("Invalid language memory ledger");
    if (entry.target !== "code" || entry.parent !== parent) continue;
    // Released exterior fences may stop describing a block. Only this candidate
    // lookup is recoverable; a broken resolved owner's extent still propagates.
    let matches: boolean;
    try {
      matches = sameExtent(extent(entry), blocks, subset);
    } catch {
      continue;
    }
    if (!matches) continue;
    const owner = host.owner(state, entry);
    if (sameExtent(extent(owner), blocks, subset))
      return owner.kind === "textConvert"
        ? { kind: "conversion", id: owner.id }
        : { kind: "block", id: owner.id };
  }
  const first = blocks[0],
    native = first === undefined ? undefined : state.nodes[first],
    family = native && host.family(state, native.id),
    owner = family?.textType === "code" ? state.nodes[family.source] : native;
  if (owner?.type === "code" && sameExtent(extent(owner), blocks, subset))
    return { kind: "block", id: owner.id };
  return null;
}

export interface LanguageOriginCapturePort<S> {
  layout(state: S, parent: BlockId): readonly DisplayGroup[];
  windows(
    state: S,
    parent: BlockId,
    blocks: readonly BlockId[],
  ): readonly SourceWindow[];
  source(
    state: S,
    parent: BlockId,
    blocks: readonly BlockId[],
  ): LanguageSource | null;
}
export interface CapturedLanguageOrigin {
  readonly windows: readonly SourceWindow[];
  readonly source: LanguageSource | null;
}
export function captureLanguageOrigins<S>(
  state: S,
  parent: BlockId,
  blocks: readonly BlockId[],
  host: LanguageOriginCapturePort<S>,
): readonly CapturedLanguageOrigin[] | null {
  const selected = new Set(blocks),
    groups = host
      .layout(state, parent)
      .filter((group) => group.blocks.some((id) => selected.has(id)));
  if (
    !groups.length ||
    groups.some(
      (group) =>
        group.type !== "paragraph" ||
        group.blocks.some((id) => !selected.has(id)),
    )
  )
    return null;
  const origins = groups.map((group) => ({
    windows: host.windows(state, parent, group.blocks),
    source: host.source(state, parent, group.blocks),
  }));
  return origins.some((origin) => origin.source !== null) ? origins : null;
}
