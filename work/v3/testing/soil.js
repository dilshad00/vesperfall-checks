import {strict as assert} from 'node:assert'
import {World} from '../world'
import {C,N,crater,spadeful} from '../dirt'
// The soil: earth is moved, never lost; slopes come to rest; nobody is trapped.
const w=new World();w.warp(30,40,0,0);const d=w.land.dirt,sum=()=>{let cut=0,loose=0;for(const c of d.chunks.values())for(let k=0;k<N*N;k++){cut+=c.cut[k];loose+=c.loose[k]}let air=0;for(const c of d.clods)air+=c.V;return {cut:cut*C*C,loose:loose*C*C+air}}
const only=process.argv.find(a=>a.startsWith('only='))?.slice(5)||'';const part=(n,f)=>{if(!only||n.includes(only)){const t=performance.now();f();console.log('PASS',n,(performance.now()-t|0)+' ms')}}
const calm=(n=600)=>{for(let i=0;i<n&&(d.clods.length||d.active.length);i++)d.step(1/60)}
// An open spot
let spot=null;for(let r=0;r<40&&!spot;r+=2)for(let a=0;a<6.3&&!spot;a+=.5){const x=30+r*Math.sin(a),z=44+r*Math.cos(a);let ok=!w.land.wet(x,z);for(let i=-3;i<=3&&ok;i++)for(let j=-3;j<=3;j++)if(!w.space.free(x+i,z+j,.6)||w.land.deck(x+i,z+j)!=null||Math.abs(w.land.floor(x+i,z+j)-w.land.floor(x,z))>1){ok=false;break}if(ok)spot=[x,z]}
assert.ok(spot,'no open ground');const [X,Z]=spot;console.log('spot',spot.map(q=>q.toFixed(1)).join())
part('spade: a hole and a heap',()=>{
 const y=w.land.floor(X,Z);for(let i=0;i<14;i++){assert.ok(spadeful(w,X,Z,0)>0||i>6,'bite '+i);calm(200)}calm(2000)
 const s=sum(),depth=y-w.land.floor(X,Z),heap=w.land.dirt.delta(X+1.7,Z+.25);console.log('  depth',depth.toFixed(2),'heap',heap.toFixed(2),'cut',s.cut.toFixed(3),'loose',s.loose.toFixed(3))
 assert.ok(depth>.45,'hole '+depth);assert.ok(heap>.15,'heap '+heap);assert.ok(Math.abs(s.loose/s.cut-1.12)<.13,'earth lost: '+s.loose/s.cut);assert.equal(d.active.length,0,'never at rest')
})
part('slopes come to rest',()=>{
 let worst=0;for(const c of d.chunks.values())for(let k=0;k<N*N;k++)if(c.loose[k]>.05){const gx=c.i*N+k%N,gz=c.j*N+(k/N|0);for(const [p,q] of [[1,0],[-1,0],[0,1],[0,-1]])worst=Math.max(worst,(d.height(gx,gz)-d.height(gx+p,gz+q))/C)}
 console.log('  steepest loose slope',worst.toFixed(2));assert.ok(worst<1.25)
})
part('save and load',()=>{
 const text=w.snapshot(),v2=new World(JSON.parse(text)),a=[];for(let i=-10;i<=20;i++)a.push(Math.abs(w.land.floor(X+i*.2,Z)-v2.land.floor(X+i*.2,Z)));const kb=JSON.stringify(JSON.parse(text).dirt).length/1024;console.log('  worst difference',Math.max(...a).toFixed(3),'soil in the save',kb.toFixed(1),'KB');assert.ok(Math.max(...a)<.03)
 const old=JSON.parse(text);old.dirt=undefined;old.digs={['0,'+Math.round(X)+','+Math.round(Z)]:1.1};const v3=new World(old);assert.ok(v3.land.dirt.delta(Math.round(X),Math.round(Z))<-1,'old holes are kept')
})
part('nobody is trapped',()=>{
 for(let i=0;i<60;i++){d.scoop(X-6,Z,1.1,.12,u=>u<.8?1:0)}calm(3000);const deep=-d.delta(X-6,Z);console.log('  pit',deep.toFixed(2),'m');assert.ok(deep>1.4)
 for(let q=0;q<8;q++){w.warp(X-6,Z,q*Math.PI/4,0);w.beasts=[];let t=0;for(;t<60*9;t++){w.beasts=[];w.step(1/60,{z:1});if(Math.hypot(w.p.x-X+6,w.p.z-Z)>2.2)break}if(q===0)console.log('  out after',(t/60).toFixed(1),'s');assert.ok(Math.hypot(w.p.x-X+6,w.p.z-Z)>2.2,'stuck, heading '+q)}
})
part('crater',()=>{
 const y=w.land.floor(X+9,Z),V=crater(w,X+9,Z,1.9,.6);calm(3000);console.log('  volume',V.toFixed(2),'deep',(y-w.land.floor(X+9,Z)).toFixed(2),'rim',Math.max(...[...Array(24)].map((_,i)=>d.delta(X+9+2.1*Math.sin(i*.26),Z+2.1*Math.cos(i*.26)))).toFixed(2));assert.ok(y-w.land.floor(X+9,Z)>.3)
})
part('feet pack it',()=>{const a=d.looseAt(X+1.7,Z+.25);for(let i=0;i<5;i++)d.press(X+1.7,Z+.25,.16,.05);calm();assert.ok(d.looseAt(X+1.7,Z+.25)<a-.01)})
part('mud runs',()=>{const X0=X+7;d.pour(X0,Z,.35,.5);calm(3000);const h=d.delta(X0,Z);d.wet=1;for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++)d.heat(Math.round(X0/C)+i,Math.round(Z/C)+j);calm(3000);console.log('  heap dry',h.toFixed(2),'wet',d.delta(X0,Z).toFixed(2));assert.ok(d.delta(X0,Z)<h*.8);d.wet=0})
part('no digging through floors',()=>{const o=w.town.rooms.find(o=>o.id==='inn');assert.equal(spadeful(w,o.mid.x,o.mid.z,0),0)})
part('speed',()=>{for(let i=0;i<10;i++)crater(w,X+9+3*Math.sin(i),Z-9+3*Math.cos(i),2,.6);let worst=0,all=0,n=0;while((d.clods.length||d.active.length)&&n<1500){const t=performance.now();d.step(1/60);const q=performance.now()-t;worst=Math.max(worst,q);all+=q;n++}let b=0,k=0;for(const c of d.chunks.values()){const t=performance.now();d.masks(c);d.build(c);b+=performance.now()-t;k++}console.log('  slide: mean',(all/n).toFixed(2),'worst',worst.toFixed(1),'ms · building one patch',(b/k).toFixed(2),'ms of',k)})
