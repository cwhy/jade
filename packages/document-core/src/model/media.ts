// SPDX-License-Identifier: MPL-2.0
// Content lifecycle only. The host authorizes uploads and proves asset durability.
import { treeParent } from "./tree.js";
import type { BlockId } from "../types/text.js";
import type { TextPoint } from "../types/selection.js";
import type { RichContent } from "../types/content.js";
import type {
  ImageInsert,
  ImageComplete,
  ImageDelete,
  MediaCommand,
  MediaIntent,
  MediaInverse,
  ImagePresence,
} from "../types/media.js";
import type {
  MediaState,
  MediaHost,
  MediaAdmission,
  MediaImage,
  MediaParent,
  MutableImage,
} from "./media-state.js";
const exact = (
  value: unknown,
  keys: readonly string[],
): value is Record<string, unknown> =>
  !!value &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.keys(value).every((k) => keys.includes(k));
function validateDimensions(
  value: { readonly width: number; readonly height: number },
  fail: MediaAdmission["fail"],
) {
  for (const k of ["width", "height"] as const)
    if (!Number.isInteger(value[k]) || value[k] < 1 || value[k] > 10000)
      throw fail("Invalid image dimensions");
}
export function validateMedia(
  state: MediaState,
  intent: ImageInsert,
  host: MediaAdmission,
): { point: TextPoint; parent: MediaParent };
export function validateMedia(
  state: MediaState,
  intent: ImageComplete | ImageDelete,
  host: MediaAdmission,
): { node: MediaImage };
export function validateMedia(
  state: MediaState,
  intent: MediaCommand,
  host: MediaAdmission,
): { point: TextPoint; parent: MediaParent } | { node: MediaImage };
export function validateMedia(
  state: MediaState,
  intent: MediaCommand,
  { resolve, fail }: MediaAdmission,
): { point: TextPoint; parent: MediaParent } | { node: MediaImage } {
  if (intent.kind === "imageInsert") {
    if (
      !exact(intent, ["kind", "at", "slot", "width", "height"]) ||
      typeof intent.slot !== "string" ||
      !/^[-\w]{16,80}$/.test(intent.slot)
    )
      throw fail("Invalid image slot");
    validateDimensions(intent, fail);
    const p = resolve(intent.at),
      n = state.nodes[p.block],
      parent = treeParent(state, p.block);
    if (
      n?.type !== "paragraph" ||
      (parent?.type !== "doc" &&
        parent?.type !== "cell" &&
        parent?.type !== "list_item") ||
      !n.text ||
      p.offset !== state.replicas[n.text]?.length
    )
      throw fail(
        "Place the caret at the end of a paragraph to insert an image",
      );
    if (Object.values(state.nodes).some((n) => n.mediaSlot === intent.slot))
      throw fail("Image slot identity reused");
    return { point: p, parent };
  }
  if (intent.kind === "imageComplete") {
    if (
      !exact(intent, [
        "kind",
        "image",
        "generation",
        "asset",
        "mime",
        "bytes",
        "width",
        "height",
      ])
    )
      throw fail("Invalid image completion");
    if (
      typeof intent.asset !== "string" ||
      !/^[a-f0-9]{64}$/.test(intent.asset) ||
      !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(
        intent.mime,
      ) ||
      !Number.isInteger(intent.bytes) ||
      intent.bytes < 1 ||
      intent.bytes > 20 * 1024 * 1024
    )
      throw fail("Invalid durable image descriptor");
    validateDimensions(intent, fail);
    const n = state.nodes[intent.image];
    if (
      !n?.live ||
      n.type !== "image" ||
      typeof intent.generation !== "string" ||
      state.pendingMedia?.[intent.image]?.generation !== intent.generation
    )
      throw fail("Image upload slot is no longer current");
    return { node: n };
  }
  if (intent.kind === "imageDelete") {
    if (!exact(intent, ["kind", "image"])) throw fail("Invalid image deletion");
    const n = state.nodes[intent.image];
    if (!n?.live || n.type !== "image") throw fail("Image is unavailable");
    return { node: n };
  }
  throw fail("Unknown media command");
}
export function executeMedia(
  state: MediaState,
  intent: MediaIntent,
  action: string,
  host: MediaHost,
): MediaInverse {
  const { write, fail } = host;
  if (intent.kind === "imageInsert") {
    const { point, parent } = validateMedia(state, intent, host),
      id = (action + ":image") as BlockId;
    if (state.nodes[id]) throw fail("Image identity reused");
    return createMediaImage(state, intent, action, parent, point.block, host);
  }

  if (intent.kind === "imageComplete") {
    const { node } = validateMedia(state, intent, host),
      n = {
        ...node,
        asset: intent.asset,
        assetDescriptor: {
          mime: intent.mime,
          bytes: intent.bytes,
          width: intent.width,
          height: intent.height,
        },
        width: intent.width,
        height: intent.height,
      };
    write("nodes")[n.id] = n;
    delete write("pendingMedia")[n.id];
    // A host-generated effect advances history but is never placed in user Undo.
    return { kind: "mediaNoop" };
  }
  if (intent.kind === "mediaNoop") return { kind: "mediaNoop" };
  if (intent.kind === "imageDelete") {
    const { node } = validateMedia(state, intent, host),
      parent = treeParent(state, node.id),
      position = parent?.children.indexOf(node.id);
    if (!parent || position === undefined)
      throw fail("Image parent is unavailable");
    return executeMedia(
      state,
      {
        kind: "imagePresence",
        image: node.id,
        parent: parent.id,
        ...(host.presenceBoundary?.(node.id, parent.id) ?? {
          after: parent.children[position - 1] || null,
        }),
        active: false,
        expected: node.imageOwner ?? null,
        sizeOwner: node.imageSizeOwner ?? null,
      },
      action,
      host,
    );
  }
  const node = state.nodes[intent.image],
    parent = state.nodes[intent.parent];
  if (
    !node ||
    node.type !== "image" ||
    (node.imageOwner ?? null) !== (intent.expected ?? null) ||
    (node.imageSizeOwner ?? null) !== (intent.sizeOwner ?? null) ||
    node.live === intent.active ||
    !parent?.live ||
    !parent.children
  )
    throw fail("Image changed; cannot undo this action");
  if (!intent.active && treeParent(state, node.id)?.id !== parent.id)
    throw fail("Image moved; cannot undo this action");
  if (
    intent.active &&
    (intent.before
      ? !parent.children.includes(intent.before)
      : intent.after && !parent.children.includes(intent.after))
  )
    throw fail("Image insertion boundary was removed");
  // Undo restores the previous contribution owner, while the lifecycle witness
  // always advances. Otherwise Undo(delete) blocks Undo(insert), or restoring
  // the old witness wrongly reauthorizes a drag prepared before deletion.
  const owner = Object.hasOwn(intent, "owner") ? intent.owner! : action;
  const n = {
    ...node,
    live: intent.active,
    ...(owner === null ? {} : { imageOwner: owner }),
    imageGeneration: action,
  };
  if (owner === null) delete n.imageOwner;
  if (!intent.active) n.retiredBy = action;
  else delete n.retiredBy;
  write("nodes")[n.id] = n;
  const children = parent.children.filter((id) => id !== n.id);
  if (intent.active)
    children.splice(
      intent.before
        ? children.indexOf(intent.before)
        : intent.after
          ? children.indexOf(intent.after) + 1
          : 0,
      0,
      n.id,
    );
  write("nodes")[parent.id] = { ...parent, children };
  return {
    ...intent,
    active: !intent.active,
    expected: owner,
    owner: node.imageOwner ?? null,
  };
}

// One invariant covers direct deletion, table/list deletion, cell clearing and
// their Undo: a newly live unresolved image must acquire a fresh generation.
// Only the sparse unresolved-image index is visited; prose typing never scans
// the document's full node collection for media.
export function fenceMedia(
  before: Pick<MediaState, "nodes">,
  after: Pick<MediaState, "nodes" | "pendingMedia">,
  action: string,
  write: MediaHost["write"],
) {
  for (const id of Object.keys(after.pendingMedia || {})) {
    const old = before.nodes[id],
      next = after.nodes[id];
    if (!old || !next || old.live === next.live || next.asset) continue;
    write("pendingMedia")[id] = { generation: next.live ? action : null };
  }
}

// This ledger is upload lifecycle state, not structural content. Keeping it out
// of image nodes lets generic structural Undo restore exact content snapshots.
export function validateMediaState(
  state: {
    readonly nodes: Readonly<Record<string, unknown>>;
    readonly pendingMedia?: unknown;
  },
  fail: (message: string) => never,
) {
  const pending = state.pendingMedia;
  if (
    pending !== undefined &&
    (!pending || typeof pending !== "object" || Array.isArray(pending))
  )
    fail("Invalid pending media ledger");
  for (const [id, entry] of Object.entries(
    (pending || {}) as Record<string, unknown>,
  )) {
    const raw = state.nodes[id];
    const node =
      raw && typeof raw === "object"
        ? (raw as Record<string, unknown>)
        : undefined;
    if (
      !node ||
      node.type !== "image" ||
      !node.mediaSlot ||
      node.asset ||
      !exact(entry, ["generation"]) ||
      !Object.hasOwn(entry, "generation") ||
      (node.live
        ? typeof entry.generation !== "string" || !entry.generation
        : entry.generation !== null)
    )
      fail("Invalid pending media lifecycle");
  }
  const slots = new Set();
  for (const raw of Object.values(state.nodes)) {
    if (!raw || typeof raw !== "object") fail("Invalid media node");
    const node = raw as Record<string, unknown>;
    if (
      node.imageGeneration !== undefined &&
      (node.type !== "image" ||
        typeof node.imageGeneration !== "string" ||
        !node.imageGeneration)
    )
      fail("Invalid image presence generation");
    if (!node.mediaSlot) continue; // Existing host-managed asset references remain readable.
    if (
      node.type !== "image" ||
      typeof node.mediaSlot !== "string" ||
      !/^[-\w]{16,80}$/.test(node.mediaSlot) ||
      slots.has(node.mediaSlot)
    )
      fail("Invalid image slot identity");
    slots.add(node.mediaSlot);
    if (!node.asset && !Object.hasOwn(pending || {}, node.id as string))
      fail("Missing pending media lifecycle");
    if (
      node.asset &&
      (typeof node.asset !== "string" || !/^[a-f0-9]{64}$/.test(node.asset))
    )
      fail("Invalid completed image asset");
  }
}

// Internal primitive: caller has validated its semantic placement and descriptor.
export function createMediaImage(
  state: Pick<MediaState, "nodes">,
  intent: Pick<ImageInsert, "slot" | "width" | "height">,
  action: string,
  parent: MediaParent,
  after: BlockId | null,
  host: Pick<MediaHost, "write" | "fail">,
  before?: BlockId | null,
): ImagePresence {
  const { write, fail } = host,
    id = (action + ":image") as BlockId;
  if (state.nodes[id]) throw fail("Image identity reused");
  const n: MediaImage = {
    id,
    type: "image",
    live: true,
    mediaSlot: intent.slot,
    createdBy: action,
    imageOwner: action,
    width: intent.width,
    height: intent.height,
    alt: "",
  };
  write("nodes")[id] = n;
  write("pendingMedia")[id] = { generation: action };
  const children = [...parent.children];
  const index =
    before !== undefined
      ? before === null
        ? children.length
        : children.indexOf(before)
      : (after === null ? -1 : children.indexOf(after)) + 1;
  if (index < 0) throw fail("Image boundary unavailable");
  children.splice(index, 0, id);
  write("nodes")[parent.id] = { ...parent, children };
  return {
    kind: "imagePresence",
    image: id,
    parent: parent.id,
    after,
    ...(before ? { before } : {}),
    active: false,
    expected: action,
  };
}

// Fragment callers have validated slot uniqueness and dimensions before mutation.
// Node identity remains the rich-paste identity; no second insertion is emitted.
export function initializeFragmentMedia(
  node: MutableImage,
  block: RichContent,
  action: string,
  write: MediaHost["write"],
) {
  if (block.type !== "image" || !block.slot) return;
  node.mediaSlot = block.slot;
  node.createdBy = action;
  node.imageOwner = action;
  write("pendingMedia")[node.id] = { generation: action };
}

// Durable completion resolves the original slot, not a new user contribution.
// Lifecycle freshness is also not content: logical imageOwner still protects
// a peer's active presence change after an own delete/Undo cycle.
export function mediaContentShape<
  N extends {
    readonly type: string;
    readonly mediaSlot?: string;
    readonly imageGeneration?: string;
    readonly asset?: string;
    readonly assetDescriptor?: unknown;
    readonly width?: number;
    readonly height?: number;
  },
>(node: N) {
  if (node?.type !== "image") return node;
  const { imageGeneration, ...shape } = node;
  if (!node.mediaSlot) return shape;
  const { asset, assetDescriptor, width, height, ...content } = shape;
  return content;
}
