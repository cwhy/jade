// SPDX-License-Identifier: MPL-2.0
import type { CreateTableCommand, StableGap, TextPoint } from "@cwhy/jade-core/types";
declare const at: StableGap, point: TextPoint;
const create: CreateTableCommand = {kind: "tableCreate", at, rows: 2, columns: 3};
// @ts-expect-error A rendered point is not a durable insertion position.
const unstable: CreateTableCommand = {...create, at: point};
// @ts-expect-error Dimensions must be parsed before constructing a command.
const unparsed: CreateTableCommand = {...create, rows: "2"};
void [create, unstable, unparsed];
