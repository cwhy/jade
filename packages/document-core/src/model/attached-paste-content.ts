// SPDX-License-Identifier: MPL-2.0
import { isNonEmpty } from "../collections/non-empty.js";
import { createReplica } from "../text/pieces.js";
import { registerCreation } from "./creation-registration.js";
import { initializeFragmentMedia } from "./media.js";
import type { FragmentSpan } from "../fragment.js";
import type {
  CodeContent,
  ImageContent,
  NonEmpty,
  OrderedListContent,
  ParagraphContent,
} from "../types/content.js";
import type { CreationActive } from "../types/creation.js";
import type {
  ListNumberingActive,
  ListNumberingCommand,
} from "../types/list-presentation.js";
import type { StableGap } from "../types/selection.js";
import type { TextDeletionClaim } from "../types/text-commands.js";
import type { BlockId, Replica, ReplicaId } from "../types/text.js";
import type {
  CreationRegistrationTables,
  PendingAttachedBirth,
} from "./creation-registration.js";
import type { MediaMaps, MediaNode, MutableImage } from "./media-state.js";

// Rich insertion has admitted the clipboard and staged any source cut.
export interface AttachedPastePublication {
  readonly content: readonly [ParagraphContent, CodeContent | ImageContent];
  readonly source: Pick<OrderedListContent, "order">;
  readonly list: BlockId;
  readonly scope: { readonly id: BlockId; readonly clearOwner?: string | null };
  readonly insertionBefore: BlockId | null;
  readonly after: BlockId | null;
  readonly before: BlockId | null;
  readonly sourceSteps: readonly unknown[];
}

type AttachedPasteNode = MediaNode & {
  readonly creation?: string;
  readonly richLifecycle?: string;
  readonly language?: string;
};
interface AttachedPasteTables extends CreationRegistrationTables {
  nodes: Record<string, AttachedPasteNode>;
  replicas: Record<string, Replica>;
  pendingMedia: MediaMaps["pendingMedia"];
}
export interface AttachedPasteState {
  readonly nodes: Readonly<AttachedPasteTables["nodes"]>;
  readonly creations: Readonly<AttachedPasteTables["creations"]>;
}
interface InsertPastedRuns {
  readonly kind: "insert";
  readonly at: StableGap;
  readonly runs: NonEmpty<FragmentSpan>;
}
export interface AttachedPasteHost {
  write<Field extends keyof AttachedPasteTables>(
    field: Field,
  ): AttachedPasteTables[Field];
  gap(id: BlockId, offset: number): StableGap;
  remember(id: string, block: BlockId, offset: number): void;
  execute(intent: InsertPastedRuns, action: string): TextDeletionClaim;
  execute(intent: ListNumberingCommand, action: string): ListNumberingActive;
  fail(message: string): Error;
}

export function publishAttachedPaste(
  state: AttachedPasteState,
  paste: AttachedPastePublication,
  action: string,
  host: AttachedPasteHost,
): CreationActive<false> {
  const item = `${action}:attached:item` as BlockId;
  const paragraph = `${action}:attached:paragraph` as BlockId;
  const attachment = `${action}:attached:attachment` as BlockId;
  const texts: {
    readonly id: BlockId;
    readonly content: readonly FragmentSpan[];
  }[] = [];
  for (const [id, block] of [
    [paragraph, paste.content[0]],
    [attachment, paste.content[1]],
  ] as const) {
    if (state.nodes[id]) throw host.fail("Pasted identity reused");
    const base = { id, type: block.type, live: true, richLifecycle: action };
    if (block.type === "image") {
      const image: MutableImage & { readonly richLifecycle: string } = {
        ...base,
        type: block.type,
        ...(block.asset !== undefined ? { asset: block.asset } : {}),
        ...(block.alt !== undefined ? { alt: block.alt } : {}),
        ...(block.width !== undefined ? { width: block.width } : {}),
        ...(block.height !== undefined ? { height: block.height } : {}),
        ...(block.displayWidth !== undefined
          ? { displayWidth: block.displayWidth }
          : {}),
      };
      initializeFragmentMedia(image, block, action, host.write);
      host.write("nodes")[id] = image;
      continue;
    }
    const text = `${id}:text` as ReplicaId;
    const node = {
      ...base,
      type: block.type,
      ...(block.language !== undefined ? { language: block.language } : {}),
      text,
    };
    host.write("replicas")[text] = createReplica(text, id, [], action);
    host.remember(`${text}:empty`, id, 0);
    texts.push({ id, content: block.content });
    host.write("nodes")[id] = node;
  }
  host.write("nodes")[item] = {
    id: item,
    type: "list_item",
    live: true,
    richLifecycle: action,
    children: [paragraph, attachment],
  };

  const parent = state.nodes[paste.list];
  if (!parent?.children) throw host.fail("Paste destination changed");
  const children = [...parent.children];
  const index =
    paste.insertionBefore === null
      ? children.length
      : children.indexOf(paste.insertionBefore);
  if (index < 0) throw host.fail("Paste destination changed");
  children.splice(index, 0, item);
  const nodes = host.write("nodes");
  const currentParent = state.nodes[paste.list];
  if (
    currentParent?.type !== "ordered_list" &&
    currentParent?.type !== "bullet_list"
  )
    throw host.fail("Paste destination changed");
  nodes[paste.list] = { ...currentParent, children };

  const sourceInverse: PendingAttachedBirth["sourceInverse"] = {
    kind: "batch",
    intents: [...paste.sourceSteps],
  };
  registerCreation(
    state,
    {
      id: action,
      root: item,
      members: [paragraph, attachment, item],
      children: [paragraph, attachment],
      parent: paste.list,
      scope: paste.scope.id,
      clearOwner: paste.scope.clearOwner ?? null,
      sourceInverse,
      sourceApplied: true,
      contentApplied: true,
      contentInverse: null,
      holds: {},
      after: paste.after,
      before: paste.before,
    },
    host,
  );

  const contentSteps: TextDeletionClaim[] = [];
  for (const { id, content } of texts) {
    const runs = content.filter((run) => run.text.length);
    if (isNonEmpty(runs))
      contentSteps.unshift(
        host.execute(
          { kind: "insert", at: host.gap(id, 0), runs },
          `${id}:content`,
        ),
      );
  }
  const contentInverse = { kind: "batch" as const, intents: contentSteps };
  const numberingSteps =
    paste.after === null
      ? [
          host.execute(
            {
              kind: "listNumbering",
              list: paste.list,
              start: paste.source.order ?? 1,
            },
            `${action}:source-number`,
          ),
        ]
      : [];
  const creations = host.write("creations");
  const current = state.creations[action];
  if (!current) throw host.fail("Creation ownership changed");
  creations[action] = {
    ...current,
    contentInverse,
    sourceInverse: {
      kind: "batch",
      intents: [...numberingSteps, ...sourceInverse.intents],
    },
  };
  return { kind: "creationActive", creation: action, active: false };
}
