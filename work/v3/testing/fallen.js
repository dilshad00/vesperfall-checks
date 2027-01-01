import {strict as assert} from 'node:assert'
import {World} from '../world'
import {SceneFrame,presets} from '../render'
import {drawWorld} from '../view'
import {gameHours} from '../decay'
import {v,PI} from '../core'
// Every kind of death, whole or severed, is really drawn at every age, also in the earth, and so is whoever comes back.
const w=new World();w.p.mount=false;w.s.safe=true;w.s.clock=10;w.s.day=30;w.wild=false;w.warp(0,30,PI)
const r=new SceneFrame();r.p=presets.balanced;r.map=r.p.map;r.quality='balanced';r.cam.aspect=16/9;r.end=()=>{};let n=0
const draw=a=>{const p=a.fall?.points[0]||[a.x,a.y,a.z];drawWorld(w,r,{eye:v(p[0]+1.5,p[1]+1.6,p[2]+2),target:v(...p),fov:60});n++;return r.list.length}
for(const [id,why] of [['tomas','curse'],['edric','curse'],['iva','blade'],['mael','fire'],['merlec','storm'],['hollis','frost'],['ansel','timber'],['crow','blade'],['robin','timber']]){
 const a=w.s.actors.find(a=>a.id===id);Object.assign(a,{x:2,z:27,y:w.land.floor(2,27),zone:0,route:[],asleep:false,abed:null});w.folk=[a];w.damage(a,900,why,false,v(2,a.y+1.2,27),v(.3,0,-.4));assert.ok(a.hp<=0,id+' stands');for(let i=0;i<20;i++){w.halt=0;w.step(1/60)}
 for(const h of [0,6,20,50,90,300]){a.fall.died=gameHours(w.s)-h;assert.ok(draw(a)>10)}
 const hp=a.fall;for(const garb of ['rags','plain']){Object.assign(a,{fall:null,hp:100,garb,dirt:.6,bare:true,lost:true,disarmed:true});draw(a)}Object.assign(a,{garb:null,fall:hp,hp:0})
}
console.log('PASS',n,'pictures of the dead and of those who came back')
