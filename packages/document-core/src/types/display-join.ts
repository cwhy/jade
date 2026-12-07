// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "./text.js";
import type { SourceWindow } from "./retained.js";
// A display join spans two retained source windows without merging their
// ownership. Each edge depends only on its exterior cut.
export interface DisplayJoin {
  readonly kind: "displayJoin";
  readonly parent: BlockId;
  readonly left: {
    readonly scope: BlockId | null;
    readonly extent: SourceWindow & { readonly left: null };
  };
  readonly right: {
    readonly scope: BlockId | null;
    readonly extent: SourceWindow & { readonly right: null };
  };
}
