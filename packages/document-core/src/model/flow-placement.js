// SPDX-License-Identifier: MPL-2.0
export { validateFlowFamily } from "./flow-family-review.js";
const isList = (n) => ["ordered_list", "bullet_list"].includes(n?.type);
const plain = (n) => ["doc", "cell", "list_item"].includes(n?.type);
export function deriveFlowRegions(state, family, { parent, fail }) {
  const node = (id) => {
    const n = state.nodes[id];
    if (!n?.live) throw fail("Flow placement target is unavailable");
    return n;
  };
  // Placement regions are derived from the current tree, not frozen at the
  // first adoption. Outdent/move may change grammar without changing text order.
  // Retained home pins preserve which side of an inactive cut owns the wrapper.
  family.homePins ??= [];
  for (const r of [...(family.flowRegions || []), ...(family.regions || [])])
    if (r.kind === "list") {
      let pin = family.homePins.find((p) => p.item === r.homeItem);
      if (!pin) {
        pin = { item: r.homeItem, before: [], after: [], wrappers: {} };
        family.homePins.push(pin);
      }
      const i = r.order.indexOf("home");
      pin.before = [...new Set([...pin.before, ...r.order.slice(0, i)])];
      pin.after = [...new Set([...pin.after, ...r.order.slice(i + 1)])];
    }
  family.kind = "flow";
  family.regions = [];
  for (const block of family.layout.blocks) {
    const owner = parent(block),
      list = owner?.type === "list_item" && parent(owner.id),
      first = owner?.children[0] === block;
    if (!plain(owner)) throw fail("Unsupported flow placement");
    const kind = isList(list) && first ? "list" : "prose",
      container = kind === "list" ? list.id : owner.id;
    let r = family.regions.at(-1),
      append = r && r.kind === kind && r.container === container;
    if (append && kind === "list") {
      const prev = parent(r.members.at(-1)),
        left = list.children.indexOf(prev.id),
        right = list.children.indexOf(owner.id);
      append =
        right === left + 1 &&
        prev.children.length === 1 &&
        owner.children.length === 1;
    }
    if (append && kind === "prose")
      append =
        owner.children.indexOf(r.members.at(-1)) <
        owner.children.indexOf(block);
    if (!append) {
      r = { id: block, kind, source: block, container, members: [] };
      family.regions.push(r);
    }
    r.members.push(block);
  }
  for (const c of Object.values(family.cuts)) {
    delete c.region;
    c.wrapper ??= `${c.id}:wrapper`;
  }
  const atBlock = (id) =>
    id === family.source
      ? family.order.indexOf("home")
      : family.order.indexOf(
          Object.values(family.cuts).find((c) => c.block === id && c.active)
            ?.id,
        );
  for (const [i, r] of family.regions.entries()) {
    const start = atBlock(r.source),
      end =
        i + 1 < family.regions.length
          ? atBlock(family.regions[i + 1].source)
          : family.order.length;
    const cuts = family.order
      .slice(start + 1, end)
      .filter((id) => id !== "home");
    for (const id of cuts) family.cuts[id].region = r.id;
    if (r.kind === "prose") {
      r.parent = r.container;
      r.order = ["home", ...cuts];
      r.layout = { blocks: r.members, home: 0 };
    } else {
      const items = r.members.map((id) => parent(id)),
        pin = family.homePins.find((pin) =>
          items.some((item) => item.id === pin.item),
        ) || { item: items[0].id, before: [], after: [], wrappers: {} };
      if (!family.homePins.includes(pin)) family.homePins.push(pin);
      const home = items.findIndex((item) => item.id === pin.item),
        homeItem = items[home],
        child = state.nodes[homeItem.children[1]];
      if (homeItem.children.length > 1 && !isList(child))
        throw fail("Flow list has mixed attachments");
      let n = 0,
        index = 0;
      while (index < cuts.length) {
        const id = cuts[index],
          c = family.cuts[id];
        if (c.active) {
          if (n === home) break;
          n++;
        } else if (n === home && !pin.before.includes(id)) break;
        index++;
      }
      r.order = [...cuts.slice(0, index), "home", ...cuts.slice(index)];
      pin.wrappers ??= {};
      const active = cuts.filter((id) => family.cuts[id].active);
      for (const [i, item] of items.entries())
        if (i !== home) pin.wrappers[active[i < home ? i : i - 1]] = item.id;
      r.wrappers = { ...pin.wrappers };
      r.homeItem = pin.item;
      r.list = r.container;
      r.rest = homeItem.children.slice(1);
      r.childList = isList(child) ? child.id : null;
      r.layout = {
        blocks: r.members,
        home,
        parentItems: items.map((i) => i.id),
        childItems: [],
      };
      r.placements = Object.fromEntries(
        items.map((item) => [item.id, item.placement ?? null]),
      );
    }
    delete r.members;
    delete r.container;
  }
}
