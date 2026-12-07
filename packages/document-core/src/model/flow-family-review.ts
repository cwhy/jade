// SPDX-License-Identifier: MPL-2.0
import { reviewSeparatedPlacement } from "./separated-placement-review.js";
import type { SeparatedPlacementRead } from "./separated-placement-review.js";
// Partial flow admission. Cut identity and text/replica ownership have separate
// validators; successful review is not a complete persisted-state certificate.
const array: (value: unknown) => value is readonly unknown[] = Array.isArray;
function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !array(value);
}
const equal = (a: readonly unknown[], b: readonly unknown[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);
export function validateFlowFamily(
  state: SeparatedPlacementRead,
  input: unknown,
): void {
  if (!record(input) || !record(input.cuts))
    throw Error("Invalid logical list family");
  const f = input,
    cuts = input.cuts;
  const node = (id: unknown) =>
    typeof id === "string" ? state.nodes[id] : undefined;
  const isList = (id: unknown) => {
    const kind = node(id)?.type;
    return kind === "ordered_list" || kind === "bullet_list";
  };
  const plain = (id: unknown) => {
    const kind = node(id)?.type;
    return kind === "doc" || kind === "cell" || kind === "list_item";
  };
  const known = (id: unknown): id is string =>
    typeof id === "string" && !!cuts[id];
  const order = (value: unknown): value is readonly string[] => {
    if (!array(value)) return false;
    const seen = new Set<string>();
    let home = false;
    for (const id of value) {
      if (id !== "home" && !known(id)) return false;
      if (seen.has(id)) return false;
      seen.add(id);
      if (id === "home") home = true;
    }
    return home;
  };
  if (f.homePins !== undefined) {
    if (!array(f.homePins)) throw Error("Invalid flow home pins");
    const pinIds = new Set<unknown>(),
      pins: Record<string, unknown>[] = [];
    for (const p of f.homePins) {
      if (!record(p) || pinIds.has(p.item))
        throw Error("Invalid flow home pins");
      pinIds.add(p.item);
      pins.push(p);
    }
    for (const p of pins) {
      if (
        node(p.item)?.type !== "list_item" ||
        !array(p.before) ||
        !array(p.after)
      )
        throw Error("Invalid flow home pin");
      const seen = new Set<string>();
      for (const sequence of [p.before, p.after])
        for (const id of sequence) {
          if (!known(id) || seen.has(id)) throw Error("Invalid flow home pin");
          seen.add(id);
        }
    }
    for (const p of pins) {
      if (
        p.wrappers &&
        (!record(p.wrappers) ||
          Object.entries(p.wrappers).some(
            ([cut, id]) => !known(cut) || node(id)?.type !== "list_item",
          ))
      )
        throw Error("Invalid flow wrapper pin");
    }
  }
  if (
    f.flowRegions !== undefined &&
    (!array(f.flowRegions) ||
      f.flowRegions.some((r) => !record(r) || !order(r.order)))
  )
    throw Error("Invalid retained flow region history");
  for (const cut of Object.values(cuts)) reviewSeparatedPlacement(state, cut);
  if (f.kind !== "flow") return;
  if (!array(f.regions) || !f.regions.length)
    throw Error("Invalid flow regions");
  const regionIds = new Set<unknown>(),
    regions: Record<string, unknown>[] = [];
  for (const r of f.regions) {
    if (!record(r) || regionIds.has(r.id)) throw Error("Invalid flow regions");
    regionIds.add(r.id);
    regions.push(r);
  }
  const flattened: unknown[] = [],
    owned = new Set<string>();
  for (const r of regions) {
    if (
      (r.kind !== "prose" && r.kind !== "list") ||
      r.id !== r.source ||
      !order(r.order) ||
      !record(r.layout) ||
      !array(r.layout.blocks)
    )
      throw Error("Invalid flow region");
    const active: { id: string; wrapper: unknown }[] = [],
      expected: unknown[] = [r.source];
    let home = 0,
      beforeHome = true;
    for (const id of r.order) {
      if (id === "home") {
        beforeHome = false;
        continue;
      }
      const cut = cuts[id];
      if (!record(cut)) throw Error("Invalid logical list family");
      if (cut.active) {
        active.push({ id, wrapper: cut.wrapper });
        expected.push(cut.block);
        if (beforeHome) home++;
      }
    }
    if (!equal(r.layout.blocks, expected) || r.layout.home !== home)
      throw Error("Invalid flow region partition");
    for (const id of r.order) {
      if (id === "home") continue;
      const cut = cuts[id];
      if (!record(cut) || owned.has(id) || cut.region !== r.id)
        throw Error("Flow cut has conflicting region ownership");
      owned.add(id);
    }
    if (r.kind === "prose") {
      if (home !== 0 || !plain(r.parent))
        throw Error("Invalid flow prose placement");
    } else {
      if (
        !isList(r.list) ||
        node(r.homeItem)?.type !== "list_item" ||
        !array(r.rest) ||
        !array(r.layout.parentItems) ||
        !array(r.layout.childItems) ||
        !r.placements ||
        active.some((cut) => typeof cut.wrapper !== "string")
      )
        throw Error("Invalid flow list placement");
      if (!record(r.wrappers)) throw Error("Invalid flow wrapper assignment");
      const assigned = new Set<unknown>();
      for (const { id } of active) {
        const wrapper = r.wrappers[id];
        if (
          node(wrapper)?.type !== "list_item" ||
          wrapper === r.homeItem ||
          assigned.has(wrapper)
        )
          throw Error("Invalid flow wrapper assignment");
        assigned.add(wrapper);
      }
    }
    flattened.push(...r.layout.blocks);
  }
  if (
    !record(f.layout) ||
    !array(f.layout.blocks) ||
    !equal(flattened, f.layout.blocks)
  )
    throw Error("Flow regions do not partition the family");
}
