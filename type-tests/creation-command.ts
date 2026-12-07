// SPDX-License-Identifier: MPL-2.0
import type { CreationActive } from "@cwhy/jade-core/types";
const inverse: CreationActive<false> = {
  kind: "creationActive",
  creation: "birth",
  active: false,
};
const command: CreationActive = inverse;
// @ts-expect-error Creator activity commands require a creation identity.
const missing: CreationActive = { kind: "creationActive", active: true };
const wrong: CreationActive<false> = {
  kind: "creationActive",
  creation: "birth",
  // @ts-expect-error A deactivation witness cannot carry an activation.
  active: true,
};
void [command, missing, wrong];
