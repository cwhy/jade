// SPDX-License-Identifier: MPL-2.0
import { CELL_STYLE_PROPERTIES, checkTableStyle } from "./model/table-style.js";
import { marks, htmlText } from "./fragment.js";
export const GRID_MIME = "application/x-internal-doc-grid+json";
import type {
  ContentBlock,
  RichContent,
  ListItemContent,
  ParagraphContent,
  NonEmpty,
  GridFragment,
  CellStyle,
} from "./types/content.js";
export type {
  ContentBlock,
  RichContent,
  ListItemContent,
  GridFragment,
  CellStyle,
} from "./types/content.js";
const object = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === "object" && !Array.isArray(x);
function exact(
  x: unknown,
  keys: readonly string[],
): asserts x is Record<string, unknown> {
  if (!object(x) || Object.keys(x).some((k) => !keys.includes(k)))
    throw Error("Unsupported clipboard fields");
}
// Limits bound an untrusted clipboard conversion, not production document size.
export function validateGridFragment(value: unknown): GridFragment {
  if (!object(value)) throw Error("Unsupported clipboard fields");
  exact(value, ["version", "rows", ...(value.version === 2 ? ["styles"] : [])]);
  if (
    (value.version !== 1 && value.version !== 2) ||
    !Array.isArray(value.rows) ||
    !value.rows.length ||
    value.rows.length > 100
  )
    throw Error("Invalid clipboard grid");
  const inputRows: unknown[] = value.rows;
  const columns = Array.isArray(inputRows[0]) ? inputRows[0].length : 0;
  let nodes = 0,
    size = 0,
    runs = 0;
  const slots = new Set<string>();
  if (
    !columns ||
    columns > 20 ||
    inputRows.some((r) => !Array.isArray(r) || r.length !== columns)
  )
    throw Error("Clipboard requires a regular grid");
  function block(b: unknown, depth = 0, item = false): RichContent {
    if (++nodes > 10000 || depth > 16)
      throw Error("Clipboard structure is too large");
    if (!object(b)) throw Error("Invalid clipboard block");
    const t = b.type;
    if (
      (item && t !== "list_item") ||
      (!item &&
        !["paragraph", "code", "image", "bullet_list", "ordered_list"].includes(
          typeof t === "string" ? t : "",
        ))
    )
      throw Error("Unsupported clipboard structure");
    if (t === "paragraph" || t === "code") {
      exact(b, ["type", "content", ...(t === "code" ? ["language"] : [])]);
      if (!Array.isArray(b.content)) throw Error("Invalid clipboard text");
      const content = (b.content as unknown[]).map((c) => {
        exact(c, ["text", "marks"]);
        if (++runs > 100000) throw Error("Too many clipboard text runs");
        if (typeof c.text !== "string" || (size += c.text.length) > 1000000)
          throw Error("Clipboard text is too large");
        return {
          text: c.text.replace(/\r\n?/g, "\n"),
          marks: marks(c.marks || []),
        };
      });
      if (
        b.language !== undefined &&
        (typeof b.language !== "string" || !/^[-\w+#.]{1,64}$/.test(b.language))
      )
        throw Error("Invalid code language");
      return t === "paragraph"
        ? { type: t, content }
        : {
            type: t,
            content,
            ...(b.language !== undefined ? { language: b.language } : {}),
          };
    }
    if (t === "image") {
      exact(b, [
        "type",
        "asset",
        "slot",
        "alt",
        "width",
        "height",
        "displayWidth",
      ]);
      if (
        b.displayWidth !== undefined &&
        (typeof b.displayWidth !== "number" ||
          !Number.isSafeInteger(b.displayWidth) ||
          b.displayWidth < 48 ||
          b.displayWidth > 10000)
      )
        throw Error("Invalid image display width");
      if (
        b.alt !== undefined &&
        (typeof b.alt !== "string" || b.alt.length > 4096)
      )
        throw Error("Invalid image description");
      const presentation = {
        type: "image" as const,
        ...(b.alt !== undefined ? { alt: b.alt } : {}),
        ...(b.displayWidth !== undefined
          ? { displayWidth: b.displayWidth }
          : {}),
      };
      if (Object.hasOwn(b, "slot")) {
        if (
          Object.hasOwn(b, "asset") ||
          typeof b.slot !== "string" ||
          !/^[-\w]{16,80}$/.test(b.slot) ||
          slots.has(b.slot)
        )
          throw Error("Invalid or reused pending image slot");
        slots.add(b.slot);
        if (slots.size > 16)
          throw Error("Paste supports at most 16 pending images");
        const width = b.width,
          height = b.height;
        if (
          typeof width !== "number" ||
          !Number.isSafeInteger(width) ||
          width < 1 ||
          width > 10000 ||
          typeof height !== "number" ||
          !Number.isSafeInteger(height) ||
          height < 1 ||
          height > 10000
        )
          throw Error("Invalid pending image dimensions");
        return { ...b, ...presentation, slot: b.slot, width, height };
      }
      if (typeof b.asset !== "string" || !b.asset || b.asset.length > 512)
        throw Error("Invalid image asset reference");
      const width = b.width,
        height = b.height;
      if (
        (width !== undefined &&
          (typeof width !== "number" ||
            !Number.isFinite(width) ||
            width <= 0 ||
            width > 10000)) ||
        (height !== undefined &&
          (typeof height !== "number" ||
            !Number.isFinite(height) ||
            height <= 0 ||
            height > 10000))
      )
        throw Error("Invalid image dimensions");
      return {
        ...b,
        ...presentation,
        asset: b.asset,
        ...(width !== undefined ? { width } : {}),
        ...(height !== undefined ? { height } : {}),
      };
    }
    exact(b, ["type", "children", ...(t === "ordered_list" ? ["order"] : [])]);
    if (!Array.isArray(b.children) || !b.children.length)
      throw Error("Empty clipboard container");
    if (
      b.order !== undefined &&
      (typeof b.order !== "number" ||
        !Number.isSafeInteger(b.order) ||
        b.order < 1 ||
        b.order > 1000000)
    )
      throw Error("Invalid list numbering");
    const children = (b.children as unknown[]).map((c) =>
      block(c, depth + 1, t !== "list_item"),
    );
    if (t === "list_item" && children[0]!.type !== "paragraph")
      throw Error("List item requires a first paragraph");
    // Recursive item admission plus the first-paragraph check establish these tuples.
    if (t === "list_item")
      return {
        type: t,
        children: children as [ParagraphContent, ...ContentBlock[]],
      };
    const items = children as [ListItemContent, ...ListItemContent[]];
    if (t === "bullet_list") return { type: t, children: items };
    return {
      type: "ordered_list",
      children: items,
      ...(b.order !== undefined ? { order: b.order } : {}),
    };
  }
  let styles: NonEmpty<NonEmpty<CellStyle>> | undefined;
  if (value.version === 2) {
    if (
      !Array.isArray(value.styles) ||
      value.styles.length !== value.rows.length ||
      value.styles.some((row) => !Array.isArray(row) || row.length !== columns)
    )
      throw Error("Invalid clipboard style grid");
    styles = nonEmpty(
      (value.styles as unknown[][]).map((row) =>
        nonEmpty(
          row.map((style: unknown) => {
            exact(style, CELL_STYLE_PROPERTIES);
            if (CELL_STYLE_PROPERTIES.some((key) => !Object.hasOwn(style, key)))
              throw Error("Incomplete clipboard cell style");
            const { background, verticalAlign, textAlign } = style;
            checkTableStyle("background", background);
            checkTableStyle("verticalAlign", verticalAlign);
            checkTableStyle("textAlign", textAlign);
            return { background, verticalAlign, textAlign };
          }),
        ),
      ),
    );
  }
  const rows = nonEmpty(
    (inputRows as unknown[][]).map((r) =>
      nonEmpty(
        r.map((cell) => {
          if (!Array.isArray(cell) || !cell.length)
            throw Error("Empty clipboard cell");
          return nonEmpty(
            (cell as unknown[]).map((b) => block(b) as ContentBlock),
          );
        }),
      ),
    ),
  );
  return value.version === 2
    ? { version: 2, styles: styles!, rows }
    : { version: 1, rows };
}
// Call only after the corresponding non-empty boundary check.
function nonEmpty<T>(values: T[]): [T, ...T[]] {
  return values as [T, ...T[]];
}

export function gridAssets(fragment: GridFragment) {
  const assets = new Set<string>();
  function walk(b: RichContent) {
    if (b.type === "image" && b.asset) assets.add(b.asset);
    if ("children" in b) for (const c of b.children) walk(c);
  }
  for (const row of fragment.rows)
    for (const cell of row) for (const b of cell) walk(b);
  return [...assets];
}
export function validateGridAssets(
  state: {
    readonly nodes: Readonly<
      Record<
        string,
        {
          readonly type: string;
          readonly asset?: string;
          readonly mediaSlot?: string;
        }
      >
    >;
  },
  fragment: GridFragment,
) {
  const retainedSlots = new Set(
    Object.values(state.nodes)
      .map((n) => n.mediaSlot)
      .filter(Boolean),
  );
  function pending(b: RichContent) {
    if (b.type === "image" && b.slot && retainedSlots.has(b.slot))
      throw Error("Image slot identity reused");
    if ("children" in b) for (const child of b.children) pending(child);
  }
  for (const row of fragment.rows)
    for (const cell of row) for (const b of cell) pending(b);

  const owned = new Set(
    Object.values(state.nodes)
      .filter((n) => n.type === "image" && n.asset)
      .map((n) => n.asset),
  );
  for (const asset of gridAssets(fragment))
    if (!owned.has(asset))
      throw Error(
        "Image is unavailable in this document; cross-document media transfer is not ready",
      );
}
export function gridPlainText(fragment: GridFragment) {
  function block(b: RichContent, depth = 0): string {
    if ("content" in b) return b.content.map((c) => c.text).join("");
    if (b.type === "image") return `[Image: ${b.alt || b.asset || "pending"}]`;
    if (b.type === "ordered_list" || b.type === "bullet_list")
      return b.children
        .map(
          (c, i) =>
            "  ".repeat(depth) +
            (b.type === "ordered_list" ? `${(b.order || 1) + i}. ` : "• ") +
            c.children.map((x) => block(x, depth + 1)).join("\n"),
        )
        .join("\n");
    return b.children.map((c) => block(c, depth)).join("\n");
  }
  // Quote embedded tabs/newlines for a lossless, readable tabular text fallback.
  const quote = (s: string) =>
    /[\t\n"]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
  return fragment.rows
    .map((row) =>
      row.map((cell) => quote(cell.map((b) => block(b)).join("\n"))).join("\t"),
    )
    .join("\n");
}
export function gridHTML(input: unknown) {
  const fragment = validateGridFragment(input);
  const escape = (s: string) =>
    String(s).replace(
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
  function block(b: RichContent): string {
    if ("content" in b) {
      const html = htmlText({ version: 1, blocks: [b] });
      return b.type === "code"
        ? html.replace("<pre", '<pre style="text-align:left"')
        : html;
    }
    if (b.type === "image")
      return `<p>[Image: ${escape(b.alt || b.asset || "pending")}]</p>`;
    const tag = { ordered_list: "ol", bullet_list: "ul", list_item: "li" }[
      b.type
    ];
    return `<${tag}${b.type === "ordered_list" ? ` start="${b.order || 1}"` : ""}>${b.children.map(block).join("")}</${tag}>`;
  }
  const css = (i: number, j: number) => {
    const s = fragment.styles?.[i]?.[j];
    return s
      ? ` style="background-color:${s.background ?? "transparent"};vertical-align:${s.verticalAlign ?? "top"};text-align:${s.textAlign ?? "left"}"`
      : "";
  };
  return `<table>${fragment.rows.map((row, i) => `<tr>${row.map((cell, j) => `<td${css(i, j)}>${cell.map(block).join("")}</td>`).join("")}</tr>`).join("")}</table>`;
}
// Explicit selected-cell plain-text input; never interpret formulas or Markdown.
export function gridFromText(value: unknown): GridFragment {
  if (typeof value !== "string" || value.length > 1000000)
    throw Error("Clipboard text is too large");
  const rows: ContentBlock[][][] = [[]];
  let cell = "",
    quoted = false,
    afterQuote = false;
  function end() {
    rows
      .at(-1)!
      .push([{ type: "paragraph", content: [{ text: cell, marks: [] }] }]);
    cell = "";
    afterQuote = false;
  }
  const normalized = value.replace(/\r\n?/g, "\n");
  for (let i = 0; i < normalized.length; i++) {
    const c = normalized[i];
    if (quoted) {
      if (c === '"') {
        if (normalized[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
          afterQuote = true;
        }
      } else cell += c;
    } else if (c === "\t" || c === "\n") {
      end();
      if (c === "\n") rows.push([]);
    } else if (c === '"' && !cell && !afterQuote) quoted = true;
    else {
      if (afterQuote) throw Error("Malformed quoted clipboard cell");
      cell += c;
    }
  }
  if (quoted) throw Error("Unclosed clipboard cell quote");
  end();
  if (normalized.endsWith("\n") && rows.length > 1) rows.pop();
  return validateGridFragment({ version: 1, rows });
}
