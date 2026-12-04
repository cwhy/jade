// SPDX-License-Identifier: MPL-2.0
// This boundary validates identity/envelope shape, not the semantic intent.
declare const identity: unique symbol;
export type ActorId = string & { readonly [identity]: "actor" };
export type StreamId = string & { readonly [identity]: "stream" };
export type OperationId = string & { readonly [identity]: "operation" };
export type SequenceNumber = number & { readonly [identity]: "sequence" };
export type Epoch = number & { readonly [identity]: "epoch" };
export interface UnvalidatedIntent {
  readonly kind: string;
  readonly [field: string]: unknown;
}
export interface OperationEnvelope {
  readonly actor: ActorId;
  readonly stream: StreamId;
  readonly seq: SequenceNumber;
  readonly id: OperationId;
  readonly epoch: Epoch;
  readonly modelVersion?: 1 | 2;
  readonly intent: UnvalidatedIntent;
}
// Inspection shape only. No field becomes trusted before the checks below.
interface Candidate {
  actor?: unknown;
  stream?: unknown;
  seq?: unknown;
  id?: unknown;
  epoch?: unknown;
  modelVersion?: unknown;
  intent?: { kind?: unknown } | null;
}
// Experimental wire version, separate from package SemVer and storage codec.
export const WIRE_VERSION = 71;
export function envelope<T>(input: T, actor: string): T & OperationEnvelope {
  const op = input as Candidate | null | undefined;
  if (
    !op ||
    op.actor !== actor ||
    typeof op.stream !== "string" ||
    !/^[a-zA-Z0-9_-]{1,80}$/.test(op.stream) ||
    typeof op.seq !== "number" ||
    !Number.isSafeInteger(op.seq) ||
    op.seq < 1 ||
    op.id !== `${actor}:${op.stream}:${op.seq}` ||
    !Number.isSafeInteger(op.epoch) ||
    (op.modelVersion !== undefined &&
      op.modelVersion !== 1 &&
      op.modelVersion !== 2) ||
    !op.intent ||
    typeof op.intent.kind !== "string"
  )
    throw Error("Invalid operation identity/envelope");
  // Retain the caller's object and additional fields; do not rewrite retry bytes.
  return input as T & OperationEnvelope;
}

// Hosts must call before sending any checkpoint or events to a connection.
export function requireWireVersion(
  wire: unknown,
): asserts wire is typeof WIRE_VERSION {
  if (wire !== WIRE_VERSION)
    throw Error("Wire version mismatch; reload required");
}
