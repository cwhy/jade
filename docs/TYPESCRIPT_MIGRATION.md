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
