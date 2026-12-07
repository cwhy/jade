// SPDX-License-Identifier: MPL-2.0
import { publishListPartition } from "../packages/document-core/src/model/list-publication.js";
import type {
  ListPublicationFamily,
  ListPublicationResult,
} from "../packages/document-core/src/model/list-publication.js";
import type { BlockId } from "../packages/document-core/src/types/text.js";
declare const block: BlockId;
const base = {
  order: ["home"],
  cuts: {},
  list: block,
  homeItem: block,
  rest: [],
  layout: { parentItems: [block] as const, childItems: [] },
};
// @ts-expect-error A generated child list always has a retained child identity.
const missingChild: ListPublicationFamily = {
  ...base,
  generatedChildList: true,
  childList: null,
};
declare const result: ListPublicationResult;
// @ts-expect-error Publication results cannot mutate retained placement witnesses.
result.placements["item"] = "new";
declare const host: Parameters<typeof publishListPartition>[4];
// @ts-expect-error List publication cannot alter text replicas.
host.write("replicas");
void missingChild;
