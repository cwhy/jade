> Current image-selection extension: [Images in converted rich items](IMAGE_SECTION_MOVEMENT.md).
> Earlier checkpoint counts and exclusions below are historical.

# Insertion after independent section movement

December 2, 2026. `insertion-slot.1`, codec65 / wire71. Prototype repair of the
previous doc/cell gate, not a hosted rollout.

## Behavior

Given image → code Example → code Details after a section move, inserting a
paragraph after Example produces image → Example → Notes → Details. Notes is
independent. Undo of the move restores Example → image → Notes → Details;
Undo of conversion can restore list continuation around Notes without acquiring
that paragraph. Code exit uses the same adjacent-paragraph command.

An offline insertion authored before the move retains its original gap. An
insertion authored after the move captures the position that author saw, even
if the move is undone or another move is accepted before the insertion arrives.
A stale move whose adjacent target has changed still requires a fresh preview;
this repair does not weaken structural review into a wider implicit move.

## Representation

`display-slot.js` extends the existing container-edge witness with two displayed
neighbors, their stable source fences and placement tokens, the preferred side,
and the last section-movement record known at authoring. This is constant-sized
metadata per insertion; it does not copy a document or a list's children.

The retained item tree continues to own source grammar. Base list projection
places independent content inside restored item continuations. Section movement
projection then interleaves observed-gap placements at their captured movement
frontier. Later moves apply afterward. Reapplying all births after all movements
would incorrectly override a later explicit move across Notes; acceptance time
alone would also misplace an older offline insertion.

If the preferred neighbor has moved or was removed, the unchanged opposite
neighbor supplies the stationary gap. If neither survives unchanged, existing
container-edge start/end bias supplies the fallback. Existing whole-item/list
placement tokens and outer-container homes take precedence when their own scope
moves; the new witness does not follow a departed item into another container.

Neighbor text fences use the existing independent hold lifecycle. They remain
while the birth or a peer's dependent content is visible, release when it is
fully undone, and revive on Redo. Hidden births are excluded before resolving
released fences; their retained records remain valid history. Public admission
rejects unknown movement frontiers, future neighbor movement tokens and malformed
witnesses. Source IDs, text operations and movement claims are not rewritten.

## Verification and compatibility

`section-insertion.test.mjs` includes37 doc/cell cases for before/after insertion,
move Undo before/after delivery, original offline Enter, later moves across Notes,
peer text and split descendants, restored copy semantics, deletion/restoration,
concurrent insertion bias, retained fence lifecycle, replay/duplicates/reload and
malformed admission. The original two-case reproducer remains in
`experiments/section-insertion-gate.test.mjs` with unchanged expected positions.

Application checks use the real code-exit shortcut, type Notes, Undo movement,
reload, then independently Undo/Redo Notes. Existing movement and conversion
workflows are rerun. Exact `verify-7uNbkZ` package:4,934 contracts +40 internal tests. App370 backend/unit,13 move/deletion and17 conversion browser workflows pass. The unchanged original two-case gate also passes. Both isolated browser runs reported no console errors; table-cell screenshot inspected.

Prior prototype codec64/wire70 records remain loadable without inventing a past
observed gap. New captures carry this witness; the schema does not infer intent
from old records that never stored it. This does not qualify cross-container
moves, projected-image moves or arbitrary multi-item source forests.
