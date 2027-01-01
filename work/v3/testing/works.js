// Building by hand: node testing/sim.mjs testing/works.js [hands|cabin|trim|strut|save|blast|stairs]
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {v,PI,hypot,atan2} from '../core'
import {worksOf,cabin,standing,suggest,proposals,U,aimWork,canTake,standOn} from '../works'
import {weigh} from '../timber'
import {travellerCamera} from '../wayfarer'
import {pose} from '../motion'
const part=process.argv[3]||'',on=k=>!part||part===k,X0=57,Z0=30
const start=()=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,10);w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X0,Z0+4,PI,.2);w.p.view=1;w.folk=[];w.beasts=[];return w}
const go=(w,t,i={},f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100;w.step(1/60,i);if(k%15===0){const a=travellerCamera(w,1.7)?.subject;if(a){const q=pose({...a,role:'wayfarer',hp:100},w.s.time,(x,z)=>w.land.floor(x,z));assert.ok(q.bones.every(m=>m.elements.every(Number.isFinite)))}}f?.(k)}}
const look=(w,p)=>{const e=w.p.eye;w.p.yaw=atan2(p.x-e.x,p.z-e.z);w.p.pitch=Math.atan2(e.y-p.y,hypot(p.x-e.x,p.z-e.z));w.updateLook()}
const give=(w,size=1)=>{const b=w.timber.spawnLoad(v(w.p.x,w.p.y+.3,w.p.z-1),{len:1.95,rad:size<1?.08:.15,axis:v(1,0,0)},'player');if(size<1){b.part=size;b.R=.16;weigh(b)}w.timber.hold(b);go(w,1.4);return b}
// Stand so that it can be seen, look at it, and press the button.
const place=(w,c,name,mode=null,from=null)=>{const f=from||v(c.x,0,c.z+2.3);w.warp(f.x,f.z,PI,0);w.p.view=0;if(from?.y)w.p.y=from.y;w.timber.held?.c.set(w.p.x,w.p.y+1.5,w.p.z);go(w,.05);if(mode!=null)w.p.buildMode=mode;look(w,c);go(w,.1);look(w,c);const g=suggest(w);assert.ok(g,'nothing fits at '+c.toArray().map(x=>x.toFixed(1))+' for '+name+'; possible: '+proposals(w).map(q=>q.name).join());assert.match(g.name,name);w.ghost=g;w.use();const n=w.s.works.list.length;go(w,1.5);assert.ok(!w.setting,'never finished');return w.s.works.list.length>n?w.s.works.list.at(-1):w.s.works.list.at(-1)}
if(on('hands')){
 const w=start(),L=()=>w.s.works.list,g=(x,z)=>v(x,w.land.floor(x,z)+.02,z);give(w);assert.equal(w.ghost,null);go(w,.1,{guard:true});assert.equal(w.p.buildMode,1,'the shield does not turn it');assert.ok(!w.p.guard)
 const a=place(w,g(X0,Z0),/Post/,1);assert.equal(a.k,'post');assert.ok(!w.timber.held);const spots=[[X0+U,Z0],[X0+U,Z0-U],[X0,Z0-U]],P=[a];for(const [x,z] of spots){give(w);P.push(place(w,g(x+.12,z+.1),/Post in line/,1))}
 for(const q of P)assert.ok(q.k==='post');const d=(p,q)=>hypot(p.a[0]-q.a[0],p.a[2]-q.a[2]);for(const [i,j] of [[0,1],[1,2],[2,3],[3,0]])assert.ok(Math.abs(d(P[i],P[j])-U)<.06,'not square '+d(P[i],P[j]));
 const top=(p,q)=>v((p.b[0]+q.b[0])/2,(p.b[1]+q.b[1])/2+.15,(p.b[2]+q.b[2])/2);for(const [i,j] of [[0,1],[1,2],[2,3],[3,0]]){give(w);const b=place(w,top(P[i],P[j]),/Beam/,0,i===2?v(X0+U/2,0,Z0-U-2.3):null);assert.equal(b.k,'beam')}
 let n=0;for(;n<9;n++){give(w);w.warp(X0+U/2,Z0+2.4,PI,0);w.p.view=0;w.timber.held?.c.set(w.p.x,w.p.y+1.5,w.p.z);go(w,.05);w.p.buildMode=0;const c=proposals(w).find(q=>q.name==='Wall'&&q.part.on.includes(P[0].i)&&q.part.on.includes(P[1].i));if(!c)break;place(w,v((c.part.a[0]+c.part.b[0])/2,c.part.a[1],(c.part.a[2]+c.part.b[2])/2),/Wall/,0)}assert.ok(n>=5&&n<8,n+' logs in a wall');
 // It holds, and one cannot walk through it.
 assert.equal(standing(L()).size,L().length);if(w.timber.held)w.timber.release(false);w.warp(X0+U/2,Z0+1.5,PI,0);w.p.view=1;go(w,2.5,{z:1});assert.ok(w.p.z>Z0+.2,'walked through the wall '+w.p.z);w.warp(X0-1.2,Z0-U/2,PI/2,0);go(w,1.6,{z:1});assert.ok(w.p.x>X0+.5,'the open side is blocked '+w.p.x)
 console.log('PASS hands: four posts in a square, four beams,',n,'logs in the wall, all by looking and pressing')
}
if(on('cabin')){
 const w=start(),t=performance.now(),W=cabin(w,X0-U,Z0-4,0),ms=performance.now()-t;go(w,.2);const ok=standing(W.list);assert.equal(ok.size,W.list.length,'hanging in the air: '+W.list.filter(q=>!ok.has(q.i)).map(q=>q.k+q.i).join());const n={};for(const q of W.list)n[q.k]=(n[q.k]||0)+1
 // Up the steps, over the porch, through the door.
 const door=W.list.find(q=>q.k==='door'),c=v((door.a[0]+door.b[0])/2,0,(door.a[2]+door.b[2])/2),step=W.list.filter(q=>q.step)[0],mid=v((step.a[0]+step.b[0])/2,0,(step.a[2]+step.b[2])/2);w.warp(mid.x,mid.z-1.7,0,0);const y0=w.p.y;w.p.view=1;go(w,2.4,{z:1});assert.ok(w.p.y>y0+.45,'not up the steps '+(w.p.y-y0));go(w,1.5,{z:1});const shut=w.p.z;assert.ok(shut<c.z,'through a shut door');look(w,v(c.x,w.p.y+1,c.z));w.p.view=0;go(w,.1);look(w,v(c.x,w.p.y+1,c.z));const f=aimWork(w);assert.equal(f?.obj,door,'aims at '+f?.obj?.k);w.use();go(w,.8);assert.ok(door.open);w.p.yaw=0;w.p.view=1;go(w,2,{z:1});assert.ok(w.p.z>c.z+.6,'not inside '+(w.p.z-c.z));assert.ok(w.p.y>y0+.45,'fell through the floor');
 const T=[];for(let k=0;k<300;k++){const a=performance.now();w.folk=[];w.beasts=[];w.step(1/60,{z:Math.sin(k/40),x:Math.cos(k/33)});T.push(performance.now()-a)}T.sort((a,b)=>a-b);console.log('PASS cabin: ',JSON.stringify(n),W.list.length,'pieces in',ms.toFixed(0),'ms, up the steps, through the door; a step inside takes',T[150].toFixed(1),'ms')
}
if(on('trim')){
 const w=start(),L=()=>w.s.works.list;give(w);const q=place(w,v(X0,w.land.floor(X0,Z0),Z0),/Post/,1);w.p.tool=1;w.p.armed=true;const l0=q.b[1]-q.a[1];w.warp(X0,Z0+1.3,PI,0);w.p.view=0;go(w,.1);look(w,v(X0,q.a[1]+U*.5,Z0));go(w,.05);const logs=w.timber.bodies.length;for(let i=0;i<5&&w.timber.bodies.length===logs;i++){w.hit();go(w,1)}const l1=q.b[1]-q.a[1];assert.ok(Math.abs(l1-U*.5)<.05,'cut to '+l1+' from '+l0);assert.equal(w.timber.bodies.length,logs+1);go(w,2);assert.ok(w.timber.bodies.at(-1).c.y<q.a[1]+.8,'the top did not fall')
 // A window in a wall.
 const c=start(),W=cabin(c,X0-U,Z0-4,0),wall=W.list.filter(q=>q.k==='wall'&&!q.gap)[2],m=v((wall.a[0]+wall.b[0])/2,wall.a[1],(wall.a[2]+wall.b[2])/2),{chopWork}=await import('../works');for(let i=0;i<4&&!wall.gap;i++)chopWork(c,{obj:wall,u:.5,pos:m},1,1);assert.ok(wall.gap,'no opening');assert.equal(standing(W.list).size,W.list.length);go(c,1);console.log('PASS trim: a post cut in half with the axe, an opening in a wall, the pieces fall')
}
if(on('strut')){
 const w=start(),{settleWorks,chopWork}=await import('../works'),W=worksOf(w.s),post=(x,y=0)=>{const g=w.land.floor(x,Z0);const q={i:W.next++,k:'post',a:[x,8,Z0],b:[x,8+U,Z0],r:.155,on:[],g:1};void g;void y;W.list.push(q);return q},beam=(p,q)=>{const b={i:W.next++,k:'beam',a:[p.b[0],p.b[1]+.155,Z0],b:[q.b[0],q.b[1]+.155,Z0],r:.155,on:[p.i,q.i]};W.list.push(b);return b},P=[0,1,2].map(i=>post(X0+i*U)),A=beam(P[0],P[1]),B=beam(P[1],P[2]);assert.ok(!canTake(W.list,P[1]),'the middle post can be taken');
 for(const [p,b] of [[P[0],A],[P[2],B]])W.list.push({i:W.next++,k:'strut',a:[p.b[0],p.b[1]-.7,Z0],b:[(b.a[0]+b.b[0])/2,b.a[1],Z0],r:.1,on:[p.i,b.i]});assert.ok(canTake(W.list,P[1]),'struts do not help');W.dirty=true;go(w,.1);const n=W.list.length;for(let i=0;i<9&&W.list.includes(P[0]);i++)chopWork(w,{obj:P[0],u:.02,pos:v(P[0].a[0],P[0].a[1],Z0)},1,1);assert.ok(w.s.works.list.length<n-2,'nothing came down');go(w,3);assert.ok(w.timber.bodies.length>=3);void settleWorks;console.log('PASS strut: carries the beam without its middle post; a felled post brings down what it held')
}
if(on('save')){const w=start();cabin(w,X0-U,Z0-4,0);go(w,.2);const s=JSON.parse(w.snapshot()),x=new World(s);x.p.mount=false;go(x,.3);assert.equal(x.s.works.list.length,w.s.works.list.length);assert.ok(x.town.boxes.some(b=>b.id==='works'));assert.equal(standing(x.s.works.list).size,x.s.works.list.length);console.log('PASS save:',Math.round(JSON.stringify(s.works).length/1024),'KiB for a cabin, solid again after loading')}
if(on('blast')){const w=start(),W=cabin(w,X0-U,Z0-4,0),n=W.list.length,{explode}=await import('../blast');go(w,.2);w.warp(X0+9,Z0+6,PI,0);explode(w,v(X0,w.land.floor(X0,Z0-4)+1.2,Z0-4),1.2);go(w,5);const left=w.s.works.list.length;assert.ok(left<n-15,'only '+(n-left));assert.equal(standing(w.s.works.list).size,left);assert.ok(w.timber.bodies.every(b=>Number.isFinite(b.c.x)));console.log('PASS blast:',n-left,'of',n,'pieces came down as logs and planks')}
if(on('stairs')){const w=start(),W=cabin(w,X0-U,Z0-4,0);go(w,.1);const plank=W.list.find(q=>q.k==='plank'&&!q.step),p={x:(plank.a[0]+plank.b[0])/2,y:plank.a[1]+.1,z:(plank.a[2]+plank.b[2])/2};assert.ok(Math.abs(standOn(w,p)-plank.a[1])<.1);assert.equal(standOn(w,{...p,y:p.y-3}),null);console.log('PASS stairs: floors are found only from above')}
