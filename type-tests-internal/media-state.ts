// SPDX-License-Identifier: MPL-2.0
import type {
  MediaHost,
  MediaImage,
  MediaState,
} from "../packages/document-core/src/model/media-state.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";
import {
  executeMedia,
  validateMedia,
} from "../packages/document-core/src/model/media.js";
import type { ImageInsert } from "../packages/document-core/src/types/media.js";
declare const host: MediaHost,
  state: MediaState,
  id: BlockId,
  insert: ImageInsert;
const checked = validateMedia(state, insert, host);
const parent = checked.parent;
void executeMedia(state, insert, "owner", host);
void parent;
const image: MediaImage = {
  id,
  type: "image",
  live: false,
  mediaSlot: "mock-pending-slot",
};
host.write("pendingMedia")[id] = { generation: null };
// @ts-expect-error An image is a leaf, not a container.
const containerImage: MediaImage = { ...image, children: [id] };
// @ts-expect-error The media write capability cannot mutate text replicas.
host.write("replicas");
// @ts-expect-error Retained image records cannot replace upload lifecycle entries.
host.write("pendingMedia")[id] = image;
// @ts-expect-error Read-side image ownership is immutable.
image.imageOwner = "other";
// @ts-expect-error Insertion admission returns a location, not an existing image.
const existingImage = checked.node;
