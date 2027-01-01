// Building with Grasp: node testing/sim.mjs testing/loft.js [lift|build|floor|drop|thing]
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {GRASP} from '../equipment'
import {loftOf,setDown,CROWD} from '../loft'
import {worksOf,U} from '../works'
import {v,PI,hypot,Vector3} from '../core'
const part=process.argv[3]||'',on=k=>!part||part===k,X0=57,Z0=30
const start=()=>{const w=new World();w.p.mount=false;w.s.magic=true;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=10;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X0,Z0+4,PI,0);w.equip(GRASP);w.beasts=[];return w}
let full=true;const go=(w,s,i={},f)=>{for(let k=0;k<s*60;k++){w.halt=0;w.beasts=[];w.folk=[];if(full)w.p.mana=100;w.step(1/60,i);if(f?.())return k/60}return null}
const aim=(w,c)=>{const e=w.p.eye;w.p.yaw=Math.atan2(c.x-e.x,c.z-e.z);w.p.pitch=Math.atan2(e.y-c.y,hypot(c.x-e.x,c.z-e.z));w.updateLook?.()}
const logs=(w,n,z=Z0-1)=>{const l=[];for(let i=0;i<n;i++){const x=X0-1+(i%4)*.5;l.push(w.timber.spawnLoad(v(x,w.land.floor(x,z)+.2+Math.floor(i/4)*.35,z),{len:1.95,rad:.15,axis:v(0,0,1)},'player'))}go(w,1.5);return l}
const pick=(w,l,n)=>{aim(w,l[0].c);w.hit();go(w,n*.45+.3,{cast:true});go(w,.8)}
const post=(w,i,j)=>{const W=worksOf(w.s),x=X0+i*U,z=Z0-4-j*U,g=w.land.floor(X0,Z0-4),q={i:W.next++,k:'post',a:[x,g-.12,z],b:[x,g-.12+U,z],r:.155,on:[],g:1,t:1};W.list.push(q);W.dirty=true;return q}
if(on('lift')){
 const w=start(),l=logs(w,8),hp=w.p.hp;pick(w,l,7);const L=loftOf(w);assert.equal(L?.l.length,CROWD,'lifted '+L?.l.length);go(w,3);for(const b of L.l){const d=hypot(b.c.x-w.p.x,b.c.z-w.p.z);assert.ok(b.c.y>w.p.y+1.2&&d<4.5,'not in the air '+(b.c.y-w.p.y).toFixed(2)+' '+d.toFixed(2))}assert.equal(w.p.hp,hp)
 const x=w.p.x,z=w.p.z;go(w,3,{z:1});assert.ok(hypot(w.p.x-x,w.p.z-z)>3,'cannot walk');assert.ok(L.l.every(b=>hypot(b.c.x-w.p.x,b.c.z-w.p.z)<5),'they stay behind');w.use();assert.ok(!loftOf(w));go(w,5);assert.ok(w.timber.bodies.every(b=>b.c.y<w.land.floor(b.c.x,b.c.z)+1.1&&b.vel.length()<.4),'not laid down');assert.equal(w.p.hp,hp);console.log('lift ok')
}
if(on('build')){
 const w=start(),P=[post(w,0,0),post(w,1,0)];const l=logs(w,6,Z0+1);w.warp(X0+1,Z0+4,PI,0);go(w,.2);pick(w,l,6);assert.equal(loftOf(w)?.l.length,6);const mid=v(X0+U/2,P[0].a[1]+.5,Z0-4);let got=0
 for(let k=0;k<200&&worksOf(w.s).list.length<7;k++){const n=worksOf(w.s).list.filter(q=>q.k==='wall').length;aim(w,mid.clone().add(v(0,n*.338,0)));if(!w.flying&&w.ghost&&!got){w.hit();got=1}go(w,.1,{cast:!!got})}
 const W=worksOf(w.s).list.filter(q=>q.k==='wall');assert.ok(W.length>=4,'walls '+W.length+' ghost '+w.ghost?.name+' left '+loftOf(w)?.l.length);assert.equal(W.length+(worksOf(w.s).list.filter(q=>q.k==='beam').length)+(loftOf(w)?.l.length||0)+(w.flying?1:0),6,'logs lost');console.log('build ok',W.length,'walls from',(4+4).toFixed(0)+' m')
}
if(on('floor')){
 const w=start(),P=[post(w,0,0),post(w,1,0),post(w,1,1),post(w,0,1)],W=worksOf(w.s);for(const [p,q] of [[0,1],[3,2]])W.list.push({i:W.next++,k:'beam',a:[P[p].b[0],P[p].b[1]+.155,P[p].b[2]],b:[P[q].b[0],P[q].b[1]+.155,P[q].b[2]],r:.155,on:[P[p].i,P[q].i],t:1});W.dirty=true
 const l=logs(w,2,Z0+1);w.warp(X0+1,Z0+3,PI,0);go(w,.2);pick(w,l,2);let got=0;for(let k=0;k<160;k++){aim(w,v(X0+U/2,P[0].b[1]+.35,Z0-4-U/2));if(!w.flying&&w.ghost?.part?.k==='plank'&&!got){w.hit();got=1}go(w,.1,{cast:!!got});if(!loftOf(w)&&!w.flying)break}
 const n=W.list.filter(q=>q.k==='plank').length;assert.ok(n>=3,'planks '+n+' '+w.ghost?.name);console.log('floor ok',n)
}
if(on('drop')){
 const w=start(),l=logs(w,4);pick(w,l,4);full=false;w.p.mana=30;const n=loftOf(w).l.length,t=go(w,60,{},()=>!loftOf(w));assert.ok(t>8&&t<40,'focus lasts '+t);full=true;go(w,3);pick(w,l,2);w.equip(0);go(w,.2);assert.ok(!loftOf(w),'sword keeps logs up');setDown(w);const copy=new World(JSON.parse(w.snapshot()));assert.equal(copy.timber.bodies.length,4);console.log('drop ok',n,'for',t.toFixed(1)+' s')
}
void Vector3
