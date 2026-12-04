# Historical experiment introductions

Archived from the README on December 4, 2026. These version-specific statements
are preserved as history; use [current status](docs/STATUS.md) for the current candidate.

**Qualification blocked:** an additional offline-Enter/code-exit schedule fails in both document and cell contexts. The existing passing tests do not cover it. See [the open gate](docs/STATUS.md).

**just-a-doc-engine** — an experimental rich-document editing engine.

The **alpha.24 / wire61 / codec55** candidate adds [Body/code conversion and retained source boundaries](docs/TEXT_CONVERSION.md), compact shared formatting histories, source-aware document reads, and independently owned conversion/selection Undo. Codec52 checkpoints and wire58 local journals have explicit compatibility checks. Live peers must use wire61. Alpha.24 retains an authored source fence through later splits and Undo, repairing the offline Enter/code-exit race found after alpha.23. Codec54 records and wire60 local journals have explicit compatibility tests. It remains an experimental prototype; broad application and native-platform qualification are separate gates.

The **alpha.21 / wire58 / codec52** candidate adds a guarded blank-paragraph code shortcut to the alpha.20 [code insertion below intact paragraphs](docs/CODE_INSERTION.md), including list items, with retained boundary dependencies and owned Undo. The earlier alpha.19 adds [owned paragraph creation beside blocks](docs/CODE_BOUNDARIES.md), plus [atomic code paste with guarded language detection](docs/CODE_LANGUAGE.md), preserving manual choices and one owned Undo. Literal code input, image presence Undo and whole-document copy/export boundaries remain available; the application picker and full product qualification are separate gates.

The prior **alpha.13 / wire53 / codec47** candidate adds optional decoded checkpoint/message ports to avoid redundant large stringify/parse allocations. Engine semantics and persisted codec remain unchanged. The prior alpha.12 [host restore boundary](docs/RESTORE.md) passed bounded host integration, including offline/retry and interrupted local-journal recovery; large-document resource qualification remains open.

The prior **alpha.11 / wire52 / codec46** source checkpoint adds named plain-text fields,
reviewed atomic text replacement, contribution-preserving Undo, and optional
server-confirmed large operations with asynchronous replay. See
[the replacement contract](docs/REPLACEMENT.md) and [storage invariants](docs/STORAGE.md).
A local 100,000-word replacement/Undo/Redo browser check passes; broader product
qualification remains open. This is an alpha source checkpoint.

Latest published **alpha.10 / wire50 / codec44** adds explicit literal prepared text:
`pastePrepared({mime: "text/plain", fragment: text}, bookmark, {onCommit})`.
A host can insert reviewed text through normal replacement and Undo, including
code blocks inside cells. Newlines stay literal in code; markup is not parsed and
formatting is not inherited. Structural selections, stale client bookmarks and
active composition reject insertion. Host access checks remain the host's duty.
Wire and storage formats are unchanged.

**Alpha.9 / wire50 / codec44** added pending image slots inside rich body,
list-item and reviewed cell pastes. A fragment image uses either a completed
`asset` reference or `{slot, width, height}` with optional alt/display width;
slots are unique and at most 16 may be pending in one paste. The host resolves
them through the existing authorized `imageComplete` lifecycle.

One paste owns its structure and Undo. Completion of its own slots does not
invalidate Undo, while peer resizing, placement and text remain protected.
Previously reviewed cell replacement still rejects a changed image; this is not
a global exemption from structural witnesses. The browser controller exposes
`capturePaste()` and `pastePrepared({mime, fragment}, bookmark, {onCommit})` for
host conversion, preserving the ordinary cell review before committing. Imports,
permissions, private source locators and upload retries remain host responsibilities.

Wire43–49 journals upgrade one way; hosts must fence older live clients. Verification
passes **31 internal + 3,559 packaged contracts / 86 roots**. Pending-image Fill
across multiple cells remains guarded; Match, Start and supported table expansion
use the existing reviewed paste paths. This is bounded qualification, not full
product parity.

Alpha.8 added atomic groups of 2–16 image placeholders through
`planInsertBlock(..., { type: "image", images: [{ slot, width, height }, ...] })`.
The host prepares every file first, then the command preserves file order and
owns one Undo while uploads complete independently. The new `imageBatch` command
requires **wire49**, retains **codec44**, and reads wire43–48 journals on one-way
upgrade. Hosts must fence older clients before emitting it. Invalid groups leave
content unchanged; peer sizing can reject the entire Undo rather than remove
only part of the group. Standalone verification passes **31 internal + 3,520
packaged contracts across 85 roots**. This is bounded engine evidence, not full
product qualification.

jade provides document structure, editing commands, stable identities, collaborative Undo and browser input/rendering adapters. It is designed for rich cells containing paragraphs, lists, code and images. It is not a Markdown-based document model or a ready-made document application.

> **Alpha software.** The API and document format may change. Do not treat the current tests as production certification. See [status and limitations](docs/STATUS.md).

