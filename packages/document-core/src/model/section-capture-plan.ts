// SPDX-License-Identifier: MPL-2.0
import { isNonEmpty } from "../collections/non-empty.js";
import type { NonEmpty } from "../types/content.js";
import type { BlockId } from "../types/text.js";
import type { DisplayGroup } from "../types/read-view.js";

export interface SectionPart<T extends "code" | "paragraph"> {
  readonly parent: BlockId;
  readonly target: T;
}
export interface CodeSections<P extends SectionPart<"code">> {
  readonly kind: "textSectionsConvert";
  readonly target?: never;
  readonly parent: BlockId;
  readonly parts: NonEmpty<P>;
  readonly preserved: NonEmpty<{
    readonly id: BlockId;
    readonly type: "code" | "image";
    readonly conversion?: string;
  }>;
}
export interface BodySections<P extends SectionPart<"paragraph">> {
  readonly kind: "textSectionsConvert";
  readonly target: "paragraph";
  readonly parent: BlockId;
  readonly parts: NonEmpty<P>;
  readonly preserved: readonly {
    readonly id: BlockId;
    readonly type: "paragraph" | "image";
  }[];
}
interface CapturePort<
  S,
  T extends "code" | "paragraph",
  P extends SectionPart<T>,
> {
  layout(state: S, parent: BlockId): readonly DisplayGroup[];
  capture(state: S, parent: BlockId, blocks: NonEmpty<BlockId>): P;
}
export interface CodeSectionsPort<
  S,
  P extends SectionPart<"code">,
> extends CapturePort<S, "code", P> {
  parentKind(state: S, parent: BlockId): string | undefined;
  validate(state: S, intent: CodeSections<P>): void;
}
export interface BodySectionsPort<
  S,
  P extends SectionPart<"paragraph">,
> extends CapturePort<S, "paragraph", P> {
  validate(state: S, intent: BodySections<P>): void;
  fail(message: string): never;
}
const preservedKind = (type: DisplayGroup["type"]): type is "code" | "image" =>
  type === "code" || type === "image";
export function hasPreservedBlocks(
  layout: readonly DisplayGroup[],
  blocks: readonly BlockId[],
): boolean {
  const selected = new Set(blocks);
  return layout.some(
    (group) =>
      preservedKind(group.type) && group.blocks.some((id) => selected.has(id)),
  );
}
export function captureCodeSections<S, P extends SectionPart<"code">>(
  state: S,
  parent: BlockId,
  blocks: readonly BlockId[],
  host: CodeSectionsPort<S, P>,
): CodeSections<P> {
  const layout = host.layout(state, parent),
    children = layout.flatMap((group) => group.blocks);
  const kind = host.parentKind(state, parent);
  if (
    (kind !== "doc" && kind !== "cell") ||
    !Array.isArray(blocks) ||
    !blocks.length ||
    new Set(blocks).size !== blocks.length
  )
    throw Error("Select contiguous text and preserved blocks in one container");
  const positions = new Map<BlockId, number>();
  children.forEach((id, index) => {
    if (!positions.has(id)) positions.set(id, index);
  });
  let previous: number | undefined;
  for (const id of blocks) {
    const at = positions.get(id);
    if (at === undefined || (previous !== undefined && at !== previous + 1))
      throw Error(
        "Select contiguous text and preserved blocks in one container",
      );
    previous = at;
  }
  const selected = new Set(blocks),
    parts: P[] = [],
    preserved: { id: BlockId; type: "code" | "image"; conversion?: string }[] =
      [];
  let text: BlockId[] = [];
  const finish = () => {
    if (isNonEmpty(text)) {
      parts.push(host.capture(state, parent, text));
      text = [];
    }
  };
  for (const group of layout) {
    const chosen = group.blocks.filter((id) => selected.has(id));
    if (!chosen.length) continue;
    if (chosen.length !== group.blocks.length)
      throw Error("Select complete logical blocks");
    if (preservedKind(group.type)) {
      finish();
      preserved.push({
        id: group.id,
        type: group.type,
        ...(group.conversion ? { conversion: group.conversion } : {}),
      });
    } else if (group.type === "paragraph") text.push(...group.blocks);
    else throw Error("Mixed conversion contains an unsupported block");
  }
  finish();
  if (!isNonEmpty(parts))
    throw Error("Select prose to convert; existing blocks are preserved");
  // The enclosing authority requires a preserved barrier for this command kind.
  if (!isNonEmpty(preserved)) throw Error("Invalid section conversion");
  const intent: CodeSections<P> = {
    kind: "textSectionsConvert",
    parent,
    parts,
    preserved,
  };
  host.validate(state, intent);
  return intent;
}
export function captureBodySectionPlan<S, P extends SectionPart<"paragraph">>(
  state: S,
  parent: BlockId,
  blocks: readonly BlockId[],
  host: BodySectionsPort<S, P>,
): BodySections<P> | null {
  const layout = host.layout(state, parent),
    ids = new Set(blocks);
  const selected = layout.filter((group) =>
    group.blocks.some((id) => ids.has(id)),
  );
  if (selected.length < 2) return null;
  const whole = selected.flatMap((group) => group.blocks);
  if (
    whole.length !== blocks.length ||
    whole.some((id, index) => id !== blocks[index])
  )
    host.fail("Select complete blocks in document order");
  const indices = selected.map((group) => layout.indexOf(group));
  if (indices.some((index, i) => i > 0 && index !== (indices[i - 1] ?? -2) + 1))
    host.fail("Select contiguous blocks");
  const parts: P[] = [],
    preserved: { id: BlockId; type: "paragraph" | "image" }[] = [];
  for (const group of selected) {
    if (group.type === "code") {
      if (!isNonEmpty(group.blocks))
        host.fail("Select complete blocks in document order");
      parts.push(host.capture(state, parent, group.blocks));
    } else if (group.type === "image" || group.type === "paragraph")
      preserved.push({ id: group.id, type: group.type });
    else host.fail("Select code, Body and images in one container");
  }
  if (!isNonEmpty(parts)) host.fail("Select code to convert to Body");
  const intent: BodySections<P> = {
    kind: "textSectionsConvert",
    target: "paragraph",
    parent,
    parts,
    preserved,
  };
  host.validate(state, intent);
  return intent;
}
