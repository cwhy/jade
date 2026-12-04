// SPDX-License-Identifier: MPL-2.0
// Legacy reducer wiring. The read/projection algorithm is checked TypeScript.
import { createDocumentReader } from "./read-view.js";
import { effectiveLanguageRecord } from "../model/code-language.js";
import {
  text as storedText,
  gapAt as storedGap,
  resolveGap as storedResolve,
} from "../model/engine.js";
import {
  conversionLayout,
  conversionTokens,
} from "../model/text-conversion.js";
import { listMarkers } from "../model/list-marker.js";
export const documentView = createDocumentReader({
  layout: conversionLayout,
  conversionTokens,
  storedText,
  storedGap,
  storedResolve,
  listMarkers,
  conversionLanguage(state, conversion) {
    const entry = state.nodes[state.root].textConversions.find(
      (e) => e.id === conversion,
    );
    if (!entry) throw Error("Missing logical conversion record");
    return effectiveLanguageRecord(state, entry);
  },
});
export const text = (state, id) => documentView(state).text(id);
export const gapAt = (state, id, offset, affinity) =>
  documentView(state).gapAt(id, offset, affinity);
export const resolveGap = (state, gap) => documentView(state).resolveGap(gap);
