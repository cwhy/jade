# Converted-item movement

December 2, 2026. Experimental `converted-move.1`, codec63/wire69.
The original four-case gate is preserved in the local research report. Its two
cross-list failures are now covered by the unchanged assertions in
`contracts/converted-item-move.test.mjs`.

## Ownership and current placement

The accepted conversion retains its original scope, source windows, numbering
slots and Undo identity. A move must not rewrite that stored claim. The shared
`placedConversionLedger` reader derives the current list from the conversion's
captured whole-item identities. Text styles, language lookup, follow-up conversion
and display layout use this same resolved view. The mutation path continues to
write the original ledger; tests assert byte-equivalent conversion records after
movement. New conversion previews still validate their captured location and
reject after a competing move.

A whole converted item can move between lists in the same document or table cell.
All parts of its original conversion group must have one current list home.
Moving one descendant cannot redirect ownership of the rest. Splitting a merged
conversion group between lists and crossing an outer document/cell boundary are
not claimed by this checkpoint and remain rejected by existing invariants.

Independent paragraphs retain their captured stationary list slot. A paragraph
created before the item moves stays behind; one created after the move stays at
the new location when that movement is undone. The boundary witness validates
that the captured slot belongs to the conversion's retained item rather than
requiring equality with the conversion's historical list ID. It does not acquire
text, media or style from adjacent items.

## Verification scope

22 package contracts cover document/cell, same-list/cross-list moves, image and
code identity, copy, anchors, conversion Undo/Redo, follow-up Body conversion,
partial deletion, peer typing in both arrival orders, immutable inputs and
conversion records, stale previews, durable receipt replay, duplicate delivery,
and room reload. Four isolated Chromium scenarios render two synchronized engine
clients, check independent paragraph placement before/after movement, restore
from serialized room state, and Undo. These are engine fixture buttons, not
production drag UI or network performance evidence.

Codec63 and wire69 fence the expanded accepted-move semantics. Existing codec62
snapshots and wire68 journals enter through the existing compatibility boundary;
no accepted payload or receipt is rewritten. The app pins exact verification
tarballs with source/SHA256 provenance. No hosted migration or deployment occurs.
