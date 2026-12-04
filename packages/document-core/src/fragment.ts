// SPDX-License-Identifier: MPL-2.0
// Explicit supported slice: inline marks, paragraphs and literal code destinations.
// Unsupported structure is reviewed; never flattened by the rich path.
export const MIME = "application/x-internal-doc-fragment+json";
import { marks } from "./text/marks.js";
import type { Mark } from "./text/marks.js";
export { marks, colors } from "./text/marks.js";
export type { Mark, MarkType } from "./text/marks.js";
export interface FragmentSpan {
  text: string;
  marks: readonly Mark[];
}
export interface FragmentBlock {
  type: "paragraph" | "code";
  content: readonly FragmentSpan[];
}
export interface Fragment {
  version: 1;
  blocks: readonly FragmentBlock[];
}
function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}
export function validateFragment(input: unknown): Fragment {
  const value = record(input);
  if (
    value?.version !== 1 ||
    !Array.isArray(value.blocks) ||
    value.blocks.length < 1 ||
    value.blocks.length > 64
  )
    throw Error("Invalid clipboard fragment");
  let size = 0;
  return {
    version: 1,
    blocks: (value.blocks as unknown[]).map((raw) => {
      const b = record(raw);
      if (
        (b.type !== "paragraph" && b.type !== "code") ||
        !Array.isArray(b.content)
      )
        throw Error("Unsupported clipboard structure");
      return {
        type: b.type,
        content: (b.content as unknown[]).map((raw) => {
          const c = record(raw);
          if (typeof c.text !== "string" || (size += c.text.length) > 100000)
            throw Error("Clipboard fragment is too large");
          return {
            text: c.text.replace(/\r\n?/g, "\n"),
            marks: marks(c.marks || []),
          };
        }),
      };
    }),
  };
}
export function plainFragment(value: unknown, style: unknown = []): Fragment {
  if (typeof value !== "string" || value.length > 100000)
    throw Error("Clipboard text is too large");
  return {
    version: 1,
    blocks: value
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .map((text) => ({
        type: "paragraph",
        content: [{ text, marks: marks(style) }],
      })),
  };
}
// Code input is one literal text block, regardless of its number of lines.
// Keep the same payload bound and newline policy as ordinary plain input.
export function literalFragment(value: unknown, style: unknown = []): Fragment {
  if (typeof value !== "string" || value.length > 100000)
    throw Error("Clipboard text is too large");
  return {
    version: 1,
    blocks: [
      {
        type: "paragraph",
        content: [
          {
            text: value.replace(/\r\n?/g, "\n"),
            marks: marks(style),
          },
        ],
      },
    ],
  };
}
export function plainText(fragment: Fragment) {
  return fragment.blocks
    .map((b) => b.content.map((c) => c.text).join(""))
    .join("\n");
}
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      (
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }) as Record<string, string>
      )[c]!,
  );
export function htmlText(fragment: Fragment) {
  return fragment.blocks
    .map((b) => {
      const text = b.content
        .map((c) => {
          let s = escape(c.text).replace(/\n/g, "<br>");
          for (const m of marks(c.marks || [])) {
            const type = m.type;
            if (type === "link")
              s = `<a href="${escape(m.attrs.href)}">${s}</a>`;
            else if (type === "color")
              s = `<span style="color:${escape(m.attrs.color)}">${s}</span>`;
            else if (type === "highlight")
              s = `<mark style="background-color:${escape(m.attrs.color)}">${s}</mark>`;
            else {
              const tag = {
                strong: "strong",
                em: "em",
                underline: "u",
                strike: "s",
              }[type];
              s = `<${tag}>${s}</${tag}>`;
            }
          }
          return s;
        })
        .join("");
      return b.type === "code"
        ? `<pre>${text}</pre>`
        : `<p>${text || "<br>"}</p>`;
    })
    .join("");
}
