import {v,at,add,sub,mix,mul,sin,cos,min,max,abs,hypot,clamp,round,PI,TAU,UP} from './core'
import {Mesh,MAT as M} from './mesh'
import {U,cabin,worksOf,kindOfLog,standOn} from './works'
import {pack,GOODS} from './shops'
import {specOf,spawn} from './things'
import {altarMesh,raiseAltar,raiseCircle,circleNear,addRing,circleMesh,MOST_RINGS} from './altar'
import {Quaternion} from 'three'
import {stoneModel,raiseStones} from './quarry'
// Blueprints. A page of the book is laid on the ground as white lines. From then on
// nobody has to aim: whatever is needed goes to its place by itself. Buildings take
// logs, half logs and billets, one after the other, straight from the hands, the
// shoulder or the air. Furniture and the rest take things from the pack, and any log
// counts as billets.
//   s.sites=[{i,plan,x,y,z,yaw, have:{},  parts:[...],ids:{part:piece}}]   w.layout={id,yaw}
const R=.155,PT=.085,PW=.45,V=q=>v(q[0],q[1],q[2]),A=q=>[q.x,q.y,q.z].map(x=>round(x*1e3)/1e3)
export const WORTH={full:4,half:2,quarter:1,short:2}
// ------------------------------------------------------------- how buildings are thought out
// The same rules a pair of hands would follow, see works.js.
function drafts(w,x0,z0,yaw){
 const W=worksOf(w.s),P=(i,j)=>[x0+sin(yaw)*i+cos(yaw)*j,z0+cos(yaw)*i-sin(yaw)*j],floor=(x,z)=>w.land.floor(x,z),put=q=>{q.i=W.next++;q.on??=[];q.t=q.i%7;q.a=q.a.map(x=>round(x*1e3)/1e3);q.b=q.b.map(x=>round(x*1e3)/1e3);W.list.push(q);return q}
 const post=(i,j,top)=>{const [x,z]=P(i,j);return put({k:'post',a:[x,floor(x,z)-.12,z],b:[x,top,z],r:R,g:1})},beam=(p,q,k=1)=>put({k:'beam',a:[p.b[0],p.b[1]+R*k,p.b[2]],b:[q.b[0],q.b[1]+R*k,q.b[2]],r:R,on:[p.i,q.i]})
 const planks=(p,q,n=5,step=0)=>{for(let s=0;s<n;s++){const t=(s+.5)/n,d=V(p.b).sub(V(p.a)),e=V(q.a).sub(V(p.a)),nn=v().crossVectors(d,e).normalize();if(nn.y<0)nn.negate();const nr=step?v(0,1,0):nn,h=step?.03:p.r+PT/2-.012;put({k:'plank',a:A(V(p.a).lerp(V(p.b),t).addScaledVector(nr,h)),b:A(V(q.a).lerp(V(q.b),t).addScaledVector(nr,h)),r:PT/2,on:[p.i,q.i],s,nrm:A(nr),...(step?{step:1}:{})})}}
 const wall=(p,q,n,gap=()=>false)=>{let last=null;const y=max(floor(p.a[0],p.a[2]),floor(q.a[0],q.a[2]))+.14;for(let k=0;k<n;k++){const h=y+k*.175*1.93;if(h+.12>min(p.b[1],q.b[1]))break;last=put({k:'wall',a:[p.a[0],h,p.a[2]],b:[q.a[0],h,q.a[2]],r:.175,on:[p.i,q.i,...(last?[last.i]:[])],...(gap(k)?{gap:[.2,.8]}:{})})}return last}
 const rail=(p,q,h)=>{const y=o=>floor(o.a[0],o.a[2])+h;put({k:'rail',a:[p.a[0],y(p),p.a[2]],b:[q.a[0],y(q),q.a[2]],r:.055,on:[p.i,q.i]})}
 const ramp=(p,top,dir)=>{const h=p.b[1]+R-floor(p.b[0],p.b[2]),run=clamp(h*1.5,.9,1.9),x=p.b[0]-sin(yaw)*run*dir,z=p.b[2]-cos(yaw)*run*dir;return put({k:'beam',a:[p.b[0],p.b[1]+R,p.b[2]],b:[x,floor(x,z)+R*.4,z],r:R,on:[p.i],g:1})}
 const high=(l)=>max(...l.map(([i,j])=>floor(...P(i,j))));return {W,P,post,beam,planks,wall,rail,ramp,high,floor}
}
const shapes={
 fence(w,x,z,yaw){const D=drafts(w,x,z,yaw),l=[-2,-1,0,1,2].map(j=>{const [a,b]=D.P(0,j*U);return D.post(0,j*U,D.floor(a,b)+1.12)});for(let i=0;i<4;i++){D.rail(l[i],l[i+1],.45);D.rail(l[i],l[i+1],.95)}},
 palisade(w,x,z,yaw){const D=drafts(w,x,z,yaw),l=[-1.5,-.5,.5,1.5].map(j=>{const [a,b]=D.P(0,j*U);return D.post(0,j*U,D.floor(a,b)+U)});for(let i=0;i<3;i++)D.wall(l[i],l[i+1],6)},
 leanto(w,x,z,yaw){const D=drafts(w,x,z,yaw),g=D.high([[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]]),f=[-1,0,1].map(j=>D.post(-1.1,j*U,g+2.1)),b=[-1,0,1].map(j=>D.post(1.1,j*U,g+1.25)),S=[0,1,2].map(i=>D.beam(f[i],b[i]));D.wall(b[0],b[1],3);D.wall(b[1],b[2],3);D.planks(S[0],S[1],5);D.planks(S[1],S[2],5)},
 terrace(w,x,z,yaw){const D=drafts(w,x,z,yaw),I=[-1,0,1],pts=I.flatMap(i=>I.map(j=>[i*U,j*U])),F=D.high(pts)+.45,B={};for(const i of I)for(const j of I)B[i+','+j]=D.post(i*U,j*U,F);const Z={};for(const j of I)for(const i of [-1,0])Z[i+','+j]=D.beam(B[i+','+j],B[i+1+','+j]);for(const i of [-1,0])for(const j of [-1,0])D.planks(Z[i+','+j],Z[i+','+(j+1)],5);const r=[-1,0].map(j=>D.ramp(B['-1,'+j],F,1));D.planks(r[0],r[1],3,1)},
 hall(w,x,z,yaw){const D=drafts(w,x,z,yaw),I=[-1.5,-.5,.5,1.5],g=D.high(I.flatMap(i=>[[i*U,-1.9],[i*U,0],[i*U,1.9]])),l=I.map(i=>D.post(i*U,-1.9,g+2)),r=I.map(i=>D.post(i*U,1.9,g+2)),c=I.map(i=>D.post(i*U,0,g+2.95));for(let i=0;i<3;i++){D.beam(l[i],l[i+1]);D.beam(r[i],r[i+1]);D.beam(c[i],c[i+1])}const a=[],b=[];for(let i=0;i<4;i++){a.push(D.beam(c[i],l[i],2.9));b.push(D.beam(c[i],r[i],2.9))}for(let i=0;i<3;i++){D.planks(a[i],a[i+1],5);D.planks(b[i],b[i+1],5)}},
 cabin(w,x,z,yaw){cabin(w,x-sin(yaw)*3.3-cos(yaw)*U,z-cos(yaw)*3.3+sin(yaw)*U,yaw)}
}
// ------------------------------------------------------------- every plan has a page in the book
const T=(id,name,key,need,what)=>({id,name,group:'Furniture',thing:key,need,what,size:max(specOf0(key)[0],specOf0(key)[2])/2})
const specOf0=key=>{const n=key.split(':')[0];return measures[n]||[1,1,1]}
const measures={oakbed:[1.88,.8,2.41],oakbench:[2.78,.5,.53],oakchair:[.56,1.1,.54],oakstool:[.46,.6,.46],oaktable:[2.84,.8,1.1],workbench:[2,.9,1],bookcase2:[1.46,2.5,.43],cabinet2:[1.36,1,.36],archshelf:[1.24,1.6,.31],nightstand:[.68,1.2,.38],lectern2:[.5,1.4,.5],oakchest:[1.24,.7,.74],kegstand:[1.34,1.2,.72],weaponrack:[1.38,1.1,.9],marketstall:[1.84,2.6,.93],barrel:[.7,.9,.7],crate:[.7,.7,.7],candelabra:[.66,1.3,.66]}
export const PLANS=[
 {id:'cabin',name:'Log cabin',group:'Buildings',build:'cabin',size:4.6,what:'Two rooms, a porch, a door that shuts and a roof that keeps the rain out.'},
 {id:'hall',name:'Open hall',group:'Buildings',build:'hall',size:4,what:'A long roof on twelve posts. For wood, for beasts, for a table with many guests.'},
 {id:'leanto',name:'Lean-to',group:'Buildings',build:'leanto',size:2.9,what:'A sloping roof and a low back wall. The first night under your own boards.'},
 {id:'terrace',name:'Wooden terrace',group:'Buildings',build:'terrace',size:3.1,what:'A raised floor with steps. Build on it whatever you like.'},
 {id:'palisade',name:'Palisade',group:'Buildings',build:'palisade',size:3.5,what:'Three bays of stacked logs, higher than a man.'},
 {id:'fence',name:'Fence',group:'Buildings',build:'fence',size:4.5,what:'Four bays with two rails each. It keeps sheep in and wolves thinking.'},
 {id:'sledge',name:'Sledge',group:'Hauling',need:{stick:6,billet:2,rope:1},size:1.3,what:'Two runners, five cross bars and a rope. It carries fourteen logs, pulled by hand or by the horse.',done:(w,o)=>{w.s.sledge={x:o.x,z:o.z,yaw:o.yaw,logs:w.s.sledge?.logs||[]};w.p.pull=false}},
 {id:'rack',name:'Log rack',group:'Hauling',need:{stick:6,rope:1},size:1,what:'Keeps twelve logs off the wet ground, right where you build.',done:(w,o)=>{const dx=sin(o.yaw+PI/2)*.9,dz=cos(o.yaw+PI/2)*.9,W=worksOf(w.s);W.list.push({i:W.next++,k:'rack',a:A(v(o.x-dx,o.y,o.z-dz)),b:A(v(o.x+dx,o.y,o.z+dz)),r:.2,on:[],g:1,n:0});W.dirty=true}},
 {id:'drywall',name:'Dry stone wall',group:'Stone',need:{stone:22},size:1.25,mesh:()=>stoneModel('drywall'),what:'Two faces of fieldstone with nothing between them but weight. One length after another.',done:(w,o)=>raiseStones(w,'drywall',o)},
 {id:'pillar',name:'Stone pillar',group:'Stone',need:{stone:14},size:.6,mesh:()=>stoneModel('pillar'),what:'For a gate, for a grave, for the end of a wall.',done:(w,o)=>raiseStones(w,'pillar',o)},
 {id:'stonehearth',name:'Stone hearth',group:'Stone',need:{stone:14,billet:3,stick:4},size:.95,mesh:()=>stoneModel('stonehearth'),what:'A ring of stones with a fire that does not go out. Roast meat over it, and warm your hands.',done:(w,o)=>raiseStones(w,'stonehearth',o)},
 {id:'altar',name:'Tomb of sacrifice',group:'Dark works',need:{stone:14,stick:4,rope:4},size:1.7,mesh:()=>altarMesh(),what:'A slab, four standing stones and a bowl. Carry somebody here on your shoulder, tied and living, or dead. Look at the slab and lay them down.',done:(w,o)=>raiseAltar(w,o.x,o.z,o.yaw)},
 {id:'circle',name:'The Crimson Seal',group:'Dark works',need:{stone:40,stick:10,rope:12},size:6.4,mesh:()=>circleMesh(1),what:'The great seal of the blood mages: a star cut into the ground, a basin in its heart and five slabs at its points. All who burn on it feed you together.',done:(w,o)=>raiseCircle(w,o.x,o.z,o.yaw)},
 {id:'ring',name:'A further ring',group:'Dark works',need:{stone:24,stick:6,rope:10},size:6.4,ring:1,mesh:()=>circleMesh(2),what:'One more ring round a seal that stands, with more slabs than the last. Four rings hold thirty-two people. Stand near the seal when you lay it out.',done:(w,o)=>addRing(w,o)},
 T('bed','Oak bed','oakbed',{billet:10,rope:2,hide:2},'Posts, boards, and hides to sleep on.'),T('table','Long table','oaktable',{billet:9,rope:1},'Room for eight, or for one with a map.'),
 T('bench','Long bench','oakbench',{billet:4,rope:1},'Goes with the long table.'),T('chair','Oak chair','oakchair',{billet:3,rope:1},'It does not creak. Yet.'),
 T('stool','Oak stool','oakstool',{billet:2},'Three legs would have done.'),T('bookcase','Tall bookcase','bookcase2',{billet:9,rope:1},'For all the books you mean to read.'),
 T('cabinet','Cabinet','cabinet2',{billet:7,rope:1},'Two doors and a secret.'),T('shelf','Arched shelf','archshelf',{billet:5,rope:1},'For jars, for herbs, for a skull.'),
 T('nightstand','Small shelf','nightstand',{billet:3},'Stands beside a bed and holds a light.'),T('chest','Iron-bound chest','oakchest',{billet:7,rope:2},'Heavy even when it is empty.'),
 T('workbench','Workbench','workbench',{billet:9,rope:2},'Thick boards that forgive a slip.'),T('lectern','Lectern','lectern2',{billet:4},'Books are read standing here.'),
 T('keg','Keg on a stand','kegstand',{billet:8,rope:2},'The evening begins here.'),T('weapons','Weapon rack','weaponrack',{billet:5,stick:3,rope:1},'Blades off the floor.'),
 T('stall','Market stall','marketstall',{billet:10,rope:3,fibre:4},'A roof of cloth and a counter.'),T('barrel','Barrel','barrel',{billet:6,rope:1},'Staves and hoops.'),T('crate','Crate','crate:0.7',{billet:4},'It holds what you put in it.'),
 T('armchair','Armchair','armchair',{billet:5,hide:2,rope:1},'For the end of the day.'),T('desk','Writing desk','desk:1.5,0.76,0',{billet:8,rope:1},'With a drawer that sticks.'),T('wardrobe','Wardrobe','wardrobe',{billet:11,rope:2},'Capes to the left.'),T('cradle','Cradle','cradle',{billet:4,fibre:2},'It rocks by itself, almost.')
]
export const planOf=id=>PLANS.find(q=>q.id===id)
const KIND={post:'full',beam:'full',wall:'full',sill:'full',plank:'half',strut:'half',door:'half',rail:'quarter'},NAME={full:'logs',half:'half logs',quarter:'billets'}
const drawn=new Map()
// The parts of a building on level ground, once.
export function partsOf(id){let l=drawn.get(id);if(!l){const f={land:{floor:()=>0},s:{}};shapes[planOf(id).build](f,0,0,0);drawn.set(id,l=f.s.works.list)}return l}
export function needOf(q){if(!q.build)return q.need;const n={};for(const p of partsOf(q.id)){const k=KIND[p.k];n[k]=(n[k]||0)+(p.k==='door'?3:1)}return n}
export const needName=k=>NAME[k]?.replace(/^./,c=>c.toUpperCase())||GOODS[k]?.name||(k==='hide'?'Hide':k)
// ------------------------------------------------------------- the lines on the ground
const line=(m,a,b,c,wide=.013)=>{const l=a.distanceTo(b);if(l<.02)return;const n=max(1,round(l/.24));for(let i=0;i<n;i++)m.rod(mix(a,b,(i+.14)/n),mix(a,b,(i+.86)/n),wide,wide,c,3,M.glow,false)}
function partLines(m,p,c){
 const a=V(p.a),b=V(p.b);if(p.k==='door'){const h=v(0,p.h||1.6,0);line(m,a,b,c);line(m,add(a,h),add(b,h),c);line(m,a,add(a,h),c);line(m,b,add(b,h),c);return}
 const d=sub(b,a).normalize(),n=p.nrm?V(p.nrm):abs(d.y)>.9?v(1,0,0):v().crossVectors(d,v().crossVectors(UP,d)).normalize(),s=v().crossVectors(d,n).normalize();if(p.k==='plank'){const x=s.multiplyScalar(PW/2-.01),P=[add(a,x),add(b,x),sub(b,x),sub(a,x)];for(let i=0;i<4;i++)line(m,P[i],P[(i+1)%4],c,.009);return}
 for(const q of [0,2.09,4.19]){const o=n.clone().multiplyScalar(cos(q)*p.r).addScaledVector(s,sin(q)*p.r);if(p.gap){line(m,add(a,o),add(mix(a,b,p.gap[0]),o),c,.009);line(m,add(mix(a,b,p.gap[1]),o),add(b,o),c,.009)}else line(m,add(a,o),add(b,o),c,.009)}
}
// The edges of any model, where two faces meet at an angle.
function edgesOf(src,most=700){
 const E=new Map(),S=src.v,I=src.i,key=i=>round(S[i*12]*200)+','+round(S[i*12+1]*200)+','+round(S[i*12+2]*200),P=i=>v(S[i*12],S[i*12+1],S[i*12+2])
 for(let t=0;t<I.length;t+=3){const a=P(I[t]),n=v().crossVectors(P(I[t+1]).sub(a),P(I[t+2]).sub(a));if(n.lengthSq()<1e-12)continue;n.normalize();for(let j=0;j<3;j++){const p=I[t+j],q=I[t+(j+1)%3],x=key(p),y=key(q),k=x<y?x+'|'+y:y+'|'+x,e=E.get(k);if(e)e.flat=e.n.dot(n)>.78;else E.set(k,{a:P(p),b:P(q),n,flat:false})}}
 return [...E.values()].filter(e=>!e.flat).map(e=>({...e,l:e.a.distanceTo(e.b)})).sort((x,y)=>y.l-x.l).slice(0,most)
}
const meshes=new Map(),keep=(k,f)=>{let m=meshes.get(k);if(!m){m=new Mesh();f(m);meshes.set(k,m.pack())}return m}
// The finished thing, for the book and for its edges.
export function modelOf(q){return keep('model'+q.id,m=>{
 if(q.build){for(const p of partsOf(q.id)){const a=V(p.a),b=V(p.b);if(p.k==='plank')m.beam(a,b,PW-.02,PT,0xd8b27a,M.wood,V(p.nrm));else if(p.k==='door'){const h=p.h||1.6;m.beam(mix(a,b,.5),mix(a,b,.5).add(v(0,h,0)),a.distanceTo(b),.06,0xc79a62,M.wood,v(-(b.z-a.z),0,b.x-a.x).normalize())}else if(p.gap){m.rod(a,mix(a,b,p.gap[0]),p.r,p.r,0x9a6c44,8,M.wood);m.rod(mix(a,b,p.gap[1]),b,p.r,p.r,0x9a6c44,8,M.wood)}else m.rod(a,b,p.r,p.r,p.k==='wall'?0x9a6c44:0x7d5434,8,M.wood)}return}
 if(q.mesh){m.append(q.mesh());return}
 if(q.thing){specOf(q.thing).draw(m);return}
 if(q.id==='sledge'){for(const s of [-1,1]){m.rod(v(s*.42,.05,-1),v(s*.42,.05,.8),.05,.05,0x7a5434,8,M.wood);m.rod(v(s*.42,.05,.8),v(s*.42,.4,1.1),.05,.04,0x7a5434,8,M.wood);for(const z of [-.75,.5])m.rod(v(s*.46,.1,z),v(s*.5,.9,z),.034,.028,0x8a6440,7,M.wood)}for(const z of [-.8,-.45,-.1,.22,.55])m.rod(v(-.52,.31,z),v(.52,.31,z),.036,.036,0x8a6440,7,M.wood);return}
 for(const s of [-1,1])for(const x of [-.42,.42]){m.rod(v(s*.75,-.05,x),v(s*.75,1.05,x*1.12),.055,.05,0x6b4229,8,M.wood)}for(const s of [-1,1])m.rod(v(s*.75,.08,-.5),v(s*.75,.08,.5),.06,.06,0x7a4d30,8,M.wood)
})}
const ink=[0xeaf6ff,0xff5a3c]
const outline=(q,bad)=>keep('lines'+q.id+(bad?1:0),m=>{const c=ink[bad?1:0];if(q.build)for(const p of partsOf(q.id))partLines(m,p,c);else for(const e of edgesOf(modelOf(q),q.group==='Dark works'?1300:620))line(m,e.a,e.b,c,q.group==='Dark works'?.014:.007)})
// ------------------------------------------------------------- laying it out
export function layOut(w,id){if(w.s.zone)return w.say('Only under the open sky.',1.8);w.layout={id,yaw:round(w.p.yaw/(PI/8))*PI/8};w.p.stroll=false;if(w.timber.held)w.timber.release(false);if(w.p.mount)w.ride();if(w.p.view===2)w.p.view=1;w.say('Walk to the right place. Use lays the blueprint down.',3)}
export function layoutSpot(w){
 const L=w.layout,q=planOf(L.id),p=w.p;if(q.ring){const c=circleNear(w,14);return {x:c?.x??p.x,z:c?.z??p.z,y:c?.y??p.y,yaw:c?.yaw??0,ok:!!c&&c.rings<MOST_RINGS&&!(w.s.sites||[]).some(s=>s.plan==='ring'),why:c?'It is as large as it can be.':'There is no seal near you.'}}
 const d=q.size+(q.build?1.6:q.size>3?.8:.9),x=p.x+sin(p.yaw)*d,z=p.z+cos(p.yaw)*d,f=w.land.floor(x,z),y=max(f,standOn(w,{x,y:p.y+.4,z})??-99),wide=q.size*.82,ys=[f];let ok=true,why='';const bad=t=>{if(ok){ok=false;why=t}}
 for(let i=0;i<8;i++){const a=i*TAU/8,X=x+sin(a)*wide,Z=z+cos(a)*wide;ys.push(w.land.floor(X,Z));if(w.land.wet?.(X,Z,.02))bad('Not in the water.')}
 const free=(X,Z,r)=>!w.space.around(X,Z,r).some(b=>b.id!=='works'&&!b.body&&w.space.contact(X,Z,y+.25,1.5,r,b))
 if(q.thing){if(!free(x,z,min(.5,q.size*.6)))bad('Something is in the way.')}else{if(w.town.rooms.some(o=>abs(x-o.mid.x)<o.hx+q.size*.8&&abs(z-o.mid.z)<o.hz+q.size*.8))bad('Too close to a house.');if(q.size>1.2&&w.town.objects.some(o=>/yard|market|quay|camp|gallows|lane/.test(o.id)&&!w.town.rooms.some(r=>r.id===o.id)&&hypot(o.mid.x-x,o.mid.z-z)<min(o.radius,12)*.8+q.size*.7))bad('This ground belongs to the village.');const n=q.size>2?2:1;for(let i=-n;i<=n&&ok;i++)for(let j=-n;j<=n;j++)if(hypot(i,j)<=n&&!free(x+i/n*q.size*.72,z+j/n*q.size*.72,.3)){bad('Something is in the way. Fell the tree or clear the ground.');break}}
 if(max(...ys)-min(...ys)>(q.build?1.5:q.size>3?1.1:.7)&&y-f<.1)bad('The ground is too steep.')
 return {x,y,z,yaw:L.yaw,ok,why}
}
export function commit(w){
 const L=w.layout;if(!L)return;const q=planOf(L.id),o=layoutSpot(w);if(!o.ok){w.fx('tap',w.p.eye,0);return w.say(o.why,1.8)}
 const l=w.s.sites??=[],s={i:(l.at(-1)?.i??0)+1,plan:q.id,x:+o.x.toFixed(3),y:+o.y.toFixed(3),z:+o.z.toFixed(3),yaw:+o.yaw.toFixed(4),have:{}}
 if(q.build){const f={land:w.land,s:{}};shapes[q.build](f,s.x,s.z,s.yaw);s.parts=f.s.works.list;s.ids={}}
 l.push(s);w.layout=null;w.fx('soft',v(s.x,s.y,s.z),0);w.hook.vibrate?.(20);w.event('laidout',q.id);w.say(q.build?'Bring logs. Each one finds its own place.':'Look at it and press Use to put in what you carry.',3);w.hook.changed?.()
}
export const cancel=w=>{if(w.layout){w.layout=null;w.fx('soft',w.p.eye,0);w.say('The page goes back into the book.',1.4);return true}return false}
export const turnLayout=w=>{w.layout.yaw+=PI/8;w.fx('select',w.p.eye,0)}
export const layoutLabel=w=>{const q=planOf(w.layout.id),o=w.layoutAt;return [q.name+(o&&!o.ok?' · '+o.why:' · Shield turns · Attack cancels'),'Lay down']}
// ------------------------------------------------------------- filling it
const live=(w,s,p)=>{const i=s.ids[p.i],q=i&&w.s.works?.list.find(o=>o.i===i);return q&&(p.k!=='door'||q.n>=3)?q:null}
export const leftOf=(w,s)=>{const q=planOf(s.plan),n={};if(q.build){for(const p of s.parts)if(!live(w,s,p)){const k=KIND[p.k],o=p.k==='door'&&s.ids[p.i]&&w.s.works?.list.find(o=>o.i===s.ids[p.i]);n[k]=(n[k]||0)+(p.k==='door'?3-(o?.n||0):1)}}else for(const k in q.need){const d=q.need[k]-(s.have[k]||0);if(d>0)n[k]=d}return n}
const total=n=>Object.values(n).reduce((a,b)=>a+b,0)
const nearest=(w,far)=>(w.s.sites||[]).filter(s=>hypot(s.x-w.p.x,s.z-w.p.z)<planOf(s.plan).size+far).sort((a,b)=>hypot(a.x-w.p.x,a.z-w.p.z)-planOf(a.plan).size-hypot(b.x-w.p.x,b.z-w.p.z)+planOf(b.plan).size)[0]
// What the log in the hands becomes here. No aiming: the nearest blueprint says it.
export function siteGhost(w,b,air){
 if(w.s.zone||!w.s.sites?.length)return null;const s=nearest(w,air?7:3.4);if(!s)return null;const q=planOf(s.plan),k=kindOfLog(b)
 if(!q.build){const d=(q.need.billet||0)-(s.have.billet||0);return d>0?{site:s,feed:1,part:null,c:v(s.x,s.y+.5,s.z),name:q.name+' · '+d+' billets missing'}:null}
 const list=w.s.works?.list||[],here=new Map();let two=null;for(const p of s.parts){const i=s.ids[p.i],o=i&&list.find(o=>o.i===i);if(o)here.set(p.i,o)}
 for(const p of s.parts){const o=here.get(p.i);if(o&&(p.k!=='door'||o.n>=3))continue;if(!p.on.every(i=>here.has(i)))continue;const want=KIND[p.k],on=p.on.map(i=>here.get(i).i);if(want!==k&&!(want==='half'&&k==='full'))continue
  const a=V(p.a),e=V(p.b),{i:_,...rest}=p,g={site:s,key:p.i,part:o?null:{...rest,on,...(p.k==='door'?{n:1}:{})},c:p.k==='door'?mix(a,e,.5).add(v(0,.9,0)):null,name:q.name+' · '+(s.parts.length-here.size)+' to go',two:want!==k,...(p.k==='door'?{door:o||null}:{})};if(!g.two)return g;two??=g}
 return two
}
export const joined=(w,g,p)=>{if(g.site?.ids&&p?.i)g.site.ids[g.key]=p.i}
// A log given to something that takes billets.
export function feed(w,g,b){const s=g.site,q=planOf(s.plan),n=min((q.need.billet||0)-(s.have.billet||0),WORTH[kindOfLog(b)]||1);s.have.billet=(s.have.billet||0)+n;w.timber.remove(b);w.fx('thump',g.c,3);check(w,s)}
export function addAll(w,s){const q=planOf(s.plan),P=pack(w.s);let n=0;if(q.build)return 0;for(const k in q.need){let d=q.need[k]-(s.have[k]||0);const t=min(d,P[k]||0);if(t>0){P[k]-=t;if(!P[k])delete P[k];s.have[k]=(s.have[k]||0)+t;n+=t;d-=t}if(k==='billet'&&d>0&&w.p.logs>0){const l=min(w.p.logs,Math.ceil(d/4));w.p.logs-=l;s.have.billet=min(q.need.billet,(s.have.billet||0)+l*4);n+=l}}// The sledge beside it gives what is still missing.
 const S=w.s.sledge;if(S&&hypot(S.x-s.x,S.z-s.z)<q.size+6){const d=(q.need.stone||0)-(s.have.stone||0),t=min(d,S.stones||0);if(t>0){S.stones-=t;s.have.stone=(s.have.stone||0)+t;n+=t}while((q.need.billet||0)>(s.have.billet||0)&&S.logs.length){const g=S.logs.pop();s.have.billet=min(q.need.billet,(s.have.billet||0)+max(1,round(4*(g.part||1))));n++}}
 if(n){w.fx('thump',v(s.x,s.y+.2,s.z),4);w.event('fed',s.plan);check(w,s)}return n}
function check(w,s){
 const q=planOf(s.plan);if(total(leftOf(w,s)))return false;w.s.sites=w.s.sites.filter(o=>o!==s)
 if(q.thing){const spec=specOf(q.thing),Q=new Quaternion().setFromAxisAngle(UP,s.yaw),o=spawn(w,q.thing,v(s.x,s.y+spec.mid[1]+.012,s.z),Q);o.moved=true;o.sleep=false;(w.s.own??={})[o.id]=1}else q.done?.(w,s)
 for(let i=0;i<5;i++)w.fx('thump',v(s.x+sin(i*1.3)*q.size*.5,s.y+.15,s.z+cos(i*1.3)*q.size*.5),i?4:9);w.fx('ready',w.p.eye,0);w.hook.vibrate?.(40);w.record?.(q.name+' finished.');w.say(q.name+' finished.',2.4);w.event('finished',q.id);w.hook.changed?.();return true
}
export const siteSpots=w=>w.s.zone||w.timber.held?[]:(w.s.sites||[]).map(s=>{const q=planOf(s.plan);if(q.size<2.2)return [s,v(s.x,s.y+.5,s.z),max(.5,q.size*.8)];const d=hypot(w.p.x-s.x,w.p.z-s.z)||1,k=min(q.size*.9,d-1.2)/d;return [s,v(s.x+(w.p.x-s.x)*k,s.y+.9,s.z+(w.p.z-s.z)*k),1.1]})
const canAdd=(w,s)=>{const q=planOf(s.plan),P=pack(w.s),S=w.s.sledge,l=leftOf(w,s);if(!q.build&&S&&hypot(S.x-s.x,S.z-s.z)<q.size+6&&(l.stone&&S.stones>0||l.billet&&S.logs.length))return true;return !q.build&&Object.keys(leftOf(w,s)).some(k=>P[k]>0||k==='billet'&&w.p.logs>0)}
export const siteLabel=(w,s)=>{const q=planOf(s.plan),l=leftOf(w,s);return [q.name+' · '+Object.entries(l).map(([k,n])=>n+' '+needName(k).toLowerCase()).join(', ')+' missing',canAdd(w,s)?'Put in':'Look']}
export function useSite(w,s){if(canAdd(w,s))return addAll(w,s);w.hook.interact?.({type:'plan',obj:s})}
export function sitePanel(s,{w,g,ui,act}){
 const q=planOf(s.plan),l=leftOf(w,s),P=pack(w.s);ui.header(q.name,'Blueprint');ui.text(q.what)
 ui.small('Still missing: '+Object.entries(l).map(([k,n])=>n+' × '+needName(k)+(P[k]?' (you carry '+P[k]+')':'')).join(', ')+'.')
 ui.small(q.build?'Fell a tree and cut it into short logs. Look along a log and strike with the axe to halve it, strike a half to get billets. With a log on the shoulder press Use anywhere near the blueprint.':Object.keys(l).map(k=>WHERE[k]).filter(Boolean).join(' '))
 if(canAdd(w,s))ui.btn('Put in what you carry',()=>{addAll(w,s);g.close()},'use')
 act('Take the blueprint back',q.build?'What stands already stays.':'You get back what lies in it.',()=>{for(const k in s.have)P[k]=(P[k]||0)+s.have[k];w.s.sites=w.s.sites.filter(o=>o!==s)},'arrow');ui.btn('Leave',()=>g.close(),'arrow')
}
export const WHERE={stick:'Sticks lie under trees, or strip a bough with Use.',billet:'Billets come from splitting logs. Any log you bring counts as billets, too.',rope:'Rope is twisted from three bast at the crafting mat.',fibre:'Bast comes from stripped boughs.',hide:'Hides come from game.',stone:'Break boulders with the pickaxe and pick up the stones, or load them on the sledge. A few come up when you dig.'}
// ------------------------------------------------------------- every step, every picture
export function stepSites(w,dt,input={}){
 if(w.layout){if(w.s.zone||w.p.hp<=0||w.p.broom){w.layout=null;return}if(w.number%4===0||!w.layoutAt)w.layoutAt=layoutSpot(w)}else w.layoutAt=null
 if(w.number%20===0)for(const s of [...(w.s.sites||[])])check(w,s)
}
const rest=new WeakMap()
export function drawSites(w,r){
 if(w.s.zone)return;const e=r.cam.position
 if(w.layout&&w.layoutAt){const q=planOf(w.layout.id),o=w.layoutAt;r.draw(outline(q,!o.ok),at(v(o.x,o.y+.02,o.z),o.yaw),v(o.x,o.y+1,o.z),q.size+2.5,1,false)}
 for(const s of w.s.sites||[]){
  const q=planOf(s.plan),c=v(s.x,s.y+1,s.z);if(!q||hypot(s.x-e.x,s.z-e.z)>70||!r.visible(c,q.size+2.5))continue
  if(!q.build){r.draw(outline(q),at(v(s.x,s.y+.01,s.z),s.yaw),c,q.size+2,1,false);continue}
  // Only what is still missing is drawn as lines.
  const n=(w.s.works?.list||[]).length,k=n+'/'+(w.s.works?.next||0);let m=rest.get(s);if(!m||m.k!==k){const M0=new Mesh(),have=new Set((w.s.works?.list||[]).map(o=>o.i));for(const p of s.parts)if(!have.has(s.ids[p.i]))partLines(M0,p,ink[0]);rest.set(s,m={k,mesh:M0.i.length?M0.pack():null})}
  if(m.mesh)r.draw(m.mesh,undefined,c,q.size+2.5,1,false)
 }
}
export const siteDeeds=[
 ['All blueprints near you are filled',w=>{for(const s of [...(w.s.sites||[])]){const q=planOf(s.plan);if(hypot(s.x-w.p.x,s.z-w.p.z)>30)continue;if(!q.build)s.have={...q.need};else{const W=worksOf(w.s);for(const p of s.parts)if(!live(w,s,p)){const {i:_,...o}=p;const n={...o,i:W.next++,on:p.on.map(i=>s.ids[i]),...(p.k==='door'?{n:3}:{})};W.list=W.list.filter(x=>x.i!==s.ids[p.i]);W.list.push(n);s.ids[p.i]=n.i}W.dirty=true}check(w,s)}}],
 ['Building materials for the pack',w=>{const P=pack(w.s);for(const [k,n] of [['stick',30],['billet',40],['rope',30],['fibre',12],['hide',6],['stone',90]])P[k]=(P[k]||0)+n;w.say('A heavy pack.',1.4)}]
]
void mul
