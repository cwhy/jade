// SPDX-License-Identifier: MPL-2.0
// Physical joins concatenate replicas but retain certified cut markers. Resolve
// historical source spans through those markers, never through matching text.
import type { BlockId } from "../types/text.js";
import type {
  RetainedTextReadState,
  RetainedJoinIdentity,
  ProjectedJoin,
  RetainedSourceSpan,
  SourceProjection,
} from "../types/retained.js";
export interface JoinedSourceState extends RetainedTextReadState {
  readonly joinProjection: readonly ProjectedJoin[];
  readonly listJoins: Readonly<Record<string, RetainedJoinIdentity>>;
  readonly boundaries: Readonly<
    Record<string, { readonly block: BlockId; readonly offset: number }>
  >;
}
export function retainedSourceSpans(
  state: JoinedSourceState,
  projection: SourceProjection,
): ReadonlyMap<BlockId, RetainedSourceSpan> {
  const cuts = new Map(
    state.joinProjection.map((p) => {
      const join = state.listJoins[p.boundary];
      if (!join) throw Error("Historical source has no retained join");
      return [join.right, state.boundaries[`projection-cut:${join.id}`]];
    }),
  );
  const result = new Map<BlockId, RetainedSourceSpan>();
  for (const [block, sources] of projection.sources) {
    const replica = state.nodes[block]?.text,
      length =
        replica === undefined ? undefined : state.replicas[replica]?.length;
    if (length === undefined) continue;
    const starts = sources.map((source, index) => {
      if (!index) return 0;
      const cut = cuts.get(source);
      if (
        !cut ||
        cut.block !== block ||
        !Number.isSafeInteger(cut.offset) ||
        cut.offset < 0 ||
        cut.offset > length
      )
        throw Error("Historical source has no certified joined span");
      return cut.offset;
    });
    for (const [index, source] of sources.entries()) {
      const from = starts[index]!,
        to = starts[index + 1] ?? length;
      if (from > to) throw Error("Historical source span order changed");
      result.set(source, { block, from, to });
    }
  }
  return result;
}
