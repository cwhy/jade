// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { DisplayGroup } from "../types/read-view.js";
// Syntax admission alone does not certify a source identity against retained state.
export interface DisplayExtentInput {
  readonly source: string;
  readonly left: string | null;
  readonly right: string | null;
}
interface EdgeInput {
  readonly scope: string | null;
  readonly extent: DisplayExtentInput;
}
export interface DisplayWitnessRead {
  readonly parent: string;
  readonly left: unknown;
  readonly right: unknown;
}
export interface DisplayBoundaryState {
  readonly nodes: Readonly<
    Record<string, { readonly type: string } | undefined>
  >;
}
export interface DisplayBoundaryAdmissionPort<S> {
  projection(
    state: S,
    parent: string,
    scope: string | null,
  ): {
    readonly owner: ReadonlyMap<BlockId, BlockId>;
  };
  members(state: S, extent: DisplayExtentInput): readonly BlockId[];
  layout(state: S, parent: string): readonly DisplayGroup[];
  differentOrigins(state: S, left: BlockId, right: BlockId): boolean;
}
function exact(
  value: unknown,
  fields: string,
): value is Record<string, unknown> {
  return (
    !!value &&
    (typeof value === "object" || typeof value === "function") &&
    Object.keys(value).sort().join(",") === fields
  );
}
function assertEdge(value: unknown): asserts value is EdgeInput {
  if (
    !exact(value, "extent,scope") ||
    (value.scope !== null && typeof value.scope !== "string") ||
    !exact(value.extent, "left,right,source") ||
    typeof value.extent.source !== "string" ||
    ![value.extent.left, value.extent.right].every(
      (v) => v === null || typeof v === "string",
    )
  )
    throw Error("Malformed display source extent");
}
function endpoint<S>(
  state: S,
  parent: string,
  input: unknown,
  side: "left" | "right",
  host: DisplayBoundaryAdmissionPort<S>,
): { readonly block: BlockId } {
  assertEdge(input);
  const projection = host.projection(state, parent, input.scope),
    ids = host.members(state, input.extent);
  if (!ids.length || ids.some((id) => !projection.owner.has(id)))
    throw Error("Display source extent left its origin");
  const source = side === "left" ? ids.at(-1) : ids[0];
  const block = source === undefined ? undefined : projection.owner.get(source);
  if (block === undefined) throw Error("Display source extent left its origin");
  return { block };
}
export function readDisplayEndpoints<S>(
  state: S,
  input: DisplayWitnessRead,
  host: DisplayBoundaryAdmissionPort<S>,
): {
  readonly left: { readonly block: BlockId };
  readonly right: { readonly block: BlockId };
} {
  return {
    left: endpoint(state, input.parent, input.left, "left", host),
    right: endpoint(state, input.parent, input.right, "right", host),
  };
}
export function validateDisplayBoundary<S extends DisplayBoundaryState>(
  state: S,
  input: unknown,
  host: DisplayBoundaryAdmissionPort<S>,
): void {
  if (
    !exact(input, "kind,left,parent,right") ||
    input.kind !== "displayJoin" ||
    typeof input.parent !== "string" ||
    !["doc", "cell"].includes(state.nodes[input.parent]?.type ?? "")
  )
    throw Error("Invalid display boundary witness");
  const { left, right } = readDisplayEndpoints(
    state,
    { parent: input.parent, left: input.left, right: input.right },
    host,
  );
  const groups = host.layout(state, input.parent),
    flat = groups.flatMap((group) => group.blocks);
  const index = flat.indexOf(right.block),
    a = groups.find((group) => group.blocks.includes(left.block)),
    b = groups.find((group) => group.blocks.includes(right.block));
  if (
    index < 1 ||
    flat[index - 1] !== left.block ||
    !a ||
    !b ||
    !(
      (a === b && (a.type === "paragraph" || a.type === "code")) ||
      (a.type === "paragraph" && b.type === "paragraph")
    )
  )
    throw Error("Display boundary is not adjacent compatible text");
  if (!host.differentOrigins(state, left.block, right.block))
    throw Error("Use the retained canonical boundary");
  if (a === b && a.boundaries[a.blocks.indexOf(right.block) - 1]?.hidden)
    throw Error("Display boundary is already deleted");
}
