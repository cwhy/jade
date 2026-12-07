// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type {
  JoinTarget,
  JoinFamilies,
  JoinContributionState,
  JoinParent,
  JoinCommand,
  JoinActive,
  JoinContributionHost,
  JoinContribution,
} from "./join-contribution-state.js";

export function joinTarget(state: JoinFamilies, right: BlockId): JoinTarget {
  for (const family of Object.values(state.listFamilies))
    for (const cut of Object.values(family.cuts))
      if (cut.block === right)
        return {
          id: cut.id,
          right,
          creator: { family: family.id, cut: cut.id },
        };
  return { id: `seed:${right}`, right, creator: null };
}

// Identity chooses grammar; visible styling cannot authorize a new source.
export function boundaryJoinIntent(
  state: Pick<JoinContributionState, "listJoins">,
  target: JoinTarget,
  parentOf: JoinParent,
): JoinCommand {
  const existing = state.listJoins[target.id],
    parent = parentOf(target.right);
  const mode = existing
    ? existing.mode || "list"
    : parent?.type === "list_item"
      ? "list"
      : parent?.type === "doc" || parent?.type === "cell"
        ? "prose"
        : null;
  if (!mode) throw Error("Boundary source context is unavailable");
  return { kind: mode === "list" ? "listJoin" : "proseJoin", target };
}

export function executeJoinContribution(
  state: JoinContributionState,
  intent: JoinCommand | JoinActive,
  action: string,
  host: JoinContributionHost,
): JoinActive {
  const joins = host.write("listJoins");
  if (intent.kind === "listJoinActive") {
    const old = joins[intent.boundary],
      contribution = old?.contributions[intent.contribution];
    if (!old || !contribution || contribution.active === intent.active)
      throw host.fail("Join contribution changed");
    joins[old.id] = {
      ...old,
      contributions: {
        ...old.contributions,
        [intent.contribution]: { active: intent.active },
      },
    };
    return { ...intent, active: !intent.active };
  }
  const target = intent.target,
    old = joins[target.id];
  if (
    old &&
    (old.right !== target.right ||
      JSON.stringify(old.creator) !== JSON.stringify(target.creator))
  )
    throw host.fail("Boundary identity changed");
  if (!old && !state.nodes[target.right]?.live)
    throw host.fail("Join target is unavailable");
  const mode = intent.kind === "proseJoin" ? "prose" : "list";
  if (old && (old.mode || "list") !== mode)
    throw host.fail("Join grammar changed");
  const contributions = { ...old?.contributions, [action]: { active: true } };
  let next: JoinContribution;
  if (mode === "prose") {
    const container = old ? undefined : host.parent(target.right);
    if (!old && container?.type !== "doc" && container?.type !== "cell")
      throw host.fail("Prose join context changed");
    const parent = old?.mode === "prose" ? old.parent : container?.id;
    if (parent === undefined) throw host.fail("Prose join context changed");
    next = { ...target, mode, parent, contributions };
  } else next = { ...target, contributions };
  joins[target.id] = next;
  return {
    kind: "listJoinActive",
    boundary: target.id,
    contribution: action,
    active: false,
  };
}
