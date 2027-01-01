import {strict as assert} from 'node:assert'
import {World} from '../world'
import {SceneFrame,presets} from '../render'
import {travellerCamera} from '../wayfarer'
import {ABOVE,isAbove,viewOf,turnView,zoomView,rayAt,openRoom,aimFor,pick} from '../above'
import {graveSpot,aimDead} from '../raise'
import {v,PI,dist,hypot,angleDiff,atan2,abs} from '../core'
const part=process.argv[3]||''
const get=(w,id)=>w.s.actors.find(a=>a.id===id),go=(w,t,i={},f)=>{for(let k=0;k<t*60;k++){f?.();w.halt=0;w.step(1/60,i)}}
const make=(x=33,z=66,a=PI*1.25)=>{const w=new World();w.p.mount=false;w.s.magic=true;w.s.safe=true;w.s.clock=10;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(x,z,PI,0);w.p.view=ABOVE;w.p.above={a,tilt:.68,dist:16.5};w.p.mana=100;w.folk=[];return w}
const put=(w,id,x,z,yaw=0)=>{const a=get(w,id);Object.assign(a,{x,z,y:w.land.floor(x,z),yaw,zone:0,route:[],action:'idle',actionLocked:false,asleep:false,seat:-1});if(!w.folk.includes(a))w.folk.push(a);return a}
if(!part||part==='walk'){
 // The stick moves across the picture, whichever way the view is turned.
 for(const a of [PI*.25,PI*.75,PI*1.25,PI*1.75])for(const [x,z] of [[0,1],[1,0],[0,-1],[-1,0]]){const w=make(56,2,a),p=w.p,q={x:p.x,z:p.z};go(w,.9,{x,z});const mx=p.x-q.x,mz=p.z-q.z,up=mx*Math.sin(a)+mz*Math.cos(a),right=-mx*Math.cos(a)+mz*Math.sin(a);assert.ok(hypot(mx,mz)>1,'moves');assert.ok(up*z+right*x>.93*hypot(mx,mz),[a,x,z,up,right].join());assert.ok(abs(angleDiff(p.yaw,atan2(mx,mz)))<.3,'faces where it goes')}
 const w=make(56,2);w.p.mount=true;const q={x:w.p.x,z:w.p.z};go(w,1.4,{z:1});assert.ok(dist(w.p,q)>3&&isAbove(w));w.ride();assert.equal(w.p.view,ABOVE);const s=new World(JSON.parse(w.snapshot()));assert.equal(s.p.view,ABOVE);assert.ok(travellerCamera(s,1.7).above);s.changeZone(2);assert.equal(s.p.view,0);s.changeZone(0);assert.equal(s.p.view,ABOVE,'and it comes back');console.log('PASS steering in all four views, riding, saving, other regions')
}
if(!part||part==='aim'){
 let w=make();const foe=put(w,'crow',34,63.4);foe.hp=200;foe.nextStrike=1e9;w.p.yaw=PI*.6;w.p.armed=true;w.p.tool=0;w.hit();go(w,1.1,{},()=>{Object.assign(foe,{x:34,z:63.9})});assert.ok(foe.hp<200,'the blow turns to the enemy beside you');
 for(const [tool,name] of [[2,'Ember'],[7,'Storm']]){w=make();const f=put(w,'crow',30.5,58);f.hp=300;w.p.yaw=PI*1.1;w.p.tool=tool;w.hit();go(w,1.2,{},()=>Object.assign(f,{x:30.5,z:58,nextStrike:1e9}));assert.ok(f.hp<300,name+' finds its mark '+f.hp)}
 // A friend in the way is never chosen for a blow.
 w=make();const friend=put(w,'corbin',33,64.4);w.p.yaw=PI;w.p.tool=0;assert.equal(pick(w,true),null);go(w,1.2);assert.equal(w.focus?.obj,friend,'but is looked at');assert.equal(w.focus.type,'npc')
 // The cursor decides when there is one.
 w=make();const a=put(w,'crow',29,58),b=put(w,'nettle',37,58);a.hp=b.hp=300;const cam={position:v(33,78,80),fov:38,aspect:1.7},eye=v(33,w.p.y+14,80),d=v(b.x,b.y+1,b.z).sub(eye).normalize();w.cursor={o:eye,d};w.p.tool=2;aimFor(w);assert.ok(abs(angleDiff(w.p.yaw,atan2(b.x-w.p.x,b.z-w.p.z)))<.05,'towards the cursor')
 // The dead are found too.
 w=make(-20,28,PI*1.25);w.p.tool=11;w.p.yaw=PI;aimFor(w);assert.equal(aimDead(w)?.a.id,'emmet');console.log('PASS blows, spells, talk, cursor, graves')
}
if(!part||part==='sight'){
 let n=0;for(const [x,z] of [[.7,11.8],[-20,28],[0,-40],[98,54],[-128,-125],[126,4],[33,66],[-74,4],[56,2]])for(let i=0;i<4;i++){const w=make(x,z,PI*(.25+.5*i));for(let k=0;k<90;k++){w.s.time+=1/60;travellerCamera(w,1.7)}const c=travellerCamera(w,1.7);assert.ok(c.eye.y>w.land.floor(c.eye.x,c.eye.z)+.5,'camera under the ground at '+[x,z,i]);for(let j=2;j<=10;j++){const f=j/10,q=c.target.clone().lerp(c.eye,f);assert.ok(q.y>w.land.floor(q.x,q.z)+.1,'a hill hides the traveller at '+[x,z,i])}n++}
 const w=make(9,1.6);assert.equal(openRoom(w)?.id,'inn');w.warp(.7,11.8);assert.equal(openRoom(w),null);const c=viewOf(w.p);zoomView(w.p,9);assert.equal(c.dist,27);zoomView(w.p,.01);assert.equal(c.dist,9);turnView(w.p,0,-9);assert.equal(c.tilt,.42);console.log('PASS '+n+' places seen, rooms open, limits hold')
}
