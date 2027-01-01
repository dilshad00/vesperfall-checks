import {furnitureKinds} from './furniture'
import {limbMesh} from './wilds'
import {plume} from './craft'
import {dent} from './dirt'
import {v,at,mul,xf,Matrix4,Quaternion,clamp,min,max,abs,hypot,sin,cos,PI,TAU,rng,tint,floor,dist,add,sub,scale,smooth,Z} from './core'
import {Mesh,MAT as M,ring} from './mesh'
import {Loose,makeBody,corners,orient} from './physics'
import {barrel,crate,stool,boardTable} from './buildings'
import {bottle,cup,candle,rolled,bed,table,openBook,chest,shelf,bar,cask,orrery} from './rooms'
import {prop} from './props'
import {ARMS,painted} from './arms'
import {models} from './goods'
import {fragments,hasPieces} from './fracture'
import {carcassSpec,drawCarcass,hurtBeast,phase} from './fauna'
import {gameHours,hoursDead} from './decay'
import {remember} from './citizens'
import {splash} from './water'
import {plan,gather} from './shards'
import {slabLands,smashSlab} from './destroy'
import {kinds as banquet} from './banquet'
import {kinds as joinery,greatBed} from './joinery'
import {hiddenThing} from './sightlines'
import {kinds as laneKinds} from './lane'
import {kinds as wardKinds} from './hospital'
import {kinds as academyKinds} from './academy'
import {emptied} from './household'
import {stoneKinds} from './quarry'
import {Hand} from './millhand'
import {heaps} from './rubble'
// ------------------------------------------------------------- catalogue
// size and boxes are measured from the middle of the object. mid is where that
// middle lies in the model's own space.
const box=(x,y,z,w,h,d)=>[x,y,z,w/2,h/2,d/2]
const whole=([w,h,d],k=1)=>[box(0,0,0,w*k,h,d*k)]
const legs=(w,h,d,t,a=.42,b=.4,top=.1)=>[box(0,h/2-top/2,0,w,top,d),...[-1,1].flatMap(x=>[-1,1].map(z=>box(x*w*a,-top/2,z*d*b,t,h-top,t)))]
const rounded=(r,h,q=r*.86,n=8,e=.02)=>{const out=[];for(let i=0;i<n;i++){const a=TAU*i/n;for(const s of [-1,1])out.push([sin(a)*(q-e),s*(h/2-e),cos(a)*(q-e),e]);out.push([sin(a)*(r-e),0,cos(a)*(r-e),e])}return out}
const wood={mat:'wood',burn:1,float:1,tough:5.5},glass={mat:'glass',tough:2.9,bounce:.12},clay={mat:'clay',tough:3.2,bounce:.1},iron={mat:'metal',tough:99,bounce:.24}
const n=s=>s.split(',').map(Number)
export const kinds={
 barrel:()=>({...wood,title:'Barrel',size:[.68,1,.68],mass:34,hp:26,points:rounded(.345,1,.285),boxes:[box(0,0,0,.56,1,.56),box(0,0,0,.66,.56,.36),box(0,0,0,.36,.56,.66)],draw:m=>barrel(m,v())}),
 crate:k=>({...wood,title:'Crate',size:[+k*1.06,+k*1.02,+k*1.06],mass:+k*24,hp:18,draw:m=>crate(m,v(),+k)}),
 stool:()=>({...wood,title:'Stool',size:[.5,.45,.5],mass:4,hp:12,mid:[0,.225,-.061],boxes:[box(0,.186,0,.44,.078,.44),box(0,-.03,0,.26,.36,.26)],points:rounded(.25,.45,.23,6),draw:m=>stool(m)}),
 board:()=>({...wood,title:'Oak table',size:[.96,.83,2.54],mass:42,hp:46,boxes:legs(.96,.83,2.54,.13,.33,.34,.09),draw:m=>boardTable(m)}),
 table:q=>{const [w,d,h,c]=n(q);return {...wood,title:h<.5?'Bench':'Table',size:[w,h,d],mass:max(7,w*d*(h<.5?22:17)),hp:h<.5?20:max(20,w*d*18),boxes:legs(w,h,d,.13,.388,.387,.1),draw:m=>table(m,0,0,w,d,h,c)}},
 bar:()=>({...wood,title:'Counter',size:[.82,1.036,3.63],mass:120,hp:90,boxes:[box(0,-.05,0,.66,.94,3.5),box(0,.46,0,.82,.115,3.63)],draw:m=>bar(m,v())}),
 shelf:q=>{const [w,h,k]=n(q),t=(h-.143)/k,H=h+.113;return {...wood,title:'Shelves',size:[w+.08,H,.44],mass:24+w*14,hp:44,boxes:[box(0,0,-.19,w,H,.045),box(0,H/2-.065,0,w+.1,.13,.48),...[-1,1].map(s=>box(s*(w/2-.036),0,0,.08,H,.385)),...Array.from({length:k},(_,j)=>box(0,.165+t*j-.041-H/2,.023,w,.077,.432))],draw:m=>shelf(m,w,h,k,'bare',rng(1))}},
 bed:q=>{const [w,c,k]=n(q),h=k>1?2.79:k?2.24:1.17,y=-h/2;return {...wood,title:'Bed',size:[w,h,2.12],mass:64,hp:60,wall:.93,boxes:[box(0,y+.34,0,w,.56,2.05),box(0,y+.55,-1.02,w,1.1,.1),...(k?[box(0,h/2-.05,0,w,.1,2.12),...[-1,1].flatMap(x=>[-1,1].map(z=>box(x*w*.462,0,z*1.02,.09,h,.09)))]:[])],draw:m=>k>1?greatBed(m,w,c):bed(m,0,0,w,c,!!k)}},
 chest:()=>({...wood,title:'Chest',size:[1,.64,.56],mass:26,hp:34,draw:m=>chest(m,v())}),
 cask:()=>({...wood,title:'Ale cask',size:[.63,.63,.66],mass:22,hp:18,mid:[0,.33,0],points:[...Array.from({length:8},(_,i)=>{const a=TAU*i/8;return [[sin(a)*.24,cos(a)*.24,.3,.02],[sin(a)*.24,cos(a)*.24,-.3,.02],[sin(a)*.294,cos(a)*.294,0,.02]]}).flat()],boxes:[box(0,0,0,.5,.5,.64),box(0,0,0,.62,.3,.4),box(0,0,0,.3,.62,.4)],draw:m=>cask(m,v())}),
 orrery:()=>({...wood,burn:0,title:'Armillary',size:[.78,1.72,.78],mass:24,hp:20,wall:1.36,boxes:[box(0,-.43,0,.3,.86,.3),box(0,-.8,0,.74,.12,.74),box(0,.4,0,.8,.8,.8)],draw:m=>orrery(m,v())}),
 bottle:i=>({...glass,title:'Bottle',size:[.136,.296,.136],mass:.8,hp:1,points:rounded(.068,.296,.05,5,.012),boxes:[box(0,-.06,0,.11,.17,.11),box(0,.08,0,.05,.13,.05)],draw:m=>bottle(m,v(),+i)}),
 cup:()=>({...wood,title:'Tankard',size:[.156,.176,.156],mass:.4,hp:9,points:rounded(.077,.176,.072,5,.012),draw:m=>cup(m,v())}),
 jug:()=>({...clay,title:'Jug',size:[.196,.232,.196],mass:1.3,hp:1,points:rounded(.097,.232,.06,6,.012),boxes:[box(0,-.02,0,.16,.19,.16)],draw:m=>m.append(prop('jug'))}),
 bowl:()=>({...wood,title:'Bowl',size:[.25,.098,.25],mass:.4,hp:8,points:rounded(.124,.098,.08,6,.01),boxes:[box(0,-.01,0,.18,.078,.18)],draw:m=>m.append(prop('bowl'))}),
 loaf:()=>({mat:'food',burn:1,float:1,tough:99,title:'Bread',food:14,size:[.28,.12,.18],mass:.6,hp:9,draw:m=>m.append(prop('bread'))}),
 candle:h=>({mat:'wax',tough:99,title:'Candle',size:[.13,+h,.13],mass:.4,hp:9,boxes:[box(0,0,0,.07,+h,.07),box(0,-h/2+.03,0,.13,.05,.13)],draw:m=>candle(m,v(),+h)}),
 scroll:q=>{const [w,r,c]=n(q);return {mat:'paper',burn:1,float:1,tough:99,title:'Scroll',size:[w,r*2,r*2],mass:.3,hp:5,mid:[0,r,0],draw:m=>rolled(m,v(0,r,0),w,r,c)}},
 tome:()=>({mat:'paper',burn:1,float:1,tough:99,title:'Open book',size:[.56,.1,.37],mass:1.1,hp:9,draw:m=>openBook(m,v())}),
 book:q=>{const [w,h,c]=n(q);return {mat:'paper',burn:1,float:1,tough:99,title:'Book',size:[w,h,.254],mass:.7,hp:9,draw:m=>{m.box(v(0,h/2,0),w,h,.254,c,M.wood);m.box(v(0,h/2,-.006),w-.02,h-.02,.246,0xe0cfa6,0);m.box(v(0,h-.004,-.004),w-.019,.012,.236,0xe0cfa6,0);for(const e of [.18,.82])m.box(v(0,h*e,.004),w+.002,.014,.254,0xc38b42,M.metal)}}},
 // What is won from trees.
 stick:()=>({...wood,title:'Stick',tough:99,size:[.05,1.05,.05],mass:.5,hp:9,mid:[0,.525,0],boxes:[box(0,0,0,.034,1.04,.034)],points:[[0,.5,0,.018],[0,-.5,0,.018],[0,0,0,.018]],draw:m=>{m.line([v(0,0,0),v(.008,.35,.004),v(-.006,.72,.008),v(.004,1.05,0)],[.019,.018,.016,.012],0x8a5c36,M.wood,7);m.rod(v(0,.001,0),v(0,-.002,0),.019,.019,0xe3b878,7,M.wood);m.rod(v(.004,.4,.01),v(.03,.44,.02),.007,.004,0x7a5030,5,M.wood)}}),
 bough:q=>{const [k,l,s]=n(q);return {...wood,title:'Bough',tough:99,scrap:1,size:[.5,l,.5],mass:l*2.4,hp:20,mid:[0,l/2,0],boxes:[box(0,0,0,.09,l,.09)],points:[[0,-l/2,0,.05],[0,l*.45,0,.05],[.22,l*.2,0,.05],[-.22,l*.25,.05,.05],[0,l*.2,.24,.05],[0,l*.1,-.22,.05]],draw:m=>m.append(limbMesh(k,s),at(v(),0,0,0,l/1.5))}},
 // Parts left behind by a fight or a broken thing.
 plank:q=>{const [w,h,d,c]=n(q);return {...wood,scrap:1,title:'Splintered wood',size:[w,h,d],mass:max(.3,w*h*d*420),hp:99,draw:m=>{const r=rng(w*991+d*77|0);m.box(v(0,h/2,0),w,h,d*.9,c,M.wood);for(let i=0;i<3;i++)for(const s of [-1,1]){const x=(i/3-.33)*w;m.tri(v(x-w*.16,h/2,s*d*.45),v(x+w*.16,h/2,s*d*.45),v(x+w*.1*(r()-.5),h/2,s*d*(.47+.09*r())),tint(c,1.35),M.wood)}}}},
 shard:q=>{const [w,c,k]=n(q);return {mat:k?'glass':'clay',scrap:1,tough:99,title:'Shard',size:[w,.02,w*.8],mass:.1,hp:9,draw:m=>{m.face(v(-w/2,.01,-w*.3),v(w*.3,.012,-w*.4),v(w/2,.01,w*.25),v(-w*.2,.016,w*.4),c,k?M.metal:M.rock);m.face(v(-w/2,.004,-w*.3),v(w*.3,.002,-w*.4),v(w/2,.004,w*.25),v(-w*.2,.002,w*.4),tint(c,.6),k?M.metal:M.rock)}}},
 sword:()=>({...iron,title:'Sword',arms:1,size:[.24,1.08,.05],mass:1.6,hp:99,mid:[0,.36,0],boxes:[box(0,.1,0,.07,.86,.03),box(0,-.28,0,.22,.05,.05),box(0,-.42,0,.045,.24,.045)],points:[[0,.52,0,.014],[0,.1,0,.014],[.1,-.28,0,.016],[-.1,-.28,0,.016],[0,-.28,.02,.016],[0,-.5,0,.02]],draw:m=>m.append(prop('sword'))}),
 helm:()=>({...iron,title:'Helmet',size:[.25,.24,.28],mass:2,hp:99,mid:[0,.12,0],points:rounded(.13,.24,.115,6,.014),boxes:whole([.21,.2,.24]),draw:m=>{m.loft([[0,.122,.136],[.09,.125,.14],[.17,.1,.112],[.225,.045,.05],[.24,.004]],0x5b7088,14,M.metal,false);m.loft([[.004,.112,.126],[.17,.088,.1],[.2,.01]],0x2a1a1c,10,M.cloth,false);ring(m,v(),.126,.141,.0,.022,0xb97936,14,M.metal);m.box(v(0,.045,.14),.028,.13,.014,0x7f93a8,M.metal)}}),
 shield:()=>({...wood,burn:1,title:'Shield',size:[.52,.66,.07],mass:4,hp:30,mid:[0,.33,0],draw:m=>{
   // A heater: gently domed boards under painted leather, with a round iron rim.
   const right=[];for(let i=0;i<=11;i++){const y=.63*(1-i/11);right.push([y>.4?.262:.262*(1-((.4-y)/.4)**2.1),y])}
   const pts=[...right,...right.slice(0,-1).reverse().map(([x,y])=>[-x,y]),[-.17,.651],[-.06,.66],[0,.662],[.06,.66],[.17,.651]],N=pts.length,q=(x,y,z)=>v(x,y,z+.03-.35*x*x)
   for(const [z,c] of [[.012,0x2f4a80],[-.012,0x6a4a30]])for(let i=0;i<N;i++)for(let k=0;k<3;k++){const a=pts[i],b=pts[(i+1)%N],F=z>0?1:-1,at=(p,u)=>q(p[0]*u,.36+(p[1]-.36)*u,z+(z>0?.03*(1-u*u):0)),u0=k/3,u1=(k+1)/3,quarter=(a[0]+b[0]>0)===(a[1]+b[1]>.72),n=v((a[0]+b[0])*.5*u1*.9,(a[1]+b[1]-.72)*.25*u1,F).normalize();if(k)m.face(at(a,u0),at(b,u0),at(b,u1),at(a,u1),z>0&&quarter?0xd9d2c0:c,M.wood,n);else m.tri(at(a,u1),at(b,u1),q(0,.36,z+(z>0?.03:0)),z>0&&quarter?0xd9d2c0:c,M.wood,n)}
   m.line([...pts,pts[0]].map(p=>q(p[0],p[1],0)),.0165,0x7d8894,M.metal,7);m.oval(q(0,.36,.045),.062,.062,.034,0xb97936,16,9,M.metal)}})
}
const extra={chair:['Chair',[.44,1,.42],6,14],sack:['Sack of grain',[.48,.72,.42],24,30],hay:['Hay bale',[.9,.48,.52],14,22],bucket:['Bucket',[.3,.27,.3],2.4,14],basket:['Basket',[.42,.24,.42],2.2,10],churn:['Butter churn',[.34,1.02,.34],9,18],pumpkin:['Pumpkin',[.33,.3,.33],3.4,8],cabbage:['Cabbage',[.26,.18,.26],1,6],cheese:['Cheese',[.28,.09,.28],1.6,9],fish:['Fish',[.07,.48,.13],.8,9],anchor:['Anchor',[.84,.9,.1],34,99],net:['Fishing net',[.68,.2,.56],5,30],log:['Firewood',[.49,.125,.125],2.6,20],anvil:['Anvil',[.62,.6,.4],70,99],loom:['Loom',[1.2,1.5,.7],26,30],cradle:['Cradle',[.74,.6,.82],9,16],rack:['Rack',[1.28,1.4,.5],16,24],dummy:['Armour stand',[.6,1.74,.6],22,40]}
for(const [k,[title,size,mass,hp]] of Object.entries(extra))kinds[k]=()=>({...(k==='anchor'||k==='anvil'?iron:wood),title,size,mass,hp,...(['pumpkin','cabbage','cheese','fish'].includes(k)?{mat:'food',food:12,tough:k==='pumpkin'?5:99,burn:0}:k==='sack'||k==='net'?{mat:'paper'}:k==='hay'?{mat:'paper',hp}:{}),draw:models[k]})
kinds.carcass=k=>carcassSpec(k)
kinds.orb=i=>({mat:'metal',tough:99,bounce:.2,title:'Star orb',size:[.44,.44,.44],mass:9,hp:999,points:rounded(.21,.42,.15),draw:m=>{m.oval(v(0,.22,0),.17,.17,.17,[0x7fd8ff,0xffc070,0xc09aff][+i],12,8,M.glow);for(const a of [0,1,2])m.local(at(v(0,.22,0),a*PI/3,a?.9:0),()=>{for(let k=0;k<14;k++){const b=k*TAU/14,c=b+TAU/14;m.beam(v(sin(b)*.215,cos(b)*.215,0),v(sin(c)*.215,cos(c)*.215,0),.028,.035,0xc9a45a,M.metal,Z)}})}})
// What houses are made of, once they have come down.
kinds.beam=q=>{const [w,h,l,c]=n(q);return {...wood,scrap:1,tough:99,title:'Broken timber',size:[w,h,l],mass:max(1.2,w*h*l*520),hp:99,draw:m=>{const r=rng(l*991+c|0);m.box(v(0,h/2,0),w,h,l*.92,c,M.wood);for(const s of [-1,1])for(let i=0;i<4;i++){const x=(i/4-.38)*w;m.tri(v(x-w*.14,h*r(),s*l*.45),v(x+w*.14,h*r(),s*l*.45),v(x+w*.2*(r()-.5),h*r(),s*l*(.48+.05*r())),tint(c,1.4),M.wood)}}}}
kinds.block=q=>{const [w,h,d,c,s]=n(q);return {mat:s?'stone':'clay',scrap:1,tough:99,title:s?'Building stone':'Plaster and lath',size:[w,h,d],mass:max(1.5,w*h*d*(s?1900:900)),hp:99,draw:m=>{const r=rng(w*7717+h*331+d*97|0),j=()=>1-.22*r();const a=[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>v(x*w/2*j(),h/2+y*h/2*j(),z*d/2*j()))));for(const [p,q2,e,f] of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]])m.face(a[p],a[q2],a[e],a[f],tint(c,.8+.35*r()),M.rock)}}}
// slab:<building>~<cell.cell...> is a piece of wall, floor or roof. A slab that
// lay aslant in the building gets a box that lies aslant with it.
const dense={wood:9,timber:13,stone:32}
kinds.slab=arg=>{
 const i=arg.lastIndexOf('~'),okey=arg.slice(0,i),P=plan(okey),cells=arg.slice(i+1).split('.').map(Number).filter(id=>P?.cells.has(id));if(!cells.length)return kinds.beam('0.12,0.08,0.8,'+0x7a5232)
 const kind=P.q.kind||'wood',m=new Mesh(),a=gather(P,'near',cells),b=gather(P,'room',cells),n=a.v.length/12,big=cells.map(id=>P.cells.get(id)).sort((x,y)=>y.big-x.big)[0],area=cells.reduce((s,id)=>s+P.cells.get(id).area,0)
 const V=new Float32Array(a.v.length+b.v.length),I=new Uint32Array(a.i.length+b.i.length);V.set(a.v);V.set(b.v,a.v.length);I.set(a.i);for(let k=0;k<b.i.length;k++)I[a.i.length+k]=b.i[k]+n;m.v=V;m.i=V.length/12>65534?I:Uint16Array.from(I)
 const up=v(...big.n);if(up.y<0)up.multiplyScalar(-1);const lean=new Quaternion();if(up.y>.25&&up.y<.965)lean.setFromUnitVectors(v(0,1,0),up)
 const skew=new Matrix4().makeRotationFromQuaternion(lean.clone().invert()),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],p=v();for(let k=0;k<m.v.length;k+=12){p.set(m.v[k],m.v[k+1],m.v[k+2]).applyMatrix4(skew);[p.x,p.y,p.z].forEach((x,j)=>{lo[j]=min(lo[j],x);hi[j]=max(hi[j],x)})}
 const mid=lo.map((x,j)=>(x+hi[j])/2),size=hi.map((x,j)=>max(.06,x-lo[j]));return {mat:kind==='wood'?'wood':kind==='stone'?'stone':'clay',burn:kind==='stone'?0:1,scrap:1,tough:99,hp:99,bounce:.05,title:kind==='stone'?'Broken wall':'Broken timbers',size,mass:clamp(area*dense[kind],4,900),mid,at:v(...mid).applyQuaternion(lean).toArray(),lean,skew,cells,okey,plan:P,ready:m.pack(),boxes:whole(size,.93),points:corners(size.map(x=>x*.96),min(.05,min(...size)*.4))}
}
// frag:<whole>~<number> is one true piece of something that was whole.
const hollow=new Set(['barrel','cask','bucket','churn','bottle','jug','bowl','cup','pumpkin','stool','basket'])
export const brokenParts=key=>{const q=specOf(key);return fragments(key,meshOf(q),{mat:q.mat==='food'||q.mat==='paper'?'wood':q.mat,round:hollow.has(q.name),count:q.mass>40?16:q.mass>8?13:9})}
// The pieces are cut on the second thread if there is one, ahead of the first blow.
let cutter=null;export const lendPieces=f=>cutter=f
export const prepareParts=key=>{if(hasPieces(key))return;cutter?cutter(key):brokenParts(key)}
kinds.frag=arg=>{const i=arg.lastIndexOf('~'),key=arg.slice(0,i),q=specOf(key),p=brokenParts(key)[+arg.slice(i+1)]||brokenParts(key)[0];return {...q,name:'frag',title:'Broken '+q.title.toLowerCase(),scrap:1,tough:99,size:p.size,mass:max(.06,q.mass*p.share),hp:99,mid:p.mid,wall:0,food:0,ready:p.mesh,boxes:whole(p.size,.9),points:corners(p.size,min(.014,min(...p.size)*.4))}}
Object.assign(kinds,banquet,joinery,laneKinds,wardKinds,academyKinds,furnitureKinds,stoneKinds)
const specs=new Map()
export function specOf(key,s=1){
 const id=key+'|'+s;let q=specs.get(id);if(q)return q
 const cut=key.indexOf(':'),name=cut<0?key:key.slice(0,cut),arg=cut<0?'':key.slice(cut+1);q=kinds[name](arg)
 const size=q.size.map(x=>x*s)
 q={...q,key,s,name,size,mass:q.mass*s**2.4,mid:(q.mid||[0,q.size[1]/2,0]).map(x=>x*s),
  boxes:(q.boxes||whole(q.size)).map(b=>b.map(x=>x*s)),points:q.points?q.points.map(p=>p.map(x=>x*s)):corners(size,min(.02,min(...size)*.4))}
 const mid=q.mid;q.offset=at(v(-mid[0],-mid[1],-mid[2]),0,0,0,s);if(q.skew)q.offset=mul(q.offset,q.skew);specs.set(id,q);return q
}
const meshes=new Map()
const meshOf=q=>{if(q.ready)return q.ready;let m=meshes.get(q.key);if(!m){m=new Mesh();q.draw(m);m.pack();if(ARMS[q.key]||q.key==='sword')m.fine=painted(q.key==='sword'?'sword0':q.key);meshes.set(q.key,m)}return m}
export function spawn(w,key,p,q=new Quaternion(),s=1,extra={}){
 const spec=specOf(key,s),b=makeBody(key,spec,p,q);Object.assign(b,extra);return w.loose.add(b,extra.id)
}
// ------------------------------------------------------------- the world
export function furnish(w){
 const l=w.loose=new Loose(w);l.hand=new Hand(l);w.land.onDig=(x,z,r)=>w.loose?.hand?.dug(x,z,r);l.onHit=(c,speed)=>struck(w,c,speed);l.onSplash=(b,y,s)=>splash(w,b.c,clamp(b.rad*s*.42,.15,1.6),y)
 if(w.p.away)return l
 w.town.objects.forEach((o,i)=>{if(o.near.things)lay(w,o.near.things,o.mat||new Matrix4(),o.plot?o.id+'x':o.id+i,null)})
 for(const room of w.town.rooms)equipRoom(w,room)
 recall(w);return l
}
export function equipRoom(w,room){
 for(const b of [...w.loose.bodies])if(b.room===room.id&&!b.moved)w.loose.remove(b)
 lay(w,w.town.interior(room.type).things||[],room.mat,room.id,room.id)
}
export function layYard(w,o){const had=new Set(w.loose.bodies);lay(w,o.near.things,new Matrix4(),o.id+'x',null);for(const b of w.loose.bodies)if(!had.has(b))b.yard=o.id}
export const layOutside=(w,o)=>{if(o.near.things)lay(w,o.near.things,o.mat,o.id+'x',null)}
function lay(w,list,mat,prefix,room){
 const p=v(),q=new Quaternion(),k=v(),saved=w.s.things?.[w.s.zone]
 list.forEach((o,i)=>{
  const id=prefix+'.'+i,spec=specOf(o.key,o.s);if(saved?.gone.includes(id)||w.loose.ids.has(id))return
  mul(mat,o.mat).decompose(p,q,k)
  const c=v(...spec.mid).applyQuaternion(q).add(p);spawn(w,o.key,c,q,o.s,{id,room})
 })
}
// Something that has wandered off stands where it belongs again. False if it has no place of its own.
export function putBack(w,b){
 const id=b.id,put=(list,mat,prefix,room)=>{if(!id.startsWith(prefix+'.')||!list?.[+id.slice(prefix.length+1)])return false;w.loose.remove(b);const i=+id.slice(prefix.length+1),l=[];l[i]=list[i];lay(w,l,mat,prefix,room);return true}
 let i=0;for(const o of w.town.objects){if(put(o.near.things,o.mat||new Matrix4(),o.plot?o.id+'x':o.id+i,null)||put(o.near.things,o.mat||new Matrix4(),o.id+'x',null))return true;i++}
 for(const r of w.town.rooms)if(id.startsWith(r.id+'.')&&put(w.town.interior(r.type).things,r.mat,r.id,r.id))return true
 return false
}
const r3=x=>Math.round(x*1000)/1000
// What the traveller has made is never pushed out of the save by rubble.
const ownFirst=(w,l)=>{const o=w.s.own||{};return [...l.filter(b=>o[b.id]),...l.filter(b=>!o[b.id]).slice(-160)]}
// Only what has been disturbed is written to the save.
export function keep(w){
 if(!w.loose||w.p.away)return
 const all=w.s.things??={},gone=all[w.s.zone]?.gone||[]
 all[w.s.zone]={gone,moved:ownFirst(w,w.loose.bodies.filter(b=>b.moved&&(!b.spec.scrap||b.spec.mass>1))).map(b=>[b.id,b.kind,b.spec.s,...b.c.toArray().map(r3),...b.q.toArray().map(r3),r3(b.char||0),b.room||0,b.died==null?null:r3(b.died),b.cuts||0])}
}
function recall(w){
 for(const [id,kind,s,x,y,z,a,b,c,d,char,room,died,cuts] of w.s.things?.[w.s.zone]?.moved||[]){
  const old=w.loose.ids.get(id);if(old)w.loose.remove(old)
  const q=spawn(w,kind,v(x,y,z),new Quaternion(a,b,c,d),s,{id,moved:true,char,room:room||null,...(died==null?{}:{died,cuts})});if(id[0]==='x')w.loose.next=max(w.loose.next,+id.slice(1)+1);q.moved=true
 }
}
export const lose=(w,b)=>{if(w.s.own?.[b.id])emptied(w,b);if(b.id[0]!=='x'){const all=w.s.things??={};(all[w.s.zone]??={gone:[],moved:[]}).gone.push(b.id)}w.loose.remove(b)}
const voice={stone:'tap',wood:'thump',glass:'clink',clay:'clink',metal:'clang',food:'soft',paper:'soft',wax:'soft'}
function struck(w,c,speed){
 const t=w.s.time
 for(const b of [c.a,c.o]){
  if(!b||b.gone)continue
  if(t-(b.noise||-1)>.16&&speed>1.7){b.noise=t;w.fx(voice[b.spec.mat]||'thump',b.c,0)}
  slabLands(w,b,speed);if(!c.o&&!c.wall&&!b.lite&&b.spec.mass>18&&speed>2.4&&t-(b.dented||-1)>.3){b.dented=t;dent(w,b.c.x,b.c.z,b.spec.mass,speed)}
  if(c.wall&&!c.wall.body&&(!b.spec.scrap||b.spec.name==='slab'&&b.spec.mass>70)&&speed>6.5&&b.spec.mass>5&&t-(b.rammed||-1)>.25){b.rammed=t;w.ram?.(c.wall,b,speed)}
  if(speed>b.spec.tough)hurt(w,b,(speed-b.spec.tough)*4.2+1,v(c.nx,c.ny,c.nz))
 }
}
export function hurt(w,b,power,dir=v(0,1,0)){
 if(power>7)smashSlab(w,b)
 // What is held in the hand or by magic is safe until it is let go.
 if(b.gone||b.breaking||b.spec.scrap||w.hold?.b===b||w.s.time-(b.freed||-9)<.045)return
 b.hp-=power;if(b.hp<=0)shatter(w,b,dir)
}
export function shatter(w,b,dir=v(0,1,0),burnt=false){
 if(b.gone||b.breaking)return;b.breaking=true
 const l=w.loose,q=b.spec,[W,H,D]=q.size,r=rng((b.c.x*977+b.c.z*331+w.s.time*60)|0),R=b.R
 l.wake(b);lose(w,b);if(b===w.hold?.b)w.hold=null
 const place=(x,y,z)=>v(b.c.x+R[0]*x+R[1]*y+R[2]*z,b.c.y+R[3]*x+R[4]*y+R[5]*z,b.c.z+R[6]*x+R[7]*y+R[8]*z)
 const fling=(o,k)=>{o.vx=b.vx*.7+dir.x*k*r()+(o.c.x-b.c.x)*3;o.vy=b.vy*.5+1+2.1*r();o.vz=b.vz*.7+dir.z*k*r()+(o.c.z-b.c.z)*3;o.wx=9*(r()-.5);o.wy=9*(r()-.5);o.wz=9*(r()-.5);o.char=burnt?.9:b.char||0;o.sleep=false;o.moved=true}
 if(q.scrap)return
 const soft=q.mat==='paper'&&q.name!=='hay'||q.mat==='wax'||q.mat==='flesh'
 if(!soft){
  // When a great deal already lies about, only the largest pieces are added.
  let scraps=0;for(const o of l.bodies)if(o.spec.scrap&&!o.sleep)scraps++
  const list=brokenParts(b.kind).slice(0,scraps>240?0:scraps>190?4:scraps>140?8:99),force=clamp(hypot(dir.x,dir.y,dir.z)*1.6+hypot(b.vx,b.vy,b.vz)*.16,1.25,3.6)
  list.forEach((p,i)=>{
   const o=spawn(w,'frag:'+b.kind+'~'+i,place((p.mid[0]*q.s-q.mid[0]),(p.mid[1]*q.s-q.mid[1]),(p.mid[2]*q.s-q.mid[2])),b.q,q.s),x=o.c.x-b.c.x,y=o.c.y-b.c.y,z=o.c.z-b.c.z,l=max(.08,hypot(x,y,z)),k=force*(.55+.8*r())
   const flat=max(.05,hypot(x,z)),a=i*2.4;o.vx=b.vx*.62+(flat>.06?x/flat:sin(a))*k*1.25+dir.x*force*.5*r();o.vy=b.vy*.5+y/l*k*.7+(.35+.9*r())*min(1.6,force);o.vz=b.vz*.62+(flat>.06?z/flat:cos(a))*k*1.25+dir.z*force*.5*r();o.wx=b.wx*.4+(flat>.06?z/flat:0)*2.2*force+(r()-.5)*3*force;o.wy=b.wy*.4+(r()-.5)*4*force;o.wz=b.wz*.4-(flat>.06?x/flat:0)*2.2*force+(r()-.5)*3*force
   o.char=burnt?.92:b.char||0;o.sleep=false;o.moved=true;o.lite=scraps>24;o.broke=w.s.time;o.owner=null
  })
 }
 w.fx(q.mat==='wood'?'crack':q.mat==='glass'||q.mat==='clay'?'smash':'soft',b.c,burnt?4:q.mat==='wood'?9:5)
 w.event('broken',b.id)
}
// Wreckage lies where it fell. It goes when it is old and nobody is looking, or
// at once, oldest first, when there is more of it than the machine can bear.
export function tidy(w){
 const l=w.loose,scraps=l.bodies.filter(o=>o.spec.scrap&&l.held?.b!==o);if(!scraps.length)return
 const t=w.s.time,limit=300,p=w.p,f=w.forward||v(0,0,1),hidden=o=>{const x=o.c.x-p.x,z=o.c.z-p.z,d=hypot(x,z);return d>30||d>4&&(x*f.x+z*f.z)/d<-.1}
 scraps.sort((a,b)=>(a.broke||0)-(b.broke||0));let over=scraps.length-limit
 for(const o of scraps){const age=t-(o.broke??=t);if(age>420&&hidden(o)||over>0&&(hidden(o)||over>60)){l.remove(o);over--}}
}
// People mind when their things are smashed.
export function outrage(w,p,what){
 if((w.outraged||-9)>w.s.time-7)return
 for(const a of w.folk)if(a.hp>0&&!a.asleep&&!a.abed&&a.role!=='wolf'&&a.role!=='bandit'&&a.role!=='wraith'&&dist(a,p)<8&&w.space.line(v(a.x,a.y+1.5,a.z),v(p.x,p.y+.4,p.z),.03,null,true)){
  w.outraged=w.s.time;remember(a,'You '+what+'.');a.trust=max(-5,a.trust-1);w.say(a.name+': “'+['Mind what you break!','That belongs to someone!','Have you lost your wits?'][w.number%3]+'”',2.4);return
 }
}
// A blow from a hand weapon sweeps everything light in front of it.
export function strike(w,p,forward,power,aim){
 // A blade opens a fresh carcass for its meat, and hurries its decay.
 if(aim?.spec.carcass){plume(w,aim);const h=hoursDead(w,aim.died),n=aim.cuts||0;if(phase(h)<2&&n<aim.spec.meat&&!(aim.char>.8)){aim.cuts=n+1;aim.died-=6;w.s.food=min(99,w.s.food+1);{const q=w.s.provisions??={};q.meat=(q.meat||0)+1;if(n+1>=aim.spec.meat&&aim.spec.mass>4)q.hide=(q.hide||0)+1}w.say(aim.spec.title+' · Meat for '+w.s.food+' meals',1.7);w.fx('blood',w.aim?.p||aim.c,14)}}
 const l=w.loose;let any=false
 for(const b of l.near(p.x+forward.x*1.2,p.z+forward.z*1.2,1.5)){
  const d=sub(b.c,p),len=d.length(),f=d.dot(forward),direct=aim===b
  if(!direct&&(f<.2||len>2.35||f/len<.84||b.spec.mass>15||!w.space.line(p,b.c,.02,b.box,true)))continue
  const where=direct&&w.aim?.b===b?w.aim.p:b.c,k=min(b.spec.mass*(direct?5.4:3.6),direct?95:34)
  l.kick(b,where,forward.x*k,forward.y*k+k*.28,forward.z*k);if(direct||b.spec.mat==='glass'||b.spec.mat==='clay')hurt(w,b,power*(direct?.62:.4),forward);any=true
 }
 return any
}
// Force from a point: spells and bursts.
export function blast(w,b,dir,force,lift=.35){
 const k=min(b.spec.mass*13,430)*force,a=v(b.c.x-dir.x*b.rad*.4,b.c.y+b.spec.size[1]*.18,b.c.z-dir.z*b.rad*.4)
 w.loose.kick(b,a,dir.x*k,k*lift,dir.z*k);if(b.spec.mat==='glass'||b.spec.mat==='clay')b.hp=min(b.hp,.5)
}
export function stepThings(w,dt){
 const l=w.loose;if(!l||w.p.away)return
 l.step(dt);if(w.number%90===0)tidy(w)
 for(const b of l.live||[]){
  if(b.gone||b.sleep||l.held?.b===b)continue
  const s=hypot(b.vx,b.vy,b.vz);if(s<3.2||b.spec.mass<.3)continue
  for(const a of w.beasts||[])if(!(b.hitId===a.id&&w.s.time-b.hitAt<.8)&&dist(a,b.c)<b.rad+.3&&b.c.y>a.y-.1&&b.c.y<a.y+1.4&&b.spec.carcass==null){b.hitId=a.id;b.hitAt=w.s.time;hurtBeast(w,a,clamp(Math.round(Math.sqrt(.5*min(b.spec.mass,60)*s*s)*1.4),3,80),'blow',v(b.vx/s,0,b.vz/s),b.owner)}
  for(const a of [...w.folk,...(w.p.mount?[]:[w.p])]){
   if(a.hp<=0||b.hitId===a.id&&w.s.time-b.hitAt<.8||a===w.p&&(b.owner==='player'||w.s.time-(b.thrown||-9)<.6)||dist(a,b.c)>b.rad+.34||b.c.y<a.y-.1||b.c.y>a.y+2)continue
   b.hitId=a.id;b.hitAt=w.s.time
   const e=.5*min(b.spec.mass,60)*s*s,harm=clamp(Math.round(Math.sqrt(e)*1.25),2,70)
   // What only floats bumps against the raft, it does not strike down who stands there.
  if(a.flood?.job==='aboard')continue
  w.damage(a,harm,'blow',b.owner==='player',v(b.c.x,clamp(b.c.y,a.y+.3,a.y+1.7),b.c.z),v(b.vx,b.vy,b.vz))
   b.vx*=-.2;b.vz*=-.2;hurt(w,b,s*2)
  }
 }
}
// ------------------------------------------------------------- drawing
const M4=new Matrix4(),HERE=new Matrix4()
export function drawThings(w,r){
 const l=w.loose;if(!l)return
 const eye=r.cam.position,k=r.p.detail,inside=r.enclosed,rest=heaps(w,r,meshOf)
 if(rest)for(const h of rest.values())if(hypot(h.c.x-eye.x,h.c.z-eye.z)<52*max(.6,k)+h.rad)r.draw(h.mesh,HERE,h.c,h.rad,.9,true,h.tint)
 for(const b of l.bodies){
  if(b.heap&&rest)continue
  const d=hypot(b.c.x-eye.x,b.c.z-eye.z),far=(b.rad<.12?9:b.rad<.24?15:b.rad<.7?34:52)*max(.6,k)
  if(d>far)continue
  if(b.room&&!b.moved){const o=w.town.rooms.find(o=>o.id===b.room);if(!o||o.shown!==r.frame||o.seen&&hiddenThing(o,o.seen,b.c))continue}
  else if(inside&&(abs(b.c.x-inside.mid.x)>inside.hx+.2||abs(b.c.z-inside.mid.z)>inside.hz+.2))continue
  if(!r.visible(b.c,b.rad+.1)&&(d>18||!r.shadowView||!r.visible(b.c,b.rad,r.shadowView.planes)))continue
  const m=mul(l.matrix(b,M4),b.spec.offset)
  if(b.spec.carcass){drawCarcass(w,r,b,m);continue}
  r.draw(meshOf(b.spec),m,b.c,b.rad+.1,b.room&&!b.moved?.44:.9,b.rad>.16||d<6,1-.8*(b.char||0))
  if(w.glow===b)r.outline?.(meshOf(b.spec),m,b.room&&!b.moved?.44:.9,1-.8*(b.char||0),b.c)
 }
}
export {meshOf}
