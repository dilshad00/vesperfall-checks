// The castle hill: over the arched bridge on foot and on horseback, up the road to the gate, nobody falls through.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {VIADUCT} from '../places'
import {v,PI,hypot,atan2} from '../core'
const w=new World();w.p.mount=false;w.s.safe=true;w.folk=[];const p=w.p,go=(path,run,limit=40)=>{let t=0;for(const [x,z] of path){while(hypot(p.x-x,p.z-z)>.7&&t<limit){p.yaw=atan2(x-p.x,z-p.z);p.pitch=0;w.updateLook();w.halt=0;w.step(1/60,{z:1,run});t+=1/60}assert.ok(hypot(p.x-x,p.z-z)<1,'stuck at '+p.x.toFixed(1)+','+p.y.toFixed(1)+','+p.z.toFixed(1)+' on the way to '+x+','+z)}return t}
for(const mount of [false,true]){w.warp(-2,-65.6,PI/2);p.mount=mount;const l=[...VIADUCT.map(q=>[q[0],q[1]]),[-33,-77.5]];let low=99,t=go(l,mount);assert.ok(Math.abs(p.y-w.land.floor(p.x,p.z))<.4);const m=VIADUCT[2];assert.ok(w.land.floor(m[0],m[1])-w.land.ground(m[0],m[1])>9,'a real gorge below');t+=go([...l].reverse(),mount);console.log('PASS the bridge '+(mount?'on horseback':'on foot')+', '+t.toFixed(0)+' s')}
w.warp(1.6,-44,PI);p.mount=false;go([[3.6,-48],[2.4,-52],[-.3,-56],[-3,-60],[-2.4,-64],[0,-72],[0,-76]],true);assert.ok(p.y>32.5);console.log('PASS up the road to the gate')
// Whoever steps off lands below, not inside the rock.
w.warp(15,-66.5,0);for(let i=0;i<240;i++){w.halt=0;w.step(1/60,{z:1})}assert.ok(p.y<24&&p.y>=w.land.floor(p.x,p.z)-.1,'over the edge '+p.y);console.log('PASS the edge is an edge')
