// Evening prayer: node testing/sim.mjs testing/faith.js
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {CHAPEL} from '../faith'
import {dist,PI} from '../core'
const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=15.95;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(-70,30,PI,.1);let best=0,led=0,pray=0
for(let t=0;t<60*125;t++){w.halt=0;w.beasts=[];w.s.weather.kind='clear';w.step(1/60);if(t%60===0){best=Math.max(best,w.folk.filter(a=>w.s.faith?.list.includes(a.id)&&dist(a,CHAPEL)<5.4).length);pray=Math.max(pray,w.folk.filter(a=>a.action==='pray').length);if(w.folk.some(a=>a.id==='aldous'&&a.task==='Leading the evening prayer'))led++}}
assert.ok(w.s.faith.list.length>=4,'too few '+w.s.faith.list.length);assert.ok(best>=w.s.faith.list.length*.7,best+' of '+w.s.faith.list.length+' came');assert.ok(led>10,'no priest');assert.ok(pray>=3);assert.equal(w.s.faith.line,4);console.log('PASS evening prayer:',best,'of',w.s.faith.list.length,'came,',pray,'knelt, the priest spoke for',led,'s')
