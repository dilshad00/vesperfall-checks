import {v,at,add,sub,scale,mix,align,mul,sin,cos,min,max,hypot,dist,smooth,clamp,PI,UP,rng,tint} from './core'
import {Mesh,MAT as M} from './mesh'
import {itemMesh} from './icons'
import {pack,owned,give,GOODS} from './shops'
import {lose} from './things'
import {mirror} from './parley'
import {wearing} from './wardrobe'
import {fowl} from './birds'
import {makeSledge} from './haul'
import {layRack} from './works'
import {makeAltar,placeFor} from './altar'
// Making things. What trees and animals give is gathered by hand; at a mat on
// the ground it becomes something. Every recipe is a row here: what it takes,
// what comes out, and the movements in between.
export const RECIPES=[
 {id:'rope',name:'Rope',pic:'rope',need:{fibre:3},what:'Bast twisted by hand. It holds a bow, a bundle or a grudge.',steps:[['twist',3.2]],make:w=>add1(w,'rope')},
 {id:'arrows',name:'Four arrows',pic:'arrows',need:{stick:2,feather:2},what:'Straight sticks, goose feathers, a sharp point.',steps:[['carve',2.4],['bind',2]],make:w=>{w.s.arrows=min(60,(w.s.arrows??24)+4)},full:w=>(w.s.arrows??24)>56&&'Your quiver is full.'},
 {id:'bow',name:'Hunting bow',pic:'bow0',need:{stick:3,rope:1},what:'One good stave, two helpers, and a string that sings.',steps:[['carve',3.2],['bind',2.6]],make:w=>{w.s.bowless=false},full:w=>!w.s.bowless&&'You have a bow.'},
 {id:'bandage',name:'Bast bandage',pic:'bandage',need:{fibre:3},what:'Boiled bark fibre, soft enough for a wound.',steps:[['twist',2.4]],make:w=>{w.p.wrap=(w.p.wrap||0)+1},full:w=>(w.p.wrap||0)>=5&&'You carry five already.'},
 {id:'fire',name:'Campfire',pic:'fire',need:{stick:3,billet:2},what:'It burns for a day, wards off the dark, and roasts meat.',steps:[['carve',1.8],['lay',2.2]],make:w=>campAt(w),full:w=>w.s.zone?'Only under the open sky.':w.town?.enclosed?.({cam:{position:w.p.eye}})?'Not indoors.':null},
 {id:'sledge',name:'Sledge',pic:'billet',need:{stick:6,billet:2,rope:1},what:'Two runners, five cross bars and a rope. It carries fourteen logs, pulled by hand or by the horse.',steps:[['carve',3],['bind',3.4]],make:w=>makeSledge(w),full:w=>w.s.zone?'Only under the open sky.':null},
 {id:'rack',name:'Log rack',pic:'stick',need:{stick:6,rope:1},what:'Keeps twelve logs off the wet ground, right where you build.',steps:[['carve',2.2],['bind',2.6]],make:w=>layRack(w),full:w=>w.s.zone?'Only under the open sky.':null},
 {id:'altar',name:'Place of sacrifice',pic:'stone',need:{stone:14,stick:4,rope:4},what:'A slab, four standing stones and a bowl. Carry somebody here, living or dead, and take what is in them.',steps:[['carve',3],['lay',3],['bind',2.6]],make:w=>makeAltar(w),full:w=>placeFor(w)?null:'It needs flat, open ground in front of you.'},
 {id:'roast',name:'Roast joint',pic:'roast',need:{meat:1},fire:1,what:'Turned over your own fire until it drips.',steps:[['turn',4.2]],make:w=>add1(w,'roast')},
 {id:'jerkin',name:'Leather jerkin',pic:'jerkin',need:{hide:3,rope:1},what:'Hides, cut and laced.',steps:[['carve',2],['bind',3.4]],make:w=>give(w,'jerkin'),full:w=>owned(w.s).jerkin&&'You have one.'},
 {id:'fur',name:'Fur collar',pic:'fur',need:{hide:2,rope:1},what:'For cold mornings in the north.',steps:[['carve',1.6],['bind',2.8]],make:w=>give(w,'fur'),full:w=>owned(w.s).fur&&'You have one.'}
]
const add1=(w,k,n=1)=>{pack(w.s)[k]=(pack(w.s)[k]||0)+n}
export const haveOf=(w,k)=>pack(w.s)[k]||0
export const camps=w=>(w.s.camps||[]).filter(c=>c.zone===w.s.zone&&c.until>hours(w.s))
const hours=s=>(s.day||0)*24+(s.clock??9.5)
export const nearFire=w=>camps(w).some(c=>hypot(c.x-w.p.x,c.z-w.p.z)<4)
export function hindrance(w,r){const f=r.full?.(w);if(f)return f;if(r.fire&&!nearFire(w))return 'You need a fire within reach.';for(const k in r.need)if(haveOf(w,k)<r.need[k])return 'Something is missing.';return null}
export function craft(w,r){if(hindrance(w,r))return false;const q=pack(w.s);for(const k in r.need){q[k]-=r.need[k];if(!q[k])delete q[k]}r.make(w);w.event('craft',r.id);return true}
function campAt(w){const p=w.p,l=w.s.camps??=[];let x=p.x+sin(p.yaw)*1.7,z=p.z+cos(p.yaw)*1.7;l.push({zone:w.s.zone,x,z,until:hours(w.s)+24,seed:(l.length*7+3)%50});if(l.length>12)l.shift();w.fx('flame',v(x,w.land.floor(x,z)+.2,z),0)}
// ---- gathering: sticks one by one, boughs stripped of bark and twigs
export function gather(w,b){
 const p=w.p,n=b.spec.name;if(p.stoop)return false;const all=n==='stick'?w.loose.bodies.filter(o=>o.spec.name==='stick'&&!o.gone&&hypot(o.c.x-b.c.x,o.c.z-b.c.z)<1.1).slice(0,6):[b]
 p.stoop={born:w.s.time,len:n==='stick'?.85:1.7,at:b.c.clone(),ids:all.map(o=>o.id),kind:n};p.vx=p.vz=0;w.fx(n==='stick'?'soft':'creak',b.c,0);return true
}
export function stepStoop(w){
 const q=w.p.stoop;if(!q)return;const u=(w.s.time-q.born)/q.len
 if(q.kind==='bough'&&!q.torn&&u>.45){q.torn=1;w.fx('crack',q.at,0);w.leaves?.(q.at,+(w.loose.bodies.find(o=>o.id===q.ids[0])?.kind?.slice(6,7)||0),8)}
 if(!q.done&&u>.62){q.done=1;let n=0,long=0;for(const o of w.loose.bodies.filter(o=>q.ids.includes(o.id))){n++;long=max(long,o.spec.size[1]);lose(w,o)}
  if(n){if(q.kind==='stick'){add1(w,'stick',n);w.say('+'+n+(n>1?' sticks':' stick'),1.4)}else{const s=long>1.3?3:2;add1(w,'stick',s);add1(w,'fibre',2);w.say('+'+s+' sticks, +2 bast',1.6)}w.fx('select',w.p.eye,0);w.event('gather',q.kind)}}
 if(u>=1)w.p.stoop=null
}
export const stooping=w=>{const q=w.p.stoop;if(!q)return 0;const u=clamp((w.s.time-q.born)/q.len);return smooth(0,.3,u)*(1-smooth(.72,1,u))}
export function plume(w,o){if(!fowl[o.spec.carcass]||o.plucked)return;o.plucked=true;add1(w,'feather',4);w.say('+4 feathers',1.4)}
// ---- the bench: the traveller kneels at a mat with the parts before them
let matMesh=null
const mat=()=>{if(matMesh)return matMesh;const m=matMesh=new Mesh(),r=rng(12);m.box(v(0,.012,0),1.3,.02,.86,0x7a5a3a,M.cloth);for(let i=0;i<13;i++)m.box(v(-.6+i*.1,.024,0),.012,.004,.84,tint(0x9a7448,.8+.4*r()),M.cloth);for(const s of [-1,1]){m.box(v(0,.024,s*.41),1.3,.008,.03,0xb03a2c,M.cloth);for(let i=0;i<26;i++)m.rod(v(-.63+i*.05,.014,s*.43),v(-.63+i*.05+.01*(r()-.5),.008,s*.49),.005,.003,0xc9a878,4,M.cloth)}return m.pack()}
const size={stick:.62,rope:.36,fibre:.4,feather:.3,billet:.5,hide:.5,meat:.24,arrows:.7,bow0:1.15,bandage:.17,roast:.36,jerkin:.5,fur:.36,fire:.5}
const flat={stick:[0,PI/2],billet:[0,0],arrows:[0,PI/2],bow0:[0,PI/2],hide:[0,0],jerkin:[-PI/2,0],feather:[PI/2,0]}
export function bench(w){
 const m=mirror(w),old=m.view;m.spin=-.35;m.kind='bench';m.recipe=null;m.began=null
 m.view=(aspect,live)=>{
  const q=old.call(m,aspect,live),P=q.subject,r=m.recipe,t=m.began==null?null:live-m.began,len=r?r.steps.reduce((a,s)=>a+s[1],0):1;let act='kneelAt',clock=live
  if(t!=null){let u=t;act='show';for(const [name,d] of r.steps){if(u<d){act=name;break}u-=d}clock=t}
  Object.assign(P,{action:act,wield:null,drawn:0});q.target.y-=.28;m.done=t!=null?clamp(t/len):0;const base=q.draw
  q.live=live;q.draw=(w,R,s)=>{base(w,R,s);if(!r)return
   const g=v(P.x,P.y+.035,P.z),W=(x,y,z,yaw=0,tip=0,k=1)=>at(v(g.x+x*cos(P.yaw)+z*sin(P.yaw),g.y+y,g.z-x*sin(P.yaw)+z*cos(P.yaw)),P.yaw+yaw,tip,0,k);R.draw(mat(),W(0,0,.62),g,1.4)
   const parts=Object.entries(r.need).flatMap(([k,n])=>Array(n).fill(k)),used=t==null?0:smooth(.1,.75,m.done)*parts.length
   parts.forEach((k,i)=>{if(i<used-.02)return;const z=size[k]||.3,[tip,roll]=flat[k]||[0,0],n=parts.length,x=(i-(n-1)/2)*min(.24,1.1/n);R.draw(itemMesh(k,z),mul(W(x,.05,.72+.05*(i%2),.12*(i%3-1)),at(v(),0,tip,roll)),g,1)})
   if(t!=null&&m.done>=1){const k=clamp((t-len)/.45),z=size[r.pic]||.3;R.draw(itemMesh(r.pic,z),W(0,.75+.38*smooth(0,1,k),.5,live*1.1,0,.6+.4*k),g,1)}
  }
  return q
 }
 m.start=r=>{m.recipe=r;m.began=null;m.wait=1};return m
}
// Camp fires that were laid by hand: stones, logs and the flame, drawn with the others.
let ringMesh=null
export function drawCamps(w,r){for(const c of camps(w)){const y=w.land.floor(c.x,c.z),d=hypot(c.x-r.cam.position.x,c.z-r.cam.position.z);if(d>46)continue;if(c.bare)continue;ringMesh??=itemMesh('fire',1.15);r.draw(ringMesh,at(v(c.x,y,c.z),c.seed),v(c.x,y,c.z),1)}}
