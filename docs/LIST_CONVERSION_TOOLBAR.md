# List conversion from the toolbar

December 1, 2026. Package `0.1.0-experiment.block-delete.5`; codec62/wire68 unchanged.
The user prioritized connecting the qualified list conversion command before
returning to broader movement. This is draft prototype integration.

## Command boundary

`previewListSelectionConversion` normalizes a text caret/range or explicit
whole-item/whole-list selection into the existing `previewListConversion` API.
It lives in document-core; app code does not inspect storage ownership or invent
conversion operations. It resolves displayed list fragments to original list and
item identities and requires a document or cell parent.

A caret in a simple one-paragraph item converts that item. A text range must
include every text block belonging to the chosen items. A partial rich-item or
nested-only selection rejects instead of silently acquiring unselected parent
content. Explicit whole-item selection includes its descendants and attachments.
Whole-list selection includes all items. Mixed outside/list or cross-container
text remains rejected. This adds list-to-code; it does not claim all list-to-Body
or arbitrary cross-list transformations.

The browser controller leases the selection and preview. The existing review
modal shows the complete-item count and formatting loss, and Cancel/Escape does
not mutate the document. Confirmation uses the existing planListConversion
command and stale-preview checks. The normalized original caret/range returns
after conversion. Explicit structural selections produce a text selection across
the converted contents. Existing images and native code boundaries/languages are
preserved; outside numbered items retain their numbers.

## Qualification

29 new package contracts cover document/cell, numbered/bulleted lists, caret,
whole item/list, rich ranges, backwards selections, selection refusal, formatting
review/staleness, neighboring virtual list runs and nested ownership.
The app's partial converted-item tests now perform initial conversion through
the toolbar instead of an authenticated setup command. Seven block/caret cases,
17 conversion workflows, 11 guest-recovery scenarios and 360 backend/unit tests
pass. Guest recovery includes a test-only cleanup race fix: Escape can close the
modal whether or not the credential watcher has already closed it; the original
rejection and unchanged-server assertions remain.

Exact final package result and source provenance are recorded by the app's
vendor/jade/provenance.json and the local research report. No hosted deployment,
native IME, Windows or new long-document qualification is implied.
