// SPDX-License-Identifier: MPL-2.0
import { changeLayers } from "./contribution-layers.js";
import type {
  ListNumberingActive,
  ListNumberingCommand,
  RunStartIntent,
  RunStartActive,
  NumberingLedger,
  NumberingLayer,
} from "../types/list-presentation.js";
import type {
  ListPresentationState,
  ListPresentationHost,
  ListPresentationNode,
  UncheckedListState,
} from "./list-presentation-state.js";
import { record } from "./list-presentation-state.js";
import { contentRetirement } from "./retained-access.js";
// List numbering is a contribution ledger, not an incidental renderer counter.
// Acceptance order determines the visible start. Undo toggles only its layer;
// removing all layers restores the exact original attribute presence and value.
const valid = (n: unknown): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= 1;
// A restart belongs to a paragraph partition, not its current list wrapper or
// the physical list that happens to contain it. Enter creates a continuation
// without copying this ledger. Undo removes only the author's restart layer.
export function runStart(
  paragraph:
    | { readonly listStartLayers?: readonly NumberingLayer[] }
    | undefined,
): number | undefined {
  let value;
  for (const layer of paragraph?.listStartLayers || [])
    if (layer.active) value = layer.value;
  return value;
}
export function executeRunStart(
  state: ListPresentationState,
  intent: RunStartIntent,
  action: string,
  { write, fail }: ListPresentationHost,
): RunStartActive {
  const n = state.nodes[intent.block],
    adding = intent.kind === "listRunStart";
  if (n?.type !== "paragraph" || (adding && (!n.live || !valid(intent.start))))
    throw fail("Numbered run start is unavailable");
  const layers = n.listStartLayers || [];
  const next = changeLayers(
    layers,
    intent.kind === "listRunStart"
      ? {
          kind: "add",
          layer: { id: action, value: intent.start, active: true },
        }
      : { kind: "toggle", target: intent.target, active: intent.active },
    fail,
    {
      reused: "Numbering identity reused",
      changed: "Numbering contribution changed",
    },
  );
  write("nodes")[n.id] = { ...n, listStartLayers: next };
  return {
    kind: "listRunStartActive",
    block: n.id,
    target: adding ? action : intent.target,
    active: adding ? false : !intent.active,
  };
}
function projection(ledger: NumberingLedger) {
  let value = ledger.base,
    present = ledger.present;
  for (const l of ledger.layers)
    if (l.active) {
      value = l.value;
      present = true;
    }
  return { value, present };
}
function materialize(
  node: Extract<ListPresentationNode, { type: "ordered_list" }>,
  ledger: NumberingLedger,
) {
  const n = { ...node, numbering: ledger },
    p = projection(ledger);
  if (p.present) n.order = p.value;
  else delete n.order;
  return n;
}
// Derived marker numbers enter through the same validation as authored starts.
export type ListNumberingCandidate = Omit<ListNumberingCommand, "start"> & {
  readonly start: unknown;
};
export function validateListNumbering(
  state: ListPresentationState,
  intent: ListNumberingCandidate,
): asserts intent is ListNumberingCommand {
  if (
    !intent ||
    Object.keys(intent).some((k) => !["kind", "list", "start"].includes(k)) ||
    typeof intent.list !== "string" ||
    !valid(intent.start) ||
    !state.nodes[intent.list]?.live ||
    state.nodes[intent.list]?.type !== "ordered_list"
  )
    throw Error("Invalid list numbering target/start");
}
export function executeListNumbering(
  state: ListPresentationState,
  intent: ListNumberingCandidate | ListNumberingActive,
  action: string,
  { write, fail }: ListPresentationHost,
): ListNumberingActive {
  const adding = intent.kind === "listNumbering";
  if (adding) validateListNumbering(state, intent);
  // Owned activation may update a retained wrapper after an independent
  // conversion retired it. This does not revive the wrapper or bypass deletion.
  const n = state.nodes[intent.list];
  if (
    !n ||
    n.type !== "ordered_list" ||
    (!n.live && (adding || contentRetirement(n)))
  )
    throw fail("Numbered list is unavailable");
  const ledger = n.numbering || {
    base: n.order ?? 1,
    present: Object.hasOwn(n, "order"),
    layers: [],
  };
  const layers = changeLayers(
    ledger.layers,
    intent.kind === "listNumbering"
      ? {
          kind: "add",
          layer: { id: action, value: intent.start, active: true },
        }
      : { kind: "toggle", target: intent.target, active: intent.active },
    fail,
    {
      reused: "Numbering identity reused",
      changed: "Numbering contribution changed",
    },
  );
  write("nodes")[n.id] = materialize(n, {
    base: ledger.base,
    present: ledger.present,
    layers,
  });
  return {
    kind: "listNumberingActive",
    list: n.id,
    target: adding ? action : intent.target,
    active: adding ? false : !intent.active,
  };
}
function assertNumberingLayers(
  layers: readonly unknown[],
  message: string,
): asserts layers is readonly NumberingLayer[] {
  const seen = new Set<string>();
  for (const raw of layers) {
    const layer = record(raw);
    if (
      typeof layer.id !== "string" ||
      !layer.id ||
      seen.has(layer.id) ||
      !valid(layer.value) ||
      typeof layer.active !== "boolean"
    )
      throw Error(message);
    seen.add(layer.id);
  }
}
export function validateListNumberings(state: UncheckedListState) {
  for (const raw of Object.values(state.nodes)) {
    const n = record(raw);
    if (n.listStartLayers !== undefined) {
      if (n.type !== "paragraph" || !Array.isArray(n.listStartLayers))
        throw Error("Invalid run numbering ledger");
      assertNumberingLayers(
        n.listStartLayers,
        "Invalid run numbering contribution",
      );
    }
    if (n.numbering === undefined) continue;
    const f = record(n.numbering);
    if (
      n.type !== "ordered_list" ||
      !valid(f.base) ||
      typeof f.present !== "boolean" ||
      !Array.isArray(f.layers)
    )
      throw Error("Invalid numbering ledger");
    assertNumberingLayers(f.layers, "Invalid numbering contribution");
    const p = projection({
      base: f.base,
      present: f.present,
      layers: f.layers,
    });
    if (Object.hasOwn(n, "order") !== p.present || (n.order ?? 1) !== p.value)
      throw Error("Numbering projection mismatch");
  }
}
export function structuralNumberingShape<
  N extends {
    readonly numbering?: NumberingLedger;
    readonly listStartLayers?: readonly NumberingLayer[];
  },
>(node: N) {
  const withoutInactiveNumbering = () => {
    const { numbering, ...rest } = node;
    return rest;
  };
  const result =
    node.numbering && !node.numbering.layers.some((l) => l.active)
      ? withoutInactiveNumbering()
      : node;
  if (result.listStartLayers && !result.listStartLayers.some((l) => l.active)) {
    const { listStartLayers, ...rest } = result;
    return rest;
  }
  return result;
}
