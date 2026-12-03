// SPDX-License-Identifier: MPL-2.0
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
export function buildTypes(root) {
  const compiler = path.join(root, "node_modules/typescript/bin/tsc");
  for (const args of [
    ["-p", "packages/protocol/tsconfig.json"],
    ["-p", "packages/document-core/tsconfig.json"],
    ["-p", "tsconfig.json", "--noEmit"],
  ]) {
    const r = spawnSync(process.execPath, [compiler, ...args], {
      cwd: root,
      encoding: "utf8",
    });
    if (r.status !== 0)
      throw Error(
        "TypeScript boundary check failed\n" +
          (r.stdout || "") +
          (r.stderr || ""),
      );
  }
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  buildTypes(fileURLToPath(new URL("..", import.meta.url)));
