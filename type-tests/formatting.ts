// SPDX-License-Identifier: MPL-2.0
import type {InlineFormatOptions,FormatSummary} from '@cwhy/jade-core/types';
// @ts-expect-error A color control cannot send a link payload.
const wrong:InlineFormatOptions={property:'color',value:{type:'link',attrs:{href:'https://example.com'}}};
declare const summary:FormatSummary;
// @ts-expect-error Hosts cannot mutate a query's captured targets.
summary.ids.push('fabricated');
const clear:InlineFormatOptions={property:'clearFormat'};
void wrong;void clear;

import type {CellFormatOptions} from '@cwhy/jade-core/types';
// @ts-expect-error Whole-cell controls cannot edit text links.
const cellLink:CellFormatOptions={property:'link',value:null};
void cellLink;
