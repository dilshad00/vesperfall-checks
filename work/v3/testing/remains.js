import {strict as assert} from 'node:assert'
import {World} from '../world'
import {plot,finish,spot,mound,YARDS} from '../graveyard'
import {shown,aimGrave,bedOf} from '../remains'
import {spadeful} from '../dirt'
import {grab,release} from '../grasp'
import {v} from '../core'
// Who is buried lies in the grave, is found by digging, and can be taken out.
const w=new World();w.p.mount=false;w.s.safe=true;w.warp(0,30);const a=w.s.actors.find(a=>a.id==='una'),p=plot(w,'bell'),f=w.s.fields[p.yard];finish(w,f)
a.hp=0;a.buried=true;a.diedAt=0;w.folk=w.folk.filter(b=>b!==a);w.s.graves.push({...p,id:'una',name:'Una',day:1,flowers:2,kin:[]});mound(w,p.yard,p.slot);const g=w.s.graves[w.s.graves.length-1],k=spot(p.yard,p.slot);w.warp(k.x,k.z+2.4,Math.PI,.5)
assert.equal(shown(w,g),0,'seen through the earth');assert.ok(!aimGrave(w,v(k.x,f.y+1.6,k.z),v(0,-1,0),4));const b=bedOf(w,g);for(const q of b.joints){assert.ok(Math.abs(q.x-k.x)<.6&&Math.abs(q.z-k.z)<1.15,'outside the grave');assert.ok(q.y<f.y-.6&&q.y>f.y-1.24,'at the wrong depth '+(q.y-f.y))}
console.log('PASS the body lies in the grave, on its back,',(f.y-b.y).toFixed(2),'m deep')
let n=0;for(;n<30&&shown(w,g)<.25;n++){spadeful(w,k.x,k.z-.5+.5*(n%3),Math.PI);w.beasts=[];for(let i=0;i<60;i++)w.step(1/60)}assert.ok(n<26,'never found');console.log('PASS found after',n,'spadefuls,',Math.round(shown(w,g)*100)+'% bare')
const seen=b.joints.find(q=>w.land.ground(q.x,q.z)<q.y+.05),eye=v(k.x,f.y+1.5,k.z+.3),t=aimGrave(w,eye,seen.clone().sub(eye).normalize(),4);assert.ok(t,'cannot be aimed at')
const copy=new World(JSON.parse(w.snapshot())),cg=copy.s.graves.find(q=>q.id==='una');assert.ok(shown(copy,cg)>.2,'lost by saving')
grab(w,t);assert.ok(g.empty&&!a.buried&&a.fall&&w.folk.includes(a)&&w.hold?.a===a);for(let i=0;i<30;i++){w.beasts=[];w.step(1/60)}assert.ok(a.fall.points.every(q=>q.every(Number.isFinite)));release(w);for(let i=0;i<240;i++){w.beasts=[];w.step(1/60)}
assert.ok(a.fall.points.every(q=>q[1]>w.land.floor(q[0],q[2])-.15),'fell through the ground');console.log('PASS lifted out, a real body again, and saved games keep it')
{const e=w.s.graves.find(q=>q.yard==='lone');if(e){const m=bedOf(w,e);assert.ok(m&&m.joints.every(q=>Number.isFinite(q.x)));console.log('PASS Emmet lies on his hill too')}}
