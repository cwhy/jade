// SPDX-License-Identifier: MPL-2.0
import { isNonEmpty, mapNonEmpty } from "../collections/non-empty.js";
import type { NonEmpty } from "../types/content.js";
import type { BlockId } from "../types/text.js";
import type { DisplayGroup } from "../types/read-view.js";
import type { SectionPart } from "./section-capture-plan.js";

export interface SectionAdmissionState {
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
// Nested conversion admission remains owned by the host. This module validates
// the outer command and its display selection; it does not certify stored effects.
export interface SectionAdmissionPort<
  S,
  P extends SectionPart<"code" | "paragraph">,
> {
  layout(state: S, parent: BlockId): readonly DisplayGroup[];
  review(state: S, input: unknown): P;
  owners(state: S, part: P): readonly (BlockId | undefined)[];
}
function hasKeys(
  value: unknown,
  allowed: readonly string[],
): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => allowed.includes(key))
  );
}
const same = <T>(left: readonly T[], right: readonly T[]): boolean =>
  left.length === right.length && left.every((value, i) => value === right[i]);
function bodyFailure(message: string): never {
  throw Error("Body sections: " + message);
}
function codeFailure(message: string): never {
  throw Error(message);
}
function isContainer(state: SectionAdmissionState, id: unknown): id is BlockId {
  if (typeof id !== "string") return false;
  const node = state.nodes[id];
  return !!node?.live && (node.type === "doc" || node.type === "cell");
}
function envelope(
  input: unknown,
  body: boolean,
  fail: (message: string) => never,
) {
  const allowed = body
    ? ["kind", "target", "parent", "parts", "preserved"]
    : ["kind", "parent", "parts", "preserved"];
  if (
    !hasKeys(input, allowed) ||
    input.kind !== "textSectionsConvert" ||
    (body && input.target !== "paragraph") ||
    typeof input.parent !== "string" ||
    !Array.isArray(input.parts) ||
    !Array.isArray(input.preserved) ||
    (!body && !input.preserved.length)
  )
    return fail(
      body ? "Invalid Body section conversion" : "Invalid section conversion",
    );
  const parts: readonly unknown[] = input.parts,
    preserved: readonly unknown[] = input.preserved;
  if (!isNonEmpty(parts))
    return fail(
      body ? "Invalid Body section conversion" : "Invalid section conversion",
    );
  return { parent: input.parent, parts, preserved };
}
function reviewPart<S, P extends SectionPart<"code" | "paragraph">>(
  state: S,
  input: unknown,
  parent: BlockId,
  target: "code" | "paragraph",
  host: SectionAdmissionPort<S, P>,
  fail: (message: string) => never,
): P {
  if (
    !input ||
    typeof input !== "object" ||
    !("parent" in input) ||
    input.parent !== parent ||
    !("target" in input) ||
    input.target !== target ||
    (target === "paragraph" &&
      (!("kind" in input) || input.kind !== "textConvert"))
  )
    return fail("Conversion section changed scope");
  return host.review(state, input);
}
export function reviewBodySectionInput<
  S extends SectionAdmissionState,
  P extends SectionPart<"code" | "paragraph">,
>(state: S, input: unknown, host: SectionAdmissionPort<S, P>): NonEmpty<P> {
  const { parent, parts, preserved } = envelope(input, true, bodyFailure);
  if (!isContainer(state, parent)) bodyFailure("Conversion container changed");
  const layout = host.layout(state, parent),
    byId = new Map<string, DisplayGroup>(),
    bySource = new Map<BlockId, DisplayGroup>();
  for (const group of layout) {
    if (!byId.has(group.id)) byId.set(group.id, group);
    for (const id of group.blocks)
      if (!bySource.has(id)) bySource.set(id, group);
  }
  const chosen = new Set<BlockId>(),
    partGroups: BlockId[] = [],
    preservedGroups: BlockId[] = [];
  function select(group: DisplayGroup): void {
    if (chosen.has(group.id))
      bodyFailure("Duplicate or missing selected block");
    chosen.add(group.id);
  }
  for (const record of preserved) {
    if (
      !hasKeys(record, ["id", "type"]) ||
      typeof record.id !== "string" ||
      (record.type !== "paragraph" && record.type !== "image")
    )
      bodyFailure("Preserved block changed");
    const group = byId.get(record.id);
    if (!group || group.type !== record.type)
      bodyFailure("Preserved block changed");
    select(group);
    preservedGroups.push(group.id);
  }
  const checked = mapNonEmpty(parts, (inputPart) => {
    const part = reviewPart(
      state,
      inputPart,
      parent,
      "paragraph",
      host,
      bodyFailure,
    );
    const ids = [...new Set(host.owners(state, part))],
      first = ids[0];
    const group = first === undefined ? undefined : bySource.get(first);
    if (
      !group ||
      group.type !== "code" ||
      !same<BlockId | undefined>(group.blocks, ids)
    )
      bodyFailure("Select one complete code block per Body paragraph");
    select(group);
    partGroups.push(group.id);
    return part;
  });
  let previous: number | undefined;
  const expectedParts: BlockId[] = [],
    expectedPreserved: BlockId[] = [];
  layout.forEach((group, index) => {
    if (!chosen.has(group.id)) return;
    if (previous !== undefined && index !== previous + 1)
      bodyFailure("Selection is no longer contiguous");
    previous = index;
    (group.type === "code" ? expectedParts : expectedPreserved).push(group.id);
  });
  if (
    !same(expectedParts, partGroups) ||
    !same(expectedPreserved, preservedGroups)
  )
    bodyFailure("Section order changed");
  return checked;
}
export function reviewSectionInput<
  S extends SectionAdmissionState,
  P extends SectionPart<"code" | "paragraph">,
>(state: S, input: unknown, host: SectionAdmissionPort<S, P>): NonEmpty<P> {
  if (
    input &&
    typeof input === "object" &&
    "target" in input &&
    input.target === "paragraph"
  )
    return reviewBodySectionInput(state, input, host);
  const {
    parent,
    parts: inputParts,
    preserved: records,
  } = envelope(input, false, codeFailure);
  if (!isContainer(state, parent)) codeFailure("Conversion container changed");
  const layout = host.layout(state, parent),
    groups = new Map<string, DisplayGroup>(layout.map((g) => [g.id, g])),
    effective = new Map(
      layout.flatMap((g) => g.blocks.map((id) => [id, g.type] as const)),
    ),
    children = layout.flatMap((g) => g.blocks),
    positions = new Map<BlockId, number>();
  children.forEach((id, i) => {
    if (!positions.has(id)) positions.set(id, i);
  });
  const preserved = new Set<BlockId>(),
    chosen = new Set<BlockId>(),
    parts: BlockId[][] = [],
    preservedIds: BlockId[] = [];
  for (const record of records) {
    if (
      !hasKeys(record, ["id", "type", "conversion"]) ||
      typeof record.id !== "string" ||
      (record.type !== "image" && record.type !== "code")
    )
      codeFailure("Preserved conversion block changed");
    const group = groups.get(record.id);
    if (
      !group ||
      group.type !== record.type ||
      group.conversion !== record.conversion ||
      group.blocks.some((id) => chosen.has(id))
    )
      codeFailure("Preserved conversion block changed");
    for (const id of group.blocks) {
      preserved.add(id);
      chosen.add(id);
    }
    preservedIds.push(group.id);
  }
  const checked = mapNonEmpty(inputParts, (inputPart) => {
    const part = reviewPart(
        state,
        inputPart,
        parent,
        "code",
        host,
        codeFailure,
      ),
      ids: BlockId[] = [];
    for (const id of new Set(host.owners(state, part))) {
      if (
        id === undefined ||
        chosen.has(id) ||
        effective.get(id) !== "paragraph"
      )
        codeFailure("Conversion section crosses a preserved block");
      ids.push(id);
    }
    for (const id of ids) chosen.add(id);
    parts.push(ids);
    return part;
  });
  let from = Infinity,
    to = -Infinity;
  for (const id of chosen) {
    const position = positions.get(id);
    if (position === undefined)
      codeFailure("Conversion selection is no longer contiguous");
    from = Math.min(from, position);
    to = Math.max(to, position);
  }
  const selected = children.slice(from, to + 1);
  if (selected.length !== chosen.size)
    codeFailure("Conversion selection is no longer contiguous");
  const expected: BlockId[][] = [];
  let current: BlockId[] = [];
  for (const id of selected) {
    if (preserved.has(id)) {
      if (current.length) expected.push(current);
      current = [];
    } else current.push(id);
  }
  if (current.length) expected.push(current);
  const preservedOrder = layout
    .filter((g) => g.blocks.some((id) => preserved.has(id)))
    .map((g) => g.id);
  if (
    expected.length !== parts.length ||
    expected.some((ids, i) => !same(ids, parts[i] ?? [])) ||
    !same(preservedOrder, preservedIds)
  )
    codeFailure("Conversion section order changed");
  return checked;
}

// Existing validation entry points intentionally keep their void return. Only
// explicit review consumers receive the admitted, nonempty section sequence.
export function validateBodySectionInput<
  S extends SectionAdmissionState,
  P extends SectionPart<"code" | "paragraph">,
>(state: S, input: unknown, host: SectionAdmissionPort<S, P>): void {
  reviewBodySectionInput(state, input, host);
}
export function validateSectionInput<
  S extends SectionAdmissionState,
  P extends SectionPart<"code" | "paragraph">,
>(state: S, input: unknown, host: SectionAdmissionPort<S, P>): void {
  reviewSectionInput(state, input, host);
}
