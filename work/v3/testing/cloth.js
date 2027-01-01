import {strict as assert} from 'node:assert'
import {v,PI,lerp,clamp,hypot} from '../core'
import {World} from '../world'
import {pose} from '../motion'
import {travellerCamera,saddleSurface} from '../wayfarer'
import {Sheet,CAPE,cutCape,neckline,bodyCaps} from '../cloth'
// The mantle: threads keep their length, nothing goes through the body or the ground, and it really moves.
let cost=0,runs=0
for(const mount of [true,false])for(const fps of [12,24,30,60,120]){
 const w=new World(),p=w.p;p.view=1;p.mount=mount;w.warp(0,91,PI,-.039);const a={role:'wayfarer',hp:100,seed:6},s=new Sheet(CAPE.cols,CAPE.rows,cutCape(1.27),()=>0xffffff);let worst=0,inside=0,most=0,lift=0,tail=null,travel=0
 for(let i=0;i<240;i++){
  w.step(1/60,{z:i<40?0:1,lookX:i>100&&i<149?.49:0,run:i>81&&i<183});if(fps<=60&&Math.floor((i+1)*fps/60)===Math.floor(i*fps/60))continue
  const subject=travellerCamera(w,1.777)?.subject;if(!subject)continue;Object.assign(a,subject)
  const ground=(x,z)=>{const y=w.land.floor(x,z);return a.mounted?saddleSurface(a.mounted,x,z,y):y},rig=pose(a,w.s.time,ground),caps=bodyCaps(rig.bones,a.mounted),t=performance.now()
  s.step(w.s.time,neckline(rig.bones),caps,ground,v(.7,.1,.3));cost+=performance.now()-t;runs++
  assert.ok(s.p.every(Number.isFinite)&&s.mesh.v.every(Number.isFinite),'broken cloth')
  for(let e=0;e<s.links.length;e+=4)if(s.links[e+3]===1&&s.links[e]>=s.cols){const [A,B,L]=[s.links[e]*3,s.links[e+1]*3,s.links[e+2]];worst=Math.max(worst,hypot(s.p[A]-s.p[B],s.p[A+1]-s.p[B+1],s.p[A+2]-s.p[B+2])/L)}
  if(i>30)for(let k=s.cols;k<s.n;k++){for(const c of caps.slice(0,mount?3:2)){const [x,y,z]=[0,1,2].map(q=>s.p[k*3+q]),d=[3,4,5].map(q=>c[q]-c[q-3]),u=clamp(((x-c[0])*d[0]+(y-c[1])*d[1]+(z-c[2])*d[2])/(d[0]**2+d[1]**2+d[2]**2)),q=hypot(x-c[0]-d[0]*u,y-c[1]-d[1]*u,z-c[2]-d[2]*u);most++;if(q<lerp(c[6],c[7],u)-.03)inside++}assert.ok(s.p[k*3+1]>ground(s.p[k*3],s.p[k*3+2])-.02,'under the ground')}
  const k=((s.rows-1)*s.cols+6)*3,q=v(s.p[k]-a.x,s.p[k+1]-a.y,s.p[k+2]-a.z);if(tail)travel+=q.distanceTo(tail);tail=q;lift=Math.max(lift,-(q.x*Math.sin(a.yaw)+q.z*Math.cos(a.yaw)))
 }
 console.log(mount?'riding':'on foot',fps+' fps','stretch',worst.toFixed(2),'inside the body',(inside/most*100).toFixed(1)+'%','streams back',lift.toFixed(2)+' m','hem moved',travel.toFixed(1)+' m');assert.ok(worst<(fps<=30?2.4:1.7),'stretched '+worst);assert.ok(inside/most<.02,'through the body');assert.ok(travel>.6,'stiff')
}
console.log('PASS',runs,'frames ·',(cost/runs).toFixed(2),'ms each')
import {swingRings} from '../cloth'
{ // Skirts swing after the body, never far, and come to rest.
 const a={role:'king',x:0,y:0,z:0,yaw:0,seed:1,gait:0,stride:0,hp:100};let most=0,rest=0
 for(let i=0;i<360;i++){const go=i>30&&i<150;if(go){a.z+=.028;a.gait=1;a.stride+=.026}else a.gait*=.9;const B=pose(a,i/60,()=>0).bones,z=B[20].elements[14];swingRings(a,B,i/60,{x:0,z:0});const d=Math.abs(B[20].elements[14]-z);assert.ok(Number.isFinite(d)&&d<.13);most=Math.max(most,d);if(i>330)rest=Math.max(rest,d)}
 assert.ok(most>.02,'stiff '+most);assert.ok(rest<.012,'never rests '+rest);console.log('PASS skirts swing',most.toFixed(3),'m and settle')
}
{ // A cloak hangs outside the robe and the armour under it.
 for(const [role,skirt,bulk] of [['king',4,.008],['guard',2,.034],['healer',4,.008]]){
  const a={role,x:0,y:0,z:0,yaw:0,seed:1,gait:0,stride:0,hp:100},s=new Sheet(CAPE.cols,CAPE.rows,cutCape(1.2,.56),()=>0xffffff);let bad=0,all=0
  for(let i=0;i<200;i++){if(i>60){a.z+=.024;a.gait=1;a.stride+=.022}const B=pose(a,i/60,()=>0).bones,caps=bodyCaps(B,null,skirt,bulk);s.step(i/60,neckline(B,1+bulk*4.5),caps,()=>0,v(.3,0,.1));if(i>30)for(let k=s.cols*2;k<s.n;k++)for(const c of caps.slice(3,3+skirt*2)){const p=[0,1,2].map(q=>s.p[k*3+q]),d=[3,4,5].map(q=>c[q]-c[q-3]),u=clamp((p[0]-c[0])*d[0]+(p[1]-c[1])*d[1]+(p[2]-c[2])*d[2],0,d[0]**2+d[1]**2+d[2]**2)/(d[0]**2+d[1]**2+d[2]**2);all++;if(hypot(p[0]-c[0]-d[0]*u,p[1]-c[1]-d[1]*u,p[2]-c[2]-d[2]*u)<lerp(c[6],c[7],u)-.02)bad++}}
  assert.ok(bad/all<.01,role+' skirt through the cloak '+bad/all)
 }
 console.log('PASS cloaks stay outside robes and armour')
}

{ // Back against a wall, beside a post, and on the broom: the cape goes round, not through.
 const wall={minX:-3,maxX:3,minZ:-.75,maxZ:-.45,y0:-1,y1:3,x:0,z:-.6},post={rad:.16,x:.45,z:-.35,y:0,h:3};let inWall=0,inBroom=0,all=0
 const a={role:'wayfarer',hp:100,seed:6,x:0,y:0,z:0,yaw:0,gait:0,stride:0,action:'walk'},s=new Sheet(CAPE.cols,CAPE.rows,cutCape(1.27),()=>0xffffff)
 for(let i=0;i<240;i++){a.yaw=.6*Math.sin(i/30);const B=pose(a,i/60,()=>0).bones;s.step(i/60,neckline(B),bodyCaps(B),()=>0,v(.3,0,.1),1,[wall,post]);if(i>40)for(let k=s.cols;k<s.n;k++){const [x,y,z]=[0,1,2].map(q=>s.p[k*3+q]);all++;if(z>-.74&&z<-.46&&Math.abs(x)<3||hypot(x-post.x,z-post.z)<.15)inWall++}}
 assert.ok(inWall/all<.004,'through the wall '+inWall/all)
 const b={...a,yaw:0,broom:{pitch:0,roll:0,turn:0,lean:.2,age:9,eyes:0}},q=new Sheet(CAPE.cols,CAPE.rows,cutCape(1.27),()=>0xffffff);let n=0
 for(let i=0;i<300;i++){b.z+=.03+.25*Math.min(1,i/200);const P=pose(b,i/60,()=>-9),caps=bodyCaps(P.bones,null,0,0,P.frame);q.step(i/60,neckline(P.bones),caps,()=>-9,v(.3,0,.1));if(i>40)for(let k=q.cols;k<q.n;k++)for(const c of caps.slice(-3)){const p=[0,1,2].map(e=>q.p[k*3+e]),d=[3,4,5].map(e=>c[e]-c[e-3]),u=clamp(((p[0]-c[0])*d[0]+(p[1]-c[1])*d[1]+(p[2]-c[2])*d[2])/(d[0]**2+d[1]**2+d[2]**2));n++;if(hypot(p[0]-c[0]-d[0]*u,p[1]-c[1]-d[1]*u,p[2]-c[2]-d[2]*u)<lerp(c[6],c[7],u)-.015)inBroom++}}
 assert.ok(inBroom/n<.004,'through the broom '+inBroom/n);console.log('PASS the cape goes round walls, posts and the broom')
}
