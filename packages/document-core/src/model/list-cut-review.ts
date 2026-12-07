// SPDX-License-Identifier: MPL-2.0
// Admission of cut identity, order, activation and the materialized layout only.
// This does not certify a complete flow family or its retained placement records.
export interface ListCutStorageRead {
  readonly nodes: Readonly<Record<string, unknown>>;
  readonly boundaries: Readonly<Record<string, unknown>>;
}
export interface ListCutIdentities {
  readonly blocks: Set<string>;
  readonly wrappers: Set<string>;
  readonly markers: Set<string>;
}
const array: (value: unknown) => value is readonly unknown[] = Array.isArray;
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !array(value);
}
function strings(value: unknown): value is readonly string[] {
  return array(value) && value.every((id) => typeof id === "string");
}
export function reviewListCutLedger(
  state: ListCutStorageRead,
  input: unknown,
  seen: ListCutIdentities,
): void {
  if (
    !record(input) ||
    typeof input.source !== "string" ||
    !record(input.cuts) ||
    !strings(input.order) ||
    input.order.filter((id) => id === "home").length !== 1 ||
    new Set(input.order).size !== input.order.length
  )
    throw Error("Invalid logical list family");
  const { cuts, order } = input;
  const list = input.kind !== "prose" && input.kind !== "flow";
  const entries = Object.entries(cuts);
  if (
    entries.length !== order.length - 1 ||
    order.some((id) => id !== "home" && !Object.hasOwn(cuts, id))
  )
    throw Error("Invalid list cut order");
  const expected: unknown[] = [input.source];
  let home = 0;
  const homeIndex = order.indexOf("home");
  for (const [index, id] of order.entries()) {
    if (id === "home") continue;
    const cut = cuts[id];
    if (!record(cut)) throw Error("Invalid or reused list boundary identity");
    if (cut.active) {
      expected.push(cut.block);
      if (index < homeIndex) home++;
    }
  }
  const layout = input.layout;
  const blocks = record(layout) ? layout.blocks : undefined;
  if (
    !record(layout) ||
    !array(blocks) ||
    layout.home !== home ||
    blocks.length !== expected.length ||
    !expected.every((id, index) => blocks[index] === id) ||
    (!list
      ? home !== 0
      : !array(layout.parentItems) ||
        !array(layout.childItems) ||
        !input.placements)
  )
    throw Error("Invalid list partition layout");
  for (const [id, cut] of entries) {
    if (!record(cut)) throw Error("Invalid or reused list boundary identity");
    if (cut.ownerActive !== undefined || cut.holds !== undefined) {
      if (
        typeof cut.ownerActive !== "boolean" ||
        !array(cut.holds) ||
        !cut.holds.length
      )
        throw Error("Invalid list structural holds");
      const holds: readonly unknown[] = cut.holds;
      const ids = new Set<string>();
      let held = false;
      for (const hold of holds) {
        if (
          !record(hold) ||
          typeof hold.id !== "string" ||
          !hold.id ||
          typeof hold.active !== "boolean" ||
          ids.has(hold.id)
        )
          throw Error("Invalid list structural holds");
        ids.add(hold.id);
        held ||= hold.active;
      }
      if (cut.active !== (cut.ownerActive || held))
        throw Error("Invalid list structural holds");
    }
    if (
      cut.id !== id ||
      typeof cut.active !== "boolean" ||
      typeof cut.block !== "string" ||
      (list && typeof cut.wrapper !== "string") ||
      typeof cut.marker !== "string" ||
      !state.boundaries[cut.marker] ||
      !state.nodes[cut.block] ||
      (list &&
        (typeof cut.wrapper !== "string" || !state.nodes[cut.wrapper])) ||
      seen.blocks.has(cut.block) ||
      (list &&
        typeof cut.wrapper === "string" &&
        seen.wrappers.has(cut.wrapper)) ||
      seen.markers.has(cut.marker)
    )
      throw Error("Invalid or reused list boundary identity");
    seen.blocks.add(cut.block);
    if (list && typeof cut.wrapper === "string") seen.wrappers.add(cut.wrapper);
    seen.markers.add(cut.marker);
  }
}
