// SPDX-License-Identifier: MPL-2.0
// Lazy displayed-document projection, independent of storage admission/reducers.
import { isImmutable } from "../model/immutable.js";
import type { BlockId } from "../types/text.js";
import type { StableGap, TextPoint } from "../types/selection.js";
import type {
  DisplayToken,
  DisplayGroup,
  DocumentViewNode,
  ViewContainer,
  DocumentViewState,
  DocumentReadPort,
  LogicalDocumentView,
} from "../types/read-view.js";
interface Metadata {
  groups: Map<BlockId, DisplayGroup>;
  parents: Map<BlockId, ViewContainer | undefined>;
  nodes: Map<BlockId, DocumentViewNode>;
  sources: Map<BlockId, BlockId>;
  order: BlockId[];
  positions: Map<BlockId, number>;
  fields: Set<BlockId>;
}
interface TopologyCache {
  root: BlockId;
  families: object;
  projection: object;
  metadata: Metadata;
}
function container(node: DocumentViewNode): ViewContainer {
  if (!node.children) throw Error("Invalid logical document container");
  return node;
}
function projectedNode(
  raw: DocumentViewNode,
  type: DocumentViewNode["type"],
  children: readonly BlockId[] | undefined,
): DocumentViewNode {
  if (type === raw.type && children === raw.children) return raw;
  if (raw.children && children && type === raw.type)
    return { ...raw, children };
  if (
    (raw.type === "paragraph" || raw.type === "code") &&
    (type === "paragraph" || type === "code") &&
    !children
  )
    return { ...raw, type };
  throw Error("Invalid logical node projection");
}
export function createDocumentReader<S extends DocumentViewState>(
  port: DocumentReadPort<S>,
) {
  const readers = new WeakMap<S, LogicalDocumentView>(),
    topologies = new WeakMap<object, TopologyCache>();
  return function documentView(state: S): LogicalDocumentView {
    if (isImmutable(state) && readers.has(state)) return readers.get(state)!;
    const stable =
      isImmutable(state.nodes) &&
      isImmutable(state.listFamilies) &&
      isImmutable(state.joinProjection);
    const prior = stable && topologies.get(state.nodes);
    const reused = !!(
      prior &&
      prior.root === state.root &&
      prior.families === state.listFamilies &&
      prior.projection === state.joinProjection
    );
    const metadata: Metadata = reused
      ? prior.metadata
      : {
          groups: new Map(),
          parents: new Map(),
          nodes: new Map(),
          sources: new Map(),
          order: [],
          positions: new Map(),
          fields: new Set(),
        };
    const { groups, parents, nodes, sources, order, positions, fields } =
        metadata,
      atoms = new Map<BlockId, readonly DisplayToken[]>();
    let materialized = 0;
    function walk(
      id: BlockId,
      parent?: ViewContainer,
      group: DisplayGroup | null = null,
      field = false,
      projectedNodes: Readonly<Record<string, DocumentViewNode>> | null = null,
    ) {
      const raw = group?.node || projectedNodes?.[id] || state.nodes[id];
      if (!raw?.live || nodes.has(id))
        throw Error("Invalid logical document structure");
      const blocks: [BlockId, ...BlockId[]] = group ? [...group.blocks] : [id];
      const own: DisplayGroup = Object.freeze({
        ...(group || { id, type: raw.type, blocks: [id], boundaries: [] }),
        blocks: Object.freeze(blocks),
        boundaries: Object.freeze(
          (group?.boundaries || []).map((x) => Object.freeze({ ...x })),
        ),
      });
      let children = raw.children;
      const layout =
        children && ["doc", "cell"].includes(raw.type)
          ? port.layout(state, id)
          : null;
      if (layout) children = layout.map((g) => g.id);
      let node = projectedNode(raw, own.type, children);
      if (own.conversion) {
        const {
          language: _language,
          codeLanguages: _languages,
          ...base
        } = node;
        const owner = port.conversionLanguage(state, own.conversion);
        node = {
          ...base,
          codeConversion: own.conversion,
          ...(owner.codeLanguages
            ? { codeLanguages: owner.codeLanguages }
            : {}),
          ...(Object.hasOwn(owner, "language")
            ? { language: owner.language! }
            : {}),
        };
      }
      nodes.set(id, node);
      parents.set(id, parent);
      groups.set(id, own);
      for (const source of own.blocks) sources.set(source, id);
      if (raw.text) {
        if (field) {
          fields.add(id);
          positions.set(id, -fields.size);
        } else {
          positions.set(id, order.length);
          order.push(id);
        }
      }
      if (id === state.root)
        for (const f of Object.values(raw.fields || {}))
          walk(f, container(node), null, true);
      const byId = new Map((layout || []).map((g) => [g.id, g]));
      for (const child of children || [])
        walk(
          child,
          container(node),
          byId.get(child) || null,
          false,
          raw.projectionNodes || projectedNodes,
        );
    }
    if (!reused) {
      walk(state.root);
      if (stable)
        topologies.set(state.nodes, {
          root: state.root,
          families: state.listFamilies,
          projection: state.joinProjection,
          metadata,
        });
    }
    function group(id: BlockId): DisplayGroup {
      const g = groups.get(id);
      if (!g || !nodes.get(id)?.text)
        throw Error("Choose a logical text block");
      return g;
    }
    function sourceLength(id: BlockId) {
      const text = state.nodes[id]?.text;
      const replica = text && state.replicas[text];
      if (!replica) throw Error("Missing logical text replica");
      return replica.length;
    }
    function length(id: BlockId) {
      return (
        group(id).blocks.reduce((n, b) => n + sourceLength(b), 0) +
        group(id).boundaries.filter((b) => !b.hidden).length
      );
    }
    function text(id: BlockId): readonly DisplayToken[] {
      if (!atoms.has(id)) {
        const g = group(id);
        materialized += g.blocks.length;
        atoms.set(
          id,
          g.blocks.length === 1 && g.type === state.nodes[id]!.type
            ? port.storedText(state, id)
            : port.conversionTokens(state, g),
        );
      }
      return atoms.get(id)!;
    }
    function gapAt(
      id: BlockId,
      offset: number,
      affinity: "left" | "right" = "right",
    ): StableGap {
      const g = group(id);
      if (!Number.isSafeInteger(offset) || offset < 0 || offset > length(id))
        throw Error("Invalid logical offset");
      for (const [index, source] of g.blocks.entries()) {
        const size = sourceLength(source);
        if (
          offset < size ||
          (offset === size &&
            !(g.boundaries[index]?.hidden && affinity === "right"))
        )
          return port.storedGap(state, source, offset, affinity);
        offset -= size + (g.boundaries[index]?.hidden ? 0 : 1);
      }
      throw Error("Unmapped logical gap");
    }
    function resolveGap(gap: StableGap): TextPoint {
      const p = port.storedResolve(state, gap),
        id = sources.get(p.block);
      if (!id) throw Error("Logical point is unavailable");
      let offset = p.offset;
      for (const [index, b] of group(id).blocks.entries()) {
        if (b === p.block) break;
        offset +=
          sourceLength(b) + (group(id).boundaries[index]?.hidden ? 0 : 1);
      }
      return { ...p, block: id, offset };
    }
    const view: LogicalDocumentView = Object.freeze({
      root: state.root,
      sourceId: (id: BlockId) => sources.get(id),
      node: (id: BlockId) => nodes.get(id),
      parent: (id: BlockId) => parents.get(id),
      listMarkers: (id: BlockId) => {
        const node = nodes.get(id),
          allowed = new Set(node?.children || []);
        if (node?.markers) return node.markers.map((m) => ({ ...m }));
        return port
          .listMarkers(state, node?.sourceList || id)
          .filter((m) => allowed.has(m.id));
      },
      group,
      length,
      text,
      gapAt,
      resolveGap,
      signature: (id: BlockId) => {
        const g = group(id);
        return [
          g.type,
          g.blocks.join("\0"),
          g.boundaries.map((b) => `${b.id}:${!!b.hidden}`).join("\0"),
          state.formats,
          ...g.blocks.map((b) => state.replicas[state.nodes[b]!.text!]),
        ];
      },
      order: Object.freeze(order),
      position: (id: BlockId) => positions.get(id),
      isField: (id: BlockId) => fields.has(id),
      changed: (id: BlockId) => {
        const g = group(id);
        return (
          !!g.projectedParent ||
          g.blocks.length !== 1 ||
          g.type !== state.nodes[id]!.type
        );
      },
      stats: () => ({
        materializedLeaves: materialized,
        reusedTopology: reused,
      }),
    });
    if (isImmutable(state)) readers.set(state, view);
    return view;
  };
}
