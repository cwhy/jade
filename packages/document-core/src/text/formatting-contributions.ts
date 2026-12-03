// SPDX-License-Identifier: MPL-2.0
import { marks } from "./marks.js";
import type { MarkType } from "./marks.js";
import type { StoredMark, FormatCell } from "../types/formatting.js";
// Shared behavioral reducer; neither editor framework nor text storage lives here.
export const formattingMark = "__formatContributions";
export const propertyOf = (mark: StoredMark): string =>
  typeof mark === "string" ? mark : mark.type;
export function checkFormat(
  property: unknown,
  value: unknown,
): asserts property is MarkType {
  if (
    ![
      "strong",
      "em",
      "strike",
      "underline",
      "highlight",
      "color",
      "link",
    ].includes(typeof property === "string" ? property : "")
  )
    throw Error("Unsupported formatting property");
  const object =
    value !== null && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  if (
    value !== null &&
    (typeof value === "string" ? value : object.type) !== property
  )
    throw Error("Formatting property mismatch");
  if (property === "color" && value !== null) marks([value]);
  if (property === "link" && value !== null && !safeLink(object.attrs))
    throw Error("Unsafe format link");
}
export function contribute(
  previous: FormatCell | null | undefined,
  base: readonly StoredMark[],
  id: string,
  property: MarkType,
  value: StoredMark | null,
): FormatCell {
  checkFormat(property, value);
  const cell = previous || { base: structuredClone(base), layers: [] };
  const old = cell.layers.find((l) => l.id === id);
  if (
    old &&
    (old.property !== property ||
      JSON.stringify(old.value) !== JSON.stringify(value))
  )
    throw Error("Formatting identity reused");
  if (old?.active) return cell;
  // Re-applying a speculative command after authority rebase takes its accepted
  // order. Redo uses activate(), retaining its original order instead.
  return {
    ...cell,
    layers: [
      ...cell.layers.filter((l) => l.id !== id),
      { id, property, value: structuredClone(value), active: true },
    ],
  };
}
export function activate(
  cell: FormatCell,
  id: string,
  active: boolean,
): FormatCell;
export function activate(
  cell: FormatCell | null | undefined,
  id: string,
  active: boolean,
): FormatCell | null | undefined;
export function activate(
  cell: FormatCell | null | undefined,
  id: string,
  active: boolean,
): FormatCell | null | undefined {
  if (!cell || !cell.layers.some((l) => l.id === id)) return cell;
  return {
    ...cell,
    layers: cell.layers.map((l) => (l.id === id ? { ...l, active } : l)),
  };
}
export function visible(cell: FormatCell): StoredMark[] {
  let marks = [...cell.base];
  for (const layer of cell.layers) {
    if (!layer.active) continue;
    marks = marks.filter((m) => propertyOf(m) !== layer.property);
    if (layer.value !== null) marks.push(layer.value);
  }
  return marks;
}

function safeLink(attrs: unknown): boolean {
  if (!attrs || typeof attrs !== "object") return false;
  const href = (attrs as Record<string, unknown>).href;
  return typeof href === "string" && /^(https?:|mailto:)/i.test(href);
}
