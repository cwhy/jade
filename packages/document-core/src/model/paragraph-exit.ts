// SPDX-License-Identifier: MPL-2.0
import { paragraphCreation } from "./creation-queries.js";
export {
  paragraphCreation,
  retainedParagraphParent,
} from "./creation-queries.js";
import { listMarkers } from "./list-marker.js";
import { treeParent, executeTree, withTreeProjection } from "./tree.js";
import type { BlockId } from "../types/text.js";
import type { ContainerNode } from "../types/document.js";
import type { TreeCommand } from "../types/commands.js";
import type {
  ParagraphExitState,
  CreatedParagraphExit,
  ContinuationExit,
  ParagraphExitPlan,
  ContinuationExitInverse,
  ParagraphExitHost,
} from "./paragraph-exit-state.js";
// Owned exits must remain within their creation scope. Baseline exits never
// fabricate a creation identity. Overloads exclude crossing those two modes.
export function paragraphExitSteps(
  state: Pick<ParagraphExitState, "nodes" | "creations">,
  intent: CreatedParagraphExit,
  action: string,
  fail: (message: string) => Error,
  revive?: boolean,
  baseline?: false,
): ParagraphExitPlan;
export function paragraphExitSteps(
  state: Pick<ParagraphExitState, "nodes" | "creations">,
  intent: ContinuationExit,
  action: string,
  fail: (message: string) => Error,
  revive: boolean,
  baseline: true,
): ParagraphExitPlan;
export function paragraphExitSteps(
  state: Pick<ParagraphExitState, "nodes" | "creations">,
  intent: CreatedParagraphExit | ContinuationExit,
  action: string,
  fail: (message: string) => Error,
  revive = false,
  baseline = false,
): ParagraphExitPlan {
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
    !(list?.type === "ordered_list" || list?.type === "bullet_list") ||
    !(to?.type === "doc" || to?.type === "cell" || to?.type === "list_item")
  )
    throw fail("Continuation exit requires a trailing paragraph");
  let boundary: ContainerNode | undefined = to;
  while (boundary && boundary.type !== "doc" && boundary.type !== "cell")
    boundary = treeParent(state, boundary.id);
  if (
    !baseline &&
    (intent.creation === undefined ||
      boundary?.id !== state.creations[intent.creation]?.scope)
  )
    throw fail("Continuation exit cannot cross its document/cell scope");
  return withTreeProjection(state, (projected) => {
    const steps: TreeCommand[] = [];
    const node = (id: BlockId) => {
      const n = projected.nodes[id];
      if (!n) throw fail("Continuation exit placement changed");
      return n;
    };
    const add = (intent: TreeCommand) => {
      executeTree(projected, intent, `${action}:part:${steps.length}`, {
        write: () => projected.nodes,
        fail,
      });
      steps.push(intent);
    };
    const place = (id: BlockId, target: BlockId, before: BlockId | null) => {
      const parent = treeParent(projected, id);
      if (!parent) throw fail("Continuation exit placement changed");
      add({
        kind: "treePlace",
        node: id,
        from: parent.id,
        parent: target,
        before,
        expected: node(id).placement ?? null,
      });
    };
    let before = to.children[to.children.indexOf(list.id) + 1] ?? null;
    const following = list.children.slice(list.children.indexOf(item.id) + 1);
    if (following.length) {
      const suffix = (action + ":following-list") as BlockId;
      add({
        kind: "treeWrap",
        id: suffix,
        type: list.type,
        nodes: following as [BlockId, ...BlockId[]],
        from: list.id,
        expected: following.map((id) => node(id).placement ?? null),
        ...(revive ? { revive: true } : {}),
      });
      place(suffix, to.id, before);
      before = suffix;
    }
    place(block, to.id, before);
    // The unconditional final placement guarantees at least one structural step.
    return { kind: "batch", intents: steps as [TreeCommand, ...TreeCommand[]] };
  });
}
// A seeded/imported continuation owns placement and a cut hold, never a birth.
export function executeContinuationExit(
  state: ParagraphExitState,
  intent: ContinuationExit,
  action: string,
  host: ParagraphExitHost,
): ContinuationExitInverse {
  if (paragraphCreation(state, intent.root))
    throw host.fail("Created paragraphs use their owned exit");
  const item = treeParent(state, intent.root),
    list = item && treeParent(state, item.id);
  // Keep full structural preflight before acquiring a hold. Plan again afterward
  // so placement sees any boundary materialization caused by that hold.
  paragraphExitSteps(state, intent, action, host.fail, false, true);
  if (!item || !list)
    throw host.fail("Continuation exit requires a trailing paragraph");
  const family = Object.values(state.listFamilies).find((f) =>
    Object.values(f.cuts).some((c) => c.block === intent.root),
  );
  const cut =
    family && Object.values(family.cuts).find((c) => c.block === intent.root);
  const inverses: Array<ContinuationExitInverse["intents"][number]> = [];
  if (cut && family)
    inverses.push(
      host.execute(
        { kind: "listHold", family: family.id, boundary: cut.id },
        action + ":cut-hold",
      ),
    );
  const following = list.children[list.children.indexOf(item.id) + 1];
  const number =
    following === undefined
      ? undefined
      : listMarkers(state, list.id).find((m) => m.id === following)?.number;
  inverses.push(
    host.execute(
      paragraphExitSteps(
        state,
        intent,
        action + ":placement",
        host.fail,
        false,
        true,
      ),
      action + ":placement",
    ),
  );
  if (number !== undefined) {
    const head =
      following === undefined
        ? undefined
        : state.nodes[following]?.children?.[0];
    if (head === undefined) throw host.fail("Following item has no paragraph");
    inverses.push(
      host.execute(
        { kind: "listRunStart", block: head, start: number },
        action + ":numbering",
      ),
    );
  }
  // Structural placement always contributes an inverse, even without a cut.
  return {
    kind: "batch",
    intents: inverses.reverse() as [
      ContinuationExitInverse["intents"][number],
      ...ContinuationExitInverse["intents"][number][],
    ],
  };
}
