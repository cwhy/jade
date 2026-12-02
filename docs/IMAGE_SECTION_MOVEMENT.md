# Images in converted rich items

December 2, 2026. Experimental `image-move.1`, storage codec 65 / wire 71.

Move up/down can select an image displayed outside its retained list after a
list-to-code conversion. The action moves that image identity across one adjacent
section in the same document or table cell. It does not reconstruct the image,
move the whole original item, or acquire neighboring code/text.

## Shared implementation

The image keeps the existing structural block selection. `previewBlockMove`
compares its visible parent with its retained physical parent and routes a
projected image through the same `sectionMove` command used for converted text.
`captureSectionMove` finds the original conversion owner by the image's retained
item. The existing descriptor already supports image node identities; admission,
projection, persistence and the wire format require no new fields or operations.
Ordinary images and whole items retain their existing physical movement path.

An active move keeps the conversion group outside its original list when the
conversion author presses Undo. Text becomes Body and the image stays at the
peer's chosen position. When movement is also undone, the list may return.
Resize has separate ownership. Upload completion fills the same image slot and
moving does not renew its generation. Deletion suspends placement; the image
must be restored before movement Undo. This uses the existing media and
restoration-first contracts.

Insertion after a neighboring code section uses the observed display boundary
introduced by `insertion-slot.1`. Moving its image neighbor and later undoing
that move does not acquire the independent inserted paragraph. Enter on a focused
image in the app opens its preview; it is not a code-exit command.

## Qualification

`image-section-move.test.mjs` adds 26 document/cell cases: both directions,
conversion and movement Undo/Redo, independent resize in both arrival orders,
delete/restore, stale menu rejection, room persistence/replay/duplicates, portable
copy with fresh identities, offline Enter in both arrival orders, upload
completion in both arrival orders, and code exit adjacent to a moved image with
insertion before/after movement Undo.

The app browser suite adds an actual image block-menu workflow in document and
cell, including keyboard preview, size controls, clipboard Cut/Undo, peer typing,
independent conversion/movement Undo, Redo and reload. Exact installed-package run `verify-hKM1DF` passes 4,960 contracts and 40
internal tests. The app passes 370 backend/unit checks, 15 move/deletion browser
workflows and 17 conversion browser workflows. The new document/cell cases
use the real menu and clipboard; browser console error lists are empty. These
are prototype checks, not full product qualification.

## Remaining scope

Cross-container movement, arbitrary multi-item source forests and drag/drop
are separate qualification work. The existing adjacent-paragraph API's outer
list witness remains text-based; inserting an independent Body paragraph directly
beside a projected image is not enabled by this change. Unsupported movement
keeps the existing disabled/review behavior rather than changing ownership.
