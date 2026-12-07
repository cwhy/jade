// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "../types/text.js";
import type { RetainedJoinIdentity } from "../types/retained.js";
import type { ContainerNode } from "../types/document.js";

export interface JoinTarget extends RetainedJoinIdentity {
  readonly creator: { readonly family: string; readonly cut: string } | null;
}
interface JoinOwnership extends JoinTarget {
  readonly contributions: Readonly<
    Record<string, { readonly active: boolean }>
  >;
  readonly suspendedBy?: string;
}
// List grammar is implicit in the stored record; prose additionally owns a
// parent. Projection inverses and family layouts are separate capabilities.
export type JoinContribution = JoinOwnership &
  (
    | { readonly mode?: never; readonly parent?: never }
    | { readonly mode: "prose"; readonly parent: BlockId }
  );
export interface JoinFamilies {
  readonly listFamilies: Readonly<
    Record<
      string,
      {
        readonly id: string;
        readonly cuts: Readonly<
          Record<string, { readonly id: string; readonly block: BlockId }>
        >;
      }
    >
  >;
}
export interface JoinContributionState {
  readonly nodes: Readonly<Record<string, { readonly live: boolean }>>;
  readonly listJoins: Readonly<Record<string, JoinContribution>>;
}
export type JoinCommand = {
  readonly kind: "listJoin" | "proseJoin";
  readonly target: JoinTarget;
};
export interface JoinActive {
  readonly kind: "listJoinActive";
  readonly boundary: string;
  readonly contribution: string;
  readonly active: boolean;
}
export type JoinParent = (block: BlockId) => ContainerNode | undefined;
export interface JoinContributionHost {
  write(key: "listJoins"): Record<string, JoinContribution>;
  parent: JoinParent;
  fail(message: string): Error;
}
