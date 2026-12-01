# Logical items and interrupted display

December 1, 2026. Experimental branch `proof/projected-container-boundaries` (includes the stationary-position proof).
Version `0.1.0-experiment.container-edge.4`, codec59 / wire65. Not deployed.

## Product contract

Conversion Undo restores item 2 around an independently inserted Body paragraph.
For `Example → image → Details`, Notes inserted before the image stays there.
The original item continues after Notes without a second marker. Item 3 remains 3.
Neither the insertion nor its descendants hold the old conversion active.
Moving the logical item moves its own text/image/continued content together;
independent Notes stays at its old position. Undo restores the interrupted layout
and preserves peer edits to Notes. The same rule applies after Make a copy.

## Shared constructs

- The stored list item remains one owning tree with a first paragraph. Text,
  media and anchor identities are independent of temporary display wrappers.
- `continuationItem` and `logicalContainerId` resolve command grammar against
  that owner. A nonempty trailing paragraph uses prose Enter. Code exit inside
  a display fragment targets the same owning item, not a fabricated container.
- Historical adjacent births retain their source fence and original outer
  container through the existing creation ledger. `containerPlacements` derives
  their visible positions and closes over paragraph descendants/adjacent births.
- Fresh copies instead carry baseline `listInterruptions` on the doc/cell:
  `{scope, anchor, side, roots, slot}`. These are structural placement records, not
  copied operations, receipts, text generations or Undo history. The same
  placement/projection reader handles historical and baseline structure.
- `fragmentItem` projects only the container shells. Continued item fragments
  suppress the repeated marker; nested depth and leaf identities stay intact.
- Portable body v2 retains visible order and adds `continuationOf` references
  to the first visible container fragment. Import validates earlier owner/type/
  parent relationships, reunites one canonical owning tree, remaps every identity,
  and creates baseline interruption records. v1 remains accepted and is still
  emitted when no interrupted item requires v2. Effective marker baselines and
  necessary restart values preserve mixed styles and skipped converted items.
- The semantic round-trip check includes ownership equivalence as well as text,
  media and style. Invalid/self/unknown/cross-container references are rejected.

## Enter and independent Undo

An empty trailing continuation exits one level. Created paragraphs keep their
existing owned exit. Seeded/copied paragraphs use semantic `continuationExit`:
resolve current structure at acceptance, hold the participating text cut, apply
reversible placement, and preserve the following numbered run. No birth history
is invented. Undo restores placement before releasing its cut hold. If another
author already undid the original Enter, the exit hold preserves the paragraph;
peer text remains when that hold is eventually released.

## Stationary placement across item moves

A captured `slot` records the original item's identity/placement token and its
immediate previous/next item identities/placement tokens. It does not copy the
list or text history. While the original item's placement is unchanged, the
retained source fence determines the exact interior position, including splits.
An explicit move changes that token: independent roots then resolve before the
unchanged original right neighbor, or after the unchanged left neighbor. If both
neighbors moved, the recorded list edge is the deterministic fallback. Undo of
the move restores the token and interior source placement. Neighbor-removal and moves while conversion remains active need separate
qualification; this proof does not claim them.

When multiple interruptions resolve to that same gap, source order and the
original insertion bias determine their order. The new display side must not
reverse them. The same reader handles historical creations and fresh baseline
interruptions, so copying does not turn Notes into a child of the moved item.

An offline insertion authenticates its retained conversion/source witness, not
the current code-language target. A move into another list must not reject an
independent insertion at the old position. Code-language admission remains
unchanged. Both arrival orders, both insertion sides, same-/cross-list moves,
Undo/Redo, exact content, anchors, duplicate receipts and reload are tested.

The storage-load boundary accepts codec57 and establishes a slot only where the
source still belongs to its recorded list. It does not mutate the input, receipts
or accepted operation bytes, and does not invent an earlier position for old
experimental records whose source already moved. Such records remain readable;
retroactive recovery of an unrecorded pre-move position is not claimed.

## Moving the entire source list

The inner slot also retains an outer `home`: the original doc/cell identity,
the list placement token, and its immediate surrounding sibling identities/tokens.
Capture excludes independent interruption roots (including paragraph descendants),
so it never makes those paragraphs each other's outer placement anchors.

When the list moves, `resolveContainerHome` resolves the old outer gap. A shared
projection inserts independent roots there before list/style projection. It has a
no-op fast path and uses indexed before/after buckets, avoiding a scan of every
interruption for every root child. The item-level source fence remains available;
Undo restores the list placement token and original interrupted layout.

An offline independent birth whose list has left the original cell still gets a
canonical root in that cell. Its historical home determines the visible position;
the moved source is not required to remain a direct child there. This uses the
same creation ledger, text identity, source hold and independently owned Undo.
Copied baseline interruptions reconstruct the same outer home without history.

Codec58 records remain readable. Loading can establish a current outer home
where the recorded list remains in the original parent, preserving the existing
inner slot and original operation/receipt bytes. It does not reconstruct an
unrecorded historical outer position. The new wire is65 and storage codec59.

## Qualification

Previous checkpoint: `297e0aa`, exact artifact `verify-i8wepq`, **4,674 contracts + 40 internal pass**.
Current exact artifact `verify-DK8QqM`: **4,730 contracts + 40 internal pass**.
The focused boundary suite has **155 passing tests**. The original four failing
Enter/copy assertions pass unchanged. Added checks cover nested/multiple
interruptions, three copy generations with empty history, mixed markers,
numbering gaps, dependent code insertion/exit, both insert/Enter arrival orders,
all six three-author Undo/Redo orders, duplicate receipt/replay, reload, anchors,
and clear/delete/restore. Previous failed runs and passing checkpoints are retained.

Six rendered checks cover doc/cell × original/copied Enter and empty exit,
stationary Notes during whole-item and whole-list moves, retained image,
independent Notes edits through move Undo,
caret continuity, typing, numbering, Undo and reload. App Markdown/PDF adapter
qualification is tracked in its separate proof branch. Markdown emits continued
content without a false list marker, preserving reading order; plain Markdown
cannot encode shared item ownership. Native copy and PDF preserve the relationship
and visual continuation respectively.

## Limits and integration boundary

This is a bounded shared-model repair, not complete editor qualification.
Moves of the interrupted whole item within/to another list are covered above.
Whole-list moves after conversion Undo are covered in doc/cell and cell-to-doc
placement, including both late insertion orders. Arbitrary source removal, moves
while conversion remains active, selection-wide structural commands spanning
interrupted fragments, native IME/Windows and five-editor long-session performance
still need dedicated qualification. Do not promote a passing focused subset as
complete rich-list editing. Main/public demo and hosted app remain alpha.24 until
an explicitly recorded integration and release checkpoint.

## Shared deletion follow-up

Whole-block Cut/Delete work continues separately on `proof/shared-block-delete`.
See [the deletion contract and open Undo decision](BLOCK_DELETION.md). The
container-edge.4 checkpoint above remains the prior qualified app dependency.
