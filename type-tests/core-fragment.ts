import {
  validateFragment,
  plainFragment,
  htmlText,
  marks,
} from "@cwhy/jade-core/fragment";
import type { Fragment, Mark } from "@cwhy/jade-core/fragment";
import { immutable } from "@cwhy/jade-core/immutability";
declare const untrusted: unknown;
const checked: Fragment = validateFragment(untrusted);
htmlText(checked);
htmlText(plainFragment("one\ntwo"));
const normalized: Mark[] = marks(untrusted);
for (const mark of normalized) {
  if (mark.type === "link") mark.attrs.href.toUpperCase();
  // @ts-expect-error Different formatting properties have different attributes.
  if (mark.type === "link") mark.attrs.color;
}
// @ts-expect-error Wire data is not a validated fragment.
htmlText(untrusted);
// @ts-expect-error A link requires href, not a color attribute.
const wrongMark: Mark = { type: "link", attrs: { color: "red" } };
const frozen = immutable(checked);
// @ts-expect-error Immutable public view preserves recursive read-only types.
frozen.blocks[0]!.content[0]!.text = "overwrite";

import type {BlockId as ReadonlyBlockId} from '@cwhy/jade-core/types';
declare const originalIdentity:ReadonlyBlockId;
const preservedIdentity:ReadonlyBlockId=immutable({id:originalIdentity}).id;
// @ts-expect-error Readonly projection must not erase the distinction between identity kinds.
const wrongIdentity:import('@cwhy/jade-core/types').ReplicaId=preservedIdentity;
void wrongIdentity;
