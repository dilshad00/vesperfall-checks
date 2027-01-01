// Walks through fresh holes in a wall: nobody may be held up by the rubble for long.
// Rare trouble shows only in many walks: about 240 over the four runs.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {breach} from '../destroy'
import {rooms} from '../rooms'
import {v,xf,atan2} from '../core'
const all=[];for(let k=0;k<60;k++){const w=new World();w.p.mount=false;w.s.safe=true;const o=w.town.objects.find(o=>o.id==='farm'),R=rooms.farm;breach(w,o,v(R.w*.62,1,R.d),1.05,null,v(0,0,-1),true)
 const a=xf(o.mat,v(R.w*.62,0,R.d+1.6)),b=xf(o.mat,v(R.w*.62,0,R.d-1.1)),inv=o.mat.clone().invert();for(const q of [...w.loose.bodies])if(q.room==='farm')w.loose.remove(q)
 w.warp(a.x,a.z);w.p.yaw=atan2(b.x-a.x,b.z-a.z);w.updateLook();for(let i=0;i<90;i++)w.step(1/60)
 let t=0;for(;t<480;t++){w.halt=0;w.step(1/60,{z:1});if(xf(inv,v(w.p.x,w.p.y,w.p.z)).z<R.d-.6)break}
 if(t>=300){const p=w.p,r=.252,L=xf(inv,v(p.x,p.y,p.z)),firm=w.space.support(p,r);console.log('HELD at',L.toArray().map(n=>n.toFixed(2)).join(),'heap',w.loose.support(p,r,firm).toFixed(2),'firm',firm.toFixed(2),'y',p.y.toFixed(2),'stuck',p.stuck,'wade',p.wade>w.s.time,'timber',w.timber.support(p,r,firm).toFixed(2));for(const q of w.loose.near(p.x,p.z,r+.1))console.log('  ',q.spec.name,q.spec.mass|0,'lite',q.lite,'sleep',q.sleep,'lean',q.lean,xf(inv,q.c).toArray().map(n=>n.toFixed(2)).join());for(const y of [0,.3,.6,1,1.4])for(const b of w.space.around(p.x,p.z,.4))if(w.space.contact(p.x+Math.sin(p.yaw)*.05,p.z+Math.cos(p.yaw)*.05,p.y+y,.1,r,b))console.log('   wall at',y,b.id,b.y0?.toFixed(2),b.y1?.toFixed(2))}
 all.push(+(t/60).toFixed(1))}
all.sort((a,b)=>a-b);console.log(all.slice(-12).join(' '));assert.ok(all.at(-1)<5,'held up for '+all.at(-1)+' s');console.log('PASS '+all.length+' walks through a hole, slowest '+all.at(-1)+' s')
