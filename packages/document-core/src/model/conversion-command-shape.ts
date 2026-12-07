// SPDX-License-Identifier: MPL-2.0
import { validateIdentitySpans } from "../text/identity-spans.js";
import { checkFormat } from "../text/formatting-contributions.js";
import type { MarkType } from "../text/marks.js";
import type { BackingRuns, BlockId, Piece } from "../types/text.js";
import type { NonEmpty } from "../types/content.js";
import type { SourceWindow } from "../types/retained.js";

// Structural admission is deliberately weaker than semantic/review admission.
// Raw character IDs and formatting values are not certified current contributions.
export type ConversionLossWitness = {
  readonly property: MarkType;
  readonly value: unknown;
} & (
  | { readonly ids: NonEmpty<string>; readonly idSpans?: never }
  | { readonly idSpans: NonEmpty<Piece>; readonly ids?: never }
);
interface ConversionEnvelope {
  readonly kind: "textConvert";
  readonly parent: string;
  readonly scope?: string | undefined;
  readonly windows: NonEmpty<SourceWindow>;
  readonly origins?: unknown;
  readonly languageSource?: unknown;
  readonly languageOrigins?: unknown;
}
type ConversionBases =
  | { readonly basis?: string | undefined; readonly bases?: undefined }
  | { readonly basis?: undefined; readonly bases: NonEmpty<string> };
export type UnreviewedConversionShape = ConversionEnvelope &
  ConversionBases &
  (
    | {
        readonly target: "code";
        readonly edges: readonly [];
        readonly loss?: readonly ConversionLossWitness[] | undefined;
      }
    | {
        readonly target: "paragraph";
        readonly edges: readonly string[];
        readonly loss?: undefined;
      }
  );
export interface ConversionShapeState {
  readonly nodes: Readonly<Record<string, unknown>>;
  readonly runs: BackingRuns;
}
function keys(
  value: unknown,
  allowed: readonly string[],
): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).every((key) => allowed.includes(key))
  );
}
function claimsBasis(input: Record<string, unknown>): boolean {
  const value = input.bases || (input.basis ? [input.basis] : []);
  if (typeof value === "string" || Array.isArray(value))
    return value.length > 0;
  return (
    !!value &&
    typeof value === "object" &&
    "length" in value &&
    Number(value.length) > 0
  );
}
function nodeIdentity(
  state: ConversionShapeState,
  value: unknown,
): value is BlockId {
  return typeof value === "string" && !!state.nodes[value];
}
export function assertTextConversionShape(
  state: ConversionShapeState,
  input: unknown,
  fail: (message: string) => never,
): asserts input is UnreviewedConversionShape {
  if (
    !keys(input, [
      "kind",
      "parent",
      "target",
      "windows",
      "edges",
      "loss",
      "scope",
      "origins",
      "basis",
      "bases",
      "languageSource",
      "languageOrigins",
    ]) ||
    input.kind !== "textConvert" ||
    (input.scope !== undefined &&
      (typeof input.scope !== "string" ||
        (input.target !== "code" && !claimsBasis(input)))) ||
    (input.target !== "code" && input.target !== "paragraph") ||
    typeof input.parent !== "string" ||
    !Array.isArray(input.windows) ||
    !input.windows.length ||
    !Array.isArray(input.edges) ||
    input.edges.some((edge: unknown) => typeof edge !== "string") ||
    new Set(input.edges).size !== input.edges.length ||
    (input.target === "code" && input.edges.length)
  )
    fail("invalid conversion");
  if (
    input.basis !== undefined &&
    (typeof input.basis !== "string" || (!input.scope && !input.origins))
  )
    fail("Invalid conversion basis");
  if (
    input.bases !== undefined &&
    (input.basis !== undefined ||
      (!input.scope && !input.origins) ||
      !Array.isArray(input.bases) ||
      input.bases.length < (input.origins ? 1 : 2) ||
      input.bases.some((id: unknown) => typeof id !== "string") ||
      new Set(input.bases).size !== input.bases.length)
  )
    fail("Invalid shared conversion bases");
  const windows: readonly unknown[] = input.windows;
  for (const extent of windows) {
    if (
      !keys(extent, ["source", "left", "right"]) ||
      !nodeIdentity(state, extent.source) ||
      ![extent.left, extent.right].every(
        (value) => value === null || typeof value === "string",
      )
    )
      fail("invalid partition extent");
  }
  if (input.loss !== undefined) {
    if (input.target !== "code" || !Array.isArray(input.loss))
      fail("invalid loss review");
    const loss: readonly unknown[] = input.loss;
    for (const entry of loss) {
      if (
        !keys(entry, ["property", "value", "ids", "idSpans"]) ||
        entry.value === null ||
        Object.hasOwn(entry, "ids") === Object.hasOwn(entry, "idSpans")
      )
        fail("invalid formatting loss witness");
      if (entry.idSpans) validateIdentitySpans(state, entry.idSpans);
      else if (
        !Array.isArray(entry.ids) ||
        !entry.ids.length ||
        entry.ids.some((id: unknown) => typeof id !== "string") ||
        new Set(entry.ids).size !== entry.ids.length
      )
        fail("invalid formatting loss witness");
      checkFormat(entry.property, entry.value);
    }
  }
}

// These callbacks perform independent semantic checks. Shape admission alone
// does not certify a live parent, current origins, ownership or language witnesses.
export interface ConversionAdmissionPort<S> {
  origins(state: S, input: UnreviewedConversionShape): void;
  members(state: S, input: UnreviewedConversionShape): readonly BlockId[];
  boundary(state: S, block: BlockId): string | null;
  owners(
    state: S,
    input: UnreviewedConversionShape,
    members: readonly BlockId[],
  ): void;
  languages(
    state: S,
    input: UnreviewedConversionShape,
    members: readonly BlockId[],
  ): void;
  fail(message: string): never;
}
export function reviewConversionIntent<S extends ConversionShapeState>(
  state: S,
  input: unknown,
  host: ConversionAdmissionPort<S>,
): void {
  assertTextConversionShape(state, input, host.fail);
  host.origins(state, input);
  const members = host.members(state, input);
  const available = new Set(
    members.slice(1).map((id) => host.boundary(state, id)),
  );
  host.owners(state, input, members);
  host.languages(state, input, members);
  if (input.edges.some((id) => !available.has(id)))
    host.fail("unavailable conversion edge");
}

export interface BodyEnterWitness {
  readonly id: string;
  readonly target: "code" | "paragraph";
}
export interface LogicalEnterReviewPort<S, E extends BodyEnterWitness> {
  ledger(state: S): readonly E[];
  resolve(state: S, at: unknown): { readonly block: BlockId };
  members(state: S, entry: E): readonly BlockId[];
  fail(message: string): never;
}
// The anchor remains untrusted until the resolver checks its identity/epoch.
// Inactive conversions may still witness an Enter authored before their Undo.
export function reviewLogicalEnter<S, E extends BodyEnterWitness>(
  state: S,
  input: unknown,
  host: LogicalEnterReviewPort<S, E>,
): void {
  if (
    !keys(input, ["kind", "at", "conversion"]) ||
    input.kind !== "logicalEnter" ||
    typeof input.conversion !== "string"
  )
    host.fail("invalid logical Enter");
  const entry = host
    .ledger(state)
    .find(
      (entry) => entry.id === input.conversion && entry.target === "paragraph",
    );
  const point = host.resolve(state, input.at);
  if (!entry || !host.members(state, entry).includes(point.block))
    host.fail("Body Enter has no conversion witness");
}
