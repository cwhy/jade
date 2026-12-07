// SPDX-License-Identifier: MPL-2.0
import type { NonEmpty } from "../types/content.js";
import type { HoldBoundary } from "./boundary-retention-state.js";
import type { StoredDisplayJoinEnvelope } from "./conversion-ledger-review.js";
import type { SourceWindow } from "../types/retained.js";
import type {
  Contribution,
  ContributionToggle,
  ContributionInverse,
} from "../types/contribution.js";
import { conversionHasBasis } from "./conversion-bases.js";
import { identities } from "../text/pieces.js";
import type { UnreviewedConversionShape } from "./conversion-command-shape.js";
import type { BlockId } from "../types/text.js";
import type { MarkType } from "../text/marks.js";

export interface ConversionActive extends ContributionToggle<"textConversionActive"> {}
// Shape admission precedes this reducer; current-content review still runs here
// before any write. Stored entries deliberately promise only lifecycle fields.
export type ConversionExecution = UnreviewedConversionShape | ConversionActive;
export interface ConversionEffectEntry
  extends Contribution, Readonly<Record<string, unknown>> {
  readonly listGroup?: string | undefined;
}
export type ConversionChildEffect =
  | HoldBoundary
  | {
      readonly kind: "format";
      readonly ids: readonly string[];
      readonly property: MarkType;
      readonly value: null;
    };
export type ConversionInverse<I> = ContributionInverse<ConversionActive, I>;
export interface ConversionEffectPort<S, I> {
  entries(state: S): readonly ConversionEffectEntry[];
  review(state: S, input: UnreviewedConversionShape): void;
  retired(state: S, entry: ConversionEffectEntry): boolean;
  family(state: S, source: BlockId): { readonly id: string };
  execute(intent: ConversionChildEffect, action: string): I;
  store(entries: readonly ConversionEffectEntry[]): void;
  fail(message: string): never;
  retiredConflict(message: string): unknown;
  readonly listGroup?: string | undefined;
  readonly numbering?: unknown;
}
export function executeConversionEffect<S, I>(
  state: S,
  intent: ConversionExecution,
  action: string,
  host: ConversionEffectPort<S, I>,
): ConversionInverse<I> {
  const entries = host.entries(state);
  if (intent.kind === "textConversionActive") {
    const previous = entries.find((entry) => entry.id === intent.target);
    if (!previous) host.fail("contribution missing or reused");
    if (host.retired(state, previous))
      throw host.retiredConflict(
        "Restore retired source content before changing its presentation",
      );
    host.store(
      entries.map((entry) =>
        entry.id === intent.target
          ? { ...entry, active: intent.active }
          : entry,
      ),
    );
    return {
      kind: "textConversionActive",
      target: intent.target,
      active: previous.active,
    };
  }
  let listGroup = host.listGroup;
  if (conversionHasBasis(intent))
    listGroup = intent.bases
      ? action
      : entries.find((entry) => entry.id === intent.basis)?.listGroup;
  host.review(state, intent);
  if (entries.some((entry) => entry.id === action))
    host.fail("contribution missing or reused");
  const inverses: I[] = [],
    fences = new Map<string, string>();
  for (const extent of intent.windows) {
    const family = host.family(state, extent.source);
    for (const boundary of [extent.left, extent.right])
      if (boundary !== null) fences.set(boundary, family.id);
  }
  for (const [boundary, family] of fences)
    inverses.push(
      host.execute(
        { kind: "listHold", family, boundary },
        `${action}:hold:${inverses.length}`,
      ),
    );
  for (const [index, loss] of (intent.loss || []).entries())
    inverses.push(
      host.execute(
        {
          kind: "format",
          ids: loss.ids || [...identities(loss.idSpans)],
          property: loss.property,
          value: null,
        },
        `${action}:clear:${index}`,
      ),
    );
  // The receipt retains reviewed loss/format Undo. The presentation ledger keeps
  // identities only, without duplicating the loss witness's character payload.
  const { loss, ...structure } = intent;
  host.store([
    ...entries,
    {
      ...structuredClone(structure),
      ...(listGroup ? { listGroup } : {}),
      ...(host.numbering ? { numbering: structuredClone(host.numbering) } : {}),
      id: action,
      active: true,
    },
  ]);
  const inverse: ConversionActive = {
    kind: "textConversionActive",
    target: action,
    active: false,
  };
  return inverses.length
    ? { kind: "batch", intents: [inverse, ...inverses.reverse()] }
    : inverse;
}

// Sections execute in source order; one owned Undo reverses that execution order.
// Admission supplies a nonempty sequence before this function can invoke writes.
export function conversionEffectBatch<P, I>(
  parts: NonEmpty<P>,
  action: string,
  execute: (part: P, action: string, index: number) => I,
): { readonly kind: "batch"; readonly intents: readonly I[] } {
  const inverses = parts.map((part, index) =>
    execute(part, `${action}:section:${index}`, index),
  );
  return { kind: "batch", intents: inverses.reverse() };
}

// Admission establishes available sources; it does not invent the stronger
// exterior-null grammar of newly captured authored joins for historical input.
export interface AdmittedDisplayJoin {
  readonly kind: "displayJoin";
  readonly parent: BlockId;
  readonly left: {
    readonly scope: string | null;
    readonly extent: SourceWindow;
  };
  readonly right: {
    readonly scope: string | null;
    readonly extent: SourceWindow;
  };
}
export interface DisplayJoinActive extends ContributionToggle<"displayJoinActive"> {}
export type DisplayJoinExecution =
  { readonly kind: "displayJoin" } | DisplayJoinActive;
export interface DisplayJoinEffectPort<S, I> {
  entries(state: S): readonly StoredDisplayJoinEnvelope[];
  review(state: S, input: unknown): AdmittedDisplayJoin;
  retired(state: S, entry: StoredDisplayJoinEnvelope): boolean;
  family(state: S, source: BlockId): { readonly id: string } | undefined;
  execute(intent: HoldBoundary, action: string): I;
  store(entries: readonly StoredDisplayJoinEnvelope[]): void;
  retiredConflict(message: string): unknown;
}
export function executeDisplayJoinEffect<S, I>(
  state: S,
  intent: DisplayJoinExecution,
  action: string,
  host: DisplayJoinEffectPort<S, I>,
): ContributionInverse<DisplayJoinActive, I> {
  const prior = host.entries(state),
    inverses: I[] = [];
  let next: readonly StoredDisplayJoinEnvelope[], inverse: DisplayJoinActive;
  if (intent.kind === "displayJoin") {
    const create = host.review(state, intent);
    if (prior.some((entry) => entry.id === action))
      throw Error("Missing or reused display boundary");
    for (const side of ["left", "right"] as const) {
      const extent = create[side].extent,
        cut = side === "left" ? extent.right : extent.left;
      if (cut !== null) {
        const family = host.family(state, extent.source);
        if (!family) throw Error("Missing display boundary source family");
        inverses.push(
          host.execute(
            { kind: "listHold", family: family.id, boundary: cut },
            `${action}:hold:${side}`,
          ),
        );
      }
    }
    next = [...prior, { ...structuredClone(create), id: action, active: true }];
    inverse = { kind: "displayJoinActive", target: action, active: false };
  } else {
    const old = prior.find((entry) => entry.id === intent.target);
    if (!old) throw Error("Missing or reused display boundary");
    if (host.retired(state, old))
      throw host.retiredConflict(
        "Restore retired source content before changing its boundary",
      );
    next = prior.map((entry) =>
      entry.id === intent.target ? { ...entry, active: intent.active } : entry,
    );
    inverse = {
      kind: "displayJoinActive",
      target: intent.target,
      active: old.active,
    };
  }
  host.store(next);
  return inverses.length
    ? { kind: "batch", intents: [inverse, ...inverses.reverse()] }
    : inverse;
}
