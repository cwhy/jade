// SPDX-License-Identifier: MPL-2.0
import { isImmutable } from "./immutable.js";
import type { BlockId, ReplicaId, Replica } from "../types/text.js";
import type {
  FieldState,
  FieldEntry,
  FieldCreatePayload,
  CreateTextField,
  TextFieldSetup,
  FieldTextReader,
  FieldCreateHost,
} from "./text-fields-state.js";
const checkedContent = new WeakMap<Replica, WeakMap<object, number>>();
const MAX_FIELDS = 16,
  MAX_LENGTH = 100000;
const lineBreak = /[\r\n\u2028\u2029]/;
const validName = (name: unknown): name is string =>
  typeof name === "string" &&
  /^[_a-zA-Z][_a-zA-Z0-9-]{0,63}$/.test(name) &&
  !Object.hasOwn(Object.prototype, name);
const validLimit = (limit: unknown): limit is number =>
  typeof limit === "number" &&
  Number.isSafeInteger(limit) &&
  limit >= 1 &&
  limit <= MAX_LENGTH;
// Named single-line text shares body identities and owned Undo, but remains
// outside the body tree and does not grant authorization.
export function fieldEntries(
  state: Pick<FieldState, "root" | "nodes">,
): readonly FieldEntry[] {
  const fields = state.nodes[state.root]?.fields;
  if (fields === undefined) return [];
  if (!fields || typeof fields !== "object" || Array.isArray(fields))
    throw Error("Invalid document text fields");
  const raw: readonly (readonly [string, unknown])[] = Object.entries(fields);
  if (raw.length > MAX_FIELDS) throw Error("Invalid document text fields");
  const entries = raw.map(([name, id]): FieldEntry => {
    if (!validName(name) || typeof id !== "string" || !id)
      throw Error("Invalid document text fields");
    return [name, id as BlockId];
  });
  if (new Set(entries.map(([, id]) => id)).size !== entries.length)
    throw Error("Invalid document text fields");
  return entries;
}
export function validateTextFields<S extends FieldState>(
  state: S,
  readText: FieldTextReader<S>,
): void {
  for (const [, id] of fieldEntries(state)) {
    const node = state.nodes[id];
    if (
      !node?.live ||
      node.type !== "text_field" ||
      !node.text ||
      node.children !== undefined
    )
      throw Error("Invalid document text field");
    const limit = node.maxLength === undefined ? MAX_LENGTH : node.maxLength;
    if (!validLimit(limit)) throw Error("Invalid document text field limit");
    const replica = state.replicas[node.text],
      formats = state.formats;
    const stable =
      replica !== undefined &&
      isImmutable(replica) &&
      formats !== null &&
      typeof formats === "object" &&
      isImmutable(formats);
    if (stable && checkedContent.get(replica)?.get(formats) === limit) continue;
    const atoms = readText(state, id);
    if (atoms.reduce((n, a) => n + a.char.length, 0) > limit)
      throw Error("Document text field exceeds its length limit");
    if (atoms.some((a) => lineBreak.test(a.char) || a.marks?.length))
      throw Error("Document text fields contain single-line plain text");
    if (stable) {
      let seen = checkedContent.get(replica);
      if (!seen) {
        seen = new WeakMap();
        checkedContent.set(replica, seen);
      }
      seen.set(formats, limit);
    }
  }
}
export function validateFieldTransition(
  before: Pick<FieldState, "root" | "nodes">,
  after: Pick<FieldState, "root" | "nodes">,
  intent: { readonly kind: string },
): void {
  const prior = fieldEntries(before),
    next = new Map(fieldEntries(after));
  for (const [name, id] of prior) {
    const old = before.nodes[id],
      node = after.nodes[id];
    if (
      next.get(name) !== id ||
      !old ||
      node?.text !== old.text ||
      node?.maxLength !== old.maxLength
    )
      throw Error("Document text field structure is fixed");
  }
  if (intent.kind !== "textFieldCreate" && next.size !== prior.length)
    throw Error("Document text field structure is fixed");
}
// Dispatch owns the command kind. This validator certifies only the field payload.
export function validateFieldCreate(
  state: Pick<FieldState, "root" | "nodes">,
  input: unknown,
): asserts input is FieldCreatePayload {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw Error("Invalid document text field creation");
  const intent = input as Record<string, unknown>;
  if (
    Object.keys(intent).some(
      (k) => !["kind", "name", "text", "maxLength"].includes(k),
    ) ||
    !validName(intent.name) ||
    typeof intent.text !== "string" ||
    intent.text.length > MAX_LENGTH ||
    lineBreak.test(intent.text)
  )
    throw Error("Invalid document text field creation");
  if (
    intent.maxLength !== undefined &&
    (!validLimit(intent.maxLength) || intent.text.length > intent.maxLength)
  )
    throw Error("Invalid document text field limit");
  const entries = fieldEntries(state);
  if (
    entries.length >= MAX_FIELDS ||
    entries.some(([name]) => name === intent.name)
  )
    throw Error("Document text field already exists or limit reached");
}
export function executeFieldCreate(
  state: FieldState,
  intent: CreateTextField,
  action: string,
  host: FieldCreateHost,
): TextFieldSetup {
  validateFieldCreate(state, intent);
  const id = (action + ":field") as BlockId,
    replica = (action + ":text") as ReplicaId;
  if (Object.hasOwn(state.nodes, id) || Object.hasOwn(state.replicas, replica))
    throw host.fail("Document text field identity reused");
  const root = state.nodes[state.root];
  if (!root) throw host.fail("Invalid document text fields");
  const fields = Object.fromEntries(fieldEntries(state));
  host.write("nodes")[id] = {
    id,
    type: "text_field",
    live: true,
    text: replica,
    ...(intent.maxLength !== undefined ? { maxLength: intent.maxLength } : {}),
  };
  host.write("nodes")[state.root] = {
    ...root,
    fields: { ...fields, [intent.name]: id },
  };
  host.write("replicas")[replica] = host.replica(replica, id);
  host.boundary(replica + ":empty", id);
  if (intent.text)
    host.execute(
      { kind: "insert", at: host.gap(id), text: intent.text, marks: [] },
      action + ":value",
    );
  return { kind: "textFieldSetup" };
}
