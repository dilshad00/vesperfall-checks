// Wherever one stands and looks in a house with more than one storey, its own
// walls, floor and roof are drawn, and no earth hangs in the cellar.
import {strict as assert} from 'node:assert'
import {SceneFrame,presets} from '../render'
import {World} from '../world'
import {rooms} from '../rooms'
import {v,xf} from '../core'
import {drawWorld} from '../view'
import {upOf} from '../upstairs'
const w=new World();w.p.mount=false;w.s.safe=true;w.folk=[];const p=w.p
const look=(o,x,y,z,quality)=>{const r=new SceneFrame();r.p=presets[quality];r.map=r.p.map;r.quality=quality;r.cam.aspect=2.2;r.end=()=>{};const q=xf(o.mat,v(x,0,z));w.warp(q.x,q.z);p.y=o.floor+y;p.eye.set(q.x,p.y+1.613,q.z)
 // The door must hang and be shut: that is when only the room itself is drawn.
 for(let i=0;i<20;i++)w.step(1/60);assert.ok(o.id==='innvault'||o.door&&Math.abs(o.door.open)<.02);assert.ok(Math.abs(p.y-o.floor-y)<.2,'fell to '+(p.y-o.floor))
 let least=1e9,at='';for(let a=0;a<12;a++)for(const pitch of [-.5,0,.7]){p.yaw=a*Math.PI/6;p.pitch=pitch;w.updateLook();drawWorld(w,r);let n=0;for(const d of r.list)if(d.show&&d.fog===.44)n+=d.m.i.length/3;if(n<least){least=n;at=(a*30)+'° '+pitch}}return [least,at]}
const inn=w.town.rooms.find(o=>o.id==='inn'),quay=w.town.rooms.find(o=>o.id==='quay'),vault=w.town.rooms.find(o=>o.id==='innvault')
for(const quality of ['low','balanced'])for(const [o,x,y,z,name] of [[inn,0,0,2,'inn hall'],[inn,1,upOf(rooms.lion),0,'inn attic'],[inn,-3.4,upOf(rooms.lion),-1.9,'inn attic by the stair'],[inn,3,upOf(rooms.lion),1.5,'inn attic at the front'],[vault,.4,0,-.9,'cellar'],[quay,0,0,1,'quay hall'],[quay,.5,upOf(rooms.quay),0,'quay upstairs']]){const [n,at]=look(o,x,y,z,quality);assert.ok(n>(o===vault?4000:9000),quality+' '+name+' vanishes looking '+at+': '+n);if(quality==='low')console.log('PASS '+name+', never less than '+Math.round(n)+' triangles of its own')}
// The ground tiles leave the cellar free.
{const L=w.land;w.warp(16.5,6);const r=new SceneFrame();r.p=presets.fine;r.quality='fine';r.cam.position.set(16.5,1,6);let bad=0;for(const [i,j] of [[0,0],[1,0]]){const t=L.make(i,j,0),V=t.mesh.v,I=t.mesh.i;for(let k=0;k<I.length;k+=3){const c=[0,1,2].map(q=>(V[I[k]*12+q]+V[I[k+1]*12+q]+V[I[k+2]*12+q])/3);if(c[0]>14.05&&c[0]<18.95&&c[2]>4.05&&c[2]<8.95)bad++}}assert.equal(bad,0,bad+' faces of earth in the cellar');console.log('PASS no earth in the cellar')}
