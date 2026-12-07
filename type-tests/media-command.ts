// SPDX-License-Identifier: MPL-2.0
import type {
  BlockId,
  StableGap,
  ImageInsert,
  ImageComplete,
  ImagePresence,
  MediaIntent,
  PendingImage,
} from "@cwhy/jade-core/types";
declare const image: BlockId, parent: BlockId, at: StableGap;
const insertion: ImageInsert = {
  kind: "imageInsert",
  at,
  slot: "mock-pending-slot",
  width: 80,
  height: 40,
};
const completion: ImageComplete = {
  kind: "imageComplete",
  image,
  generation: "owner",
  asset: "hash",
  mime: "image/png",
  bytes: 100,
  width: 80,
  height: 40,
};
const restoration: ImagePresence = {
  kind: "imagePresence",
  image,
  parent,
  after: null,
  active: true,
  expected: null,
};
const retired: PendingImage = { generation: null };
const live: PendingImage = { generation: "new-upload" };
void [insertion, completion, restoration, retired, live];
// @ts-expect-error Completion needs a durable descriptor and upload generation.
const missingDescriptor: ImageComplete = { kind: "imageComplete", image };
// @ts-expect-error Upload completion cannot carry a retired slot generation.
const staleCompletion: ImageComplete = { ...completion, generation: null };
const executable: ImageComplete = {
  ...completion,
  // @ts-expect-error Media completion accepts only supported image MIME variants.
  mime: "application/javascript",
};
// @ts-expect-error Presence restoration requires a concrete insertion boundary.
const noBoundary: ImagePresence = {
  kind: "imagePresence",
  image,
  parent,
  active: true,
};
// @ts-expect-error No-op effects do not accept presence fields.
const mixed: MediaIntent = { kind: "mediaNoop", image };
