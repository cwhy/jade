# Independent container boundary proof

December 1, 2026. Experimental branch `proof/projected-container-boundaries`;
not an application release. Canonical main and the app remain alpha.24.

## Confirmed behavior

Conversion Undo restores item 2 around an independently inserted Body paragraph.
For `Example → image → Details`, Notes inserted before the image stays there.
The original item continues after Notes without a second marker. Item 3 remains 3.
This supersedes the earlier pending exterior and interior placement questions.

## Implemented proof

A birth records a source fence, original list and outer container. The existing
creation lifecycle owns its contributions and descendants. It does not retain
the conversion. Pure list-fragment projection partitions visible wrappers around
independent paragraphs; original text, image and item identities are unchanged.
Nested fragments retain depth and suppress only continued markers. Adjacent births
below Notes inherit its displayed placement transitively.

The prior exterior checkpoint is commit 3d84e61: 4,624 packed contracts and 40
internal checks pass. The initial interior implementation passed 4,630 contracts
and 40 internal checks before adding the deeper qualification gates. Those old
counts do not qualify the subsequently added expectations.

The final full packed run (verify-m16OSu) has 4,632 pass / 4 fail, with 40
internal checks passing. The current focused suite has 61 tests: 57 pass, 4 fail. Four existing exterior
browser scenarios and two interior scenarios pass in headless Chromium. They
cover typing, caret continuity, marker suppression, independent Undo and reload;
they do not certify native IME or complete structural editing.

## Preserved failing gates — do not integrate yet

- Doc/cell Enter in restored trailing Details is rejected by the existing
  continuation-block guard. The expected nonempty paragraph split stays asserted.
- Doc/cell Make a copy fails because the display fragment starts with an image,
  while stored list items require a first paragraph. The portable body format
  also drops continuation metadata. Copy must preserve content order and markers.

These are model/serialization gaps, not reasons to weaken tests or move Notes.
Adding an invisible paragraph or merely hiding a copied number would not prove
that editing and independent Undo preserve one logical item.

## Proposed next architecture slice

Define logical item ownership independently of its display fragments, and expose
that relationship consistently to command routing, selection, renderer and
portable content. Copies receive fresh identities while preserving the logical
continuation relationship, without copying historic operations or Undo ownership.
Retain the first-paragraph invariant on the logical item; do not impose it on an
arbitrary display fragment. Represent independent intervening Body content without
reparenting it into the item. Export must preserve reading order and avoid a false
second marker; Markdown may use its documented readable structural fallback.

Prove the unchanged Enter/copy gates plus own/peer Undo, reconnect, reload, nested
fragments, multiple interruptions and source moves/deletions before enabling the
full list-conversion UI. Source reparenting/removal and complete app export remain
unqualified. Codec56/wire62 here are experimental, not deployed compatibility claims.
