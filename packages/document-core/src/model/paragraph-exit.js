import {paragraphCreation} from "./creation-queries.js";
export {paragraphCreation,retainedParagraphParent} from "./creation-queries.js";
// SPDX-License-Identifier: MPL-2.0
import {listMarkers} from "./list-marker.js";
import { treeParent, executeTree, withTreeProjection } from "./tree.js";

// Paragraph exits use the existing owned-placement graph. Text and cut identity
// stay independent of tree geometry, including later moves and owned Undo.
export function paragraphExitSteps(
  state,
  intent,
  action,
  fail,
  revive = false,
  baseline = false,
) {
  const block = intent.root,
    n = state.nodes[block],
    item = treeParent(state, block),
    list = item && treeParent(state, item.id),
    to = list && treeParent(state, list.id);
  if (
    !n?.live ||
    n.type !== "paragraph" ||
    item?.type !== "list_item" ||
    item.children[0] === block ||
    item.children.at(-1) !== block ||
    !["ordered_list", "bullet_list"].includes(list?.type) ||
    !["doc", "cell", "list_item"].includes(to?.type)
  )
    throw fail("Continuation exit requires a trailing paragraph");
  let boundary = to;
  while (boundary && !["doc", "cell"].includes(boundary.type))
    boundary = treeParent(state, boundary.id);
  if (!baseline && boundary?.id !== state.creations[intent.creation]?.scope)
    throw fail("Continuation exit cannot cross its document/cell scope");
  return withTreeProjection(state, (projected) => {
    const steps = [],
      node = (id) => projected.nodes[id],
      parent = (id) => treeParent(projected, id);
    const add = (i) => {
      executeTree(projected, i, `${action}:part:${steps.length}`, {
        write: () => projected.nodes,
        fail,
      });
      steps.push(i);
    };
    const place = (id, target, before) =>
      add({
        kind: "treePlace",
        node: id,
        from: parent(id).id,
        parent: target,
        before,
        expected: node(id).placement ?? null,
      });
    let before = to.children[to.children.indexOf(list.id) + 1] ?? null;
    const following = list.children.slice(list.children.indexOf(item.id) + 1);
    if (following.length) {
      const suffix = action + ":following-list";
      add({
        kind: "treeWrap",
        id: suffix,
        type: list.type,
        nodes: following,
        from: list.id,
        expected: following.map((id) => node(id).placement ?? null),
        ...(revive ? { revive: true } : {}),
      });
      place(suffix, to.id, before);
      before = suffix;
    }
    place(block, to.id, before);
    return { kind: "batch", intents: steps };
  });
}
// Imported/seeded content has no birth effect. Exiting it owns only placement
// and a cut hold, derived at acceptance; it never fabricates creation history.
export function executeContinuationExit(state,intent,action,host) {
  if(paragraphCreation(state,intent.root))throw host.fail("Created paragraphs use their owned exit");
  const item=treeParent(state,intent.root),list=item&&treeParent(state,item.id);
  // Validate the complete shape before acquiring any structural hold.
  paragraphExitSteps(state,intent,action,host.fail,false,true);
  const family=Object.values(state.listFamilies).find(f=>Object.values(f.cuts).some(c=>c.block===intent.root));
  const cut=family&&Object.values(family.cuts).find(c=>c.block===intent.root),inverses=[];
  if(cut)inverses.push(host.execute({kind:"listHold",family:family.id,boundary:cut.id},action+":cut-hold"));
  const following=list.children[list.children.indexOf(item.id)+1],number=following&&listMarkers(state,list.id).find(m=>m.id===following)?.number;
  inverses.push(host.execute(paragraphExitSteps(state,intent,action+":placement",host.fail,false,true),action+":placement"));
  if(number!==undefined)inverses.push(host.execute({kind:"listRunStart",block:state.nodes[following].children[0],start:number},action+":numbering"));
  return {kind:"batch",intents:inverses.reverse()};
}
