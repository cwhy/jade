# Strict TypeScript restoration

Decision: December 3, 2026. Restore TypeScript in both the engine and its host
application. JavaScript is transitional; runtime tests are not a substitute for
static contracts. This does not declare a stable SDK or waive unfinished behavior.

## T1 — first stage (December 3 history)

`@cwhy/jade-protocol` now has one canonical TypeScript implementation. Build emits
JavaScript, declaration files and maps into ignored `dist/`; package exports
select the declarations for typed consumers and JavaScript for runtime imports.
No runtime transpiler or TypeScript dependency is shipped to consumers. The
compiler is pinned to 6.0.3 as a development dependency.

Strict checking includes `noUncheckedIndexedAccess` and
`exactOptionalPropertyTypes`. Public identity types distinguish actor, stream,
operation, sequence and epoch. `envelope` checks the identity envelope and keeps
the original object; its intent payload remains explicitly unvalidated. The
core still owns semantic admission. Branded output is not an authentication
mechanism: the host must supply the authenticated actor.

Negative type contracts reject swapped identities, fabricated validated IDs,
non-string actor arguments and unchecked payload use. Verification runs them
against both workspace output and an installed tarball consumer. Packaging
rebuilds TypeScript first, checks declared runtime/type targets and scans typed
sources for the same package dependencies and platform restrictions as JS.

Only the protocol package is strictly migrated at this stage. Core, collaboration,
browser and testkit implementations remain JavaScript. Public declarations for
one package do not complete the strict SDK requirement.

## T2 — core text foundation (December 4, partial)

Eight core TS modules now cover fragment normalization/rendering, shared mark
vocabulary, character identity parsing, backing-run pieces, span validation,
ownership lookup, recursive immutability and their storage capability types.
The block, replica, run and character identity types are distinct. Unknown stored
marks stay opaque in backing text; normalized clipboard marks have a discriminated
union. Historical mark payloads are preserved rather than silently rewritten.

This refactoring removes three repeated identity decoders. Formatting admission
now depends on shared marks directly, without depending on clipboard rendering.
JS bridges contain only runtime re-exports, checked structurally during packaging.
All imports share the same compiled immutability authority. The new ownership
cache regression proves that freezing only the root is not a valid certificate.

Public fragment and immutable-value declarations are tested from installed
artifacts; internal negative tests reject mixed identity kinds and mutable use of
frozen views. These are checked implementations, not declarations over unchecked JS.
The remaining document/node/read-view schema, selection variants and exhaustive
command/result contracts are still open; T2 is not complete.

Exact local package evidence: `verify-UWa32h` passes 4,960 contracts, 45 internal
checks and both type-checking paths; the static site passes five checks. Codec 65
and wire 71 are unchanged. A partial stage never qualifies an entire package.

## T2 — formatting histories (December 4, partial)

The formatting reducer and compact interval store now have canonical strict
TypeScript implementations, backed by explicit history/layer/store types.
Persisted marks remain separate from normalized clipboard marks so older highlight
attributes are not rewritten. Unknown compact checkpoints are validated before
use; a version tag alone is not a trusted-store assertion. The validator cache
requires both a transitive immutability certificate and unchanged backing runs.

Readers return optional histories, update inputs are read-only, and activation
returns a new history type rather than falsely retaining literal active-state
subtypes. Negative type contracts cover those boundaries. Existing point-map
oracle and 40,000-character interning tests are preserved; additional validation
checks cover backing-run replacement, malformed layers/spans, shallow freeze,
legacy marks and independent author Undo. Neither formatting precedence nor the
JSON layout, codec 65 or wire 71 changes.

This adds three typed core modules (11 total); it still does not complete T2.
The package candidate is `0.1.0-experiment.types.3`; exact qualification evidence
is recorded in [current status](STATUS.md).

## T2 — transferable rich content (December 4, partial)

The rich-slice and grid-fragment implementations now consume one discriminated
content vocabulary. Lists contain non-empty items; items begin with a paragraph;
pending and uploaded images are mutually exclusive; pending images require both
dimensions; code alone carries a language; version 2 grids require styles.
Readonly non-empty tuples retain these guarantees in downstream code. Cell-style
value checking is independent of table mutation/selection/history.

Installed-consumer compile checks cover invalid constructions and exhaustive
handling. The schema describes transferable content, not the complete stored
DocumentState, selection or command union. Rectangularity, size limits, valid
identities/URLs/colors and source ownership still require runtime validation.
No document codec or wire change is implied by this package slice.

## T2 — document topology, selections and structural commands (types.5)

The structural executor is now checked TypeScript. Document topology separates
text/image leaves from containers; leaves cannot receive child arrays and
containers require them. Move/wrap/unwrap/prune commands have explicit required
fields, and their private Undo results are a separate exhaustive union. Both
command and Undo dispatch require exhaustive handling: adding a variant without
implementing it fails compilation. Shared
container checks replace untyped writes. This capability intentionally omits the
retained text/conversion ledgers: it is not a complete persisted document schema.
Unlike normalized clipboard paragraphs, stored/projected Body paragraphs may
remember a code language. The topology capability leaves that presentation metadata
outside its scope instead of incorrectly forbidding it; a positive compile
contract preserves compatibility with this existing conversion behavior.

Text-range and grid/boundary-selection algorithms now consume a lazy read view.
The selection union distinguishes text, cells, a table boundary and whole blocks;
projected block selections require source identities. Existing absent text-kind
tags and snapshot encodings remain unchanged. Queries reuse their supplied read
view instead of rebuilding the state-to-view wiring at every endpoint. The
read-only types prevent consumers from mutating order or changing selection shape.

`@cwhy/jade-core/types` exports this type vocabulary, with no runtime API added.
The existing selection entry points still bind legacy state/projection code to
checked query implementations; they do not pretend to be a fully typed public
SDK. Whole-block capture, replacement planning, document projection, remaining
commands and the session/admission layer still need migration. JS adapter files
contain only the legacy wiring or explicitly unmigrated planning code; paired
same-name JS bridges remain mechanically checked re-exports.

Exact installed run `verify-Vt4UTc` passes the unchanged 4,960 contracts / 129 roots
and 46 internal checks, including structural projection/oracle and independent
Undo behavior. Workspace and installed-consumer compile contracts reject invalid
leaf/container shapes, mixed selections, incomplete moves and public use of
private restoration payloads. No new runtime test functions or per-shape units
were added; no behavioral assertions were removed. The app consumes the vocabulary
through a checked read-only restore algorithm, with its state adapter still JS.
Codec 65 / wire 71 remain unchanged.

## T2 — whole-block selection and movement planning (types.6)

Whole-block capture and resolution now have checked implementations, including
projected text selections that span several retained sources. A small
`BlockSelectionView` exposes displayed membership without importing the full
projection model or its storage ledgers. Endpoint membership and non-empty source
checks guard the non-empty selection types; stale epochs/order/source sets remain
runtime checks. The legacy public state entry point binds this view to the typed
query rather than duplicating the algorithm.

The move planner now consumes typed block selections and a narrow read/apply port.
Its preview union distinguishes sibling roots/order/placement witnesses from
converted-section commands. The result preserves a block selection and explicitly
allows an unavailable move to produce no intent. Batches contain only structural
placement commands; Up/Down is a closed vocabulary. The original intent/preview
encodings and authority revalidation are preserved. Section-window validation and
full model application remain explicit legacy dependencies, not declared checked
by these ports.

The host's typed block menu sees availability and returns the same controller
lease. It cannot inspect the client/epoch internals through that interface.
DOM IDs remain untrusted strings validated by the engine. Menu wording is separate
from the typed block/item/list action keys. Runtime controller/session validation
remains authoritative; this is not completion of the SDK migration.

Exact artifact `verify-io5ZkU` passes all unchanged 4,960 contracts / 129 roots,
46 internal checks, strict source and installed-consumer checks. All five demo
checks pass. The existing 78 focused movement contracts pass. New shape checks
are compile-only; no runtime tests or behavior assertions are added or removed.
Full retained-document projection, remaining command planners, collaboration and
host implementations still need migration. Codec 65 / wire 71 are unchanged.

## T2 — displayed document and block-deletion planning (types.7)

The lazy document reader is now a checked implementation. Its read port binds
legacy conversion, stored-text/gap and language reducers without declaring those
reducers migrated. Displayed nodes, source groups, parent membership, list markers
and lazy text/cache metadata have explicit readonly types. A Body paragraph may
still remember language metadata. The retained document schema remains unfinished.

Displayed text now distinguishes owned character atoms from structural newline
tokens. Converted paragraphs already use the latter at runtime; their boundary
IDs are not CharacterIds. Selection slices preserve that distinction, so a future
command cannot treat every displayed newline as a deletable stored character.
No stored format, token representation, codec 65 or wire 71 changed.

Whole-block deletion preview/planning now consumes a read/apply port and preserves
the authority's witness type. A successful result contains either a caret or a
block selection, never both. The retained-forest deletion/Undo reducer still owns
validation and remains JS; the typed planner does not certify its witness schema.
The app's language menu consumes presentation through a narrow read port and
keeps entry, pending change and controller together in one open-popup state.

Exact artifact `verify-aNpupJ` passes all unchanged 4,960 contracts / 129 roots,
46 internal checks and strict source/installed-consumer types. All five demo
checks pass after a fresh site build. The existing 181 focused block-deletion,
conversion/selection and Cut contracts plus eight shared-text API checks pass;
the latter retain lazy materialization and topology invalidation coverage.
New token/result/port shape checks are compile-only. No runtime test functions or
behavior assertions were added or removed. Full retained model, conversion
reducers, remaining planners and session SDK still need migration.

## T2 — table command targets, results and size controls (types.8)

Table text context, row/column insertion, cell navigation and clear-cell planning
now have checked implementations. Row and column insertion share one validated
text-or-rectangle target lookup instead of duplicating focus-row/cell dispatch.
Logical column IDs are distinct from tree-node IDs; row and column sides and
one-cell navigation directions are closed vocabularies. Runtime checks still
validate unknown input, regular geometry, epoch and destination membership.

These table commands explicitly return a caret or a selection, and navigation
can either move the selection without a mutation or insert the last-cell row.
The result types do not pretend that all other commands follow the same shape:
code indentation, for example, still carries both a selection and fallback gap.
Clear-cell witnesses are transported with their authority type; retained
row/column/clear reducers and operation/session wiring remain JS.

The app size dialog now keeps its row/column target and corresponding controller
lease in a discriminated union. A column commit cannot consume a row lease, and
only row reset accepts null. Numeric bounds remain supplied by the engine;
input drafts, peer invalidation and Undo keep their existing behavior.

Exact `verify-d4LXT8` passes all unchanged 4,960 contracts / 129 roots, 46 internal
checks and strict source/installed-consumer types. The 113 focused table-navigation,
row/column-insertion and cell-clear contracts pass. Five demo checks pass after a
fresh build. New shape guarantees use compile contracts; no permanent runtime
tests or behavioral assertions were added or removed. The app ran its existing
26 live browser scenarios plus three temporary QA cases for row size lifecycle,
peer invalidation and narrow numeric entry. The migration remains partial.
Codec 65 / wire 71 and accepted command formats are unchanged.

## T2 — retained table identities and lifecycle (types.9)

Row/column insertion and their private Undo/Redo reducers now have checked
implementations in `table-row-lifecycle.ts` and `table-column-lifecycle.ts`.
`table-state.ts` defines their narrow retained-state and copy-on-write capability.
A table either has neither column registry field or both its order and registry;
logical columns, document blocks and text replicas have distinct identities.
Row and column commands/inverses are separate unions. This is not a declaration
that the entire stored document schema or session SDK is already checked.

The axes share one retirement/restoration implementation for nodes, replicas and
retained anchors. Their dependency rules deliberately remain different: row Undo
compares original text identities, whereas column Undo follows the current empty
replicas behind its retained manifest. The existing style/language-normalization
adapters remain explicit JS ports. Identity string formats, manifests, persistence,
concurrent insertion and conditional Undo semantics are preserved.

Eight invalid internal constructions are compile contracts, not new runtime unit
tests. Existing malformed-input, concurrency, restored-replica, movement-dependency
and Undo assertions remain. No runtime tests or behavioral assertions are removed.
Codec 65 / wire 71 are unchanged. Exact package and app qualification is recorded
in STATUS.md and the application's TYPESCRIPT-MIGRATION.md after verification.

## T2 — table sizing and formatting ownership (types.10)

Row/column resize witnesses, admission, execution and retained-owner validation
now have checked implementations in `table-size-model.ts`. The commands use
separate row/column witnesses and inverse shapes. A row reset accepts null; a
column width edit requires a number. Column snapshots retain a nonempty set of
cells, each carrying exactly one width or the original absent width.

`table-format-model.ts` checks the formatting executor, validators and contribution
ledger. Header and cell patches are mutually exclusive and nonempty. Each history
entry ties its property to its allowed value. Header/cell histories share the
ledger projection and add/toggle implementation; node-specific materialization
preserves absent versus explicit-null defaults and accepted property order.
The grid reachability and structural language-normalization adapters remain JS;
the algorithms underneath are checked. These are capabilities, not a claim that
the complete persisted schema or session SDK is migrated.

The app numeric-size view now derives its preview values from the exported engine
witness types. Positive installed-consumer assignments check that actual engine
witnesses satisfy that presentation port; the app does not redeclare width shapes.

Ten new invalid-construction obligations are compile checks, with no new permanent
runtime unit tests or deleted behavior assertions. The unchanged 138 focused
resize/presentation/style-paste tests pass. A one-time differential probe ran 300
schedules / 1,800 comparisons against the prior JS executors: state and inverse JSON
match exactly, including absent/null defaults, reordered saved ledger keys,
independent formatting Undo and size restoration. Codec 65 / wire 71 are unchanged.
Exact package/app qualification is recorded in STATUS.md and the app migration log.

## Test responsibilities — December 4 decision

Use types to make invalid internal constructions unrepresentable and reduce
redundant unit assertions as their implementations and consumers are migrated.
Do not add a runtime unit test for each statically forbidden field combination,
nullability case or exhaustive variant branch. Prefer a small installed-consumer
compile contract for the public guarantee and let ordinary source checking cover
internal callers. No broad `any`, suppress-all directives or unchecked casts may
stand in for that guarantee.

Retain runtime evidence at JSON, clipboard, network and persistence boundaries:
unknown data and JavaScript consumers do not obey TypeScript. Keep tests of text,
ordering, ownership, Undo, concurrency, rollback, caching, escaping, recovery and
performance. Finite enums cannot prove those behaviors. Regression witnesses and
behavioral oracles must not be removed merely because their functions are typed.

For each removal record the responsibility and its replacement. Do not shrink
reported counts by merging test names while executing the same cases. In this
slice no new runtime unit tests are added; the new content-shape obligations are
compile contracts. The host replaces two repeated single-paragraph assertions
with its readonly one-paragraph return type and a compile-time contract. Its
content/order/privacy tests remain. Further reductions need a concrete duplicate
or compiler-enforced obligation, not a numerical quota.

## T2 — cell replacement and rich paste (December 6, partial)

Types.11 moves cell content witnesses, retained snapshots, clear/paste admission,
retirement/restoration and rich-cell construction into four checked modules.
Snapshots and review witnesses have separate types; a restore command requires
both, plus its retirement owner. A style/content Undo batch must end in content
restoration. The writable host restricts collection names and values. Normalized
clipboard nodes use an exhaustive variant switch; retained nodes preserve their
extra metadata and remembered language rather than being cast to clipboard shapes.

Cell replacement shares one lifecycle for Clear, Paste, Undo and Redo. Image
completion, presentation provenance and table-style ownership enter through narrow
ports. The full-command hidden-content guard/cache and legacy media/source adapters
remain JS. These capability types do not claim to be the complete stored schema.
The paired JS module bridges only re-export the emitted implementation.

Ten invalid constructions now fail compilation: wrong selection/witness/fragment,
invalid normalized Body language, witness-as-snapshot, incomplete restoration batch,
mutable retained snapshots and writes into the wrong collection. No permanent
runtime tests were added or removed. The 135 existing focused clear/paste/style/
expansion/media checks pass. A one-time 120-schedule / 720-comparison probe retained
byte-identical state, inverse and witness JSON against the previous JS lifecycle,
including pending-image completion before Undo, nested lists/code, v1/v2 styles,
repeated Undo/Redo and retained metadata. Full package evidence is in STATUS.md.
Codec 65 and wire 71 remain unchanged. Complete command/session contracts remain open.

## T2 — retained image lifecycle and commands (December 7, partial)

Types.12 checks image insertion/completion/deletion, presence restoration, pending
upload fencing, state validation, fragment initialization and content witness
normalization. Public command variants separate durable completion from user
presence operations. Insertion admission returns a location; completion/deletion
admission returns an existing image. Presence commands require an insertion boundary.
The internal write capability permits only nodes and pending-media records.

Retained image metadata and the pending ledger are shared with cell replacement.
The ledger correctly allows null for a deleted slot; a live slot needs a string
generation. Consistency between those collections stays a runtime invariant.
Normalized clipboard images remain a separate concept from retained images.
The cell path now calls checked media helpers directly, removing two adapter ports.
Image dimension validation is shared by insertion and completion. The previous
media.js is a re-export bridge, not a second implementation.

Ten new invalid-construction cases are compiler obligations: incomplete completion,
retired completion generations, unsupported MIME variants, missing restoration
boundaries, mixed command fields, container-shaped images, incorrect collection
writes, mutable read state and mismatched admission results. No permanent runtime
tests were added or removed. The 322 existing focused media/ownership/paste checks
pass. A one-time 120-schedule / 780-comparison probe matches prior saved state,
inverses and content shapes exactly through insert/delete/Undo/Redo, completion,
fencing and before/after boundaries. Full package evidence is in STATUS.md.

Codec 65 / wire 71 are unchanged. Source/flow projection adapters, the command-wide
hidden-content guard, other retained/conversion reducers and the session SDK remain
open. Host upload authorization and durability proof remain the app's responsibility.

## T2 — retained access and source witnesses (December 7, partial)

Types.13 separates the legacy command-field extractor from a checked retained-
content query. Targets are explicit block/gap/list-family/join variants; character
references form a separate collection. Lifecycle commands/batches defer to their
own execution paths. This query is not a declaration of the complete command union.
The remaining extractor is visibly JS and retains the existing routing semantics.

The hidden-piece index is checked, sparse and keyed by immutable node maps with
replica-reference dependencies. It only caches transitively certified values;
shallow freezing is insufficient. A common retirement predicate replaces repeated
checks in creation lifecycle and list numbering. Shared retirement fields replace
the repeated cell-node fields. Retained identity parsing moves to the lightweight
identity module, keeping the access query independent of cell witness construction.

Source lifecycle and cell-presentation witness implementations are checked too.
Windowed source records and paired join endpoints are distinct variants. Generic
witness results preserve complete record payloads. Dead projected sources remain
different from certified clear/structural retirement; rich retirement retains its
separate projection rules. Those rules and the saved representation are unchanged.

A fresh import exposed eager formatting-binding capture in the cell adapter.
Resolving the binding on invocation removes the import-order failure. One new
runtime regression checks initialization from either module entry point. Eight
invalid-construction obligations use compile checks, without duplicating them as
runtime unit tests. Existing behavior assertions remain. All 174 focused clear/
paste/source/ownership checks pass. A one-time probe matches 2,880 guard outcomes
and 360 source/witness outcomes, including cache dependency replacement, certified/
shallow/mutable maps, retirement categories, error messages and retained metadata.
Full package evidence is in STATUS.md; codec 65 / wire 71 remain unchanged.

The complete command extractor/union, source and conversion projections, other
retained reducers and public session interfaces remain unfinished.

## T2 — list presentation and image sizing (December 7, partial)

Types.14 checks list markers, list-wrapper numbering, paragraph run restarts and
image sizing. List marker commands target exactly one item or paragraph. Run
restarts and wrapper restarts have distinct commands and inverses. Presented bullets
cannot carry ordered counters. Retained node capabilities restrict each ledger to
its owning node kind; complete conversion/storage contracts remain separate work.

Three copies of contribution add/toggle bookkeeping now share one implementation,
while callers keep their distinct admission, visibility and restoration rules.
Run and wrapper numbering use one layer validator. Image-size target/witness lookup
is shared by admission and execution; resize and restoration payloads differ.
The copy projection explicitly returns image content fields without ownership.
No command encoding, codec or wire change accompanies this migration.

Eleven invalid engine constructions use compiler checks; no runtime tests were
added or removed. All 364 existing focused list checks and 25 image-size/ownership
checks pass. A one-time 120-schedule / 2,160-comparison probe retains exact prior
state, projection, inverse and copy JSON through independent Undo and image size
restoration after a changed presence generation. Full package evidence is in
STATUS.md. The app consumes the shared image witness in its typed resize controls;
its host-specific UI evidence belongs to the app migration document.

## T2 continued — code-language contributions

The language ledger is now a canonical checked implementation. Commands separate
explicit choice, revision-bound automatic detection and owned Undo. A stored base
is either present with a string (including imported legacy names) or absent with
null. Contributions accept only supported language choices; automatic is true or
absent. The generic contribution identity is shared with list presentation, but
language toggling retains its existing idempotent behavior instead of adopting the
list helper's stricter no-op rule.

Read language fields expose the contribution history needed for presentation;
they do not claim that a derived merged-block default is a persisted ledger.
Projection preserves extra record metadata but correctly widens a replaced literal
language. The JS conversion adapter retains source traversal, membership checks,
revision short-circuiting and owner writeback; it delegates contribution mutation,
inverse construction and ledger validation to the checked implementation.

Eight shape obligations are compiler checks. Existing behavioral tests remain:
134 focused language contracts and a one-time 414-comparison differential probe
cover state, Undo, projection and malformed loaded metadata. No runtime tests were
added or removed. See STATUS.md for the exact packaged verification artifact.

## T2 continued — table ordering and distribution

The table order/distribution implementations are checked TypeScript. Row and column
moves are separate command variants with distinct identity domains, nonempty move
selections and typed restoration witnesses. Shared live-slot permutation retains
retired identities; restoration membership and stale-witness checks remain runtime
contracts. Retained owner fields are strings or absent; null belongs to witnesses
and restoration intent, not stored table nodes.

Column distribution delegates to the existing checked resize/restore implementation,
including fractional widths and exact per-cell ownership restoration. Readable grid
reachability remains a small JS binding. Six invalid constructions use compiler
checks. All 242 focused table contracts pass; 732 differential comparisons retain
exact state, witnesses, widths and Undo/Redo over retired rows/columns.

A new entry order exposed the same legacy initialization class as the earlier
formatting callback: grid-first import read resolveCellRange before initialization.
The existing fresh-import regression now covers five grid/model entry points and
first reproduced the failure. All borrowed callbacks resolve at invocation. This
adds coverage to one regression, not another shape-only runtime test.

## T2 continued — table deletion lifecycle

Deletion review/geometry, full retained snapshots, retirement and conditional
restoration are canonical checked implementations. Whole-table lifecycle variants
require a replacement paragraph: live after deletion, with a retirement owner after
restoration. Partial row/column variants carry no placeholder. Scope types retain
row/column identity domains and prohibit partial whole-table deletion. The mutation
port writes only nodes, replicas, boundaries and suspended list contributions.

Snapshots explicitly project scope fields instead of copying a review plan or an
older snapshot into a new one. Generic presentation witnesses keep their complete
payloads. The original codec/field order and exact absence semantics are preserved.
Grid and content-presentation bindings remain a small legacy adapter.

Table deletion and cell clearing now share checked live-subtree traversal. Iterable
roots preserve sequential cell validation, so a later invalid cell does not hide an
earlier invalid child. Overlap and cycles are rejected, not deduplicated. Existing
behavior tests remain: 220 focused cases, 1,152 byte-identical comparisons over 144
deletion/Undo/Redo schedules and 42 exact forest result/error comparisons. Seven
shape obligations use compile checks; no runtime cases were added or removed.

## T2 continued — block deletion and authority preparation

Whole-block planning, source-forest membership, deletion and conditional restoration
are checked implementations. Public requests, authority-prepared operations and
retained inverse records have distinct types. Deleted records require retirement
ownership and replacement snapshots; restored records require fresh preparation
before re-deletion. Legacy singular locations/placeholders and current plural forms
are exclusive variants. Authority preparation remains internal, not a wire field.
The generic batch dispatch and projection bindings remain a small JS adapter.

Block deletion reuses the live-subtree traversal already shared by tables and cells.
Table and block retirement share one narrow mutation capability; formatting and
text-run writes are unavailable through that port. Presentation and ancestry
construction are shared across single-container and combined-source plans.
No schema, Undo rule or transport behavior changes. Six invalid constructions are
compile obligations; existing behavior/concurrency tests remain unchanged. A one-time
probe matches 440 byte-identical plan, preparation, state and inverse results across
40 ordinary/converted document/cell schedules, including legacy retained forms.

## T2 continued — table creation lifecycle

Table creation/admission and owned Undo/Redo are checked implementations. The
public command requires a durable gap and numeric dimensions; numeric limits,
untrusted extra fields and live topology still require runtime checks. Retained
creation manifests preserve node kinds and text-replica identities. Creation
ownership exists only on tables; row/column ordering ownership stays separate.

Whole-table insertion now uses the same node/replica/anchor activation helper as
row and column insertion, removing three repeated restoration loops. The creation
reducer keeps its existing structural, placement and peer-content checks. Eighty-
seven focused creation/row/column checks and 168 byte-identical state/inverse/error
comparisons across 72 schedules pass. Four new shape obligations use compile checks;
no runtime tests were added or removed. Codec 65 / wire 71 are unchanged.

## T2 continued — boundary retention and source fences

Creator activity and the holds that keep a paragraph split alive now have checked
ownership reducers. An owned cut requires both its creator flag and a nonempty hold
history; unowned historical cuts have neither. Hold creation and owned toggles use
distinct commands. The mutation capability can write only boundary families, while
the existing layout projection remains behind a narrow callback.

Hold updates reuse the shared contribution helper. Its result now widens activity
instead of falsely preserving an input literal `active: true`, retains correlated
metadata variants and guarantees nonempty output after successful add/toggle.
This follows the existing runtime checks; behavior and field order are preserved.

Source-fence capture, resolution, equality and untrusted-record validation are
checked too. Before/after positions are distinct from text cursor affinity; an
exterior fence explicitly has `cut: null`. These queries share the retained-cut
capability. Creation writes, command dispatch and physical partition projection
remain explicitly JavaScript. Unknown stored records still require validation.

Seven shape/type obligations use compile checks; no runtime cases were added or
removed. The 287 focused checks pass. A one-time ownership probe matches 192 exact
state/inverse/error/projection results across 16 schedules, and another matches
1,424 source-fence capture/resolve/validation/equality outcomes. Document codec 65
and wire 71 are unchanged.

## T2 continued — stationary placement and retained source spans

Container-home and list-slot capture/resolution, stationary projection and ownership
extent closure now have checked implementations. A position is either a named
neighbor or a start/end gap; list-relative positions also require their owning
item. Shared witness construction replaces duplicate home/slot code. Independent
paragraphs remain at their original location when their source list moves.

Retained source spans share text/replica, join and projection read capabilities
instead of repeating structural declarations. Returned span maps are readonly and
keyed by block identities. Missing retained joins now report an explicit invariant
error instead of an accidental property-access error. Certified cut offsets and
ordering still require runtime validation. Creation extent and retained home/slot
admission remain explicit JS adapters; this does not claim the complete creation
schema is migrated.

Five invalid constructions use compile obligations. The existing fresh-import
regression now covers nine entry points in the same test case. No runtime cases
were added or removed. The 481 focused collaboration/conversion checks pass;
one-time probes match 3,268 placement/extent/projection outcomes and 432 retained
span/error outcomes. Codec 65 and wire 71 are unchanged.

## T2 continued — retained placement admission

Container-home, stationary-slot and baseline interruption validation now share
one checked admission module. Unknown records narrow to the same readonly witness
and layout types consumed by the placement readers. Interruption roots are nonempty;
optional historical slots remain supported, including in-memory undefined home
fields. Baseline placement resolution is checked separately from admission.

Untrusted validation remains at runtime. Explicit string checks reject previously
coerced number/array/object identities instead of treating them as node-map keys.
One compact runtime regression covers that boundary and input preservation; four
construction/mutability obligations use compile checks. The existing import test
covers eleven entry paths without adding a separate case. A one-time probe matches
550 existing admission/query outcomes and separately verifies four malformed-ID
coercion rejections. The 275 focused checks pass. No valid document format, editing
behavior, codec 65 or wire 71 change is intended.

## T2 continued — source and observed-gap boundary holds

Source-fence hold creation, synchronization and ownership validation now use
checked implementations. Source and displayed-gap holds share one activity toggle
and inverse pairing: active holds carry a deactivation command, and inactive holds
carry an activation command. Contradictory pairs cannot be constructed through the
typed contract. A narrow command port accepts only hold creation/toggle operations;
a narrow mutation port patches one hold field rather than exposing whole creation
records. The legacy adapter preserves unrelated creation metadata.

The display lifecycle preserves recorded command enumeration order and unchanged
record identity when there is no activity change. Its complete observed-gap shape
and placement reader remain JS; the typed read capability exposes only held source
fences. The complete creation schema and generic dispatcher are still open.

Four shape/port obligations use compile checks, with no added runtime test cases.
The existing import regression covers fourteen entry points. The 359 focused
retention, persistence, conversion and independent-insertion checks pass. One-time
probes match 282 exact state/inverse/order/validation/no-op outcomes. Codec 65 and
wire 71 are unchanged.

## T2 continued — observed display positions and shared source windows

Observed-gap capture, untrusted validation, resolution and projection now have
checked implementations. The preferred neighbor is present by type; a position is
either a named target or an exterior gap. Retained movement queries expose only the
section identity, source windows, activity and parent that they read. Source-window
membership is shared with conversion and movement types, removing the display
reader's dependency on the conversion command/projection module and its import cycle.

Runtime graph/fence validation remains. Nontext neighbors require an explicit null
source fence; malformed false/zero/empty-string/undefined values no longer masquerade
as absent fences. The existing admission regression covers this tightening. Four
construction/admission obligations use compile checks; no runtime cases were added
or removed. The existing import regression covers fifteen entry points.

The 298 focused checks pass. A one-time probe matches 6,192 capture, validation,
resolution, projection and source-window membership outcomes. Complete creation
ownership and conversion reducers remain open; codec 65 and wire 71 are unchanged.

## T2 continued — creation lineage and wrapper restoration

Creation extent, paragraph ownership, retained parent lookup and wrapper restoration
now have checked implementations. These readers follow certified source/cut lineage,
not adjacent text or arbitrary neighboring blocks. The grammar predicate is shared
across paragraph and created-item extent paths. Read capabilities expose only the
nodes, families, creations or placement records each query needs. Non-list family
kinds do not falsely claim list-specific fields; missing structural witnesses fail
explicitly at their use boundary.

Wrapper restoration accepts only the wrap inverse variant and emits concrete block
locations and placement witnesses. Generic recursive batch handling stays in the
legacy inverse adapter, preserving unrelated commands. Paragraph-parent queries no
longer depend on the paragraph-exit mutation module, removing that query/mutation
cycle. Complete creation lifecycle and command dispatch remain open.

Four construction/readonly/narrowing obligations use compile checks. No runtime
cases were added or removed. The existing import regression covers eighteen entry
points. The 295 focused checks pass; one-time probes match 6,408 exact extent,
parent ownership and restoration outcomes, including mixed grammar rejection,
retired members, independent descendants and no-op identity. Codec 65 and wire 71
are unchanged.

## T2 continued — paragraph exit commands and structural inverses

Paragraph-exit planning and continuation execution now have canonical checked
implementations. Owned exits require a creation identity and scope-aware planning;
baseline exits cannot fabricate that identity or accidentally use the owned mode.
The plan is a nonempty batch of existing structural commands. Continuation Undo
contains only structural, boundary-hold and numbering inverses. Its execution port
cannot admit unrelated text or media commands.

The full structural preflight remains before acquiring a boundary hold; the second
plan still sees materialization from that hold. This is intentional validation order,
not removable duplicate work. Temporary tree projection preserves source state.
The same tree command and inverse types serve both planner and execution ports;
list cuts now explicitly carry their retained identity in the creation capability.

Four construction/mode/port obligations use compile checks. No runtime cases were
added or removed. The existing import regression already covers the paragraph-exit
entry point. The 346 focused checks pass, and a one-time probe matches 1,512 exact
plans, state changes, inverse payloads, command order and rejection outcomes across
document/cell/nested-item, numbered/bullet, owned/baseline and following-item cases.
Codec 65 and wire 71 are unchanged; full creation lifecycle and dispatch remain open.

## T2 continued — shared structural planning and item placement

List indentation, whole-item placement and paragraph exit now use one checked
structural plan builder. It owns temporary-tree mutation, placement stamps, wrapper
identities and command order. The legacy list-routing adapter supplies the existing
initial-command offset, preserving IDs when boundary holds precede tree steps.
Paragraph exit retains its explicit following-list identity; ordinary list wrappers
retain their numbered identity recipe. Neither is silently renamed.

Whole-item indentation/outdent is a checked implementation with nonempty selected
items and explicit semantic move input. A single structural batch vocabulary is
shared with paragraph exit. Builder clients can read the emitted commands but cannot
append unrelated commands or mutate the plan array through its typed interface.
The broader list command router and complete creation-placement lifecycle remain JS.

Four shape/identity/readonly obligations use compile checks. No runtime cases were
added or removed. The existing import regression covers twenty-one entry points.
The 288 focused checks pass; probes match 432 exact whole-item/list plans and resulting
states, including prefixed retained-cut holds, plus the unchanged 1,512 paragraph-exit
comparisons. Codec 65 and wire 71 are unchanged.

## T2 continued — retained placement paths and projection

Accepted creation placements now have checked record, override and projection
contracts. Every record identifies exactly one creation; whole-item moves and
paragraph exits have different metadata. Only paragraph exits require a retained
destination and boundary inverse. Cached structural inverses remain recursive so
nested retained batches are preserved rather than narrowed to current flat output.

Ordering, subject identity, required predecessor paths, suspension, resumption and
boundary-path selection now use checked implementations. Projection execution can
only apply structural plans/inverses and update the placement registry. Inactive
predecessors remain dependencies when required by a later active move. The generic
command filter stays a small JS adapter until the complete intent union is migrated;
creation registration and full lifecycle admission remain open.

Five shape/port/readonly obligations use compile checks; no runtime cases were
added or removed. The existing import regression covers twenty-three entry points.
The 160 focused checks pass. One-time probes match 1,432 exact outcomes for predecessor ordering, overrides,
boundary queries and suspension/resumption, including nested inverse caches. Codec 65
and wire 71 are unchanged.

## T2 continued — creation-placement lifecycle

Beginning, registering and toggling a retained placement now have checked
implementations. The lifecycle uses the same discriminated placement metadata as
projection, a single-creation prepared result, and a dedicated activity command.
The host can patch one creation hold and request reconciliation; it cannot replace
unrelated creation metadata. The legacy adapter owns the full record spread.

The one-element Set and loops are removed. The ordering of content reconciliation,
boundary toggles and projection changes is preserved, including inactive predecessors
held by another actor. Complete creation reconciliation and admission remain JS.
Three additional command/port obligations use compile checks; no runtime cases were
added or removed. The focused run passes 160 behavioral checks plus the existing
import regression, now covering 25 entry paths. A one-time probe matches 124 exact
full-state and receipt/inverse checkpoints across moves and both Undo/Redo orders.

## T2 continued — table-boundary paragraph lifecycle

Table-boundary paragraph creation, activation, shape witnesses and retained birth
order now have checked implementations. Node variants keep birth order on tables
and paragraph lifecycle metadata on paragraphs. Creation and Undo commands differ;
text-containing Undo is an ordered tuple of text deletion then paragraph retirement.
The text inverse retains its caller's metadata through a generic capability; the
full text command schema is not claimed as migrated.

Direct node-specific writes replace the generic patch helper. Existing safeguards
still reject removing paragraphs with peer content or structural dependencies.
Five identity/shape/port/ordering obligations use compile checks. No runtime cases
were added or removed. The focused run passes 162 behavioral checks and the existing
import regression (26 paths); a one-time comparison matches 192 exact states and
receipts across independent births and both Undo/Redo orders, including Unicode.

## T2 continued — table selection exit and boundary planning

Table selection capture/resolution, exit-to-text and boundary paragraph planning
now use checked algorithms and narrow view/apply ports. Cell rectangles, boundary
selections and text ranges are distinct inputs. The planner submits only its
boundary creation command and returns an exclusive caret-result shape.

Cell Tab navigation and selection exit share the first-editable-descendant reader.
View construction stays lazy where the original path rejected missing text first;
review errors include view construction failures without changing error categories.
State-to-view/apply wiring remains a small JS adapter.

Four selection/command obligations use compile checks. No runtime cases were added
or removed. The focused run passes 128 table-selection/navigation/boundary/insertion
checks plus the existing import regression (29 paths). A probe matches 472 exact
selection, rejection and planner outcomes, including malformed/stale structures.

## T2 continued — adjacent-paragraph planning

Adjacent insertion targets and plans now have checked implementations. The result
is either a creation with a caret or reuse of an existing paragraph selection.
Outer-container witnesses require a text-source fence; observed display placement
requires a captured container slot. These witness types describe the planner's
output while runtime retained-record admission remains in the legacy adapter.

Planner and leaf creation share their identity constructor. Projected source
selection, retained fences, container ownership and reuse behavior remain unchanged.
Full adjacent-leaf mutation, conversion and creation lifecycle are still partial.
Five shape/command obligations use compile checks; no runtime cases were added or
removed. The focused run passes 312 adjacent/source/section/code checks plus the
import regression (31 paths). A probe matches 216 exact insertion/reuse/rejection
plans across ordinary and converted rich items, including table cells.

## T2 continued — adjacent paragraph/code birth

Adjacent leaf creation now has a checked reducer and an initial-birth contract:
one block member, no children, empty initial text/source inverses, active content
projection and no existing dependency holds. The command family shares its witness
contract with planning; code insertion owns an after position. Node/replica writes
are typed, while narrow register/attach/revive ports delegate full retained creation
reconciliation and container admission to the existing legacy implementation.

Source/display hold capture and source-fence resolution use their checked modules
directly. The retained boundary and record order are preserved. Five birth/command/
port obligations use compile checks; no runtime cases were added or removed. The
focused run passes 312 behavioral checks plus the import regression (33 paths).
A probe matches 218 exact paragraph/code birth, Undo/Redo and rejection outcomes.

## T2 continued — named document text fields

Field lookup, content/structure admission and field creation now have checked
implementations. Stored field metadata enters as unknown; validation produces
readonly name/block pairs. Payload validation certifies field content separately
from the dispatch kind. Creation writes only nodes/replicas, initializes plain text
and returns a setup result rather than a personal Undo command.

Shared name, single-line and length checks replace repeated rules. Validation still
counts UTF-16 code units, enforces unique identities and immutable field structure,
and caches only transitively immutable replica/format pairs. Root field maps are
rebuilt from validated entries without changing serialized order.

Five shape/identity/readonly obligations use compile checks. No runtime cases were
added or removed; malformed retained/input values still have runtime coverage. The
71 focused field/history/session/incremental/import checks pass, and a probe matches
172 exact setup/admission/content/Undo outcomes. The import regression covers 34 paths.

## Remaining stages and exit gates

All stages are implementation-owned and remain open until their evidence passes.
The host's private audit register tracks the corresponding product obligations.

| Stage | Work | Exit gate |
| --- | --- | --- |
| T1 | Compiler/build/package boundary and protocol | Strict source and installed-consumer type checks; unchanged runtime/replay tests; host consumes the exact artifacts |
| T2 | Core identities, document/read views, intents/results and admission | Typed implementations with discriminated unions/exhaustiveness, no broad `any` facade; existing ownership/anchor/storage contracts pass |
| T3 | Collaboration and deliberate public session ports | Typed receipt/outbox/recovery lifecycles; migrate host field reads to reviewed public operations; preserve uncertain delivery and revocation behavior |
| T4 | Browser, testkit and host modules | Strict DOM/selection/composition/lifecycle types and typed application boundaries, without framework or document-model redesign |
| T5 | Complete checking and retire temporary bridges | Every runtime source in the approved scope checked; no `ts-nocheck` escape; typed consumer tests, ordinary regression and relevant platform/performance qualification |

Do not rename all files and suppress errors, handwrite declarations that hide an
unchecked implementation, or weaken behavioral assertions to complete a stage.
Maintain a visible list of remaining JS modules. Build and type checking are
required before direct runtime tests that consume generated output. Use
`npm run typecheck`, `npm test` and `npm run pack:local`; generated output is not
a second hand-maintained source tree.

The package version changes for the build/distribution boundary. Document codec 65
and wire 71 remain unchanged; no retained document or retry payload is migrated by
this work. A future type-driven semantic correction must be reviewed separately.

First-stage local evidence: exact `verify-qUBdPY` passes 4,960 runtime contracts,
40 internal checks and both workspace/installed-consumer strict type checks.
These do not qualify unconverted modules.

The static demo also builds the typed sources and resolves runtime export targets
separately from declaration targets. PR CI builds and tests the Pages output,
including a runtime import of the emitted protocol, so engine-only checks cannot
miss a broken demo import map.

## T2 continued — code indentation and plain-text edits

Code indentation now has one checked planner. Its port separates view reads,
command application and literal insertion; selected lines use a single document
view. The result explicitly retains both selection identities/direction and its
fallback gap. No-op and collapsed insertion keep their original result shapes.
PlainTextInsert is shared by field setup and boundary paragraph creation, and
DeleteCharacters requires at least one character identity. Neither contract claims
the complete rich-text/restoration command payload. Structural separators cannot
be passed as deletable character identities; existing runtime selection admission
remains mandatory.

Exact artifact `verify-rYZRZW` passes 4,960 contracts / 129 roots, 48 internal
checks, strict workspace/installed-consumer types and five freshly built demo
checks. The focused run passes 43 checks (including the import regression across
36 entries). A differential probe matches 1,136 exact indentation plans, selection,
state, Undo and rejection outcomes in body/cell code with Unicode, reversed
selections and literal tabs. Four compile obligations cover impossible shapes;
no runtime cases were added or removed. General Enter/Delete/replacement and the
complete retained-state/session migration remain unfinished. Codec 65 / wire 71
unchanged; draft only, no deployment or registry publication.

## T2 continued — retained join contributions

Join target capture, grammar selection and author contribution mutation are checked.
The retained record distinguishes implicit list grammar from prose grammar requiring
a parent identity. Creation and activity commands are separate; activity must name
its contribution. The mutation port can write only join ownership, not projection
inverses or family layouts. One parent lookup replaces repeated prose-target reads.
The legacy join ledger delegates these operations and retains the still-unmigrated
projection/admission algorithms; there is no duplicated ownership implementation.

Exact artifact `verify-Syq9mI` passes 4,960 contracts / 129 roots, 48 internal
checks, strict workspace/installed-consumer types and five demo checks. The focused
run passes 199 checks (import regression: 37 entry paths); a probe matches 220 exact
target/grammar/contribution/activity/rejection results and records. Five compile
obligations cover missing parent/creator/owner and invalid mutation access. No runtime
cases were added or removed. Full join projection, retained conversion and session
migration remain open; codec 65 / wire 71 unchanged, draft only and undeployed.

## T2 continued — literal code paste planning

Code paste eligibility, automatic language batching and result preservation have a
checked planner. The batch tuple requires language before text; no-op replacement
cannot create a language-only action. Literal/strict flags are required at the
replacement port. Supported new language choices are bounded, while legacy local
marks are explicitly opaque and forwarded unchanged. Replacement result metadata
is preserved generically; this does not claim the complete replacement command model.
The JS adapter supplies operation envelopes and the existing replacement/apply paths.

Exact artifact `verify-NwIFWi` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 89 checks (import regression: 39 paths). A probe matches 480 exact paste,
language, selection, state, Undo and rejection outcomes. Four new compile obligations
reject unsupported language, reversed batch order, nonliteral settings and no-op
batch payloads. No runtime cases were added or removed. Full replacement and
retained/session migration remain open; codec 65 / wire 71 unchanged, draft only.

## T2 continued — displayed paragraph join planning

Paragraph-join planning uses one checked read view for destination validation,
adjacency and source capture. Canonical retained joins and displayed-source joins
have separate command shapes. Displayed joins retain left/right source windows
whose interior edge is null; the ownership/projection adapters still validate them
at runtime. Only text selections and forward/backward directions reach this planner.
It preserves the caret and verifies both anchors resolve into the resulting joined
paragraph. Missing projected sources require review rather than passing undefined
identities into model commands.

Exact artifact `verify-F6p3vW` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 179 checks (import regression: 41 paths). A probe matches 288 exact plans,
anchors, states, Undo and rejection results across body/cell paragraphs and code
barriers. Four compile obligations cover wrong selection/direction, invalid source
edge and activity-vs-join confusion. No runtime cases were added or removed.
Full projection, replacement and retained/session migration remain open; codec 65 /
wire 71 unchanged, draft only.

## T2 continued — shared literal search pipeline

Literal preparation/scanning and synchronous/cooperative draining are checked.
Generator yield checkpoints are distinct from completed prepared data/results;
prepared boundary maps are readonly to consumers. One boundary-map lookup replaces
separate has/get reads. Runtime query admission still accepts unknown and validates
single-line strings. The Unicode 17 table is unchanged, now typed as a readonly
mapping with its original Unicode License V3 notice preserved. Its public search
subpath exports generated declarations and runtime from the same implementation.

Exact artifact `verify-H85hc2` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 47 checks (import regression: 42 paths). A probe matches 8,023 exact Unicode
table, matching, generator-yield and rejection outcomes. Four public compile
obligations cover raw/prepared confusion, mutation, yielded/completed confusion and
unawaited results. No runtime cases were added or removed. Replacement planning and
complete retained/session migration remain open; codec 65 / wire 71 unchanged.

## T2 continued — replacement review admission and preparation

Replacement envelope admission leaves target witnesses unknown until a fresh read
matches them. Replace One requires exactly one target; code witnesses require a
language (including absent-as-null), while prose/field witnesses exclude that field.
Prepared commands insert against live reviewed identities then finish with one
nonempty deletion claim. Origin endpoints remain attached to their insertion parts.
The mark-property helper is shared with formatting; witness lookup occurs once per
target, inserted code-point length once per replacement, and nonempty proofs avoid
copying character arrays. JS supplies traversal and model reads only.

Exact artifact `verify-FZXydn` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 51 checks (import regression: 44 paths). A probe matches 2,460 exact matches,
witnesses, commands, origin records and rejections. Five compile obligations cover
single-target cardinality, witness language variants, deletion ordering and untrusted
target access. No runtime cases were added or removed. Full public review/text reducers and
retained/session migration remain open; codec 65 / wire 71 unchanged, draft only.

## T2 continued — replacement review command

The review command uses checked options and results: Replace One requires a stable
block/first-character target, Replace All excludes a single-target selector, and a
non-null review guarantees a nonempty preview. The preview and changed-count are
built in one pass; the nonempty tuple is constructed directly without an unchecked
cast or extra sliced arrays. Model reads/traversal remain an explicit JS adapter;
review admission and replacement preparation share the checked implementation.

Exact artifact `verify-NovHG2` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 51 checks (import regression: 46 paths). A probe matches 1,680 exact One/All
review, preview, no-op and rejection results. Four compile obligations cover missing
or extraneous target, mixed identities and empty previews. No runtime cases were
added or removed. Full text reducers, retained projection/conversion and session
migration remain open; codec 65 / wire 71 unchanged, draft only.

## T2 continued — Undo identity payloads and shared nonempty checks

Identity Undo encoding now separates expanded IDs from nonempty compressed spans.
Formatting activity requires its contribution and active flag; generic results
preserve caller origin metadata and fallback identity subtypes. Expanded internal
inverse IDs may be empty, distinct from authored nonempty deletion commands.
A shared nonempty guard replaces repeated casts in block selection/movement,
table deletion and replacement matching without copying arrays. The recursive
Undo dispatcher, storage validation and replacement merging remain explicit JS;
this slice does not certify the complete inverse grammar or persisted state.

Exact artifact `verify-pbN9eZ` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 140 checks (import regression: 49 paths). A probe matches 632 exact encoding,
expansion, nested-batch and metadata outcomes. Five compile obligations exclude
mixed representations, empty compressed spans, missing ownership, unsupported
commands and mutation of validated span arrays. No runtime cases added or removed.
Codec 65 / wire 71 unchanged; remaining migration and final qualification stay open.

## T2 continued — retained Undo storage validation

Undo storage validation is now checked TypeScript with a narrow readonly state
capability. Retired epochs and inverse payloads enter as unknown; checking spans
and retirement does not certify the complete command grammar. Nested batch
children are checked individually without an `any` payload or assertion cast.
Malformed batch collections now receive an explicit stored-Undo error instead of
an incidental forEach TypeError. The existing packed-Undo persistence contract
also covers that rejection. Recursive encoding/dispatch and replacement merging
remain legacy boundaries.

Exact artifact `verify-3vVUmn` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 16 checks, including 100,000-word growth and reload. A probe matches 2,232
storage-validation outcomes; five malformed-batch shapes confirm the deliberate
error improvement. Three new compile obligations prevent treating validated
storage as executable inverses, using a nonnumeric epoch or mutating effects.
No runtime cases added or removed; the existing trust-boundary case gains malformed
batch assertions. Codec 65 / wire 71 unchanged; draft only, migration remains open.

## T2 continued — shared formatting command planning

Text and cell formatting share one checked planner. Toggle/clear controls accept
no value; color, highlight and link options require their corresponding payload or
explicit null. Captured identities and historical marks remain readonly. Formatting
summaries normalize the first comparison value once and reuse the mixed-state
result, preserving short-circuit rejection behavior and the original stored value.
The shared mark-property reader replaces duplicate discrimination. The JS adapter
only combines the prepared command with the legacy operation/state application.
Complete formatting admission and effect execution remain separate boundaries.

Exact artifact `verify-DeCAkC` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 58 checks (import regression: 52 paths). A probe matches 6,084 exact summaries,
commands, no-ops and rejections. Six compile obligations cover option/value mismatch,
missing values and readonly identity results; no runtime cases added or removed.
Codec 65 / wire 71 unchanged; final migration and product qualification stay open.

## T2 continued — stable text-format targets

Text formatting now uses a checked selection/read capability. Captured display
IDs are resolved to backing characters; later peer insertions are excluded,
deleted targets skipped and code handled separately. One lazy document view per
query replaces two acquisitions per found character. Per-block text reads remain
cached, using one lookup rather than repeated has/get. Returned atoms are readonly
formatting targets, distinct from raw backing atoms with unknown marks. Missing
source nodes or inconsistent text reads fail with ReviewRequired rather than
passing undefined targets downstream. Full projection/model reads stay in JS.

Exact artifact `verify-ck2rTw` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 58 checks (import regression: 54 paths). A probe matches 869 exact target and
range-rejection outcomes and verifies at most one view per query; two inconsistent
read capabilities fail closed. Three compile obligations reject cell selections,
unvalidated mark readers and target-list mutation. No runtime cases added or
removed. Codec 65 / wire 71 unchanged; remaining migration stays open.

## T2 continued — shared host formatting vocabulary

Formatting options and readonly summaries now have one canonical public type
vocabulary under the existing types entry. The checked planner imports it and
retains its internal type re-exports. Hosts can type controls without importing
private model state or copying option unions. This adds no runtime API or complete
session/command certification. Two installed-consumer compile obligations cover
property/value mismatch and readonly captured targets.

Exact artifact `verify-MuSSEm` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. This is a type-only
extraction; runtime cases and codec 65 / wire 71 remain unchanged. The existing
formatting behavior and targeting contracts remain the evidence for runtime logic.

## T2 continued — whole-cell formatting targets and commands

Whole-cell formatting now has a checked topology/read capability and command
preparation. One flattened cell list supplies both traversal and count. The
collector retains its existing code-inclusive policy; text-range formatting still
skips code. Shared inline preparation owns command construction. CellFormatOptions
excludes link editing at the public type boundary, while the existing runtime
link rejection remains before selection resolution for JavaScript callers.
The JS adapter only supplies grid/text reads and applies the prepared operation.

Exact artifact `verify-45nBN6` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 47 checks (import regression: 56 paths). A probe matches 1,412 exact targets,
commands, no-ops and rejection-order outcomes. Two internal and one installed type
obligation cover text/cell selection and link exclusion. No runtime cases added
or removed. Complete retained projection and session migration remain open;
codec 65 / wire 71 unchanged, draft only.

## T2 continued — retained merged-language defaults

Merged-language resolution now uses a checked origin/owner capability. Origins
are nonempty and references distinguish blocks from conversions. A derived read
default is readonly and cannot be assigned as a persisted ownership ledger.
Generic results preserve metadata; records without merged origins retain identity.
The traversal lazily copies the caller's ancestor set once, unwinds its own path
in finally, and allows shared sibling origins without confusing them with cycles.
Malformed empty origins fail explicitly rather than through incidental indexing.
Conversion ownership/admission and writes remain explicit JS boundaries.

Final exact artifact `verify-zZYVG5` passes 4,960 contracts / 129 roots, 48 internal
checks, strict workspace/installed-consumer types and five demo checks. The focused
run passes 83 checks (import regression: 58 paths); 1,405 exact inherited/local/
automatic/cyclic language and caller-set outcomes match. Four compile obligations
cover empty origins, malformed references, persisted-ledger confusion and projection
mutation. No runtime cases added or removed. The final artifact includes readonly
projection construction; the earlier intermediate run is not the delivered package.
Codec 65 / wire 71 unchanged; complete retained/session migration remains open.

## T2 continued — retained language-owner references

Language-owner traversal now uses a checked read capability. Stored references
remain unknown until each hop validates kind/id and rejects extra fields. Block
and conversion targets retain their separate code checks; missing owners and
cycles retain the existing errors. Returned records preserve identity. The host
provides lookups and a non-returning failure operation; no complete retained
schema is claimed. The JS conversion adapter supplies graph access only.

Exact artifact `verify-qtqQBh` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 119 checks (import regression: 59 paths); 612 exact reference-validation,
missing-target, cycle and identity outcomes match the previous implementation.
Three compile obligations reject unchecked reference access, scalar owners and
failure callbacks that return. Runtime case counts, codec 65 and wire 71 remain
unchanged. Retained conversion/write and session migration remain open.

## T2 continued — conversion source membership

Conversion origin reads, subset selection and admission now share a checked
implementation. Admitted origins have nonempty block-identity sources; unknown
saved origins remain unknown until membership, uniqueness and exact window
coverage pass. Projection capabilities reuse the existing retained source/window
vocabulary and expose readonly mappings. Scoped/direct tree reads stay in the JS
adapter. Capture filters origins once and reuses one scope set and retained
ledger read across selected bases, removing repeated projection/filter work.

Exact artifact `verify-wSCWu6` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 330 checks (import regression: 61 paths); 816 exact projection, filtering,
admission and failure outcomes match. Four compile obligations cover empty claims,
unvalidated saved data, readonly ownership and identity/offset confusion. Runtime
cases are unchanged. Complete conversion/reducer/session migration remains open;
codec 65 / wire 71 unchanged, draft only.

## T2 continued — retained conversion placement

The placement query is now a canonical TypeScript implementation using shared
node topology, block identities and conversion origins. Projected records retain
unrelated metadata without claiming relocated scopes keep narrower literal types;
the returned ledger/origins are readonly. A missing root fails explicitly.
First numbering records are indexed once and each original claim's location is
resolved once per synchronous query. No cache survives that query. Origins group
by scope in insertion order; unchanged entries retain their original identity.

Exact artifact `verify-RmUnt9` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 330 checks (import regression: 62 paths). A 600-schedule probe matches exact
placement, fallback, metadata and identity outcomes; its counted topology reads
fall from 15,710 to 9,250 on that same synthetic workload, not a browser latency
claim. Four compile obligations cover readonly projections and source/item identity
confusion. Runtime cases and codec 65 / wire 71 remain unchanged. Complete
conversion/reducer/session migration remains open.

## T2 continued — retained conversion numbering

Conversion numbering now has one canonical checked implementation. Capture,
review admission, displayed marker progression and retained-slot filtering share
existing block, source-window, list-presentation and boundary-family types.
Unknown basis records become nonempty readonly slots only after shape, source,
fence, overlap and review checks. Capture callbacks retain their concrete state
capability. Displayed markers use the existing discriminated numbered/bullet type.

Admission and retention use the same query-local source-partition reader, reusing
family enumeration and partition arrays within a call. Marker comparison uses
its checked scalar type instead of JSON serialization. Missing topology targets
and fences fail explicitly; persisted-data validation remains runtime behavior.

Exact artifact `verify-6yOT2n` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 330 checks (import regression: 63 paths); 1,512 exact capture, admission,
review, numbering and retention outcomes match, preserving retained slot identity.
Four compile obligations cover unvalidated basis data, item/replica confusion,
readonly extents and invalid marker kinds. No runtime cases added or removed.
Codec 65 / wire 71 unchanged; complete conversion/reducer/session migration is open.

## T2 continued — list-source traversal and selection

List source capture/selection, text sections and retained-item membership now
share one checked traversal. Active queries validate live list grammar; retained
queries deliberately include hidden descendants without authorizing edits. Whole
scope selection walks each subtree once, reuses captured leaves, indexes sibling
positions once, and checks contiguity without repeated index searches. Sections
are nonempty and selected/retained results are readonly. Malformed missing/cyclic
retained trees fail explicitly instead of incidental access or recursion failure.
Display-shell construction and joined-source projection remain JS boundaries.

Exact artifact `verify-reHBbf` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 330 checks (import regression: 65 paths); 816 exact rich/nested/partial/
contiguous/hidden-retained outcomes match. The same probe counts 4,448 child reads
instead of 6,056; this is a synthetic read count, not browser latency. Three compile
obligations cover replica/source confusion and mutation of query results. No
runtime cases added or removed. Codec 65 / wire 71 unchanged; migration stays open.

## T2 continued — joined list-source projection

Joined-source ordering now lives beside the checked list-source queries, reusing
existing join/cut capabilities and readonly conversion projections. Hidden source
identities map to a live display owner; inconsistent projected owners fail
explicitly. Reverse traversal no longer copies the join list, and source groups
use one lookup each. Published source ordering is readonly; the projection builds
its own local ordering array rather than mutating a query result. Display-shell
construction remains an explicit JavaScript boundary.

Exact artifact `verify-RiJ7oU` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 330 checks (import regression unchanged at 65 paths); 896 exact joined
ordering/ownership, missing/outside-marker and invalid-live-source outcomes match,
with input state unchanged. Three additional compile obligations cover required
join capabilities, source/replica identity and readonly ordering. Runtime cases,
codec 65 and wire 71 are unchanged; complete migration remains open.

## T2 continued — typed list display fragments

Display fragment construction now has one canonical TypeScript implementation.
Empty results have a null identity and cannot claim continuation; nonempty results
carry a block identity. Readonly virtual containers and list markers reuse existing
topology/presentation types. Generated collision-checked IDs are display identities,
not admitted serialized input. One traversal carries original/selected first-leaf
identities upward, replacing repeated leaf walks for partial ancestors. Stored
text/media IDs, unrelated metadata and shallow shell freezing are preserved.
Missing/cyclic trees and missing markers fail explicitly. Full list-run assembly
remains an explicit JS boundary.

Exact artifact `verify-TjXTfg` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 330 checks (import regression: 66 paths); 6,144 exact fragment identity,
content, continuation, marker and collision outcomes match, including metadata,
serialization order, frozen shells and unchanged source state. Four compile
obligations cover empty identity use, replica/source confusion, impossible empty
continuations and mutation. Runtime cases and codec 65 / wire 71 are unchanged;
complete migration and qualification remain open.

## T2 continued — typed list-run assembly

List-run assembly is now a canonical TypeScript implementation; conversion-scope.js
is only its bridge. It consumes checked source selection, numbering and fragments,
and returns readonly numbered/bulleted runs with valid starts. Temporary builders
are separate from published arrays. Empty fragments and missing markers reject
explicitly. Placement indexes preserve source order and eliminate repeated full
scans for each item/leaf; boundary events are deduplicated with a set.

Placement input is explicitly a read capability: resolved gap records can retain
historical target/side fields. It must not be mistaken for a new placement command
with exclusive alternatives. The implementation preserves this existing behavior.

Exact artifact `verify-2sjKrc` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 330 checks (import regression remains 66 paths); 1,728 exact run, numbering,
interruption, historical-gap, collision and rejection outcomes match, including
serialization order, frozen runs and unchanged input. Four compile obligations
cover replica roots, missing numbered starts and mutation of published results.
Runtime cases and codec 65 / wire 71 unchanged; broader conversion/reducer/session
migration and final qualification remain open.

## T2 continued — typed section-conversion preparation

Code and Body section preparation now share a checked capture module with distinct
ports and result types. Code conversion requires prose parts plus a nonempty
preserved code/image barrier; Body conversion allows no preserved barriers and may
decline the multi-block path. Parts cannot target the wrong output kind. These are
capture capabilities, not the complete admitted command or retained effect grammar.
The existing authority validators and reducers remain in place.

Code capture reads display layout once, indexes selection positions and uses set
membership for preserved blocks. Body capture compares scalar block identities
without serialization. Origin-scope queries now require only scope fields; callers
must still provide full source membership to origin admission and subset operations.

Exact artifact `verify-17JS2x` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused run
passes 163 checks (69 import paths). A temporary differential probe passes 4,824
capture/no-op/preservation/loss/rejection outcomes against the prior implementation;
layout reads fall from 3,792 to 3,216 in that synthetic workload, not a browser
latency measurement. Four negative compile obligations and a positive scope-only
query cover the new capabilities. Runtime cases and codec 65 / wire 71 unchanged.
Full section admission, effects and the broader migration remain unfinished.

## T2 continued — checked section-conversion admission

Body/Code section validators now delegate to one canonical checked admission module.
Incoming envelopes and nested entries remain unknown until checked; the nested
conversion validator is a required host capability. Display-source lookup and
contiguity checks use indexes, while scalar identity comparisons replace serialized
array comparisons. The module checks selection/order without claiming to certify
the complete nested command or persisted effect grammar. Execution still uses the
existing authority/reducer path. Malformed null nested records now reject with an
explicit validation error instead of an incidental property-access TypeError.

Exact artifact `verify-BTu7rJ` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 163;
import initialization: 70 paths. A temporary differential probe covers 2,028 cases,
including 60 malformed-input rejections; valid and semantic-rejection outcomes
match the prior implementation and payloads remain unchanged. Four compile
obligations protect unknown payloads, required nested review, owner identity and
readonly retained state. Runtime case count and codec 65 / wire 71 unchanged.
Capture/admission are checked; full conversion effects, session and app migration
remain unfinished, with no deployment or stable SDK claim.

## T2 continued — retained conversion membership and formatting review

Retained membership, formatting-loss capture and reviewed-loss comparison now use
one checked content module. Membership requires only topology/source projection;
loss capture additionally requires retained spans and stored formatting reads.
Historical source claims stay distinct from their current display owners. Source
order is indexed once, loss capture reuses its projection, and stable formatting
keys are reused for review sorting. Raw review input remains unknown until nested
conversion admission succeeds; the complete conversion grammar remains separate.

FormattingAtom now lives in the shared formatting vocabulary, reused by text/cell
formatting, replacement reads and conversion review. Its previous command-module
type export remains compatible. No historical mark normalization is introduced.

Exact artifact `verify-fBH2VJ` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 163;
import initialization: 71 paths. The unchanged import regression caught an eager
cyclic-import read in the initial adapter; deferred method binding fixes that issue
on the verified source. A temporary probe matches 8,784 membership, joined-span,
compact-witness and review outcomes, including serialized ordering; projection
reads fall from 4,176 to 3,168 in that synthetic workload. Four negative compile
obligations plus topology-only membership demonstrate minimal read authority.
Runtime cases and codec 65 / wire 71 remain unchanged. Complete conversion/effect,
session and app migration is still open; nothing is deployed or published.

## T2 continued — list-conversion capture and admission

List-to-code preparation and outer admission now share a checked plan module.
Captured commands require nonempty Code-targeting parts and a true-only partial
selection flag. Existing topology, scope selection and numbering types are reused.
Nested commands still enter as unknown and require review before their retained
membership can be read. Numbering admission accepts unknown source witnesses,
matching its existing per-witness runtime validation instead of requiring callers
to pretend untrusted input was already checked.

Admission reviews each part once and reuses source membership for selection/order
checks; intervening queries are readonly. Capture and existing nested execution
remain responsible for their original checks. No authority assertion is removed.
Exact artifact `verify-5m3KZm` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 413;
import initialization: 72 paths. A temporary probe matches 552 exact capture,
partial-selection, numbering, ordering and rejection outcomes without mutating
state. Nested review calls decrease 484 to 340 and membership calls 404 to 260 in
that workload, not a whole-editor performance claim. Four compile obligations
replace adding runtime cases for impossible command shapes. Codec 65 / wire 71 and
runtime case counts unchanged; complete conversion/effect/session migration remains
open. Draft only; not deployed, merged or published.

## T2 continued — shared source-window and fence queries

Conversion source-window capture and boundary IDs now live in the existing typed
source-edge module. The conversion module re-exports them without duplicate logic.
Displayed-family queries require a layout; retained source lookup/membership needs
only family metadata. The distinction is deliberate: inactive cuts may retain a
source without displaying its block. Lookup order and serialized cut/seed IDs are
unchanged. Raw source-fence validation now narrows unknown properties directly,
removing its Record assertion; missing retained cuts fail explicitly.

Exact artifact `verify-WSiMAf` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 413;
import initialization remains 72 paths. A temporary probe matches 5,120 exact
window, boundary, inactive/display membership and family-identity outcomes without
mutating state. Four negative compile obligations protect layouts, block identities,
readonly extents and boundary prefixes; membership accepts family-only readers.
Runtime case counts and codec 65 / wire 71 unchanged. Full conversion/effect/session
migration remains open. Draft only; no merge, deployment or publication.

## T2 continued — typed conversion join compatibility

A checked readonly query now determines whether retained conversion styles can
share a display join. It groups parent/scope queries once and indexes the latest
contribution per source, replacing repeated filtered scans and cloned contribution
records. The established semantics remain: active non-retired contributions win
in ledger order, scoped source owners override earlier projections, compatible
Body styles may join, and independent Code owners retain their boundaries. This
query grants no authority to change text, boundaries or contribution ownership.
An invalid projection with no selected source style now rejects explicitly.

Exact artifact `verify-97ddnc` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 432;
import initialization: 73 paths. A temporary probe covers 3,841 source/style outcomes,
including the explicit empty-style rejection; the other outcomes match exactly and
input remains unchanged. Four compile obligations protect block/owner identity,
required retirement checks and readonly topology. Runtime cases and codec 65 /
wire 71 unchanged. Complete conversion/effect/session migration remains open;
this checkpoint is not merged, deployed or published.

## T2 continued — typed remembered-language ownership

The existing language-owner module now also owns checked extent matching and
remembered-language lookup. Native block records and conversion contributions use
distinct identity shapes; only conversion records read retained membership. The
lookup walks the ledger backwards without copying it and caches resolved extents
within that one read. Released candidate extents are still skipped, while errors
from a resolved owner's extent still propagate. Whole/subset membership and native
code-family fallback retain the previous semantics; no language history is cloned.

Exact artifact `verify-53Yq4k` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 185;
import initialization remains 73 paths. A temporary probe matches 3,360 exact extent,
owner, native fallback and error outcomes; membership reads decrease 2,240 to 2,148
in that synthetic workload. Four compile obligations protect identity shapes,
source-block use, membership authority and nullable remembered results. Runtime
case counts and codec 65 / wire 71 unchanged. Full conversion admission/effects,
session and app migration remain open. No merge, deployment or publication.

## T2 continued — explicit conversion command shape boundary

Structural text-conversion admission now has a canonical checked implementation.
Its UnreviewedConversionShape distinguishes Code/Body edges and loss fields,
nonempty source windows and mutually exclusive single/shared bases. It validates
raw window identities and loss-witness structure, while preserving the original
payload. The parent remains a raw string and formatting values/character IDs are
not misrepresented as certified current content. Full semantic ownership and
fresh-loss comparison still run afterward in the existing authority path.

ConversionReviewSource.loss now stays unknown before comparison with current
content. Captured list parts retain their narrower generated loss type. This is a
correction to type authority, not a serialized input or behavior change.

Exact artifact `verify-Zo3CSD` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 133;
import initialization: 74 paths. A temporary probe matches 18,014 exact structural
admission outcomes, rejection precedence and unchanged payloads. Six compile
obligations reject premature parent/character certification, Code boundary edges,
Body loss, conflicting bases and unreviewed loss use. Runtime case counts and
codec 65 / wire 71 unchanged. Full semantic conversion/effect/session migration
remains unfinished; this is still an unmerged, undeployed, unpublished prototype.

## T2 continued — checked original conversion ownership

Basis lookup and original-owner admission now share a checked module. Its retained
read capability is separate from the stricter authored-command shape. Lookup keeps
first-match behavior and explicit missing references. Admission validates original
scopes/groups, counts each root's membership once, and lazily reads direct source
ownership once. Scoped sources still require exactly one original owner; direct
sources in cross-origin styles require none. No contribution or source is mutated.

Exact artifact `verify-OioTwW` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 362;
import initialization: 75 paths. A temporary probe matches 12,960 exact basis,
overlap, scope, first-match and rejection outcomes without changing input. Direct
projection reads decrease 2,194 to 1,848 in that workload. Four compile obligations
cover missing roots, source/owner identity and readonly query output. Runtime case
counts and codec 65 / wire 71 remain unchanged. Full conversion language admission,
effects, session and app migration remain unfinished; no merge/deploy/publication.

## T2 continued — checked remembered-language admission

Remembered-language source/origin admission now has a checked input and a required
recursive-admission port. Unreviewed child windows remain unknown until that port
runs full conversion admission. Source coverage, first-match basis scopes and the
serialized child-section field order remain unchanged. Basis scopes are indexed
once per review instead of repeatedly searching the retained ledger.

Exact artifact `verify-DuP99i` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 185;
import initialization: 76 paths. A temporary probe matches 3,600 exact outcomes,
recursive serialized sections and unchanged inputs; ledger reads fall 160 to 64
in that workload. Four compile obligations protect unreviewed windows, required
recursive admission, nonempty sections and the read-only input. Runtime case counts
and codec 65 / wire 71 are unchanged. Full effects/session/app migration remains
open; this remains a draft prototype without merge, deployment or publication.

## T2 continued — checked retained conversion envelopes

Stored-ledger review distinguishes validated identity/lifecycle envelopes from
unreviewed semantic fields. Active, nonretired entries still require full command
admission; inactive/retired entries retain their existing lifecycle rules. The
numbering phase groups source windows once, including inactive group members,
rather than rescanning the ledger for each witness. Layout checks and rejection
order are preserved. These envelopes do not certify complete stored commands.

Exact artifact `verify-3UYk5J` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 199;
import initialization: 77 paths. A temporary probe matches 2,184 exact lifecycle,
numbering, malformed-envelope and failure-order outcomes without changing input;
ledger reads fall 4,232 to 2,184. Four compile obligations cover unknown semantic
fields, explicit lifecycle state, readonly envelopes and required lifecycle review.
Runtime case counts and codec 65 / wire 71 are unchanged. Full effects/session/app
migration remains open; no merge, deployment or publication.

## T2 continued — typed conversion effects and inverses

The conversion reducer now separates adding a reviewed contribution from toggling
an existing contribution. The toggle branch requires a found retained entry before
reading its active state; the adding branch retains current-content review before
any child effect. Child effects distinguish exterior boundary holds from formatting
clears. A batch inverse must begin with the conversion's own activation inverse.
The legacy adapter supplies storage and conflict construction explicitly.

Exact artifact `verify-S9gUBi` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 199;
import initialization: 78 paths. A temporary probe matches 1,664 exact effect,
inverse-order, serialized-ledger, cloning and rejection outcomes. Four compile
obligations cover explicit activation, first inverse, clear-only formatting and
readonly retained entries. Runtime case counts and codec 65 / wire 71 unchanged.
This types one reducer, not the complete command/session/persistence grammar.
The prototype remains unmerged, undeployed and unpublished.

## T2 continued — typed conversion display assembly

The final grouping phase now indexes the winning effect per source once, retains
native code-family lookups for its own call only, and uses a set for original child
membership. Its typed inputs separate source identities, conversion effects and
virtual nodes; readonly output retains owned separators and conversion metadata.
The preceding list-scope projection and final display-join reducer remain separate
migration boundaries. Ownership semantics and serialization order are unchanged.

Exact artifact `verify-6MWbeQ` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 199;
import initialization: 79 paths. A temporary probe matches 13,824 exact display,
separator, virtual-metadata and serialized outcomes; native-family reads fall
5,600 to 4,000. Four compile obligations cover block identities, text-only targets,
readonly membership and family identity results. A synthetic 2,000-block/100-effect
assembly measurement was about 10.21 ms before and 0.24 ms after; this is not an
end-to-end performance qualification. Runtime case counts and codec 65 / wire 71
are unchanged. Wider engine/session/app migration remains open; no deployment.

## T2 continued — reuse conversion source membership

Display effects now compute source membership once and derive both raw and
projected sets from that result. The checked helper lives beside display assembly,
preserves retained metadata and permits unresolved owner lookups without falsely
certifying them as block identities. Its result is readonly; no cache survives a
projection call. An unused legacy identity import was removed.

Exact artifact `verify-qiog97` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 199;
import initialization remains 79 paths. A temporary probe matches 800 exact effects,
including duplicate members, missing owners and retained metadata. Membership reads
fall 4,500 to 2,250. Two additional compile obligations reject replica membership
and mutation of projected sets. No new runtime test family or module was added.
Codec 65 / wire 71 and runtime case counts are unchanged. Full scope/effect/session
and app migration remains open; this is an unmerged, undeployed prototype.

## T2 continued — typed retained source membership

Language/Undo membership uses the checked retained-window query beside source-edge
admission. It explicitly includes inactive cuts, unlike active editing admission.
The query indexes first-match families/cuts/blocks within its call, preserves source
visibility and historical fence behavior, and leaves live-parent admission with
the caller. Invalid missing cut records use the shared descriptive cut lookup
error rather than an incidental property-access error. Conversion envelope/effect
read types now reuse the shared Contribution identity/lifecycle definition.

Exact artifact `verify-whuqJq` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 199;
import initialization remains 79 paths. A temporary probe matches 7,200 exact
retained-window results including inactive cuts, duplicate identities, missing
fences and source visibility, without input mutation. Four compile obligations
cover complete fence sides, block identity, visibility capabilities and readonly
cut ordering. No runtime test family or module was added. Codec 65 / wire 71 and
runtime case counts are unchanged; full command/session/app migration remains open.

## T2 continued — checked Enter witnesses and language-origin capture

Logical Enter admission now has a checked raw-input boundary and requires the
resolver to return a block identity. It preserves resolution-before-witness-failure
order and permits an inactive conversion to witness an Enter authored before Undo.
Language-origin capture uses a selected-source set and typed capture callbacks,
preserving complete-paragraph selection and remembered-source/null behavior. Both
live in existing modules; the redundant legacy key validator was removed.

Exact artifact `verify-EqvdlO` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 332;
import initialization remains 79 paths. Temporary probes match 176 exact Enter
admission/failure-order cases and 1,920 language-origin capture/callback-order
outcomes. Four compile obligations cover resolved block identity, source membership,
remembered-language identity and readonly captured windows. Runtime case counts and
codec 65 / wire 71 remain unchanged. Capture/scope/session/app migration is still
open; no merge, deployment or publication.

## T2 continued — checked conversion capture

Selection-to-command capture now distinguishes a pending capture from its admitted
result. Pending windows cannot be treated as an admitted nonempty command; the
result retains a checked parent identity. Exterior windows coalesce without
mutating query-owned objects. Basis scopes use first-match lookup, and source order
is compared directly instead of serializing arrays. The adapter still performs
full shape/source admission; current formatting-loss review remains execution's
responsibility. Shared capture dependencies are bound once in the legacy adapter.

Exact artifact `verify-VWj4Zb` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 332;
import initialization: 80 paths. A temporary probe matches 1,728 exact capture,
coalescing, basis filtering, language-memory, admission/order and serialized
outcomes without input mutation. Four compile obligations separate pending/admitted
commands, block/replica selection, text-only targets and readonly source windows.
Runtime case counts and codec 65 / wire 71 remain unchanged. Scoped capture, display
scope assembly, session and broader app migration remain open; no deployment.

## T2 continued — typed scoped conversion capture

The checked capture module now also handles follow-up styles across original
converted list owners. It preserves complete display selection, separate original
roots, direct-source checks and ordered capture contexts. Membership/original-owner
lookups are reused lazily within the call, so unrelated stale candidates are not
read eagerly. Retained-list eligibility is normalized to a boolean at the adapter.
An inconsistent missing original-ledger record now reports an explicit owner error
rather than relying on an undefined first entry.

Exact artifact `verify-Rqdm2q` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 332;
import initialization remains 80 paths. A temporary probe matches 4,608 exact scoped
capture, owner, ordering and failure outcomes. Membership reads fall 3,132 to 1,820;
direct projections fall 406 to 370. Two additional compile obligations require
concrete original scopes and block-to-block direct ownership. No runtime test
family or module was added. Runtime case counts and codec 65 / wire 71 unchanged;
list-group assembly/session/app migration remains open. No merge or deployment.

## T2 continued — checked original list-group assembly

Original conversion groups now have a checked assembly plan with required scope,
group and final numbering fields. Ordering and fallback numbering are indexed once
per query; overlap detection uses claimed raw sources instead of pairwise group
scans. Retained-item/numbering callbacks keep their ordering. Missing projected
owners remain explicit in this intermediate plan, rather than being asserted to
be displayed block identities. Final list rendering remains a separate boundary.

Exact artifact `verify-0wrKNi` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 332;
import initialization: 81 paths. A temporary probe matches 2,048 exact list-group,
overlap/numbering, retained-item, serialized and rejection outcomes. Ordering reads
fall 4,288 to 2,048; ledger reads fall 1,120 to 720. Four compile obligations cover
original scope/group, owner identities, required numbering and readonly members.
Runtime case counts and codec 65 / wire 71 unchanged. Full display coordinator,
session/app migration and final qualification remain open; no deployment.

## T2 continued — typed displayed text tokens

The existing display plan now assembles typed character and separator tokens.
Physical characters retain their source and character identities; synthetic
newlines carry boundary identities and cannot be treated as owned characters.
Hidden separators, metadata, ordering and non-text groups preserve valid behavior.
A malformed projected group missing its required boundary now rejects explicitly
instead of emitting a newline without a usable boundary identity.

Exact artifact `verify-UbZOA2` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 332;
import initialization remains 81 paths. A temporary comparison matches 1,024 exact
valid outcomes and checks the explicit missing-boundary rejection. Four compile
obligations cover newline-only separators, character identities, source block
identities and readonly output. Runtime test counts, codec 65 and wire 71 remain
unchanged. Full display coordinator/session/app migration remains open; no deployment.

## T2 continued — checked conversion display coordinator

The existing display module now coordinates active styles, retained list ownership,
container homes, scoped ownership, virtual nodes, section movement and display
joins through typed readonly ports. One placed-ledger read replaces two identical
reads. Combining scope ownership now copies the borrowed map, preventing this
query from modifying another projection's result. Legacy placement/list reducers
remain explicit adapters; this is not a claim their implementation is strictly typed.

Exact artifact `verify-zWMlnu` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 286;
import initialization remains 81 paths. A temporary comparison matches 2,048 exact
layout, placement, retirement, virtual-node and failure outcomes. Main ledger reads
fall 4,092 to 2,046 and borrowed ownership maps remain unchanged. Four compile
obligations cover block placement, owner identities, display-join results and
readonly projection input. No new runtime family/module; codec 65 / wire 71 and
runtime case counts unchanged. Legacy reducers/session/app migration remains open.

## T2 continued — reviewed list conversion execution

List admission now returns checked Code sections and nonempty numbering to the
executor. The executor consumes those same reviewed objects, preserving section
IDs, first-section marker ownership and reverse Undo ordering; unknown inputs
cannot reach the execution callback before all admission checks pass. Validation
wrappers retain their existing void return and errors. The shared nonempty mapping
helper replaces the local table-size implementation and preserves cardinality
without an unchecked result cast. No shape-only runtime test family was added.

Exact artifact `verify-2356Yf` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 215;
import initialization remains 81 paths. A temporary comparison matches 512 exact
admission/execution/rejection outcomes, callback order, original part identity and
reversed Undo batches; rejected inputs never execute. Four compile obligations
cover target, numbering cardinality, unchecked input and nonempty mapping. Codec
65 / wire 71 and runtime case counts unchanged; broader migration remains open.

## T2 continued — reviewed mixed-section execution and shared Undo batching

Mixed Code/Body section admission now returns a readonly nonempty sequence of the
reviewed parts. Execution uses that sequence instead of returning to the raw input.
The existing void validation APIs remain unchanged. List and mixed-section paths
share conversion section IDs, forward execution and reversed Undo batching in one
implementation. Complete outer selection review still precedes every write.

Exact artifact `verify-9Burwx` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 182;
import initialization remains 81 paths. Temporary comparisons match 2,028 exact
mixed-section outcomes and the unchanged 512 list outcomes, including failures,
callback order and original part identity. Three negative compile obligations and
one positive nonempty-result check cover readonly plans, empty batches and inverse
mutation. No runtime test family/module added; codec 65 / wire 71 and runtime case
counts unchanged. Retained query/session/app migration remains open.

## T2 continued — typed current and retained conversion queries

Conversion readers now distinguish current active membership from historical
source-window membership. Delayed language changes and retained scoped Body reads
keep inactive cuts; current selection reads still reject retirement. Queries
preserve first/last-match behavior, failure ordering and borrowed record identity.
The existing content module shares the retained membership implementation, without
asserting that these read capabilities certify the entire stored ledger.

The unchanged initialization regression caught an eager read of the cyclic legacy
conversionProjection binding. Its adapter now resolves that binding on invocation;
all 81 initialization paths pass. Exact artifact `verify-CGiwBs` passes 4,960
contracts / 129 roots, 48 internal checks, strict workspace/installed-consumer types
and five demo checks. Focused checks: 189. A temporary comparison matches 24,576
exact current/retained outcomes, including inactive cuts, missing/dead containers,
duplicate IDs and rejection order. Four compile obligations distinguish source
blocks, absent active owners, readonly membership and retained-state requirements.
Runtime case counts and codec 65 / wire 71 unchanged. Migration remains open.

## T2 continued — nonempty display groups and typed join projection

Displayed groups now require at least one physical block. The immutable document
reader preserves that tuple guarantee when copying/freezing groups, without a cast.
Display-join projection lives beside display assembly: private builders may update
hidden boundaries, while published groups remain readonly. Joins hide separators
without combining source ownership; inactive/retired entries retain their existing
filtering and last matching seam wins. A missing required internal boundary now
reports an explicit integrity error instead of an incidental property-write error.

Exact artifact `verify-YPPJXw` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 256;
all 81 initialization paths pass. A temporary comparison matches 2,048 exact valid
join projections, callback order, metadata and clone/identity outcomes, and checks
the missing-boundary rejection. Three compile obligations cover empty groups,
endpoint identity and readonly boundary metadata. No runtime test family/module
added; codec 65 / wire 71 and runtime case counts unchanged. Migration remains open.

## T2 continued — checked stored display-join envelopes

The shared ledger-review module now checks display-join identity, activity, kind,
exact outer fields and parent kind before lifecycle-specific source checks.
Inactive/retired edge payloads remain unknown; envelope admission does not certify
the complete endpoint grammar. Duplicate-ID and nested-review failure order remain
unchanged, and existing runtime validation is retained for persisted input.

Exact artifact `verify-d84gbw` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 256;
all 81 initialization paths pass. A temporary comparison matches 1,088 exact ledger
and rejection outcomes, including inactive/retired payloads and duplicate IDs.
Three compile obligations cover opaque nested input, readonly lifecycle state and
required endpoint review. No runtime test family/module added; codec 65 / wire 71
and runtime case counts unchanged. Migration and final qualification remain open.

## T2 continued — typed display-join effects and shared owned Undo shape

Display join creation and activation now have separate checked effect branches.
Creation reviews its source witness before holds/writes; activation requires an
existing contribution and respects restoration-first retirement. Both conversion
and display effects reuse ContributionToggle/ContributionInverse, requiring the
owner activation first in an Undo batch. Boundary-hold payloads reuse their existing
type. Historical admitted extents are not falsely asserted to have newly captured
exterior-null shape. Missing source families now raise an explicit integrity error.

Exact artifact `verify-8MF7bQ` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 256;
all 81 initialization paths pass. A temporary comparison matches 2,048 exact effect,
child-hold, state, Undo and rejection outcomes, plus explicit missing-family failure.
Three compile obligations cover activation, owner-first inverse order and inverse
kind. No runtime test family/module added; codec 65 / wire 71 and runtime case counts
unchanged. Capture/admission and broader migration remain open.

## T2 continued — typed display ancestry and capture

Display ancestry and join capture now use typed parent/projection/extent ports in
the existing capture module. Captured joins keep only each side's exterior cut,
matching the authored DisplayJoin type. Capturing creates separate extent values
instead of mutating a borrowed window; immutable/shared extent readers are safe.
An empty projected source sequence now has an explicit integrity error.

Exact artifact `verify-Jy4MSN` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 256;
all 81 initialization paths pass. A temporary comparison matches 3,072 exact
ancestry/capture outcomes and verifies frozen shared extents remain unchanged.
Three negative compile obligations and two positive exterior-null checks cover
review, source identity and read ownership. No runtime test family/module added;
codec 65 / wire 71 and runtime case counts unchanged. Endpoint/admission and broader
migration remain open.

## T2 continued — typed display endpoint and adjacency admission

A focused display-boundary admission module now owns edge syntax, source membership,
adjacency, source-origin compatibility and already-hidden-boundary checks. Raw
source strings stay distinct from resolved BlockIds; syntax checks do not falsely
certify the complete retained command. Missing projected owners reject explicitly.
The legacy display-boundary module now mainly binds checked capture, admission,
effects, projection and ledger review to the remaining graph adapters.

Exact artifact `verify-vQLSr4` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 256;
initialization now covers 83 paths, adding the admission module and its legacy
adapter to the existing regression. A temporary comparison matches 5,376 exact
shape/membership/adjacency/rejection outcomes and unchanged input, plus the explicit
missing-owner rejection. Four compile obligations cover opaque input, resolved
identities, required structural review and readonly endpoints. Runtime test family
counts and codec 65 / wire 71 unchanged; broader migration remains open.

## T2 continued — retained list eligibility and original-owner reads

Retained-list eligibility now consumes readonly topology and explicit contribution
lifecycle fields. It remains a boolean query, not certification of the original
list grammar. Original-owner lookup distinguishes the requesting projection from
stored entries, which may have different metadata. It extracts reference IDs once,
reads the ledger lazily, preserves borrowed identities and avoids repeated parent
reads. An unused scope helper import is removed.

Exact artifact `verify-PiYZcd` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 256;
all 83 initialization paths pass. A temporary comparison matches 1,024 exact
eligibility/lookup outcomes and callback order; node reads decrease from 198 to 180.
Five compile obligations cover lifecycle, readonly topology/results, required owner
identity and distinct view/stored metadata. No runtime test cases added or removed.
Codec 65 / wire 71 unchanged; broader migration remains open.

## T2 continued — checked conversion admission orchestration

Conversion command admission now has one checked pipeline in the existing shape
module. Origins, membership, available boundaries, ownership and language review
remain in their established order. Required review callbacks and readonly shared
membership prevent omitting a semantic stage or rewriting its input. The command
payload starts unknown; completion does not falsely certify the full persisted
state or narrow caller data to a stronger command grammar.

Exact artifact `verify-bJ3uFr` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 256;
all 83 initialization paths pass. A temporary comparison matches 1,152 exact
results, rejection/callback order, member-array identity and unchanged input.
Five compile obligations cover required ownership/language review, identity types,
readonly membership and unknown caller data. No runtime test cases added or removed.
Codec 65 / wire 71 unchanged; broader migration remains open.

## T2 continued — typed deletion claims and physical restoration effects

Semantic deletion claims and physical visibility masks now have separate readonly
records and command types. Physical restoration requires retained pieces, an erasure
boundary and its deletion owner; ordinary text insertion cannot substitute for it.
The effect reducer uses typed table writes and restoration batches, one mask-selection
pass instead of two, and the canonical identity iterator directly. Empty semantic
claims remain valid after filtering unknown/future identities. Reverse physical
restoration order and independent claim ownership are unchanged. Snapshot validation
remains a separate legacy boundary for the next slice.

Exact artifact `verify-ojC735` passes 4,960 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 383,
including the existing five-editor, overlapping-deletion, malformed-ledger and
replacement tests. All 85 initialization paths pass. A temporary comparison matches
8,192 exact state, inverse, callback, filtering and activity outcomes. Six negative
compile obligations cover identities, activation, restoration ownership and table
writes. No runtime cases added or removed; codec 65 / wire 71 unchanged.

## T2 continued — stored deletion ledger admission and consolidated guards

The deletion storage validator now starts with unknown claim/mask payloads, checks
record maps and owned restoration slices, and reuses the canonical backing-span
validator. It rejects four independently reproduced malformed inputs previously
accepted: claim/mask arrays and string-valued piece offsets/lengths. Empty historical
restoration batches and piece arrays remain no-ops. It does not certify the complete
inverse/anchor grammar. Mask order comparison uses scalar identities instead of
serializing both arrays; validated claims are traversed from one local collection.

Exact artifact `verify-SHEt7F` passes 4,956 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 379;
all 86 initialization paths pass. A temporary comparison matches 4,480 existing
state/error outcomes across both delivery orders, overlapping deletions and Undo.
The malformed-ledger test fails before and passes after the repair. Its five original
assertions are consolidated into one labelled case matrix with the four new cases:
four fewer test cases, with all original assertions retained. Four compile obligations
keep input unknown, ownership readonly and backing reads required. Codec 65 / wire 71
unchanged; valid persisted representation and runtime ownership rules are unchanged.

## T2 continued — checked code-language writes and retained metadata review

Code-language commands now produce an explicit write/no-op plan. A stale automatic
choice has no record to write; successful changes carry their owned language inverse.
The resolver retains the displayed conversion separately from its actual language
owner and reads the conversion once. A shared ProjectedLanguage type removes repeated
result declarations while preserving caller metadata. Retained language validation
reuses one local-metadata check and visits native/converted records separately,
avoiding the combined mapped array. It does not certify full stored-source grammar.

Exact artifact `verify-CcUUK1` passes 4,956 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. Focused checks: 135;
all 87 initialization paths pass. Temporary comparisons match 3,840 exact language
write/no-op/inverse/error outcomes (converted-record reads 2,560 to 1,920) and 3,528
stored-metadata/projection outcomes. Six compile obligations cover target context,
automatic revisions, write versus no-op results, owned inverses and partial admission.
Runtime case counts, codec 65 and wire 71 are unchanged; broader migration remains open.

## T2 continued — checked list command plans

Indent, outdent, Enter, Backspace and range Enter now share a strict planner with
explicit read/apply capabilities. No-op results cannot carry a replacement selection;
batches and selected items carry nonempty witnesses. The host still admits captured
display token IDs rather than treating them as certified physical character IDs.
One nonempty-array helper replaces three placement casts and an unchecked last-item
access. An unused finish-point branch and projection getter were removed. The
remaining JavaScript adapter defers cyclic model reads until command invocation.

The focused suite passes 537 checks and all 88 module initialization paths. A
temporary comparison against the previous planner matches 7,480 exact plans, saved
states, Undo outcomes and review errors across body/cell, nested, empty and rich
items, including forward/backward ranges. Six negative compile obligations replace
any need for new runtime shape tests. Existing behavior assertions are unchanged.
Exact installed artifact `verify-Gb5IWp` passes 4,956 contracts / 129 roots,
48 internal checks, strict workspace/installed-consumer types and five demo checks.
Codec 65 / wire 71 and behavior assertions are unchanged.

## T2 continued — retained cut ledger review

Cut identity, order, materialized blocks and structural retention holds now have a
strict validator whose input starts unknown. It checks only this ledger's contract;
flow regions and generated attachment grammar remain explicit legacy review stages.
One pass derives active blocks and home position, one pass reviews hold identities
and activity, and scalar comparison replaces serialized-array equality. List command
planning reuses the existing HoldBoundary contract instead of declaring it twice.

The existing corruption matrix now also rejects an array used as a cut map. This
assertion fails against the previous validator and passes with the repair; all four
original malformed cases remain. Test case count is unchanged. The temporary
comparison preserves 1,088 outcomes across Enter arrival orders, Undo, reload and
missing fields. Four compile obligations protect readonly state and avoid treating
partial review as complete family admission. Focused verification passes 291 checks
and all 90 initialization paths. Exact artifact `verify-DPNLfr` passes 4,956
contracts / 129 roots, 48 internal checks, strict workspace/installed-consumer types
and five demo checks. Codec 65 / wire 71 and valid stored representation are unchanged.

The first full types.92 verification (`verify-tRoxpd`) was deliberately interrupted
while running alongside app checks under severe local resource pressure. It is not
a passing artifact. Verification now limits concurrent test-file workers to two;
contract assertions and simulated peer schedules are unchanged.

## T2 continued — logical list containers and attachment reads

Continuation lookup and retained-suffix queries now have canonical strict
implementations. They expose only readonly topology, distinguish block identity
from replica identity, and return a nullable logical list item. The list planner
calls the pure typed suffix helper directly, removing an unnecessary host callback.
Both null and omitted owners preserve their previous runtime behavior.

Exact artifact `verify-5R5DUx` passes 4,956 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types and five demo checks. The focused suite
passes 575 checks including all 92 initialization paths; 5,184 temporary comparisons
preserve continuation/attachment results. Four compile obligations cover identity
and readonly/nullability constraints, without adding runtime cases. Codec 65 / wire
71 and stored representation are unchanged.

Verification now writes child output directly to its log file while running, so
already-written output survives interruption instead of remaining solely in a parent
buffer. A temporary success/failure/SIGTERM check confirms retained output and
unchanged exit-status enforcement; full package verification exercises the helper.


## types.94 — typed Undo neighbor storage

The canonical neighbor-storage implementation now has separate authored, stored
and decoded types. Authored witnesses contain BlockIds and cannot accept encoded
references; decoded values remain unknown until admission checks node identity.
The partial validator does not certify a full document. Legacy unversioned reads
retain their input identity, and retired node IDs remain valid witnesses.

Chunk interning enumerates the registry once. Tail-first chunk allocation stays
unchanged while append/reverse avoids repeated array prepending. Collision checks
still read the live registry because a copy-on-write callback can replace it.
No format/codec/wire change or historical pruning is introduced.

Five negative compile obligations replace the need for structural shape unit
cases; no runtime tests are removed. A temporary comparison matches 521 exact
results across chunk sizes, repeated interning, copy-on-write replacement,
malformed input and legacy identity. Full installed artifact `verify-IReVTZ`
passes 4,956 contracts / 129 roots, 48 internal checks, strict workspace and
installed-consumer types, all 93 initialization paths and five demo checks.
Flow-family validation and mutation are still JavaScript boundaries.


## types.95 — retained separated-placement admission

The placement check is now a canonical strict module accepting unknown input and
readonly node/chunk reads. It verifies optional wrapper placement, left-side home
identity, retirement and neighbor references without certifying the full flow
family. Direct single-child equality replaces JSON serialization; incremental
neighbor uniqueness checks avoid concatenating both decoded sequences. Three
negative compile obligations enforce the partial/read-only boundary.

A temporary comparison matches 1,267 admission outcomes. Seven existing flow
corruption cases now share a single base fixture; each mutation gets its own
JSON clone and retains its original expected error assertion. This reduces six
redundant runtime cases without dropping any invalid-input coverage. The focused
suite passes 65 checks. Exact installed artifact `verify-Fm6Fg4` passes 4,950
contracts / 129 roots, 48 internal checks, strict workspace/installed-consumer
types, 94 initialization paths and five demo checks. Codec 65 / wire 71 stay
unchanged. General flow-region validation and mutation are still JS boundaries.


## types.96 — flow-family admission

Flow pin/order/region validation now has a canonical strict implementation,
separate from the unchanged region mutation code. Unknown fields are reviewed
locally; the void return deliberately cannot be used as a complete family or
document certificate. It reuses separated-placement review. Order uniqueness
checks and active-cut/home-position calculation each use a single pass; direct
array comparisons replace JSON serialization, and wrapper assignment reuses the
active cut list. Two negative compile obligations protect partial admission.

A temporary comparison preserves 2,520 exact outcomes through split arrival
orders, independent Undo/Redo and malformed family mutations. An empty array
previously passed as a home-pin wrapper map; the tightened record guard rejects
it. The existing corruption matrix adds that assertion without adding a case.
The 49 focused checks pass. Exact installed artifact `verify-O600UO` passes
4,950 contracts / 129 roots, 48 internal checks, strict workspace and installed
consumer types, all 95 initialization paths and five demo checks.
Codec 65 / wire 71 and valid stored representation remain unchanged.


## types.97 — shared flow-family routing

The selection of a retained family for Enter or boundary activation now has one
typed implementation, shared by flow detection and execution. It preserves
generic family fields and reuses the creation-family, list-command and boundary
activation types. Enter resolves its stable position once rather than once for
each candidate family; activation and empty registries still do not resolve a
position. The flow/prose routing decision is checked; projection remains legacy.

Four negative compile obligations cover missing command fields, block/replica
identity and absent lookup results. A temporary comparison matches 1,557 routing
outcomes and checks resolver call counts. The 49 focused checks pass. Exact
installed artifact `verify-qDLATm` passes 4,950 contracts / 129 roots, 48 internal
checks, strict workspace and installed-consumer types, all 96 initialization
paths and five demo checks. Codec 65 / wire 71 remain unchanged.


## types.98 — complete flow-region construction

Flow region derivation now has one strict implementation and a discriminated
prose/list region type. Temporary container/member assembly is separate from the
published representation, so incomplete regions cannot be assigned to the final
region array. Shared topology and nonempty-array helpers preserve cardinality.
The final objects retain the existing JSON field order and node/cut identities.
Temporary-field cleanup and an unused node accessor are removed. Caller-owned
clones still receive pin/cut bookkeeping; this is not a complete family schema.

Five compile obligations reject incomplete list/prose regions, empty membership,
invalid prose home position and mutation of published members. A comparison
against states generated by the packaged types.97 baseline preserves 756 exact
region JSON/error outcomes across concurrent cuts, Undo/Redo and pin/history
variants. The 118 focused checks pass. Exact installed artifact `verify-Q0DDjd`
passes 4,950 contracts / 129 roots, 48 internal checks, strict workspace and
installed-consumer types, all 97 initialization paths and five demo checks.
Codec 65 / wire 71 and valid stored representation remain unchanged.


## types.99 — shared typed region placement preconditions

Execution's region placement review now consumes the existing discriminated
FlowRegion type through readonly node/parent lookup capabilities. It checks only
participating regions: unrelated siblings stay intact, moved wrapper tokens and
new attachments still require review. Direct ordered-child comparisons replace
JSON serialization, and single-child checks avoid temporary arrays. An unused
local plain-container helper is removed. No additional shape-test suite or
duplicate region interface was introduced.

A temporary comparison matches 1,080 exact decisions/errors across concurrent
cuts, independent Undo, placement changes, retirement and attachments. The 118
focused checks pass. Exact installed artifact `verify-xENEQO` passes 4,950
contracts / 129 roots, 48 internal checks, strict workspace/installed-consumer
types, all 98 initialization paths and five demo checks. Codec 65 / wire 71 and
valid stored representation remain unchanged. Repartition execution and the
remaining publication steps still need migration.


## types.100 — typed text repartition plan

The flow executor now obtains resulting blocks, piece segments and marker
associations from a single typed plan. Source membership is nonempty; each
segment requires a BlockId and pieces. The same cut/block association drives
marker output and marker updates, replacing a repeated active-array search.
Source-family/cut and cardinality types are reused rather than duplicating a
complete retained family schema. Four negative compile obligations cover empty
plans, replica-vs-block identity, immutable association maps and missing targets.

A temporary comparison matches 2,520 exact plans/errors for empty text, inactive
cuts, coincident offsets and invalid offset ordering. The 118 focused checks
pass. Exact installed artifact `verify-ZFHM53` passes 4,950 contracts / 129 roots,
48 internal checks, strict workspace and installed-consumer types, all 99
initialization paths and five demo checks. Codec 65 / wire 71 and valid stored
representation remain unchanged. Structural publication and separation/restore
branches are still legacy execution boundaries.


## types.101 — explicit Undo separation plans

Cross-region separation now has a pure typed preflight selecting paragraph,
owned right-wrapper or owned left-wrapper placement. Each case carries its
required host/owner identities and neighbor witnesses. The legacy executor
consumes that discriminant instead of combining overlapping booleans, preserving
its saved placement and node update order. Shared topology, retained-cut and
neighbor types are reused. Four compile obligations prevent incompatible owners
and retargeting. The repartition helper comment is narrowed to its actual scope
rather than implying it precedes every structural update in the transaction.

A temporary comparison preserves 649 exact plans/errors: 1 plain paragraph, 84
left-wrapper, 168 right-wrapper and 396 rejected placements. The 118 focused
checks pass. Exact installed artifact `verify-pcClQH` passes 4,950 contracts /
129 roots, 48 internal checks, strict workspace/installed-consumer types, all
100 initialization paths and five demo checks. Codec 65 / wire 71 and valid
stored representation remain unchanged. Restoration and final structural
publication still need migration.


## types.102 — typed restoration plans

Restoring a separated boundary now computes one of three complete update plans
for paragraph, right-wrapper or left-wrapper placement. The working-record union
requires the relevant ownership and retirement witnesses; decoded legacy state
remains a separate admission boundary, not a claimed complete schema. One scan
finds surviving neighbors while checking all live witnesses. The executor applies
the same successful home, wrapper and parent writes after preflight. Four compile
obligations reject missing or incompatible ownership fields.

The initial temporary comparison had an empty fixture and correctly failed its
coverage assertion. After constructing real image/list separation records, the
expanded comparison preserves 816 exact writes/errors (590 accepted updates: 576
paragraph, eight right-wrapper and six left-wrapper). All 177 focused checks pass.
Exact installed artifact `verify-NttmNw` passes 4,950 contracts / 129 roots, 48
internal checks, strict workspace/installed-consumer types, 101 initialization
paths and five demo checks. Codec 65 / wire 71 and successful stored representation
remain unchanged. Enter insertion and final publication remain migration work.


## types.103 — typed Enter insertion order

Enter now computes its region-local and retained-family insertion positions in
one typed plan, sharing the region and partition-family read contracts. Marker
creation stays in the executor; coincident cuts still use the same retained
erasure ordering. A direct suffix scan avoids a temporary array. Two compile
obligations extend the existing region checks: both indices are required and
published decisions are readonly. No new runtime shape-test suite was added.

The ordering comparison preserves 13,392 exact plans, including 1,008 tie-break
calls across the old and new implementations. All 177 focused checks pass. Exact
installed artifact `verify-S8a1Nc` passes 4,950 contracts / 129 roots, 48 internal
checks, strict workspace/installed-consumer types, 102 initialization paths and
five demo checks. Codec 65 / wire 71 remain unchanged. Final region publication
and the remaining executor/retained-state contracts are still open.


## types.104 — typed region publication

Final region publication now returns one immutable region and an ordered list of
child, wrapper-retirement or item updates. Each update kind requires its own
fields. The executor replaces its region draft instead of mutating published
readonly fields. Planning remains per-region and sequential so sibling updates
from an earlier region remain visible to the next. The existing region and
retained-cut contracts are reused; no complete stored-state certificate is implied.
Two compile obligations extend the existing region file rather than adding
matching runtime shape cases.

A temporary comparison preserves 1,080 exact serialized node/region results: 432
prose, 432 list and 216 nested-child-list cases, including inactive cuts and
placement metadata. All 177 focused checks pass. Exact installed artifact
`verify-zAOZka` passes 4,950 contracts / 129 roots, 48 internal checks, strict
workspace/installed-consumer types, 103 initialization paths and five demo checks.
Codec 65 / wire 71 remain unchanged. The executor orchestration, retained boundary
readers and remaining command/state contracts are still unfinished.


## types.105 — retained erasure ordering reads

Erasure membership, predecessor lookup and boundary comparison now use shared
readonly chain/ordinal read capabilities. The comparator scans existing links
directly instead of materializing an array and searching it twice. Backward
traversal preserves the first-forward-match rule; all erasure witnesses still
participate in contradiction detection. Unknown admission and chain mutation
remain separate. Three compile obligations cover explicit predecessors and
immutable chain/offset reads; runtime corruption assertions remain intact.

A temporary comparison preserves 10,970 exact membership, precedence and ordering
outcomes, including 912 contradictory-order rejections, without mutating inputs.
All 177 focused checks pass. Exact installed artifact `verify-4sNNNz` passes
4,950 contracts / 129 roots, 48 internal checks, strict workspace/installed-consumer
types, 104 initialization paths and five demo checks. Codec 65 / wire 71 remain
unchanged. Executor orchestration and the remaining retained writers still need
strict migration.


## types.106 — typed flow execution and write capabilities

The mixed-container flow executor now has a canonical strict TypeScript
implementation and a generated-output bridge. Its internal working records reuse
retained cut ownership, topology, stable gaps, region layouts, marker ordinals and
repartition plans. Explicit write ports expose only nodes, families, boundaries
and neighbor chunks; replica mutation stays behind repartition. This is not a
complete decoded-state certificate. Region construction returns its completed
region/pin references, and execution replaces readonly order/cut values instead of
casting them writable. Publication handles legacy cuts with absent wrapper fields
by requiring an actual wrapper before it emits an item update.

Three compile obligations cover the write capability, command union and required
marker ordinal. The ordinal check was narrowed to use a valid branded block ID
and rechecked after full verification, avoiding failure for the wrong field. No
runtime assertions were removed. A comparison preserves 216 complete serialized
engine states against packaged types.105 for both Enter/Undo/Redo orders. All 177
focused checks pass. Exact installed artifact `verify-6levfF` passes 4,950 contracts
/ 129 roots, 48 internal checks, strict workspace/installed-consumer types, 105
initialization paths and five demo checks. Codec 65 / wire 71 remain unchanged.
Ordinary list execution, remaining retained writers, collaboration and host
migration remain open.


## types.107 — one partition plan for ordinary and flow execution

Ordinary list/prose execution now consumes the same typed repartition plan as
mixed-container flow. Duplicate offset validation, text slicing, marker mapping
and the parallel active-index registry are removed. The private helper and its
compile obligations are renamed from flow to boundary repartition; no compatibility
fork or public API alias is introduced. Obsolete generated outputs were removed.
Callers retain their established ordering error text.

Comparisons preserve 5,040 exact plan/error outcomes and 2,304 complete serialized
engine states against packaged types.106 for prose, lists and nested lists in
documents/table cells, both concurrent Enter orders and independent Undo/Redo.
All 135 focused persistence/structure checks pass. Exact installed artifact
`verify-NWcIfj` passes 4,950 contracts / 129 roots, 48 internal checks, strict
workspace/installed-consumer types, 105 initialization paths and five demo checks.
No runtime test cases were added or removed. Codec 65 / wire 71 are unchanged;
ordinary list orchestration and remaining state/writer contracts remain open.


## types.108 — shared partition text index

Flow and ordinary list/prose execution now use one typed invocation-local text
index instead of duplicate source/offset maps and replica lookups. Source
membership is nonempty and every indexed node has a replica identity. The base
offsets remain fixed until repartition, while marker and piece reads observe
staged table replacement. The index is discarded after the operation, not stored
as another document cache. One compile obligation extends the existing partition
type checks; no mirrored runtime shape suite is added.

Comparisons preserve 2,304 ordinary and 216 flow serialized engine states against
packaged types.107. A separate probe checks 440 offset/piece/lifetime results,
including post-construction marker/replica-table replacement and one node read
per source. All 135 focused persistence/structure checks pass. Exact installed
artifact `verify-NvKFab` passes 4,950 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types, 106 initialization paths and five demo
checks. Codec 65 / wire 71 are unchanged. Boundary writers and ordinary-list
orchestration remain migration work.


## types.109 — typed boundary recording

Stable-marker creation and recording an offline marker inside erased text now
have canonical TypeScript implementations. They share structural marker, chain
and erasure records. Creation can write only marker/order tables; erased-marker
recording can write only marker/link/erasure tables. The legacy staging adapter
supplies those ports, preserving copy-on-write behavior and metadata. Flow
execution reuses the canonical marker type instead of declaring another shape.
Two compile obligations cover the separate write scopes; no matching runtime
shape-test cases were added.

A temporary comparison preserves 396 exact results, serialized state and write
sequences across eager and copy-on-write tables, including 292 rejected attempts.
All 209 focused checks pass. Exact installed artifact `verify-mUQkC8` passes
4,950 contracts / 129 roots, 48 internal checks, strict workspace/installed-consumer
types, 107 initialization paths and five demo checks. Codec 65 / wire 71 remain
unchanged. Boundary deletion/insertion/repartition writers and ordinary-list
orchestration remain migration work.


## types.110 — typed boundary deletion and scratch membership

Deletion now uses the canonical boundary recording records and constrained
marker/link/erasure write port. Its scratch context exposes readonly marker
membership, tracks newly appended markers, and retains the existing single-pass
ownership lifetime. A shared link-key/index helper replaces duplicated map setup;
one lookup handles prefix reuse rather than separate has/get calls. One compile
obligation extends the recording checks instead of adding runtime shape cases.

A temporary comparison preserves 540 exact deletion schedules, stored states,
write sequences and intern indices across eager/copy-on-write and batched/unbatched
execution, appended markers, prefix reuse and rejected repeated erasures. All
209 focused checks pass. Exact installed artifact `verify-D1E52V` passes 4,950
contracts / 129 roots, 48 internal checks, strict workspace/installed-consumer
types, 108 initialization paths and five demo checks. Codec 65 / wire 71 remain
unchanged. Insertion/repartition writers and ordinary-list orchestration remain
open migration work.


## types.111 — typed boundary insertion

Insertion/restoration offset updates now use canonical structural-boundary and
stable-gap types, readonly context membership and a marker-table-only write port.
The port does not expose the ordinal registry or erasure chains; preserving each
marker's stored ordinal remains a behavioral invariant, not a claimed field-level
write restriction. Paragraph-start and authored-side handling are unchanged. One
compile obligation extends recording checks for readonly predecessor membership.

A temporary comparison preserves 5,184 exact states and write sequences across
paragraph edges, retained affinity, restoration, both gap codecs, indexed/full
scans and eager/copy-on-write staging. All 209 focused checks pass. Exact installed
artifact `verify-09XBao` passes 4,950 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types, 109 initialization paths and five demo
checks. Codec 65 / wire 71 remain unchanged. Repartition writers, unknown boundary
admission and ordinary-list orchestration remain migration work.


## types.112 — typed marker repartition

Retained marker repartition now uses the shared text index and canonical marker
write port. Destination block/length records replace parallel arrays. One
destination index and one affinity pass replace per-marker filters and repeated
findIndex scans, preserving first-match semantics for repeated destinations.
The original marker snapshot remains intact while staged updates are published.
One compile obligation covers nonempty source membership; runtime affinity and
length checks remain.

A temporary comparison preserves 2,268 exact states/errors/write sequences,
including 504 rejected length/affinity cases, empty text partitions, external
witnesses, repeated destinations and eager/copy-on-write staging. All 209 focused
checks pass. Exact installed artifact `verify-EaYIXs` passes 4,950 contracts /
129 roots, 48 internal checks, strict workspace/installed-consumer types, 110
initialization paths and five demo checks. Codec 65 / wire 71 remain unchanged.
Unknown boundary admission and ordinary-list orchestration remain migration work.


## types.113 — unknown boundary review and dictionary rejection

Boundary-ledger admission now starts with unknown records and returns no complete
state assertion. Record/array/integer predicates are shared; four identical object
guards in retained validators are removed. Review preserves ordinal identity,
retirement matching, acyclic/increasing membership chains and prefix offset bounds.
Two compile obligations ensure neither a generic object predicate nor partial
ledger review certifies a structural marker or whole decoded document.

A baseline probe confirmed that empty arrays were accepted as boundary/erasure
dictionaries. One new decoded-corruption matrix failed before the change with
“Missing expected exception: boundary array” and passes unchanged afterward. Its
11 independent mutations also cover ordinals, offsets, obsolete fields, cyclic or
repeated links and invalid erasure bounds/starts. This runtime check is required
for untrusted JSON and cannot be replaced by TypeScript.

Comparisons preserve 330 other admission/error outcomes and 60 primitive predicate
results; both confirmed array-map cases now reject. All 161 focused checks pass.
Exact installed artifact `verify-KH5jNg` passes **4,951** contracts / 129 roots
(one added corruption case), 48 internal checks, strict workspace/installed-consumer
types, 112 initialization paths and five demo checks. Codec 65 / wire 71 and valid
stored data remain unchanged. Ordinary-list orchestration and the remaining
engine/host migration are still open.


## types.114 — complete boundary helper migration

Erasure membership resolves to readonly marker/offset tuples. Clearing an erasure
uses a scoped erasure-table write port and does not stage a write for missing or
inherited keys. The old query/deletion bodies are removed from boundaries.js;
that module now only routes legacy staging into checked implementations. This
does not complete ordinary-list orchestration or the engine-wide migration.

Compile obligations cover readonly results. Temporary comparisons preserve 96
query/delete schedules and inherited-key no-op behavior, including ordered marker
identities, empty membership and staged writes. All 210 focused checks pass. Exact
installed artifact `verify-BJ07ec` passes 4,951 contracts / 129 roots, 48 internal
checks, strict workspace/installed-consumer types, 112 initialization paths and
five demo checks. No runtime test is added or removed. Codec 65 / wire 71 unchanged.


## types.115 — shared sibling publication and typed affinity capture

Ordinary and mixed-container prose publication use one sibling-slot rewrite.
Unrelated siblings retain their slots; new partitions follow the preceding
surviving member. Duplicate grouping/flattening code is removed. List affinity
capture has a canonical TypeScript implementation with readonly family, marker
and replica reads, typed per-invocation caches and readonly authored-side results.
No history-wide cache or complete-state certificate is introduced.

Temporary comparison checks preserve 6,400 cached/uncached affinity reads and
1,984 slot rewrites, covering empty text, inactive/equal cuts, removed members and
foreign siblings. Compile obligations cover readonly outputs and block identity.
All 210 focused checks pass. Exact artifact `verify-zbYZD8` passes 4,951 contracts /
129 roots, 48 internal checks, strict source/installed-consumer types, 114 import
initialization paths and five demo checks. Runtime case counts are unchanged.
Codec 65 / wire 71 unchanged; ordinary-list execution remains partly JavaScript.


## types.116 — shared Enter ordering

The ordinary-list executor and mixed-container flow now share local Enter bounds
and marker tie-breaking. The callers retain their grammar-specific home policy,
including creation-after-start handling. Marker recording still precedes comparison;
flow's separate global insertion calculation remains explicit. The private module
was renamed from flow-enter-plan to boundary-enter-plan, without a duplicate shim.

Comparison checks preserve 13,392 flow local/global plans and 14,904 ordinary
indices with exact tie-break call sequences. Existing compile obligations follow
the renamed implementation. All 210 focused checks pass. Exact installed artifact
`verify-YEjsrs` passes 4,951 contracts / 129 roots, 48 internal checks, strict
source/installed-consumer types, 114 initialization paths and five demo checks.
No runtime tests added or removed. Codec 65 / wire 71 unchanged.


## types.117 — retained marker publication and creation-gap reads

Ordinary and flow partitioning publish structural marker starts through the same
typed function. Active cuts acquire the partition start; inactive cuts lose only
the structural edge, preserving retained metadata. The write capability only
exposes the marker table; semantic ordinal preservation remains a behavior rule.
Creation-after-start queries now live with the typed creation readers and use
StableGap discrimination and narrow lineage records. The old lifecycle export
routes to this implementation; the list executor imports the typed reader directly.

Comparisons preserve 1,800 creation-gap outcomes and 96 marker states/write traces
across eager/COW staging. All 252 focused checks pass. Exact artifact `verify-6rfowT`
passes 4,951 contracts / 129 roots, 48 internal checks, strict source/installed types,
114 initialization paths and five demo checks. No runtime test count change.
Codec 65 / wire 71 unchanged. Complete creation lifecycle and ordinary-list
orchestration remain migration work.


## types.118 — typed creation visibility

Creation visibility moves from the legacy lifecycle module into one typed
implementation. Writes are limited to nodes, replicas and markers; canonical
creation ownership and backing runs are unavailable through this port. Unchanged
visibility returns before staging writes, preserving immutable-cache identity.
Changed records retain unrelated metadata, with consistent text/marker retirement.

Comparisons preserve 648 exact states, write sequences and table identities,
including 108 no-op schedules and both eager/COW staging. Compile obligations
reject ownership/backing-run writes through this port. All 276 focused checks
pass, including creation projection cost and conflict cases. Exact installed
artifact `verify-Bul9lK` passes 4,951 contracts / 129 roots, 48 internal checks,
strict source/installed types, 115 initialization paths and five demo checks.
No runtime cases added or removed. Codec 65 / wire 71 unchanged. The complete
creation lifecycle and the larger migration remain unfinished.


## types.119 — readonly stored text records

A compile probe demonstrated that readonly replica maps still allowed changing a
replica length and a nested piece length. Stored replicas, pieces, atoms, backing
runs/ranges and formatting spans now have readonly fields. Construction buffers
use module-private mutable shapes; no generic mutable escape helper is exported.
The same probe now passes its negative expectations. Public installed-consumer
checks also reject changing a saved gap's piece or an atom identity.

All 178 emitted runtime JavaScript files are byte-identical to types.118. Exact
artifact `verify-FSp8oE` passes 4,951 contracts / 129 roots, 48 internal checks,
strict source/installed types and 115 initialization paths. The prior checkpoint's
276 focused and five demo checks apply to the identical runtime and were not
repeated. No runtime tests added; these guarantees are compile obligations.
Codec 65 / wire 71 unchanged; this strengthens read contracts without claiming
that every retained family or engine module is fully migrated.


## types.120 — readonly flow families and preserved identity brands

Compile probes demonstrated that flow-family reads allowed order/grammar/cut
mutation, and DeepReadonly transformed branded strings into object-shaped types.
The state port now exposes deeply readonly families. Only the existing detached
structuredClone is asserted to its writable working-family shape; this changes
mutability, not admission or schema validity. No generic mutable escape helper
is exported. DeepReadonly now preserves primitives before mapping object fields.

The original probes now pass. Internal checks reject order/grammar/cut/pin mutation;
installed-consumer checks preserve a frozen BlockId and reject mixing it with
ReplicaId. All 178 emitted runtime files remain byte-identical to types.118/.119.
Exact artifact `verify-b4UL92` passes 4,951 contracts / 129 roots, 48 internal checks,
strict source/installed types and 115 initialization paths. The identical runtime's
276 focused/five demo checks are retained from types.118, not rerun. No runtime
unit tests added. Codec 65 / wire 71 unchanged; migration remains partial.


## types.121 — shared unknown-input inspection

Five identical property-inspection bodies now share objectProperties. The grid
predicate and four retained validators share isRecord, preserving their existing
null/undefined/empty-object fallbacks. Arrays remain inspectable in legacy
clipboard/format paths; dictionary admission still rejects them. No coercion is
misrepresented as complete schema validation. Generic record guards expose a
readonly inspection view, enforced by a compile obligation.

Comparison against the installed types.120 package preserves 276 clipboard/mark
normalization or rejection outcomes. Another 73 comparisons preserve guard results,
object identity and fresh fallback allocation. Exact artifact `verify-YJ3pqF`
passes 4,951 contracts / 129 roots, 48 internal checks, strict source/installed
types and 115 initialization paths; five demo checks pass. No runtime cases
added or removed; all untrusted-input assertions remain. Codec 65 / wire 71
unchanged. This removes duplicated predicates/casts without weakening admission.


## types.122 — typed ordinary-list publication

Ordinary-list publication now has a checked implementation with a node-table-only
write port. Generated child lists require a child identity; readonly placements
and layouts reuse the shared repartition plan. The orchestration no longer
recomputes the active cuts and home index before calling that shared plan.
Generated child visibility, hidden attachments and wrapper metadata retain their
established ordering. Explicit local guards reject missing containers and a
non-list-item wrapper rather than manufacturing a malformed node.

Comparison preserves 3,096 exact states, results and write sequences, including
nested/generated child lists, all home positions, hidden attachments and staged
copy-on-write. All 276 focused checks pass. Exact artifact `verify-Jk2cKP` passes
4,951 contracts / 129 roots, 48 internal checks, strict source/installed types,
116 initialization paths and five demo checks. No runtime cases added or removed;
compile obligations cover generated-child identity and restricted writes. Codec 65
/ wire 71 unchanged. Ordinary-list orchestration and full stored schemas remain
unfinished; these are working capabilities, not admission certificates.


## types.123 — typed placement review and sound lineage queries

List/prose placement dependency checks are canonical TypeScript. Review has no
write port; it preserves the distinctions between unrelated siblings, moved list
wrappers, changed attachment layout and an Undo crossing independent content.
The legacy scoped-body reader remains an explicit boolean adapter. Partial family
read contracts reuse publication identities and do not certify stored schemas.

Migration exposed an unsound creation-lineage type predicate: a false relationship
result incorrectly excluded doc/cell/list-item kinds. It is now a boolean query;
creationProseParent returns a narrowed owner after checking its actual kind.
Compile obligations preserve the positive owner result and verify that a failed
lineage query still permits a list item. No runtime case added for type shape.

All 3,594 comparison outcomes match (942 accepted, 2,652 rejected), with unchanged
input state. All 276 focused checks pass. Exact artifact `verify-FVgw7I` passes
4,951 contracts / 129 roots, 48 internal checks, strict workspace/installed types,
117 initialization paths and five demo checks. The first temporary comparison
fixture omitted prose order/cuts and failed in the baseline; correcting that
incomplete fixture produced the reported pass without changing engine behavior.
Codec 65 / wire 71 unchanged. Full ordinary-list orchestration remains unfinished.


## types.124 — initial partition context and family construction

Context review now distinguishes prose and list ownership before constructing an
initial family. Fresh families start with home and no cuts. Generated child-list
identity is required together with its ownership flag; the construction write
port can stage nodes only. This removes another block of unchecked orchestration
without treating the partial seed as the complete stored family schema.

The canonical partition-command union was missing logicalEnter even though the
runtime supported it. It now includes that variant and requires its conversion
witness. Positive and negative compile obligations cover the command and fresh
family invariants. No runtime unit tests were added for these static guarantees.

All 4,320 comparison cases preserve state, result/error and write traces (948
accepted, 3,372 rejected), including mixed suffixes, context grammar and generated
identity collisions. All 276 focused checks pass. Exact artifact `verify-nZGIY4`
passes 4,951 contracts / 129 roots, 48 internal checks, strict workspace/installed
consumer types, 118 initialization paths and five demo checks. The temporary
baseline extraction initially had a duplicate local name; that harness syntax
error was corrected before the comparison ran. Codec 65 / wire 71 unchanged.
Routing, activation orchestration and some retained lifecycle mutation remain JS.


## types.125 — retained creation scope and placement review

Creation scope, retained placement and independent-hold queries now live in the
existing typed creation-query module. The lifecycle delegates those checks rather
than maintaining separate unchecked implementations. Readonly member/hold fields
and block identities are compile-checked; a scope witness cannot stand in for a
complete extent. These remain read capabilities, not the full birth ledger.
Initial prose contexts are also narrowed to doc/cell/list-item owners, using an
explicit grammar check rather than an assertion.

The comparison preserves 1,536 scope and 384 placement outcomes (1,830 rejected),
with unchanged inputs. Clear/delete protection, hidden content, independent holds
and retained relocation remain intact. The 4,320 initial-family comparisons still
pass after narrowing prose owners. All 276 focused checks pass. Exact artifact
`verify-iAoGIs` passes 4,951 contracts / 129 roots, 48 internal checks, strict
workspace/installed types, 118 initialization paths and five demo checks.
No runtime cases added or removed. Codec 65 / wire 71 unchanged; creation mutation
and inverse orchestration remain partially JavaScript.


## types.126 — typed creation activation ordering

Creator-activity orchestration has a canonical TypeScript implementation with
readonly activity/hold reads and a field-specific activity callback. Scope and
placement review, source reconciliation and content reconciliation have explicit
ports; the operation cannot write node/replica tables or mutate independent holds.
The legacy adapter still owns full creation records and inverse execution.
CreationActive is a shared command type; adjacent creation's deactivation result
reuses its false specialization instead of defining another command shape.

All 96 comparison schedules preserve exact state, inverse, failure and effect
ordering. Both directions, held/unheld creations, missing targets and injected
failures are included. Restoration still makes content live before repartitioning
its source; deactivation releases source ownership before content. All 276 focused
checks pass. Exact artifact `verify-QQt7cm` passes 4,951 contracts / 129 roots,
48 internal checks, strict source/installed types, 119 initialization paths and
five demo checks. New command/read obligations are compile checks, including the
installed type export; no runtime unit cases added. Codec 65 / wire 71 unchanged.
The complete creation ledger and remaining lifecycle mutation are still untyped.


## types.127 — creation dictionary admission repair

Creation ownership, placement and hold registries now reuse the shared record
guard instead of accepting every object. The prior validator accepted arrays in
all three dictionaries. A focused regression fails before the fix and passes
afterward, testing both mutable and sealed snapshots while preserving input state.
This is untrusted serialized data, so compile-time types cannot replace the check.

The new regression is one shared corruption matrix, not separate repetitive unit
cases. All 277 focused checks pass. Exact artifact `verify-uG1ZiC` passes 4,952
contracts / 129 roots, 48 internal checks, strict workspace/installed types,
119 initialization paths and five demo checks. The runtime contract count increases
by one for the demonstrated admission bug; no existing behavior assertion was
removed. Codec 65 / wire 71 unchanged. Full ownership metadata and inverse schema
migration remain open; this rejects array dictionaries, not every malformed ledger.


## types.128 — canonical ownership metadata review

Creation ownership metadata now has one checked implementation. Its dictionary
entries remain unknown; readonly source-edge, display and container hooks are all
required and run in their original order. The legacy adapter retains the existing
immutable cache. Creation ownership and text claims share one string-array guard,
which still permits empty arrays and empty strings where the caller allows them.
This review does not certify stored inverse payloads or the complete ledger.

The previous validator accepted non-string child identities. The existing single
corruption matrix now covers 16 mutable/sealed cases, including all five demonstrated
child values; no extra runtime test was added. Differential checks preserve exact
outcomes and hook traces for 11 valid snapshots and 21 established rejection cases
in both mutability modes, plus eight cache schedules. Eight formerly accepted
malformed identity cases (children, array-coerced parent/scope and numeric membership)
now reject; two incidental malformed-input TypeErrors become explicit ownership
errors. These are deliberate admission repairs, not claimed identical behavior.

All 277 focused checks pass. Exact artifact `verify-3XwTWu` passes 4,952 contracts /
129 roots, 48 internal checks, strict workspace/installed types, 120 initialization
paths and five demo checks. Compile obligations preserve unknown inverse fields,
readonly review input and mandatory semantic hooks. Codec 65 / wire 71 unchanged.


## types.129 — typed creation attachment geometry

Creation attachment, detachment and retained-boundary revival now have one checked
implementation. Leaf births require their source boundary and accepted order;
container births retain explicit sibling witnesses. The shared AdjacentWitness
contract prevents a container edge without its source edge. Geometry reads admitted
lineage and writes only node records; source/content inverse ownership stays outside
this partial capability. Parent results are computed once and both attachment paths
share publication instead of duplicating the final splice/write.

All 84 baseline comparison schedules preserve state, serialized output, effect/write
ordering and established failure outcomes. Missing/noncontainer parents now produce
an explicit availability error instead of an incidental spread TypeError. The
missing-after malformed case still rejects rather than silently using before.
The new witness compile regression fails against the permissive type and passes
with the shared contract; all 185 emitted runtime JavaScript files are byte-identical
before/after that type-only refinement. No runtime shape test was added.

Exact final artifact `verify-C9547D` passes 4,952 contracts / 129 roots, 48 internal
checks, strict workspace/installed-consumer types and 121 initialization paths.
The initial identical-runtime checkpoint passed all 277 focused checks and five
demo checks; those runtime results remain applicable after the type-only refinement.
Codec 65 / wire 71 unchanged. Full lifecycle reconciliation and persisted inverse
schemas remain unfinished.


## types.130 — typed source reconciliation with opaque replay

Source restoration now has a checked reducer. Its state fixes the inverse payload
type; the replay port must accept and return that same type. Loaded payloads may
remain unknown, so the reducer does not pretend older inverses are flat batches.
The existing interpreter still owns their meaning. Shared geometry and placement
ports bound writes; content inverses and text-mask execution stay outside this slice.

All 336 comparison schedules preserve serialized draft, ordered writes/actions,
errors and record/inverse identity: 168 no-ops, 56 empty-source updates, 80 completed
replays and 32 conflicts. These include 40 placement suspend/resume cycles, 64 nested
record replacements and 40 successful nested legacy-batch replays. The reducer
retains activity captured before replay while preserving fields from the latest
record; latest activity/holds control attachment. Missing records now fail explicitly
before an incomplete write. No new runtime unit case was added for type shapes.

Exact artifact `verify-O1aOb8` passes 4,952 contracts / 129 roots, 48 internal
checks, strict workspace/installed-consumer types, 122 initialization paths and
five demo checks. All 277 focused checks pass.
Codec 65 / wire 71 unchanged. Full content reconciliation, registration and saved
inverse certification remain open.


## types.131 — typed content restoration and pending registration

Content restoration now has a checked implementation with an existing-null pending
phase (active and content already applied) and a non-null opaque replay payload.
The replay port cannot accept pending null or widen a known owned inverse. Image
resize protection, scope review, per-call source/display hold adapters, visibility
and attachment remain ordered before replay. Writable node/creation maps are still
acquired before the root/latest-record read, preserving copy-on-write sequencing.

All 432 baseline reducer schedules preserve serialized state, write/action order,
errors and record identity. Coverage includes 72 pending no-ops, 36 reconstructed
retired roots without children, 46 nested batch replays and 39 map-acquisition record
replacements. Three malformed conditions now report explicit conflicts: missing
record, invalid root and pending registration reaching replay. An isolated engine
comparison passes 51 Undo/Redo schedules and 276 identical checkpoints, including
34 nonempty-source, 24 placement-hold and three historical-record schedules.

The local root read omits old container children, then reconstructs them before
attachment. Shared geometry input types still require children on typed containers;
the legacy adapter continues to handle older tombstones. This extraction does not
certify the full persisted node schema or old inverse grammar.

Exact artifact `verify-bT5ADr` passes 4,952 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types, 123 initialization paths and five demo
checks. All 277 focused checks pass. New phase/port obligations are compile-only;
no runtime case added or removed. Codec 65 / wire 71 unchanged. Registration,
remaining projection and broader engine/session/app migration remain unfinished.


## types.132 — attached-paste publication and shared birth registration

The actual attached-paste publisher is now checked TypeScript: two admitted content
blocks, node/replica/media creation, current list insertion, pending registration,
text commands, optional numbering and finalization. Adjacent paragraph/code births
share the same checked registry and member-ownership writes. The old unused shape
manifest is removed; member order stays paragraph, attachment, item. Clipboard
eligibility and source cutting stay in their existing JS boundary, with captured
source steps opaque. This does not claim the whole source-preparation command or
loaded creation schema is typed.

The publisher retains normalized code/image fields and initializes pending upload
slots through the existing media reducer. Pending content is registered before
nested insertions. Source and content inverses remain separately owned; finalization
reads the latest record after acquiring its writable map. A latest list can rebuild
children from the prepared array instead of depending on its old children field.
Missing members, destination containers or final creation records now fail explicitly.

All 378 direct schedules preserve serialized state, ordered actions/writes and
errors, including six adjacent births, 192 pending observations, 54 reconstructed
lists, 72 upload publications and 72 opaque source-step publications that preserve
identity and extra metadata. The engine overlay separately passes 147 attached-paste
and six adjacent Undo/Redo schedules with 846 byte-identical validated checkpoints;
image completion and retained placement are included.

Exact artifact `verify-LUBC3w` passes 4,952 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types, 125 initialization paths and five demo
checks. All 277 focused checks pass. New grammar/write obligations are compile-only,
with no added runtime shape tests. Codec 65 / wire 71 unchanged. Source cutting,
remaining projection and broader migration are still unfinished.


## types.133 — retained creation projection

The actual projector, affected-creation query and immutable dependency cache now
live in checked TypeScript. The shared changed-key helper has one typed body.
Draft predecessor ownership remains in the legacy adapter. Restoration, geometry,
visibility and hold helpers are reused, and the content host is created lazily.
The extent query preserves the supplied family's cut type rather than widening
it; this does not promise deep readonly for an explicitly mutable caller input.

The extraction removes a redundant array copy before reversing a fresh private
result and avoids intermediate deduplication/filter arrays. It retains the
transitively immutable cache certificate, three table-identity shortcut gates,
old/new replica owners, old container boundary metadata, child-first processing,
text/language/cut/dependent retention and destructive/scope guards. Current records
are read again after reconciliation and each hold stage; COW acquisition order is
unchanged. Inactive generated-list tombstones remain distinct from birth hiding.

Direct comparison against `3a13123` passes 53 schedules, with five sealed
shortcuts, 16 mutable fallbacks, three legacy boundary dependencies, nine nested
record-change schedules and six COW acquisition replacements. State, ordered
writes and identity behavior match. Sealed map enumeration is [1, 0] across two
reads; mutable maps remain [2, 2] and observe changed dependencies. Three malformed
fixtures preserve state/write failure while replacing incidental TypeErrors with
explicit conflicts. Projection still requires existing root children; reconstruction
belongs to content restoration, not a silent repair in this path.

Exact artifact `verify-zxpZQo` passes 4,952 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types, 127 initialization paths and five demo
checks. The focused contract subset was not rerun separately after the full suite.
Readonly node/layout/cut and incompatible replay obligations are compile checks;
no runtime shape cases were added or removed. Codec 65 / wire 71 unchanged.
Preflight, source preparation, full persisted schemas and wider migration remain
open. The preceding types.132 engine CI `47898997284` passed.


## types.134 — shared flow-family promotion

Attached source paste, rich insertion and image-flow materialization now reuse one
checked clone/pin/layout/region preparation helper. Each caller still discovers
its families, stages list projection and publishes the result at its original
point. Attached insertion retains pre-cut scope, rich insertion walks ancestors
only on ordinary-family promotion, and image insertion captures family references
before projecting the list. The scope callback and failure property stay lazy.

The helper mutates and returns the same structured clone. It retains own pin and
wrapper keys whose values are undefined, matching legacy producers. Successful
list regions obtain their required home-item identity from the item explicitly
selected by equality with the pin. Generic output preserves untouched plain-data
fields while widening rewritten kind, order, layout, pins, regions and cut fields.
It is not a loaded-schema assertion: a custom extra field aliasing a rewritten
cut or pin observes that mutation, because structuredClone preserves internal aliases.

The direct old/new comparison passes 108 schedules, 36 per real caller, including
54 sealed and 54 plain inputs. It verifies 42 published clone identities, extra
metadata, undefined wrapper entries, six undefined seed items and 36 lazy scope
reads. All 62 error outcomes retain ordering, including clone failure, missing
order, scope/failure callbacks, derivation and absent family. The original slice
access order is retained for malformed missing-order failures.

Exact artifact `verify-DrApsz` passes 4,952 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types, 128 initialization paths and five demo
checks. No new runtime shape test or repeated focused subset was added. Codec 65 /
wire 71 unchanged. Full source cutting, target preflight and wider migration remain
unfinished. This checkpoint is batched with types.133 for draft-PR delivery.


## types.135 — creation target preflight and join expansion

The target reducer uses the canonical insert/List Enter/prose Enter address fields
and existing geometry/query/visibility helpers. Its JS adapter still dispatches by
kind: direct styled/plain insertion and singleton physical restoration are included,
while unsupported top-level kinds and batches remain ignored. The engine's batched
insert dispatcher is unchanged. This is a typed read/command capability, not complete
incoming-command admission.

Target lookup reads the retained codec-3 marker or codec-2 replica owner, not a live
gap resolution. Scope and extent checks precede all-member or selective revival.
Live children are computed before acquiring the writable node table; the latest
root is then read and reconstructed even without prior children. Attachment still
uses the captured creation record. Missing child/root or a leaf incorrectly used
as container root now fail explicitly on malformed paths. The local root read
omits old children; global geometry types are not a full retired-node schema.

The join gate is readonly and keeps optional creator/family lookup, family source
precedence over the right block, and inactive/unheld checks. The validation cache
and stable review hooks remain in the lifecycle adapter.

Comparison against packaged types.134 passes 240 target and 175 gate cases,
including sealed/mutable state, raw addresses whose visible gap fails or resolves
elsewhere, current child liveness, COW root metadata, missing prior children,
source/right fallback and direct/batched restore routing. Ten public engine
schedules preserve 58 validated serialized checkpoints across image/code births,
offline text/List Enter, peer Undo, creator Redo and adjacent paragraph revival.

Exact artifact `verify-3WpnPI` passes 4,952 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types, 129 initialization paths and five demo
checks. No duplicate runtime shape tests or separate repeat of the focused subset.
Codec 65 / wire 71 unchanged. Source-cut preparation, complete saved schemas and
wider engine/session/app migration remain unfinished.


## types.136 — attached source preparation and ownership-cache dependencies

Attached source paste now has a canonical checked implementation. The private
matcher returns the normalized slice and captured destination/list/scope together;
its callers consume that witness immediately on the same draft. This structural
capability is not a complete state or point certification. Current suffix owners
and placements are still read after nested Enter, while pre-cut scope and inverse
ordering remain unchanged. Shared promotion and publication avoid duplicate code.
The internal numbering candidate preserves a bullet follower's undefined start
for the existing validator; the public admitted command still requires a number.

The old/new comparison passes 152 traced schedules and 48 public schedules with
252 identical validated checkpoints, including 12 nested numbering rejections,
eight post-cut scope replacements and four public atomic rejections. Type checks
carry internal shape obligations; no runtime shape matrix was added.

The ownership validator's immutable cache had omitted retained family holds and
the root used to select display ledgers. A valid creation table could therefore
skip review after those dependencies changed. Cache hits now require matching
nodes, listFamilies and root, with all three dictionary tables transitively
immutable. One regression reuses the existing observed-display fixture: it fails
on the old code, then passes for sealed replacement and mutable in-place changes.
A separate diagnostic also verifies root-only review. This runtime case checks cache semantics that static types cannot
prove. The 70 focused contracts passed before full packaging.

The first packaged run, `verify-Qr46i0`, failed because the new regression imported
a private checkout-relative module absent in installed consumers. That import and
its private-only root assertion were removed. The permanent contract keeps the
public cache checks; the independent root diagnostic remains recorded evidence.
No production API was added for test access.

Exact artifact `verify-HAbBC8` passes 4,953 contracts / 129 roots, 48 internal checks,
strict workspace/installed-consumer types, 130 initialization paths and five demo
checks. The earlier types.135 engine and app CI both passed.
Codec 65 / wire 71 remain unchanged. Complete saved schemas, placement validation,
remaining reducers and wider engine/session/app migration remain open.


## types.137 — stored placement admission and shared path calculation

The placement reviewer now treats saved placement and creation tables as unknown.
It checks each own row's exact string key, ordinal, activity, single creation,
nullable predecessor and subject before ordering or walking the placement path.
The semantic pass still checks basis, projection membership, destination, selected
paragraph boundary kind and creation holds in established order. Inverse values
remain opaque; presence is not replay certification.

Validation and execution share one generic ordered-path calculation. Execution
retains its complete typed records; the reviewer needs only the admitted path
fields. This removes a second sort/filter/map. Own-key lookup and explicit string
lookup requirements reject malformed coercible keys without changing well-shaped
behavior. Types preserve readonly records/membership and prohibit unknown rows
from entering the path function or opaque inverses from being treated as replay.

A real serialized checkpoint with row id 101 under key "101" loaded in types.136.
The new public storage regression fails there and passes after string-key review.
The 42 focused contracts pass; a temporary comparison preserves 192 valid reviews,
960 path/override selections, 44 unchanged malformed diagnostics and 12 exact
validated public apply/Undo/Redo checkpoints. Fourteen other malformed paths now
receive earlier explicit shape errors. No duplicate runtime shape matrix added.

Exact artifact `verify-hnCMGd` passes 4,954 contracts / 129 roots, 48 internal
checks, strict workspace/installed-consumer types, 131 initialization paths and
five demo checks. The focused subset was not repeated after the full run.
Codec 65 / wire 71 unchanged. This reviews only the stored placement lifecycle
fields it uses; complete saved state, remaining execution reducers and wider
engine/session/application migration remain open.


## types.138 — one placement planner and prepared transaction

Authored creation moves and retained resume share structural planner selection.
Authored execution keeps revive disabled, the same recursive dispatch and the same
materialization argument. Resume keeps revive enabled and its original scoped
parent lookup. No separate placement schema or inverse representation was added.

Preparation now derives the projected and required membership from one ordered
path read before writes. It retains the path through suspension/reconciliation.
The prepared value binds its original action and intent, eliminating separately
supplied finish arguments. Finalization needs only topology/revision and its
placement writer. Activity changes retain distinct pre-write and post-write path
reads; same-path activation still avoids structural replay.

The shared checked hold write reads the latest creation after suspension, acquires
the writable map before spreading the captured record, and changes only its holds.
Existing opaque content inverses and pending content shape are preserved. A missing
creation fails explicitly before the write instead of through an incidental lookup.
This remains a working capability, not a complete loaded-state schema.

Strict checking and 129 focused placement, adjacent-paragraph and whole-item
contracts passed. Comparison against exact types.137 preserves 32 public schedules
with 280 identical validated checkpoints and 28 staged traces, including authored
and revived movement, inactive predecessors, same-path activation, reverse suspend
and forward resume, cached nested inverses, exact nested action IDs and COW reads.
Compile checks cover the bound witness, narrow finish port and opaque inverse;
no runtime shape tests were added or behavior assertions removed.

Exact artifact `verify-SgW8Ip` passes 4,954 contracts / 129 roots, 48 internal
checks, strict workspace/installed-consumer types, 131 initialization paths and
five demo checks. No focused subset was rerun after full qualification.
Codec 65 / wire 71 unchanged. Full saved schemas, remaining reducers and broader
session/browser/app migration remain open; this is not a hosted upgrade.
