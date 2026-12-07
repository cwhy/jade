// SPDX-License-Identifier: MPL-2.0
import type {
  BlockId,
  ListMarkerCommand,
  ListMarkerActive,
  ListNumberingCommand,
  RunStartCommand,
  PresentedMarker,
  ImageResizeCommand,
  RestoreImageSize,
  ImageSizeWitness,
} from "@cwhy/jade-core/types";
declare const id: BlockId, witness: ImageSizeWitness;
const marker: ListMarkerCommand = {
  kind: "listMarker",
  item: id,
  type: "bullet_list",
};
const restart: RunStartCommand = { kind: "listRunStart", block: id, start: 3 };
const resize: ImageResizeCommand = {
  kind: "imageResize",
  image: id,
  expected: witness,
  width: 180,
};
const restore: RestoreImageSize = {
  kind: "restoreImageSize",
  image: id,
  expected: witness,
  value: { width: null, owner: null },
};
void [marker, restart, resize, restore];
// @ts-expect-error Marker commands select one retained target, not both.
const ambiguous: ListMarkerCommand = { ...marker, block: id };
// @ts-expect-error Marker changes require a supported list kind.
const wrongKind: ListMarkerCommand = { ...marker, type: "code" };
// @ts-expect-error Marker Undo must name its owned contribution.
const ownerless: ListMarkerActive = {
  kind: "listMarkerActive",
  item: id,
  active: false,
};
const wrongScope: ListNumberingCommand = {
  kind: "listNumbering",
  // @ts-expect-error Paragraph restarts are not list-wrapper commands.
  block: id,
  start: 3,
};
// @ts-expect-error A bullet presentation cannot carry an ordered counter.
const numberedBullet: PresentedMarker = { id, type: "bullet_list", number: 3 };
// @ts-expect-error Public resizing cannot reset retained width to absence.
const reset: ImageResizeCommand = { ...resize, width: null };
// @ts-expect-error Restoring size needs the previous ownership as well as width.
const noOwner: RestoreImageSize = { ...restore, value: { width: 200 } };
