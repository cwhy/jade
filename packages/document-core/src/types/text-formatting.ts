// SPDX-License-Identifier: MPL-2.0
// Public formatting options and query results, not the complete command/session SDK.
import type { SimpleMarkType } from "../text/marks.js";
import type { StoredMark } from "./formatting.js";
import type { CharacterId } from "./text.js";
export type {
  MarkType as InlineFormatProperty,
  SimpleMarkType as ToggleFormatProperty,
} from "../text/marks.js";
export type InlineFormatOptions =
  | {
      readonly property: SimpleMarkType | "resetColors" | "clearFormat";
      readonly value?: undefined;
    }
  | {
      readonly property: "color";
      readonly value: {
        readonly type: "color";
        readonly attrs: { readonly color: string };
      } | null;
    }
  | {
      readonly property: "highlight";
      readonly value: {
        readonly type: "highlight";
        readonly attrs: { readonly color: string };
      } | null;
    }
  | {
      readonly property: "link";
      readonly value: {
        readonly type: "link";
        readonly attrs: { readonly href: string };
      } | null;
    };
export interface FormatSummary {
  readonly ids: readonly CharacterId[];
  readonly enabled: boolean;
  readonly mixed: boolean;
  readonly empty: boolean;
  // Keep historical marks intact; normalized clipboard marks are only for comparison.
  readonly value: StoredMark | null;
}

// Links require text ranges; whole-cell formatting cannot edit a link.
export type CellFormatOptions = Exclude<
  InlineFormatOptions,
  { readonly property: "link" }
>;
