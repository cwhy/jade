// SPDX-License-Identifier: MPL-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

test("retained-content adapters initialize from model, grid and placement entry points", () => {
  for (const entry of [
    "model/cell-clear.js",
    "model/table-format.js",
    "selection/grid.js",
    "model/table-reorder.js",
    "model/column-distribution.js",
    "model/container-home.js",
    "model/container-placement-admission.js",
    "model/container-layout.js",
    "model/boundary-holds.js",
    "model/source-edge.js",
    "model/display-slot.js",
    "model/display-placement-query.js",
    "model/creation-queries.js",
    "model/creation-extent.js",
    "model/paragraph-exit.js",
    "model/structural-plan.js",
    "model/item-placement.js",
    "model/commands.js",
    "model/creation-placement-model.js",
    "model/creation-placement-lifecycle.js",
    "model/creation-placement.js",
    "model/boundary-paragraph.js",
    "selection/table-query.js",
    "selection/table.js",
    "commands/boundary-plan.js",
    "model/adjacent-query.js",
    "commands/adjacent-plan.js",
    "model/adjacent-creation.js",
    "model/adjacent-paragraph.js",
    "model/text-fields.js",
    "commands/code-indent-plan.js",
    "commands/prose.js",
    "model/join-contributions.js",
    "commands/code-paste-plan.js",
    "commands/code-paste.js",
    "commands/prose-join-plan.js",
    "commands/prose-join.js",
    "search/literal.js",
    "model/text-replacement-plan.js",
    "model/text-replacement.js",
    "commands/text-replacement-review.js",
    "commands/text-replacement.js",
    "collections/non-empty.js",
    "model/undo-identities.js",
    "model/undo-storage.js",
    "model/undo-validation.js",
    "commands/inline-format-plan.js",
    "commands/inline-format.js",
    "commands/text-format-targets.js",
    "commands/text-format.js",
    "commands/cell-format-plan.js",
    "commands/cell-text-format.js",
    "model/effective-language.js",
    "model/language-owner.js",
    "model/code-language.js",
    "model/creation-placement-projection.js",
    "model/container-slot.js",
    "model/container-extent.js",
    "model/retained-source-spans.js",
  ]) {
    const url = new URL(
      "../packages/document-core/src/" + entry,
      import.meta.url,
    ).href;
    const result = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "--eval",
        `await import(${JSON.stringify(url)});`,
      ],
      { encoding: "utf8" },
    );
    assert.equal(result.status, 0, result.stderr || result.error?.message);
  }
});
