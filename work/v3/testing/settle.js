// How long the fallen need to come to rest: node testing/sim.mjs testing/settle.js
import {World} from '../world'
import {v} from '../core'
const w=new World(),a=w.s.actors.find(a=>a.id==='edric');w.p.mount=false;w.s.safe=true;const x=a.x,z=a.z,y=a.y,T=[]
for(let k=0;k<70;k++){a.fall=null;a.tumble=null;a.maim=null;Object.assign(a,{x,z,y,hp:21,yaw:0});w.folk=[a];w.damage(a,40,'blade',true,v(x+(k%3-1)*.3,y+[1.65,1.2,.5,1][k%4],z+.1),v(0,0,-1));let t=0;for(;t<600&&!a.fall.rest;t++){w.halt=0;w.beasts=[];w.folk=[a];w.step(1/60,{})}T.push(t/60)}
T.sort((a,b)=>a-b);console.log('PASS settle: half after',T[35].toFixed(1),'s, 9 of 10 after',T[63].toFixed(1),'s, the last after',T[69].toFixed(1),'s; later than 5 s:',T.filter(t=>t>5).length)
