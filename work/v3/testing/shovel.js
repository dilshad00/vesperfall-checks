import {strict as assert} from 'node:assert'
import {World} from '../world'
import {pose} from '../motion'
import {travellerCamera} from '../wayfarer'
import {SPADE} from '../equipment'
// The shovel: tap tosses aside, hold keeps the earth and lets go ahead, block pushes.
const start=()=>{const w=new World();w.p.mount=false;w.s.safe=true;w.warp(57,33.4,Math.PI,-.35);w.p.view=1;w.equip(SPADE);w.beasts=[];return w}
const go=(w,s,i={})=>{for(let k=0;k<s*60;k++){w.beasts=[];w.step(1/60,i);const a=travellerCamera(w,1.7)?.subject;if(a){const q=pose({...a,role:'wayfarer',hp:100},w.s.time,(x,z)=>w.land.floor(x,z));assert.ok(q.bones.every(m=>m.elements.every(Number.isFinite)));if(a.wield===SPADE&&!w.p.mount)assert.ok(q.items.length,'no shovel in the hands')}}}
const tossed=w=>w.events.filter(e=>e.type==='tossed').length
{const w=start();w.hit();go(w,.5);assert.equal(tossed(w),0);go(w,.7);assert.equal(tossed(w),1);go(w,2);const d=w.land.dirt;let side=0,ahead=0;for(let x=54;x<60;x+=.2)for(let z=28;z<33;z+=.2){const l=d.looseAt(x,z);if(Math.abs(x-57)>.7)side+=l;else ahead+=l}assert.ok(side>ahead,'not aside '+side+' '+ahead);assert.equal(w.p.load,0);console.log('PASS tap: a bite tossed aside')}
{const w=start();w.hit();go(w,2.2,{cast:true});assert.ok(w.p.load>.01,'nothing on the blade');assert.equal(tossed(w),0);w.p.pitch=.15;go(w,.8);assert.equal(tossed(w),1);go(w,2);let far=0;for(let x=55;x<59;x+=.2)for(let z=24;z<31;z+=.2)far+=w.land.dirt.looseAt(x,z);assert.ok(far>.2,'did not fly ahead '+far);console.log('PASS hold: carried on the blade, thrown ahead')}
{const w=start();go(w,2.4,{guard:true,z:1});go(w,1);let best=0,at=0;for(let z=22;z<33.4;z+=.1){const h=w.land.dirt.delta(57,z);if(h>best){best=h;at=z}}assert.ok(best>.12,'no heap before the blade '+best);assert.ok(at<w.p.z,'heap is behind');let low=0;for(let z=w.p.z+.4;z<32;z+=.1)low=Math.min(low,w.land.dirt.delta(57,z));assert.ok(low<-.02,'no track');console.log('PASS block: shoves a heap of',best.toFixed(2),'m ahead and leaves a track of',(-low).toFixed(2),'m')}
{const w=start();w.hit();go(w,2,{cast:true});const V=w.p.load;w.equip(0);go(w,1);assert.equal(w.p.load,0);assert.ok(V>0);w.p.broom=null;console.log('PASS changing tools lays the earth down')}
