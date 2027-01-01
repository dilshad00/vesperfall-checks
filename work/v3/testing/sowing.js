// The meadow made in slices: the same tiles as in one go, no hole near the traveller, dug and burnt ground at once.
import {strict as assert} from 'node:assert'
import {SceneFrame,presets} from '../render'
import {World} from '../world'
import {PI} from '../core'
import {drawWorld} from '../view'
import {makeTile} from '../meadow'
import {freshPicture,pictureDone} from '../spare'
const w=new World();w.s.safe=true;const r=new SceneFrame();r.p=presets.fine;r.map=0;r.quality='fine';r.cam.aspect=2.23;r.end=()=>{};w.p.mount=true;w.p.view=1;w.warp(60,-70,1.2,.03)
const film=()=>{freshPicture(w.p.x,w.p.z);w.spare=2.5;r.ahead=true;drawWorld(w,r);pictureDone()}
let seen=0,holes=0,rough=0,looked=0
for(let i=0;i<620;i++){w.step(1/60,{z:1,run:true});if(i%200===150)w.p.yaw+=1.1;film();if(i<5)continue
 const T=w.land.meadows,e=r.cam.position;for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++){const x=Math.floor(e.x/4)+a,z=Math.floor(e.z/4)+b,d=Math.hypot(e.x-x*4-2,e.z-z*4-2);if(d>15)continue;if(d>4&&!r.visible(w.land.standing?.(x*4+2,z*4+2)||e,3))continue;looked++;const t=T.get(x+','+z);if(!t)holes++;else if(d<5&&t.lod)rough++}}
console.log('looked at',looked,'tiles near by, missing',holes,', still coarse under the feet',rough);assert.ok(holes<=looked*.002,'holes in the meadow');assert.ok(rough<looked*.02,'coarse under the feet')
let n=0;for(const [k,t] of w.land.meadows){if(t.rev!==w.land.revision||n>24)continue;const [x,z]=k.split(',').map(Number),m=makeTile(w.land,x,z,t.lod);if((w.land.dirt.chunks.size?w.land.dirt.at(x,z)?.rev||0:0)!==t.soil)continue;assert.equal(m.i.length,t.m.i.length,'another tile '+k);assert.ok(m.v.every((q,i)=>q===t.m.v[i]),'another tile '+k);n++}
assert.ok(n>8);console.log('PASS',n,'tiles the same as in one go')
w.p.mount=false;for(let i=0;i<120;i++){w.step(1/60);film()}
const x=Math.floor((w.p.x-1.2)/4),z=Math.floor(w.p.z/4),key=x+','+z,X=x*4+2,Z=z*4+2,was=w.land.meadows.get(key);assert.ok(w.land.dirt.scoop(X,Z,.9,.4)>0);const rev=w.land.dirt.at(x,z)?.rev;let took=-1;for(let i=0;i<40&&took<0;i++){w.step(1/60);film();const t=w.land.meadows.get(key);if(t&&t.soil===(w.land.dirt.at(x,z)?.rev||0)&&t!==was)took=i+1}
console.log('dug ground shows in the meadow after',took,'pictures',rev!=null?'':'(nothing dug)');assert.ok(took>0&&took<=14,'dug ground comes late')
console.log('PASS sowing')
