// SPDX-License-Identifier: MPL-2.0
import type { CellStyle } from "../types/content.js";
type TableStyleValues = CellStyle & { readonly headerRow: boolean | null };
// Value validation is independent of table mutation, selection and history.
export const CELL_STYLE_PROPERTIES = [
  "background",
  "verticalAlign",
  "textAlign",
] as const;
export function checkTableStyle<K extends keyof TableStyleValues>(
  property: K,
  value: unknown,
): asserts value is TableStyleValues[K];
export function checkTableStyle(property: unknown, value: unknown): void;
export function checkTableStyle(property: unknown, value: unknown) {
  if (
    value === null &&
    ([...CELL_STYLE_PROPERTIES, "headerRow"] as readonly unknown[]).includes(
      property,
    )
  )
    return;
  if (property === "headerRow" && typeof value === "boolean") return;
  if (
    property === "background" &&
    typeof value === "string" &&
    /^#[0-9a-f]{6}$/i.test(value)
  )
    return;
  if (
    property === "verticalAlign" &&
    (["top", "middle", "bottom"] as readonly unknown[]).includes(value)
  )
    return;
  if (
    property === "textAlign" &&
    (["left", "center", "right"] as readonly unknown[]).includes(value)
  )
    return;
  throw Error("Invalid table style property/value");
}
