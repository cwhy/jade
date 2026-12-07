// SPDX-License-Identifier: MPL-2.0
// Persisted placement witnesses cross an untrusted boundary. Shape checks stay
// here; callers after admission use the same types as capture and resolution.
import type { DocumentTopology } from "../types/document.js";
import type {
  ContainerHome,
  ContainerSlot,
  LayoutAdmissionState,
  ValidatedLayoutState,
} from "./container-placement-state.js";
function record(input: unknown): Record<string, unknown> | null {
  return input !== null && typeof input === "object" && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : null;
}
function keys(value: Record<string, unknown>): string {
  return Object.keys(value).sort().join(",");
}
function placement(input: unknown): input is string | null {
  return input === null || typeof input === "string";
}
function fail(message: string): never {
  throw Error("Container boundary: " + message);
}
export function validateContainerHome(
  state: DocumentTopology,
  input: unknown,
): asserts input is ContainerHome {
  const home = record(input);
  if (
    !home ||
    keys(home) !== "next,parent,placement,previous" ||
    typeof home.parent !== "string" ||
    !["doc", "cell"].includes(state.nodes[home.parent]?.type ?? "") ||
    !placement(home.placement)
  )
    fail("invalid outer home");
  for (const inputRef of [home.previous, home.next]) {
    if (inputRef === null) continue;
    const ref = record(inputRef);
    if (
      !ref ||
      keys(ref) !== "id,placement" ||
      typeof ref.id !== "string" ||
      !state.nodes[ref.id] ||
      ref.id === home.parent ||
      !placement(ref.placement)
    )
      fail("invalid outer neighbor");
  }
  const previous = record(home.previous),
    next = record(home.next);
  if (previous && previous.id === next?.id) fail("duplicate outer neighbor");
}
export function validateContainerSlot(
  state: DocumentTopology,
  input: unknown,
): asserts input is ContainerSlot {
  const slot = record(input);
  if (
    !slot ||
    !["item,next,previous", "home,item,next,previous"].includes(keys(slot)) ||
    !slot.item
  )
    fail("invalid stationary slot");
  if (slot.home !== undefined) validateContainerHome(state, slot.home);
  const ids = new Set<string>();
  for (const inputRef of [slot.item, slot.previous, slot.next]) {
    if (inputRef === null) continue;
    const ref = record(inputRef);
    if (
      !ref ||
      keys(ref) !== "id,placement" ||
      typeof ref.id !== "string" ||
      state.nodes[ref.id]?.type !== "list_item" ||
      !placement(ref.placement) ||
      ids.has(ref.id)
    )
      fail("invalid stationary item");
    ids.add(ref.id);
  }
}

export function validateContainerLayouts(
  state: LayoutAdmissionState,
): asserts state is ValidatedLayoutState {
  for (const node of Object.values(state.nodes)) {
    if (node.listInterruptions === undefined) continue;
    if (
      !["doc", "cell"].includes(node.type) ||
      !Array.isArray(node.listInterruptions)
    )
      throw Error("Invalid logical list layout");
    const roots = new Set<string>();
    for (const input of node.listInterruptions as readonly unknown[]) {
      const entry = record(input);
      if (
        !entry ||
        !["anchor,roots,scope,side", "anchor,roots,scope,side,slot"].includes(
          Object.keys(entry).sort().join(","),
        ) ||
        !(entry.side === "before" || entry.side === "after") ||
        typeof entry.scope !== "string" ||
        typeof entry.anchor !== "string" ||
        !["ordered_list", "bullet_list"].includes(
          state.nodes[entry.scope]?.type ?? "",
        ) ||
        !["paragraph", "code", "image"].includes(
          state.nodes[entry.anchor]?.type ?? "",
        ) ||
        !Array.isArray(entry.roots) ||
        !entry.roots.length
      )
        throw Error("Invalid list interruption");
      if (entry.slot !== undefined) {
        validateContainerSlot(state, entry.slot);
        if (entry.slot.home && entry.slot.home.parent !== node.id)
          throw Error("Invalid interruption home");
      }
      for (const id of entry.roots as readonly unknown[]) {
        if (
          typeof id !== "string" ||
          !state.nodes[id] ||
          id === entry.scope ||
          id === entry.anchor ||
          roots.has(id)
        )
          throw Error("Invalid interruption roots");
        roots.add(id);
      }
    }
  }
}
