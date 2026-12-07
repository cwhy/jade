// SPDX-License-Identifier: MPL-2.0
import type { BlockId } from "./text.js";
export type ListKind = "ordered_list" | "bullet_list";
export interface Contribution {
  readonly id: string;
  readonly active: boolean;
}
export interface NumberingLayer extends Contribution {
  readonly value: number;
}
export interface MarkerLayer extends Contribution {
  readonly type: ListKind;
}
export interface NumberingLedger {
  readonly base: number;
  readonly present: boolean;
  readonly layers: readonly NumberingLayer[];
}
export interface ListNumberingCommand {
  readonly kind: "listNumbering";
  readonly list: BlockId;
  readonly start: number;
}
export interface ListNumberingActive {
  readonly kind: "listNumberingActive";
  readonly list: BlockId;
  readonly target: string;
  readonly active: boolean;
}
export interface RunStartCommand {
  readonly kind: "listRunStart";
  readonly block: BlockId;
  readonly start: number;
}
export interface RunStartActive {
  readonly kind: "listRunStartActive";
  readonly block: BlockId;
  readonly target: string;
  readonly active: boolean;
}
export type MarkerTarget =
  | { readonly item: BlockId; readonly block?: never }
  | { readonly block: BlockId; readonly item?: never };
export type ListMarkerCommand = MarkerTarget & {
  readonly kind: "listMarker";
  readonly type: ListKind;
};
export type ListMarkerActive = MarkerTarget & {
  readonly kind: "listMarkerActive";
  readonly target: string;
  readonly active: boolean;
};
export type ListMarkerIntent = ListMarkerCommand | ListMarkerActive;
export type ListNumberingIntent = ListNumberingCommand | ListNumberingActive;
export type RunStartIntent = RunStartCommand | RunStartActive;
export type PresentedMarker = { readonly id: BlockId } & (
  | { readonly type: "ordered_list"; readonly number: number }
  | { readonly type: "bullet_list"; readonly number?: never }
);
