// The surface of the water as it is handed to the card. In 8.0 whole squares were
// missing on phones, because the sheets shared out a budget that ran dry.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {CELL,N} from '../flood'
import {PI,hypot} from '../core'
const Q=N-1,part=process.argv[3]||''
const open=(x,z)=>{const w=new World();w.p.mount=false;w.s.safe=true;setHour(w.s,10);w.warp(x,z,PI,.4);w.folk=[];return w}
const go=(w,t,f)=>{for(let i=0;i<t*60;i++){w.halt=0;w.beasts=[];w.step(1/60);f?.(i)}}
const card=w=>({frame:0,cam:{position:{x:w.p.x,y:w.p.y+1.6,z:w.p.z}},far:0,field:null,draw(){this.far++},flood(q){this.field=q}})
const show=(w,r)=>{r.frame++;Object.assign(r.cam.position,{x:w.p.x,y:w.p.y+1.6,z:w.p.z});r.field=null;w.flood.draw(r)}
// Every wet cell must be drawn, whatever way the traveller goes, at 24 pictures a second.
if(!part||part==='whole'){
 const w=open(0,4),r=card(w);w.s.weather={kind:'storm',until:1e9,count:0};w.air.rain=1;go(w,.2);w.flood.soak=1;let seen=0,none=0
 for(let k=0;k<24*14;k++){w.halt=0;w.beasts=[];w.step(1/60);w.step(1/60);w.p.x=6*Math.sin(k*.05);w.p.z=2+7*Math.cos(k*.031);show(w,r);const F=w.flood,f=r.field;if(!f){none++;continue}
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){const q=((F.oz+j)&Q)*N+((F.ox+i)&Q);if(F.K[q]===1&&F.D[q]>.02){seen++;assert.ok(f.wet[(j>>3)*N/8+(i>>3)],'a wet cell is not drawn')}}}
 assert.ok(seen>1e4,'only '+seen+' wet cells');assert.ok(none<40,'no water for '+none+' pictures');console.log('PASS every wet cell is drawn:',seen,'looked at,',none,'pictures while the ground is laid out')
}
// A calm flood is flat, and it does not jump from picture to picture.
if(!part||part==='calm'){
 const w=open(0,6),r=card(w);w.s.weather={kind:'clear',until:1e9,count:0};go(w,.2);const F=w.flood;F.rise=1.3;F.ox=F.oz=1e9;F.K.fill(0);F.D.fill(0);F.todo.length=0;F.awake=true;for(let k=0;k<9;k++)F.ensure(0,6);go(w,12,()=>{F.rise=1.3});let old=null,jump=0,steep=0,n=0
 for(let k=0;k<60;k++){w.step(1/60);F.rise=1.3;show(w,r);const f=r.field,d=f.data;for(let j=20;j<108;j++)for(let i=20;i<108;i++){const q=(((F.oz+j)&Q)*N+((F.ox+i)&Q)),e=(((F.oz+j)&Q)*N+((F.ox+i+1)&Q));if(d[q*4+1]<.3||d[e*4+1]<.3||F.roof[q]!==F.roof[e])continue;n++;steep=Math.max(steep,Math.abs(d[q*4]-d[e*4]));if(old)jump=Math.max(jump,Math.abs(d[q*4]-old[q*4]))}old=d.slice()}
 assert.ok(n>1e5,'too little water '+n);assert.ok(jump<.02,'it jumps by '+jump);assert.ok(steep<.09,'steps of '+steep);console.log('PASS calm water: steps',(steep*100).toFixed(1),'cm, moves',(jump*100).toFixed(2),'cm a picture')
}
// A torrent foams, stays in one piece and loses nothing.
if(!part||part==='torrent'){
 const w=open(0,2),r=card(w);w.s.weather={kind:'clear',until:1e9,count:0};w.s.drains={open:false,held:0,ran:0};go(w,.2);const F=w.flood;F.ensure(0,2);F.over=null;let spike=0,foam=0,fast=0
 const sum=()=>{let s=0;for(let k=0;k<N*N;k++)if(F.K[k]===1)s+=F.D[k];return s*CELL*CELL};let put=0
 for(let k=0;k<20*7;k++){F.wish=2;F.awake=true;if(k<80)put+=F.pour(-1,-6,.12,1.1,0,1.2);F.flow(0);for(let j=4;j<N-4;j++)for(let i=4;i<N-4;i++){const c=((F.oz+j)&Q)*N,q=c+((F.ox+i)&Q),a=c+((F.ox+i-1)&Q),b=c+((F.ox+i+1)&Q);if(F.K[q]!==1||F.D[q]<.05)continue;foam=Math.max(foam,F.F[q]);fast=Math.max(fast,hypot(F.X[q],F.Z[q]));if(k>90)spike=Math.max(spike,F.D[q]-Math.max(F.D[a],F.D[b],.1)-.0)}}
 const left=sum()+(F.gone||0);assert.ok(Math.abs(left-put)<put*.03+.2,'put '+put+' left '+left);assert.ok(foam>.25,'no foam '+foam);assert.ok(fast>.6&&fast<9,'speed '+fast);assert.ok(spike<.35,'a spike of '+spike);console.log('PASS torrent: foam',foam.toFixed(2),'speed',fast.toFixed(1),'m/s, highest spike',(spike*100).toFixed(0),'cm,',put.toFixed(1),'m3 in,',left.toFixed(1),'accounted for')
}
// What it costs, on this machine.
if(!part||part==='cost'){
 const w=open(0,6),r=card(w);w.s.weather={kind:'storm',until:1e9,count:0};go(w,.2);const F=w.flood;F.rise=1.3;F.ox=F.oz=1e9;F.K.fill(0);F.D.fill(0);F.todo.length=0;for(let k=0;k<9;k++)F.ensure(0,6);go(w,1);for(let k=0;k<200;k++)show(w,r);const T=(n,f)=>{const a=performance.now();for(let i=0;i<n;i++)f();return (performance.now()-a)/n};const flow=T(80,()=>F.flow(1)),look=T(60,()=>F.look()),draw=T(120,()=>show(w,r));console.log('PASS cost: physics',flow.toFixed(2),'ms and surface',look.toFixed(2),'ms, 20 times a second; picture',draw.toFixed(2),'ms')
 assert.ok(flow<14&&look<12&&draw<9,[flow,look,draw].join())
}
