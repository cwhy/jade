// SPDX-License-Identifier: MPL-2.0
import { publishAttachedPaste } from "./attached-paste-content.js";
import { treeParent } from "./tree.js";
import { itemMarker, listMarkers } from "./list-marker.js";
import { deriveFlowRegions } from "./flow-placement.js";

// Narrow CP-09b source shape. Existing rich clipboard paths retain their guards.
export function attachedSourcePaste(state, slice, parent) {
  const list = parent && treeParent(state, parent.id),
    scope = list && treeParent(state, list.id),
    source = slice.blocks?.[0],
    item = source?.children?.[0];
  return (
    parent?.type === "list_item" &&
    parent.children.length === 1 &&
    list?.type === "ordered_list" &&
    ["doc", "cell"].includes(scope?.type) &&
    itemMarker(state, parent.id) === "ordered_list" &&
    slice.blocks.length === 1 &&
    source.type === "ordered_list" &&
    source.children.length === 1 &&
    item.children.length === 2 &&
    item.children[0].type === "paragraph" &&
    ["code", "image"].includes(item.children[1].type)
  );
}

// Resolve all intermediate identities inside the semantic command. The client
// sends no tree steps or holds referring to nodes that have not been created.
export function executeAttachedSourcePaste(state, slice, at, action, host) {
  const inverse = [],
    step = (intent, id) => inverse.unshift(host.execute(intent, id));
  const dest = treeParent(state, at.block),
    list = treeParent(state, dest.id),
    scope = treeParent(state, list.id);
  const length = state.replicas[state.nodes[at.block].text].length,
    middle = at.offset > 0 && at.offset < length;
  const originalNext =
    list.children[list.children.indexOf(dest.id) + 1] ?? null;
  let before =
    list.children[list.children.indexOf(dest.id) + (at.offset === 0 ? 0 : 1)] ??
    null;
  if (middle) {
    const cut = action + ":cut";
    step(
      {
        kind: "listEnter",
        at: host.gap(at.block, at.offset),
        marker: "ordered_list",
      },
      cut,
    );
    const suffix = cut + ":list-tail",
      wrapper = treeParent(state, suffix),
      owner = treeParent(state, wrapper.id);
    const following = owner.children.slice(
      owner.children.indexOf(wrapper.id) + 1,
    );
    let outside = scope.children[scope.children.indexOf(owner.id) + 1] ?? null;
    if (following.length) {
      const order = listMarkers(state, owner.id).find(
        (x) => x.id === following[0],
      ).number;
      const trailing = action + ":following-list";
      step(
        {
          kind: "treeWrap",
          id: trailing,
          type: "ordered_list",
          nodes: following,
          from: owner.id,
          expected: following.map((id) => state.nodes[id].placement ?? null),
        },
        action + ":wrap-following",
      );
      step(
        {
          kind: "treePlace",
          node: trailing,
          from: owner.id,
          parent: scope.id,
          before: outside,
          expected: state.nodes[trailing].placement ?? null,
        },
        action + ":place-following",
      );
      step(
        { kind: "listNumbering", list: trailing, start: order },
        action + ":following-number",
      );
      outside = trailing;
    }
    step(
      {
        kind: "treePlace",
        node: wrapper.id,
        from: owner.id,
        parent: scope.id,
        before: outside,
        expected: wrapper.placement ?? null,
      },
      action + ":lift-suffix",
    );
    step(
      {
        kind: "treeUnwrap",
        node: wrapper.id,
        expected: state.nodes[wrapper.id].placement ?? null,
      },
      action + ":unwrap-suffix",
    );
    before = null;
    const original = Object.values(state.listFamilies).find((f) =>
        f.layout.blocks.includes(suffix),
      ),
      f = structuredClone(original);
    if (f.kind !== "flow") {
      f.homePins = [
        {
          item: f.homeItem,
          before: f.order.slice(0, f.order.indexOf("home")),
          after: f.order.slice(f.order.indexOf("home") + 1),
          wrappers: Object.fromEntries(
            Object.values(f.cuts).map((c) => [c.id, c.wrapper]),
          ),
        },
      ];
      f.order = ["home", ...f.order.filter((id) => id !== "home")];
      f.layout = { blocks: f.layout.blocks, home: 0 };
      f.parent = scope.id;
    }
    deriveFlowRegions(state, f, {
      parent: (id) => treeParent(state, id),
      fail: host.fail,
    });
    host.write("listFamilies")[f.id] = f;
  }
  const numberedList = slice.blocks[0];
  return publishAttachedPaste(
    state,
    {
      content: numberedList.children[0].children,
      source: numberedList,
      list: list.id,
      scope,
      insertionBefore: before,
      after: at.offset === 0 ? null : dest.id,
      before: at.offset === 0 ? dest.id : originalNext,
      sourceSteps: inverse,
    },
    action,
    host,
  );
}
