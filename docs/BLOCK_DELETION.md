# Shared whole-block Cut and Delete

December 1, 2026. Experimental branch `proof/shared-block-delete`, based on
`27865a3`. Package `0.1.0-experiment.block-delete.4`, storage codec62 / wire68.
The user confirmed restoration-first on December 1. This is an experimental
engine/browser and app integration checkpoint, not full product completion or
a hosted deployment.

## Boundary and ownership

`captureBlockRange` resolves displayed list fragments to their canonical owning
item/list. Selecting the whole item includes its paragraph, nested lists, image,
code and continued content. Independent Body paragraphs remain separate siblings.
`copyBlocks` follows that ownership rather than exporting a truncated display
fragment. Structural IDs and operation history never enter the clipboard slice.

`previewBlockDelete` captures the selected forest, placements, effective text
presentation and a compact content witness. The shared `forestContentWitness`
uses immutable text-run spans and interned formatting histories. It is also used
by cell clearing. It does not serialize every character's history into the new
operation. A changed selected subtree or ancestor move invalidates deletion;
unrelated sibling typing does not.

Both `planDelete` for block selections and `planCut` use `planDeleteBlocks`, which
emits the public semantic operation `deleteBlocks`. Admission rejects injected
preparation fields and private restoration operations. The browser waits for a
successful clipboard write before submitting Cut, then revalidates the witness.
Clipboard failure, cancelled input and a stale source leave the document intact.

## Reversible join preparation

The engine may expand a physical paragraph join before executing structural
operations. A deletion therefore captures ownership before expansion using the
certified join ledger and its retained cut markers. After expansion it resolves
the same owned sources to complete sibling subtrees. It refuses to acquire an
unselected attachment or intervening block. That preparation is transient engine
state; clients cannot supply it. Ordinary joined prose and whole rich lists are
covered. Combined converted text uses an effective selection (version 2), which records displayed sibling IDs and their complete source IDs. Admission resolves the same display again. The smallest complete source subtrees are retired; separate parent gaps are retained for Undo. No common ancestor is deleted merely because it contains a selected source.

## Retirement and Undo

The private `blockDeletionActive` inverse retains the selected nodes, replicas,
join records and the separate parent gaps; it does not snapshot/replace the whole parent.
Retirement uses the shared explicit structural-deletion lifecycle. Text/media
identities and anchor boundaries return on restoration. Empty list wrappers are
removed, and a blank paragraph is supplied where required by grammar.

Restoration uses the retained gap and keeps unrelated sibling edits. A replacement
paragraph that acquired peer content remains alongside restored content. A pristine
replacement paragraph is removed. Redo checks the original visible witness and
refuses to delete newly added content. Generated attachment-list validation now
recognizes a properly retired, nonempty retained child array; it still rejects
unexplained dead children.

Source-first stale deletions are rejected without mutation. Delete-first stale
writes to retired content continue to use the existing recovery path. This does
not silently discard an offline contributor's original action.

## Confirmed restoration-first rule

If a teammate tries to undo an earlier contribution while its containing content
is deleted, reject the local attempt before allocating a sequence or changing
Undo/Redo history. Show “This content is deleted. Restore it before retrying
Undo.” Do not mutate hidden content or automatically replay the action later.
After restoration the teammate can explicitly retry Undo, then Redo normally.
The rule applies to typing, formatting, Enter and joins.

`contracts/block-delete-restoration-first.test.mjs` tests the accepted rule with
two clients and an authoritative room. The former alternative remains in
`experiments/block-delete-hidden-undo-gate.mjs` as historical rejected-proposal
evidence, not an active acceptance gate. User choice, rather than prototype
behavior, settled this expectation.

The browser controller exposes `selectBlocks`, `deleteBlocks` and `cutBlocks` so
app controls and keyboard events use one command/clipboard implementation. The
app's selection grip supports block/item/list scopes; drag/reorder and broader
multi-block gestures remain separate qualification work.

## Verified checkpoint

Exact artifact `artifacts/verify-I3mtxy`: 4,794 standalone contracts and40
internal tests pass from fresh installed tarballs. Five combined-source cases and25 partial-item cases include durable/replay
assertions. Both original failing experiments are now covered by passing
contracts. The app uses the same four runtime
package files; see its provenance manifest for SHA256 and browser evidence.

## Verification and reproduction

- `contracts/block-delete.test.mjs`: shared Cut/Delete, rich doc/cell subtrees,
  interrupted items and Notes, stale typing/formatting/moves, identity restoration,
  split/join histories, independent Undo after restoration, Redo protection,
  empty-container caret, Room reload/duplicate delivery, public admission, and
  compact 40,000-character formatted deletion storage.
- The contract is in `verification/test-scope.json`, so `npm test` runs it from
  freshly packed packages alongside the existing regression suite.
- `experiments/block-delete-browser.mjs`: ten isolated Chromium cases covering
  Backspace/Delete plus Undo and successful/failed/stale clipboard writes in doc
  and cell contexts. It exercises the real selection controller and renderer,
  with explicit fixture controls and a simulated clipboard writer. It is not an
  OS clipboard or native IME test, nor a production gutter/drag UI qualification.
- Run that fixture with `JADE_CONSUMER` pointing to a freshly installed engine
  consumer and `JADE_TEST_TOOLING` to a directory with `esbuild` and
  `@playwright/test`. `JADE_BROWSER_OUTPUT` optionally chooses evidence output.

Previous experimental codec61 snapshots and wire67 checkpoints remain readable
through the existing load boundary. New live sessions require wire68. No remote
migration or deployment has been performed.

## Combined-source and partial-item qualification

The user prioritized this repair. `contracts/block-delete-converted.test.mjs`
now covers the original two failing assertions in both documents and cells:
one code block built from several paragraphs or several original list items.
Copy uses the effective text once, including its separator newlines; Cut and
Delete retire every selected source. Undo restores source identities and anchors;
Redo, durable replay, room reload, duplicate delivery and stale peer edits are
checked. An unselected neighboring list item remains intact.

`experiments/block-delete-converted-selection-gate.mjs` retains the original
reproduction. It is now covered by passing contracts rather than being a current
failure. `experiments/block-delete-partial-item-gate.mjs` is also now covered
by `contracts/block-delete-partial-item.test.mjs` without weakening its expected
surviving image/code result.

An active original list conversion retains the captured item slots independently
of its text effects. Retiring one section suspends that section's style, while
its surviving image, other code section, and required grammar paragraph keep the
same outer display container and numbering ownership. Group membership is derived
from existing captured item identities; no new text identities, style claims or
private repair metadata are invented. Dependent styles still use their own
retained source membership after an original conversion is undone.

The original source grammar still requires a leading paragraph. Deleting the
first section supplies a visible empty Body paragraph in that position; it does
not become an additional numbered item or inherit the deleted code's language.
Undo removes it only while pristine, preserving any peer contribution otherwise.
Retiring every text section does not pull the surviving image back into the list.
Undo of the original conversion remains restoration-first.

The25 partial-item cases cover doc/cell, numbered/bulleted items, first/last/both
sections, exact image identity, unselected numbering, copied body, anchors,
Undo/Redo, peer typing/Enter/language in both arrival orders, reload, duplicate
receipts, replay and a peer edit in the required replacement paragraph.

The subsequent block-delete.5 checkpoint connects initial list conversion to the
app toolbar. Partial-item browser tests now create their converted state through
that UI before testing deletion, peer editing, Undo and reload. See
[the toolbar contract and selection limits](LIST_CONVERSION_TOOLBAR.md). The
block-delete.4 package counts above describe the preceding deletion checkpoint.

## Upload-completion ordering

The shared content witness distinguishes durable completion of an existing media
slot from a new user contribution, using the existing `mediaContentShape` rule.
Completion can arrive before removal without invalidating the selected slot.
If removal wins first, old completion is rejected. Placement, explicit resize
ownership, alt text and unrelated content remain witnessed. Undo restores the
actual accepted image state, including an asset that completed before deletion;
Redo cannot silently delete a subsequent user change. The two arrival orders
and exact authority replay are in `media-lifecycle.test.mjs`.
