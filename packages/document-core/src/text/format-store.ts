// SPDX-License-Identifier: MPL-2.0
// Exact formatting histories are interned once and addressed by immutable run
// intervals. No visible offsets, lossy hashes, or separate conversion ledger.
import { requireCharacterAddress } from "./identity.js";
import { isImmutable } from "../model/immutable.js";
import { checkFormat } from "./formatting-contributions.js";
import type { BackingRuns, BackingRun, RunId, Piece } from "../types/text.js";
import type {
  FormatStore,
  CompactFormatStore,
  FormatCell,
  FormatSpan,
} from "../types/formatting.js";
// Only trusted stores reach the reader. Admission validates unknown snapshots below.
const compact = (store: FormatStore): store is CompactFormatStore =>
  store.version === 1;
type SpanBuilder = { -readonly [K in keyof FormatSpan]: FormatSpan[K] };
type Segment = { -readonly [K in keyof Piece]: Piece[K] } & { value: FormatCell | null | undefined };
type Sources = readonly (readonly [string, BackingRun])[];
const indexes = new WeakMap<CompactFormatStore, Map<RunId, FormatSpan[]>>(),
  checked = new WeakMap<object, Sources>();
const identity = (id: string) =>
  requireCharacterAddress(id, "Invalid formatting identity");
export function formatReader(
  store: FormatStore = {},
): (id: string) => FormatCell | undefined {
  if (!compact(store)) return (id: string) => store[id];
  let index = isImmutable(store) ? indexes.get(store) : undefined;
  if (!index) {
    index = new Map();
    for (const span of store.spans) {
      if (!index.has(span.run)) index.set(span.run, []);
      index.get(span.run)!.push(span);
    }
    if (isImmutable(store)) indexes.set(store, index);
  }
  return (id) => {
    const { run, from } = identity(id),
      spans = index.get(run) || [];
    let lo = 0,
      hi = spans.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (spans[mid]!.from <= from) lo = mid + 1;
      else hi = mid;
    }
    const span = spans[lo - 1];
    return span && from < span.from + span.length
      ? store.values[span.value]
      : undefined;
  };
}
export function* formatEntries(
  store: FormatStore = {},
): Generator<[string, FormatCell]> {
  if (!compact(store)) {
    yield* Object.entries(store);
    return;
  }
  for (const span of store.spans)
    for (let i = span.from; i < span.from + span.length; i++)
      yield [`${span.run}:${i}`, store.values[span.value]!];
}
function segments(store: FormatStore | null | undefined): Segment[] {
  if (store && compact(store))
    return store.spans.map((span) => ({
      ...span,
      value: store.values[span.value]!,
    }));
  return Object.entries(store || {}).map(([id, value]) => ({
    ...identity(id),
    length: 1,
    value,
  }));
}
const order = (
  a: Pick<Piece, "run" | "from">,
  b: Pick<Piece, "run" | "from">,
) => (a.run === b.run ? a.from - b.from : a.run < b.run ? -1 : 1);
// Patches use backing identities. Splitting, joining, moving, deleting and
// restoring text never moves this metadata or copies another history.
export function updateFormats(
  store: FormatStore | null | undefined,
  patches: ReadonlyMap<string, FormatCell | null | undefined>,
): FormatStore {
  if (!patches.size) return store || {};
  const prior = segments(store).sort(order),
    next = [...patches]
      .map(([id, value]) => ({ ...identity(id), length: 1, value }))
      .sort(order);
  const byRun = new Map<RunId, { prior: Segment[]; next: Segment[] }>();
  for (const [kind, list] of [
    ["prior", prior],
    ["next", next],
  ] as const)
    for (const span of list) {
      if (!byRun.has(span.run)) byRun.set(span.run, { prior: [], next: [] });
      const group = byRun.get(span.run)![kind],
        last = group.at(-1);
      if (
        last &&
        last.from + last.length === span.from &&
        last.value === span.value
      )
        last.length += span.length;
      else group.push({ ...span });
    }
  const values: FormatCell[] = [],
    spans: SpanBuilder[] = [],
    keys = new Map<string, number>(),
    objectKeys = new WeakMap<FormatCell, string>();
  function append(run: RunId, from: number, length: number, value: FormatCell) {
    let key = objectKeys.get(value);
    if (key === undefined) {
      key = JSON.stringify(value);
      objectKeys.set(value, key);
    }
    let index = keys.get(key);
    if (index === undefined) {
      index = values.length;
      keys.set(key, index);
      values.push(value);
    }
    const last = spans.at(-1);
    if (
      last?.run === run &&
      last.from + last.length === from &&
      last.value === index
    )
      last.length += length;
    else spans.push({ run, from, length, value: index });
  }
  for (const run of [...byRun.keys()].sort()) {
    const group = byRun.get(run)!,
      points = [
        ...new Set(
          [...group.prior, ...group.next].flatMap((s) => [
            s.from,
            s.from + s.length,
          ]),
        ),
      ].sort((a, b) => a - b);
    let pi = 0,
      ni = 0;
    for (let i = 0; i + 1 < points.length; i++) {
      const from = points[i]!,
        to = points[i + 1]!;
      while (
        group.prior[pi] &&
        group.prior[pi]!.from + group.prior[pi]!.length <= from
      )
        pi++;
      while (
        group.next[ni] &&
        group.next[ni]!.from + group.next[ni]!.length <= from
      )
        ni++;
      const patch = group.next[ni],
        old = group.prior[pi];
      const value =
        patch && patch.from <= from
          ? patch.value
          : old && old.from <= from
            ? old.value
            : null;
      if (value) append(run, from, to - from, value);
    }
  }
  return { version: 1, values, spans };
}
// Validation keeps the trust boundary explicit: no typed store is asserted from
// its version tag alone. Legacy records retain their existing admission path.
export function validateFormats(state: {
  readonly formats?: unknown;
  readonly runs: BackingRuns;
}): void {
  const store = record(state.formats);
  if (store.version !== 1) return;
  const prior = isImmutable(store) && checked.get(store);
  if (prior && prior.every(([run, source]) => state.runs[run] === source))
    return;
  if (
    Object.keys(store).sort().join(",") !== "spans,values,version" ||
    !Array.isArray(store.values) ||
    !Array.isArray(store.spans)
  )
    throw Error("Invalid compact formatting store");
  const values: readonly unknown[] = store.values,
    spans: readonly unknown[] = store.spans;
  for (const raw of values) {
    const cell = record(raw);
    if (
      Object.keys(cell).sort().join(",") !== "base,layers" ||
      !Array.isArray(cell.base) ||
      !Array.isArray(cell.layers)
    )
      throw Error("Invalid formatting history");
    const base: readonly unknown[] = cell.base,
      layers: readonly unknown[] = cell.layers;
    for (const mark of base)
      checkFormat(typeof mark === "string" ? mark : record(mark).type, mark);
    const ids = new Set<string>();
    for (const rawLayer of layers) {
      const layer = record(rawLayer);
      if (
        Object.keys(layer).sort().join(",") !== "active,id,property,value" ||
        typeof layer.id !== "string" ||
        !layer.id ||
        ids.has(layer.id) ||
        typeof layer.active !== "boolean"
      )
        throw Error("Invalid formatting contribution");
      checkFormat(layer.property, layer.value);
      ids.add(layer.id);
    }
  }
  let previous: { run: string; from: number; length: number } | undefined;
  const sources = new Map<string, BackingRun>();
  for (const raw of spans) {
    const span = record(raw);
    const source =
      typeof span.run === "string" ? state.runs[span.run] : undefined;
    if (
      Object.keys(span).sort().join(",") !== "from,length,run,value" ||
      typeof span.run !== "string" ||
      !source ||
      typeof span.from !== "number" ||
      !Number.isSafeInteger(span.from) ||
      span.from < 0 ||
      typeof span.length !== "number" ||
      !Number.isSafeInteger(span.length) ||
      span.length < 1 ||
      span.from + span.length > source.chars.length ||
      typeof span.value !== "number" ||
      !Number.isInteger(span.value) ||
      span.value < 0 ||
      span.value >= values.length ||
      (previous &&
        (previous.run > span.run ||
          (previous.run === span.run &&
            previous.from + previous.length > span.from)))
    )
      throw Error("Invalid formatting span");
    previous = { run: span.run, from: span.from, length: span.length };
    sources.set(span.run, source);
  }
  if (
    isImmutable(store) &&
    [...sources.values()].every((source) => isImmutable(source))
  )
    checked.set(store, [...sources]);
}
function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}
