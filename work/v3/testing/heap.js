// Earth thrown against a tower lies down as a heap, not as a spike: node testing/sim.mjs testing/heap.js
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {C} from '../dirt'
const w=new World();w.p.mount=false;w.s.safe=true;setHour(w.s,10);w.s.weather={kind:'clear',until:1e9,count:0};w.folk=[]
const d=w.land.dirt,steep=(x,z,R)=>{let top=0,s=0;for(let i=-R;i<=R;i+=C)for(let j=-R;j<=R;j+=C){const X=x+i,Z=z+j;if(d.closed(X,Z))continue;const h=d.looseAt(X,Z);top=Math.max(top,h);for(const [a,b] of [[C,0],[0,C]])if(!d.closed(X+a,Z+b)&&d.looseAt(X,Z)>.05)s=Math.max(s,Math.abs(w.land.floor(X+a,Z+b)-w.land.floor(X,Z))/C)}return [top,s]}
for(const [id,x0,z0] of [['the tower',-6.2,-16.6],['the inn',0,0]]){
 // Find open ground right beside a wall.
 const o=w.town.objects.find(o=>o.id===(id==='the tower'?'burial':'inn')),c=o.mid;let P=null;for(let a=0;a<6.28&&!P;a+=.13)for(let l=9;l>1;l-=.1){const X=c.x+Math.sin(a)*l,Z=c.z+Math.cos(a)*l;if(d.closed(X,Z)){const L=l+.16;P=[c.x+Math.sin(a)*L,c.z+Math.cos(a)*L];if(d.closed(...P)||w.land.deck(...P)!=null)P=null;break}}
 assert.ok(P,id);w.warp(P[0]+2,P[1]+2);for(let k=0;k<4;k++){d.pour(P[0],P[1],.5,.35);for(let i=0;i<60;i++){w.halt=0;w.beasts=[];w.folk=[];w.step(1/60,{})}}for(let i=0;i<300;i++){w.halt=0;w.beasts=[];w.folk=[];w.step(1/60,{})}
 const [top,s]=steep(P[0],P[1],3);assert.ok(top>.2,'the earth is gone '+top);assert.ok(top<1.35,id+': a spike of '+top.toFixed(2)+' m');assert.ok(s<2.2,id+': too steep '+s.toFixed(2));console.log('PASS heap beside',id+': two cubic metres,',top.toFixed(2),'m high, slope',s.toFixed(2));void x0;void z0
}
