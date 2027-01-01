import {abs,min,Quaternion} from './core'
import {Mill,TILE,GRID,STRIDE,SLEEP,TOUCH,tileKey} from './mill'
import {orient} from './physics'
import {waterNow} from './flood'
import {lendPlans,planBack} from './shards'
// The side of the game: hands flying wreckage over to the second core and takes back where
// every piece is, step by step. The other side works LEAD steps ahead, so its answer is there when
// it is needed. A piece whose answer is late flies on by itself. What is held, moved by hand,
// falls into water or lies in another zone stays with the solver of the game, and if the other
// side ever falls silent everything comes back here.
//   b.mill = the number of a body over there
const LEAD=5,LATE=45,IDLE=60*25
// deaf: nothing has been heard for too long. Any answer, however late, ends that.
let post=null,age=0,deaf=false
const inbox=[]
export const milling=()=>!!post
// For the tests: the same work on this thread, answered after `late` steps.
export function millHere(late=1){
 const m=new Mill(),wait=[];age++;deaf=false;inbox.length=0;const born=age;let ms=0
 post=q=>{const t=performance.now(),out=m.run(q);ms+=performance.now()-t;wait.push([late,{age:q.age,out}])}
 return {tick(){for(const w of wait)w[0]--;while(wait.length&&wait[0][0]<=0){const a=wait.shift()[1];deaf=false;if(a.age===born||a.age===age)inbox.push(a)}},stop(){post=null},get ms(){return ms}}
}
// A core of its own cuts houses into pieces (shards.js). It has nothing else to do, so a house that
// is aimed at is ready long before the blow.
let cutter=null
export const cutting=()=>!!cutter
function openCutter(source){
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));let w;try{w=cutter=new Worker(url)}catch{cutter=null;return}
 const shut=()=>{cutter=null;lendPlans(null);w.terminate()}
 w.onerror=e=>{e.preventDefault?.();shut()}
 w.onmessage=e=>{const q=e.data;if(q.hello){URL.revokeObjectURL(url);lendPlans((key,job,give)=>w.postMessage({plan:key,job},give))}else if(q.plan)planBack(q.plan,q.out||null)}
}
export function openMill(source){
 if(source&&typeof Worker!=='undefined'&&!cutter&&(navigator.hardwareConcurrency||8)>3)openCutter(source)
 if(post||!source||typeof Worker==='undefined')return
 const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));let w;try{w=new Worker(url)}catch{URL.revokeObjectURL(url);return}
 w.onerror=e=>{e.preventDefault?.();post=null;w.terminate()}
 w.onmessage=e=>{if(e.data.hello){URL.revokeObjectURL(url);age++;post=(q,give)=>w.postMessage(q,give||[]);return}deaf=false;inbox.push(e.data)}
}
// In a crowd whole things go along as well, as the solver here would take them lightly too.
const fit=(b,crowd)=>!b.sleep&&!b.gone&&!b.adrift&&!b.hung&&!b.carried&&(b.spec.scrap&&b.lite||crowd&&!b.spec.carcass)
const keep=b=>{b.mill0=[b.vx,b.vy,b.vz,b.wx,b.wy,b.wz,b.c.x,b.c.y,b.c.z]}
const q=new Quaternion()
function coast(b,n){
 const h=1/60,S=Math.hypot(b.vx,b.vy,b.vz);if(S>24){const k=24/S;b.vx*=k;b.vy*=k;b.vz*=k}for(let i=0;i<n;i++){if(!b.touched){b.vy-=9.81*h}const d=Math.exp(-.12*h);b.c.x+=b.vx*h;b.c.y+=b.vy*h;b.c.z+=b.vz*h;b.vx*=d;b.vz*=d;q.set(b.wx*h*.5,b.wy*h*.5,b.wz*h*.5,0).multiply(b.q);b.q.x+=q.x;b.q.y+=q.y;b.q.z+=q.z;b.q.w+=q.w;b.q.normalize()}
}
export class Hand{
 constructor(l){this.l=l;this.w=l.w;this.on=false;this.next=1;this.bodies=new Map();this.solids=new Map();this.tiles=new Map();this.drop=[];this.states=[];this.idle=0;this.walls=[];this.wallsAt=null;this.now=0;this.heard=0;this.stale=new Set()}
 // Everything comes home.
 home(){for(const b of this.bodies.values()){b.mill=0;b.mill0=null}this.bodies.clear();this.solids.clear();this.tiles.clear();this.stale.clear();this.drop.length=0;this.states.length=0;this.on=false}
 back(b){if(!b.mill)return;this.drop.push(b.mill);this.bodies.delete(b.mill);b.mill=0;b.mill0=null}
 tile(k,x,z){const X=Math.floor(x/TILE)*TILE,Z=Math.floor(z/TILE)*TILE,t=new Float32Array(GRID*GRID),e=TILE/(GRID-1),L=this.w.land;for(let j=0;j<GRID;j++)for(let i=0;i<GRID;i++)t[j*GRID+i]=L.floor(X+min(i*e,TILE-.001),Z+min(j*e,TILE-.001));this.tiles.set(k,[X,Z]);this.stale.delete(k);return [k,t]}
 // The ground was dug here.
 dug(x,z,r){for(const [k,[X,Z]] of this.tiles)if(x+r>X&&x-r<X+TILE&&z+r>Z&&z-r<Z+TILE)this.stale.add(k)}
 // Before the solver of the game: news from over there. Returns the bodies that are awake there.
 take(){
  const w=this.w,l=this.l;this.now++
  if(!this.on)return []
  if(!post||w.s.zone||w.p.away||this.age!==age){this.home();return []}
  while(inbox.length){const m=inbox.shift();if(m.age===this.stamp)for(const s of m.out)this.states.push(s)}
  let news=null;while(this.states.length&&this.states[0].step<=this.now){const s=this.states.shift();this.heard=s.step;news??=new Map();for(let i=0;i<s.n;i++)news.set(s.state[i*STRIDE],[s,i*STRIDE]);if(s.hits.length)(this.hits??=[]).push(...s.hits)}
  if(this.now-this.heard>LATE){deaf=true;this.home();return []}
  const awake=[]
  for(const [h,b] of this.bodies){
   if(b.gone||l.held?.b===b){this.back(b);continue}
   const m=b.mill0;if(abs(b.c.x-m[6])+abs(b.c.y-m[7])+abs(b.c.z-m[8])>1e-4){this.back(b);continue}
   const k=[b.vx-m[0],b.vy-m[1],b.vz-m[2],b.wx-m[3],b.wy-m[4],b.wz-m[5]];if(k.some(x=>abs(x)>1e-5)||b.sleep!==b.millSlept){(this.kick??=[]).push([h,...k]);b.millKicked=this.now}
   const n=news?.get(h)
   if(n){b.newsAt=this.now
    const [s,o]=n,S=s.state,f=S[o+14],fresh=!(b.millKicked>this.now-LEAD-1)
    const X=b.c.x,Y=b.c.y,Z=b.c.z,V=Math.hypot(b.vx,b.vy,b.vz);b.c.set(S[o+1],S[o+2],S[o+3]);b.q.set(S[o+4],S[o+5],S[o+6],S[o+7]);[b.vx,b.vy,b.vz,b.wx,b.wy,b.wz]=S.subarray(o+8,o+14);b.touched=!!(f&TOUCH)
    if(f&SLEEP&&fresh){if(!b.sleep){b.sleep=true;b.age=0;b.vx=b.vy=b.vz=b.wx=b.wy=b.wz=0;if(!b.spec.scrap){b.lite=false;orient(b);l.place(b);l.settle(b);this.back(b);continue}l.settle(b)}}
    else{b.sleep=false;if(s.step<this.now)coast(b,this.now-s.step)
    }
    // A late answer may tell of a wall that was struck meanwhile. The piece hurries there; it never leaps.
    b.goal=null;{const dx=b.c.x-X,dy=b.c.y-Y,dz=b.c.z-Z,d=Math.hypot(dx,dy,dz),most=min(24,Math.max(V,Math.hypot(b.vx,b.vy,b.vz)))/60*1.35+.16;if(d>most){b.goal=[b.c.x,b.c.y,b.c.z];const k=most/d;b.c.set(X+dx*k,Y+dy*k,Z+dz*k)}}
    orient(b);l.place(b)
   }else if(b.goal){const [x,y,z]=b.goal,dx=x-b.c.x,dy=y-b.c.y,dz=z-b.c.z,d=Math.hypot(dx,dy,dz),k=d>.2?.2/d:1;b.c.x+=dx*k;b.c.y+=dy*k;b.c.z+=dz*k;if(k===1)b.goal=null;orient(b);l.place(b)}
   else if(!b.sleep){coast(b,1);orient(b);l.place(b)
    // It came to rest over there just when it was touched from here, and that was missed: ask again.
    if(this.now-(b.newsAt??=this.now)>30){b.newsAt=this.now;(this.ask??=[]).push(h)}}
   b.millSlept=b.sleep;if(b.c.y<-14){l.remove(b);this.back(b);continue}
   b.age+=b.sleep?0:1/60
   if(!b.sleep){if((this.now+h)%4===0){const p=waterNow(b.c.x,b.c.z);if(p&&b.c.y<p.y+.6){this.back(b);continue}}awake.push(b)}
   keep(b)
  }
  this.asleep=!awake.length;return awake
 }
 // After it: what is new goes over.
 give(){
  const w=this.w,l=this.l;if(!post||deaf||w.s.zone||w.p.away||w.silent&&!this.test)return
  const add=[],crowd=(l.live?.length||0)>24;for(const b of l.live||[])if(!b.mill&&fit(b,crowd)&&l.held?.b!==b&&add.length<90){const p=waterNow(b.c.x,b.c.z);if(p&&b.c.y<p.y+1)continue;add.push(b)}
  if(!this.on){if(add.length<6)return;this.home();this.on=true;this.stamp=this.age=age;this.heard=this.now;this.reset=true;this.idle=0}
  if(this.asleep&&!add.length){if(++this.idle>IDLE){this.home();return}}else this.idle=0
  const news=[],tiles=[],want=new Map(),ask=(x,z,r)=>{for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const X=x+i*TILE,Z=z+j*TILE,k=tileKey(X,Z);if(!this.tiles.has(k)||this.stale.has(k)){const e=want.get(k);if(!e||e[2]>abs(i)+abs(j))want.set(k,[X,Z,abs(i)+abs(j)])}}}
  for(const b of add){
   const h=this.next++;b.mill=h;b.lite=true;b.millSlept=false;b.millKicked=-99;this.bodies.set(h,b);keep(b);const s=b.spec
   news.push({h,spec:{size:s.size,mass:s.mass,points:s.points,boxes:s.boxes,bounce:s.bounce,scrap:1,name:s.name},c:[b.c.x,b.c.y,b.c.z],q:[b.q.x,b.q.y,b.q.z,b.q.w],v:[b.vx,b.vy,b.vz,b.wx,b.wy,b.wz],age:b.age})
  }
  for(const b of this.bodies.values())if(!b.sleep){ask(b.c.x,b.c.z,0);ask(b.c.x+b.vx*.5,b.c.z+b.vz*.5,0)}
  if(add.length)ask(add[0].c.x,add[0].c.z,1)
  // The ground first where something is, a few tiles in each step.
  const near=[...want].sort((a,b)=>a[1][2]-b[1][2]),must=near.filter(e=>!e[1][2]).length;for(const [k,[x,z]] of near.slice(0,Math.max(this.reset?4:2,min(6,must)))){tiles.push(this.tile(k,x,z));for(const b of l.near(x,z,TILE*.75))if(!b.mill&&!b.spec.scrap&&b.sleep&&b.spec.mass>9&&!b.hung&&![...this.solids.values()].includes(b)&&this.solids.size<140){const h=this.next++;this.solids.set(h,b);news.push({h,solid:1,spec:{size:b.spec.size,mass:b.spec.mass,points:b.spec.points,boxes:b.spec.boxes},c:[b.c.x,b.c.y,b.c.z],q:[b.q.x,b.q.y,b.q.z,b.q.w],v:[0,0,0,0,0,0]})}}
  for(const [h,b] of this.solids)if(b.gone||!b.sleep){this.solids.delete(h);this.drop.push(h)}
  let walls=null;w.space.rebuild();if(tiles.length||this.wallsAt!==w.space.version&&this.now%5===0){
   if(this.wallsAt!==w.space.version&&this.now%30===0)for(const k of this.tiles.keys())this.stale.add(k)
   this.wallsAt=w.space.version;const all=new Set();for(const [X,Z] of this.tiles.values())for(const s of w.space.around(X+TILE/2,Z+TILE/2,TILE/2))if(!s.body)all.add(s)
   this.walls=[...all];walls=this.walls.map(s=>s.rad?{rad:s.rad,x:s.x,z:s.z,y:s.y,h:s.h,size:s.size,felled:!!s.felled}:{minX:s.minX,maxX:s.maxX,minZ:s.minZ,maxZ:s.maxZ,y0:s.y0,y1:s.y1,x:s.x,z:s.z})
  }
  post({age:this.stamp,now:this.now,upto:this.now+LEAD,reset:this.reset,add:news,drop:this.drop.splice(0),kick:this.kick,ask:this.ask,tiles,walls},tiles.map(t=>t[1].buffer));this.reset=false;this.kick=this.ask=null
 }
 // Blows that were struck over there: sound, breaking, walls rammed, furniture set in motion.
 tell(){
  const l=this.l,h=this.hits;if(!h)return;this.hits=null
  for(const [a,o,n,s,x,y,z] of h){
   if(a<0){const b=this.solids.get(o);if(b&&!b.gone){l.wake(b);b.vx+=x;b.vy+=y;b.vz+=z}continue}
   const A=this.bodies.get(a);if(!A||A.gone)continue;l.onHit?.({a:A,o:o<0?null:this.bodies.get(o)||this.solids.get(o)||null,wall:n<0?null:this.walls[n]||null,nx:x,ny:y,nz:z},s)
  }
 }
}
