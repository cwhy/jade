# Logical items and interrupted display

December 1, 2026. Experimental branch `proof/projected-container-boundaries`.
Version `0.1.0-experiment.container-edge.2`, codec57 / wire63. Not deployed.

## Product contract

Conversion Undo restores item 2 around an independently inserted Body paragraph.
For `Example → image → Details`, Notes inserted before the image stays there.
The original item continues after Notes without a second marker. Item 3 remains 3.
Neither the insertion nor its descendants hold the old conversion active.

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
  `{scope, anchor, side, roots}`. These are structural placement records, not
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

## Qualification

Exact packed artifact `verify-i8wepq`: **4,674 contracts + 40 internal pass**.
The focused boundary suite has **99 passing tests**. The original four failing
Enter/copy assertions pass unchanged. Added checks cover nested/multiple
interruptions, three copy generations with empty history, mixed markers,
numbering gaps, dependent code insertion/exit, both insert/Enter arrival orders,
all six three-author Undo/Redo orders, duplicate receipt/replay, reload, anchors,
and clear/delete/restore. Previous failed runs and passing checkpoints are retained.

Six rendered checks cover doc/cell × original/copied Enter and empty exit,
caret continuity, typing, numbering, Undo and reload. App Markdown/PDF adapter
qualification is tracked in its separate proof branch. Markdown emits continued
content without a false list marker, preserving reading order; plain Markdown
cannot encode shared item ownership. Native copy and PDF preserve the relationship
and visual continuation respectively.

## Limits and integration boundary

This is a bounded shared-model repair, not complete editor qualification.
Arbitrary source reparenting/removal, selection-wide structural commands spanning
interrupted fragments, native IME/Windows and five-editor long-session performance
still need dedicated qualification. Do not promote a passing focused subset as
complete rich-list editing. Main/public demo and hosted app remain alpha.24 until
an explicitly recorded integration and release checkpoint.
