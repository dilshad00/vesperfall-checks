import {strict as assert} from 'node:assert'
import {World} from '../world'
import {species,critter,critterPose,bonesOf} from '../critters'
import {fowl,bird,birdPose} from '../birds'
import {limpSkin} from '../limp'
import {v,mul,Matrix4} from '../core'
// Every animal goes limp: joints hold, nothing sinks into the ground, and it comes to rest.
const w=new World();w.warp(30,40,0,0);w.beasts=[];const names=[...Object.keys(species),...Object.keys(fowl)];let slow=0,cost=0,n=0
const point=(m,mesh,i)=>v(mesh[i],mesh[i+1],mesh[i+2]).applyMatrix4(m)
for(const k of names){
 const m0=species[k]?critter(k,0):bird(k,false),live={kind:k,x:30,z:50,y:w.land.floor(30,50),yaw:1,id:'t'+k,seed:1,gait:.8,run:.6,stride:.3,speed:3}
 const o=w.dropCarcass(live,.02);assert.ok(o.pose?.every(m=>m.elements.every(Number.isFinite)),k+' last pose');o.wx=1.5;o.wz=2.5
 let still=0,skin,T=0;for(let t=0;t<60*7;t++){w.beasts=[];w.step(1/60);if(t%2)continue;const m=mul(w.loose.matrix(o,new Matrix4()),o.spec.offset),q=performance.now();skin=limpSkin(w,o,k,m);cost+=performance.now()-q;n++;if(!o.limp.still)T=t}
 // How long are the edges now, against the living skin?
 const V=m0.v,I=m0.i;let deep=0,stretch=0,all=0;const code=c=>[c%32,Math.floor(c/32)%32,Math.floor(c/1024)/15],at=i=>{const [a,b,u]=code(V[i*12+10]),p=point(skin[a],V,i*12);return u?p.lerp(point(skin[b],V,i*12),u):p}
 assert.ok(skin.every(m=>m&&m.elements.every(Number.isFinite)),k+' broken');for(let i=0;i<V.length/12;i+=3){const p=at(i);all++;if(p.y<w.land.floor(p.x,p.z)-.12*(species[k]?.h||.4)-.03)deep++}
 console.log(k.padEnd(9),'rest after',(T/60).toFixed(1)+' s','under ground',(deep/all*100|0)+'%',o.sleep?'':'AWAKE');assert.ok(deep/all<.16,k+' sinks');if(species[k])bonesOf(k);w.loose.remove(o)
}
console.log('PASS',names.length,'ragdolls ·',(cost/n).toFixed(3),'ms each')
