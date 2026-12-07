// SPDX-License-Identifier: MPL-2.0
import {prepareLiteral,scanLiteral,drain,drainAsync,validateQuery} from '@cwhy/jade-core/literal-search';
import type {PreparedLiteral,LiteralMatch} from '@cwhy/jade-core/literal-search';
declare const source:PreparedLiteral,query:unknown;
// @ts-expect-error Raw text is not a prepared source with mapped grapheme edges.
scanLiteral('raw','r');
// @ts-expect-error Consumers cannot rewrite the prepared boundary map.
source.boundaries.set(1,2);
const step=prepareLiteral('Straße').next();
if(!step.done){
  // @ts-expect-error Yielded checkpoints are not completed search data.
  const prepared:PreparedLiteral=step.value;
  void prepared;
}
// @ts-expect-error The caller awaits cooperative completion before reading matches.
const early:LiteralMatch[]=drainAsync(scanLiteral(source,'a'),async()=>{});
validateQuery(query);query.toUpperCase();
const result:LiteralMatch[]=drain(scanLiteral(drain(prepareLiteral('Straße')),'ss'));
void [early,result];
