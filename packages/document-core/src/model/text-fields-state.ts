// SPDX-License-Identifier: MPL-2.0
import type { BlockId, ReplicaId, Replica } from "../types/text.js";
import type { DocumentTopologyNode } from "../types/document.js";
import type { StableGap } from "../types/selection.js";
// Stored field metadata is untrusted until fieldEntries/content admission runs.
// Other node metadata survives whole-record copies; this is a read capability.
export type FieldNode = DocumentTopologyNode & {
  readonly fields?: unknown;
  readonly maxLength?: unknown;
};
export interface FieldMaps {
  nodes: Record<string, FieldNode>;
  replicas: Record<string, Replica>;
}
export interface FieldState {
  readonly root: BlockId;
  readonly nodes: Readonly<FieldMaps["nodes"]>;
  readonly replicas: Readonly<FieldMaps["replicas"]>;
  readonly formats?: unknown;
}
export interface FieldCreatePayload {
  readonly name: string;
  readonly text: string;
  readonly maxLength?: number | undefined;
}
export interface CreateTextField extends FieldCreatePayload {
  readonly kind: "textFieldCreate";
}
export interface TextFieldSetup {
  readonly kind: "textFieldSetup";
}
export type FieldEntry = readonly [name: string, id: BlockId];
export interface FieldAtom {
  readonly char: string;
  readonly marks?: readonly unknown[];
}
export type FieldTextReader<S extends FieldState> = (
  state: S,
  block: BlockId,
) => readonly FieldAtom[];
export interface FieldCreateHost {
  write<K extends keyof FieldMaps>(key: K): FieldMaps[K];
  replica(id: ReplicaId, owner: BlockId): Replica;
  boundary(key: string, owner: BlockId): void;
  gap(owner: BlockId): StableGap;
  execute(
    intent: {
      readonly kind: "insert";
      readonly at: StableGap;
      readonly text: string;
      readonly marks: readonly [];
    },
    action: string,
  ): void;
  fail(message: string): Error;
}
