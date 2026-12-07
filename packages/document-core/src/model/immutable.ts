// SPDX-License-Identifier: MPL-2.0
// A certificate for recursively frozen JSON-shaped document values. Object.freeze
// does not make Map/Set contents immutable; those are not document storage values.
type Primitive = string | number | boolean | bigint | symbol | null | undefined;
export type DeepReadonly<T> = T extends Primitive
  ? T
  : T extends (...args: never[]) => unknown
    ? T
    : T extends object
      ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
      : T;
const sealed = new WeakSet<object>();
export function immutable<T>(value: T): DeepReadonly<T> {
  if (value && typeof value === "object" && !sealed.has(value)) {
    for (const item of Object.values(value)) immutable(item);
    Object.freeze(value);
    sealed.add(value);
  }
  return value as DeepReadonly<T>;
}
export function isImmutable(value: unknown): boolean {
  return !!value && typeof value === "object" && sealed.has(value);
}
