// SPDX-License-Identifier: MPL-2.0
// Creator activity is independent of content visibility and other operations' holds.
export interface CreationActive<A extends boolean = boolean> {
  readonly kind: "creationActive";
  readonly creation: string;
  readonly active: A;
}
