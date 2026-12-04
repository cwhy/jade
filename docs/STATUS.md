# Current draft status — December 4, 2026

Jade remains an experimental prototype toward the agreed behavior and architecture.
Current draft package: `0.1.0-experiment.types.6`, document codec **65**, wire **71**.
This stage does not change the persisted representation, rewrite receipts, merge
the draft PR or deploy a host application.

## Qualified local scope

- Strict TypeScript: protocol, core fragment normalization/rendering, shared marks,
  backing text pieces, character identities/spans, ownership indexing and
  recursive immutability, formatting contributions, compact history intervals,
  transferable rich content and cell-style values, plus structural commands and
  text/grid/boundary/whole-block queries and block-move planning. Typed topology/read capabilities and selection variants
  do not claim to describe the complete persisted schema or command union.
- One canonical implementation per migrated module. Paired transitional JS bridges only
  re-export emitted code; build checks reject a second authored implementation.
  Legacy state adapters remain explicitly JS around the checked query functions.
- A shallow-frozen root no longer permits stale ownership-index caching. Only
  Jade's transitive immutability certificate authorizes that cache. The preserved
  regression first failed and now passes.
- Exact installed package run `verify-io5ZkU`: **4,960 contracts / 129 roots**, **46
  internal checks**, strict workspace and installed-consumer type checks. The existing 500-round point-map oracle and 40,000-character interning check pass.
  A separate 500-schedule comparison retained byte-identical formatting JSON against types.2.
  Rich-grid JSON/HTML/text also match types.3 across 300 generated schedules.
  All five static-demo checks also pass. The existing 78 focused movement contracts
  retain section/source ownership, stale preview and independent Undo assertions. Content-shape checks use the compiler,
  without adding runtime unit tests; behavioral and untrusted-input checks remain. CI evidence belongs to the exact PR head.

See [TypeScript stages and boundaries](TYPESCRIPT_MIGRATION.md). Same-container
rich text/image movement and insertion behavior remain covered by the existing
contracts; see [image movement](IMAGE_SECTION_MOVEMENT.md).

## Still unfinished

- Most core implementations, complete retained document/read contracts, text
  replacement/planning paths, remaining command/result unions, collaboration, browser and
  testkit need migration.
- Deliberate public session/query/command/recovery interfaces must replace host
  dependence on coordinator fields. Package isolation is not a stable SDK.
- Cross-container movement, arbitrary multi-item selections, drag UX and direct
  independent paragraph insertion beside projected images remain unqualified.
- Final native, integrated team/endurance/performance, retained-history and host
  operational qualification remain separate gates. Passing this migration slice
  does not close them.

Older results and failed gates are preserved in [status history](STATUS_HISTORY.md).
They are evidence for their original candidates, not current status statements.
