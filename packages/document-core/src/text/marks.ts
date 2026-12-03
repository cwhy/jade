// SPDX-License-Identifier: MPL-2.0
// Shared normalized mark vocabulary. Clipboard and formatting admission consume
// this module; neither needs to depend on clipboard rendering to validate marks.
export type SimpleMarkType = "strong" | "em" | "underline" | "strike";
export type Mark =
  | { type: SimpleMarkType }
  | { type: "highlight" | "color"; attrs: { color: string } }
  | { type: "link"; attrs: { href: string } };
export type MarkType = Mark["type"];
const supported = new Set<unknown>([
  "strong",
  "em",
  "underline",
  "strike",
  "highlight",
  "color",
  "link",
]);
function isMarkType(value: unknown): value is MarkType {
  return supported.has(value);
}
function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}
export const colors =
  /^(#[\da-f]{3,8}|yellow|blue|red|green|pink|orange|purple|gray|grey|transparent|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\))$/i;
export function marks(input: unknown): Mark[] {
  if (!Array.isArray(input) || input.length > 12)
    throw Error("Invalid clipboard marks");
  const values: unknown[] = input;
  return values.map((value) => {
    const object = record(value),
      type = typeof value === "string" ? value : object.type;
    if (!isMarkType(type)) throw Error("Unsupported clipboard mark");
    const attrs = record(object.attrs);
    if (type === "link") {
      const href = attrs.href;
      if (typeof href !== "string" || !/^(https?:\/\/|mailto:)/i.test(href))
        throw Error("Unsafe clipboard link");
      return { type, attrs: { href } };
    }
    if (type === "highlight" || type === "color") {
      const color = attrs.color;
      if (typeof color !== "string" || !colors.test(color))
        throw Error("Unsupported clipboard highlight");
      return { type, attrs: { color } };
    }
    return { type };
  });
}
