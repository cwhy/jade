// SPDX-License-Identifier: MPL-2.0
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

test("retained-content and formatting adapters initialize from either entry point", () => {
  for (const entry of ["cell-clear.js", "table-format.js"]) {
    const url = new URL(
      "../packages/document-core/src/model/" + entry,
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
