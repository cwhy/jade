// SPDX-License-Identifier: MPL-2.0
import {
  envelope,
  requireWireVersion,
  WIRE_VERSION,
} from "@cwhy/jade-protocol";
import type { ActorId, OperationId, SequenceNumber } from "@cwhy/jade-protocol";
declare const incoming: unknown;
const checked = envelope(incoming, "actor");
const actor: ActorId = checked.actor;
const operation: OperationId = checked.id;
const sequence: SequenceNumber = checked.seq;
void [actor, operation, sequence];
// @ts-expect-error Operation identity cannot be used as actor identity.
const wrongActor: ActorId = checked.id;
// @ts-expect-error Unvalidated data cannot manufacture a validated operation ID.
const unchecked: OperationId = "actor:stream:1";
// @ts-expect-error Intent payload is still unknown until semantic admission.
checked.intent.value.toUpperCase();
// @ts-expect-error Authenticated actor argument must be a string.
envelope(incoming, 123);
declare let wire: unknown;
requireWireVersion(wire);
const currentWire: typeof WIRE_VERSION = wire;
void currentWire;
