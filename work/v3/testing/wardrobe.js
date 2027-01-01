import {strict as assert} from 'node:assert'
import {World} from '../world'
import {wearing,wearRole,toggle,pickUp,usual,drawCoat,OUTER,DYES} from '../wardrobe'
import {buildBody,looks} from '../body'
import {pose} from '../motion'
import {travellerCamera} from '../wayfarer'
import {v} from '../core'
// Clothes on and off, in every colour; a cape on the ground is cloth, and can be put on again.
const w=new World();w.p.mount=false;w.warp(57,33,0);w.p.view=1;const c=wearing(w.s);assert.equal(wearRole(w.s),'wayfarer')
const sizes={};for(const [k] of OUTER)for(const shirt of [1,0])for(const extra of [0,1]){Object.assign(c,{outer:k,shirt,scarf:extra,gloves:extra,fur:1-extra});c.dye.outer=(c.dye.outer+3)%DYES.length;const r=wearRole(w.s),m=buildBody(r,1);assert.ok(looks[r]&&m.v.every(Number.isFinite)&&m.i.length>3000,r);sizes[r]=m.i.length/3}
assert.ok(new Set(Object.values(sizes)).size>=10,'garments do not differ');console.log('PASS',Object.keys(sizes).length,'sets of clothes')
w.s.wear=usual();toggle(w,'cape');assert.ok(!w.s.wear.cape&&w.s.coat);const r={cam:{position:v(w.p.x,w.p.y+1.6,w.p.z)},draw(){}};for(let i=0;i<300;i++){w.step(1/60);drawCoat(w,r)}
const q=w.coatSheet;let hi=0;for(let k=0;k<q.n;k++){const y=q.p[k*3+1]-w.land.floor(q.p[k*3],q.p[k*3+2]);assert.ok(y>-.02,'in the ground');hi=Math.max(hi,y)}assert.ok(hi>.04&&hi<.5,'does not lie down '+hi);console.log('PASS the cape lies on the ground, highest fold',hi.toFixed(2),'m')
const n=new World(JSON.parse(w.snapshot()));assert.ok(n.s.coat&&!n.s.wear.cape);n.p.mount=false;const o=n.s.coat;n.warp(o.x,o.z-1.1,0,.75);n.p.view=0;n.beasts=[];n.folk=[];const t=n.target();assert.equal(t?.type,'coat','cannot be aimed at: '+t?.type);n.use();assert.ok(n.s.wear.cape&&!n.s.coat);console.log('PASS saved, found again and put on')
{const {bag}=await import('../hold'),w=new World(),s=w.s,cape=()=>bag(w).find(q=>q.id==='cape');wearing(s);cape().act();assert.equal(s.wear.cape,0);assert.ok(cape(),'a cape taken off stays in the bag');assert.ok(!s.coat);cape().act();assert.equal(s.wear.cape,1)
 const old=JSON.parse(w.snapshot());delete old.capeBack;old.wear.cape=0;old.coat={zone:0,x:3,z:3,yaw:0,dye:2,at:0};const b=new World(old);assert.equal(b.s.wear.cape,1);assert.equal(b.s.wear.dye.cape,2);assert.ok(!b.s.coat);console.log('PASS the cape stays in the bag, and a lost one comes back')}
