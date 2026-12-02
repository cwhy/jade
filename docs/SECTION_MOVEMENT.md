> Current image-selection extension: [Images in converted rich items](IMAGE_SECTION_MOVEMENT.md).
> Earlier checkpoint counts and exclusions below are historical.

> The subsequent insertion gate is repaired by `insertion-slot.1`.
> See [Insertion after movement](INSERTION_AFTER_MOVEMENT.md) for observed-gap
> semantics, current evidence and remaining scope limits. The section below
> records the preceding movement checkpoint.

# Independent converted-section movement

December 2, 2026. Experimental `section-move.2`, storage codec 64 / wire 70.

The user-confirmed rule is: after a teammate independently moves a converted
section, Undo of the original list-to-code conversion leaves all sections outside
the list as Body content in that teammate's order. Once that move is also undone,
list membership may return. Other active conversions or moves still retain their
own contributions. This is a prototype contract, not a production rollout.

## Representation and invariants

`section-placement.js` stores a root `sectionMoves` ledger, separate from the
retained source tree and text-conversion ledger. A record captures the original
conversion group/item, document or cell, selected source windows, adjacent target
windows or image identity, direction, action identity and active state. Stable
source-window endpoints follow an older offline Enter; they are not an array of
only the paragraphs visible at capture time. Exterior cuts use the existing
boundary-hold mechanism. Stored conversion payloads and original item children
are never rewritten by a section move.

The effective container reader first projects converted items, then applies active
placement records in accepted order. It removes only the selected sources and
places them before/after the captured target. An independent Notes paragraph can
be a target but does not become part of the moved section. Active placement retains
the original conversion group's exterior structure even when its code effect is
undone; therefore those sections render as Body rather than returning to a list
prematurely. Placement Undo deactivates only its own record.

Admission requires a complete, currently adjacent displayed section and target.
A stale structural menu fails instead of widening the selection; peer typing does
not invalidate an otherwise identical preview. Retired endpoints suspend visible
placement, preserving the record for restoration. Undo of a move requires its
removed endpoints to be restored first, matching the existing restoration-first
contract. Private active-state operations cannot be submitted as public writes.

`previewBlockMove` / `planBlockMove` route a partial converted text selection
through this operation. Whole items and ordinary siblings retain the existing
`treePlace` path. The browser controller, shared input history, and application
menu use those same planners; there is no application-specific document mutation.

## Scope

This slice supports one text section from a single converted rich item, moved
across an adjacent text section, independent Body paragraph, or image within its
document/cell. It does not enable moving a projected image itself, moving across
list-container boundaries or between document/cell containers, or arbitrary
multi-item source forests. Unsupported directions remain disabled. Existing
ordinary image and whole-item moves continue on their prior path.

## Qualification

`section-move.test.mjs` covers the confirmed Undo rule, both late-Enter arrival
orders (including Enter authored before conversion), exact order and identities,
anchors, language and marks, independent Notes, two move owners, repeated Undo/
Redo, source/target deletion and restoration, malformed admission, room reload,
receipt replay, duplicate delivery, copy semantics, and previous-codec loading.
`block-move.test.mjs` checks the common menu planner without acquiring attachments.

The exact `verify-2rOrSW` installed-package run passes 4,897 contracts and 40
internal tests. This includes 32 section-movement cases and the 20 shared move-menu
cases. The app passes 369 backend/unit tests, 11 move/deletion browser workflows
and 17 conversion browser workflows. The browser checks assert the confirmed
Undo layout, repeated Undo/Redo, reload, identity and absence of selection errors
in both document and table cell. A saved text bookmark restores selection when
Undo's original structural wrapper is still hidden by a peer's placement.
Older codec 63 records load without inventing movements. Saved wire 69 checkpoints
are read through the existing explicit local-load boundary; live peers use wire 70.
