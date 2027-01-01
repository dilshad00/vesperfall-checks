import {v,at,add,sub,scale,mix,UP,Z,PI,TAU,rng,min,max,sin,cos,tint,lerp,abs,floor,smooth,hypot,xf} from './core'
import {Mesh,MAT as M,chamfer,ring} from './mesh'
import {rooms,bouquet,table,bed,shelf,chest,bottle,cup,candle,jug,openBook,rolled,cask} from './rooms'
import {roof,stack,stones,sprig,flowerBox} from './gables'
import {casement,quarries,courses,thatch,curved} from './houses'
import {half} from './layout'
import {drop} from './sink'
import {seaHome} from './harbor'
import * as G from './goods'
import {chalet} from './highland'
import {newHome} from './newhomes'
// Homes outside Bellwick. rooms holds their measurements and furniture; the
// functions here build what can be seen from outside.
const oak=0x4b2f20,dark=0x34211a,worn=0x6a4730,pale=0x9a7a55,iron=0x37343c,stone=0x77706f,moss=0x5c7038
const box=(m,x0,x1,y0,y1,z,t,c,k=M.wood)=>m.box(v((x0+x1)/2,(y0+y1)/2,z+t/2),x1-x0,y1-y0,t,c,k)
const sides=(f)=>{for(const s of [1,-1])f(s,at(v(),s===1?0:PI),true);for(const s of [1,-1])f(s,at(v(),s*half),false)}
const bowl=(m,p)=>drop(m,'bowl',p),loaf=(m,p,a=0)=>drop(m,'loaf',p,a),stool=(m,x,z)=>drop(m,'stool',v(x,0,z)),barrel=(m,x,z,s=.9)=>drop(m,'barrel',v(x,0,z),0,s),crate=(m,x,z,k=.6,y=0)=>drop(m,'crate:'+k.toFixed(1),v(x,y,z))
const turned=(m,x,z,a,f)=>m.local(at(v(x,0,z),a),f)
export const meal=(m,x,z,w,d,r)=>{table(m,x,z,w,d,.78);for(const s of [-1,1]){bowl(m,v(x+s*w*.28,.785,z+.1));cup(m,v(x+s*w*.3,.785,z-.2),.9)}loaf(m,v(x,.785,z),.4);jug(m,v(x+.05,.785,z+d*.33));candle(m,v(x-.04,.785,z-d*.34),.2)}
Object.assign(rooms,{
 farm:{w:3.2,d:3.7,H:2.95,R:2.5,win:1.75,colour:0xdcc49a,roof:0x8a6832,cloth:0x8a4a2c,hearth:1,floor:'flag',door:0x3f6675,smoke:1,
  solids:[[0,-3.13,2.44,.96,1.88],[0,-3.4,1.7,.5,2.8]],items:[['embers','Hearth',0,.92,-2.78,.74],['cot','Farmer’s bed',-2.2,.74,1.9,.8]],
  fill(m,r,q){
   meal(m,1.75,-.7,1,1.9,r);for(const z of [-1.2,-.2]){turned(m,2.65,z,-half,()=>G.chair(m,v()));turned(m,.95,z,half,()=>G.chair(m,v()))}
   turned(m,-2.25,1.95,0,()=>bed(m,0,0,1.35,0x9a5a34,false));turned(m,-1.05,2.75,.3,()=>G.cradle(m,v()));chest(m,v(-2.45,0,.45),.9)
   turned(m,-2.86,-1.35,half,()=>shelf(m,1.7,2.05,4,true,r));G.churn(m,v(-1.75,0,-2.55));G.bucket(m,v(-1.45,0,-2.0));G.sack(m,v(2.75,0,-2.75),.4);G.sack(m,v(2.35,0,-3.05),2);G.sack(m,v(2.62,.62,-2.95),1,.8)
   G.basket(m,v(2.7,0,1.1));barrel(m,2.72,2.85);G.cheese(m,v(1.5,.785,-1.35));G.pumpkin(m,v(2.1,0,3.05));G.cabbage(m,v(2.45,0,2.3));G.cabbage(m,v(2.2,0,2.52),1);table(m,2.72,1.9,.62,.9,.7);G.basket(m,v(2.7,.71,1.85));turned(m,1.25,2.95,PI,()=>G.loom(m,v()))
   for(let i=0;i<7;i++){const x=-2.1+i*.5;m.rod(v(x,q.H-.34,.6),v(x,q.H-.52,.6),.006,.006,0xb08a55,3,M.wood);m.local(at(v(x,q.H-.52,.6),i,PI),()=>bouquet(m,v(),.8,r,false))}
   G.hide(m,v(-.5,.075,.5),.3,1.35,0xcabfa8,true)}},
 barn:{w:3.7,d:4.4,H:3.7,R:2.7,win:0,colour:0x8a5a38,roof:0x7a6a52,cloth:0x6a4a2c,wall:'board',floor:'earth',door:0x5e3a26,bare:1,solids:[],items:[['rackb','Tool wall',3.3,1.4,-.6,.8]],
  fill(m,r,q){
   for(let i=0;i<13;i++){const j=i<6?0:i<10?1:2,k=i<6?i:i<10?i-6:i-10;G.hay(m,v(-3+.0+(k%2)*.95+j*.1,j*.485,-3.6+floor(k/2)*.62+j*.2),j%2?.08:0)}
   // Two stalls with rails, a manger, tools on the far wall and a loft.
   for(const z of [1.1,2.6]){for(const y of [.45,.95])m.rod(v(-3.6,y,z),v(-1.5,y,z),.05,.05,worn,6,M.wood);m.box(v(-1.5,.6,z),.13,1.2,.13,oak,M.wood)}
   m.box(v(-3.3,.5,1.85),.42,.34,1.2,worn,M.wood);m.box(v(-3.3,.62,1.85),.34,.2,1.12,0xc9a552,M.cloth)
   box(m,-q.w+.1,q.w-.1,2.55,2.68,-q.d+.1,2.2,worn);for(const x of [-2.4,0,2.4])m.box(v(x,1.28,-q.d+2.2),.16,2.56,.16,oak,M.wood);for(let i=0;i<5;i++)G.hay(m,v(-2.6+i*1.2,2.68,-3.5+.3*(i%2)),i)
   m.beam(v(1.5,0,-1.75),v(1.5,2.75,-2.25),.07,.06,oak,M.wood);m.beam(v(2,0,-1.75),v(2,2.75,-2.25),.07,.06,oak,M.wood);for(let i=0;i<9;i++)m.rod(v(1.5,.28+i*.29,-1.8-i*.052),v(2,.28+i*.29,-1.8-i*.052),.024,.024,worn,5,M.wood)
   for(let i=0;i<5;i++){const z=-1.2+i*.42;m.rod(v(q.w-.2,.5,z),v(q.w-.2,2.05,z+.05),.02,.018,pale,5,M.wood);if(i%2)for(const k of [-.09,0,.09])m.rod(v(q.w-.2,2.05,z+.05+k),v(q.w-.24,2.4,z+.05+k*1.2),.009,.004,iron,4,M.metal);else m.box(v(q.w-.2,2.14,z+.05),.03,.26,.2,iron,M.metal)}
   for(let i=0;i<6;i++)G.sack(m,v(3.05-(i%2)*.55,i>3?.5:0,1.2+(i%4>>1)*.55),i);barrel(m,3.1,3.4,1);barrel(m,2.35,3.6,.9);G.bucket(m,v(-1.1,0,1.6));G.bucket(m,v(-1,0,3.2));crate(m,2.2,2.6,.7);G.pumpkin(m,v(2.2,.73,2.6));G.anvil(m,v(.6,0,-2.7))}},
 mill:{w:2.25,d:2.25,H:3.2,R:0,win:1.3,colour:0xcfc4b0,roof:0x5d5148,cloth:0x6a5a3c,wall:'stone',floor:'plank',door:0x7c3a2c,bare:1,solids:[],items:[['stones','Millstones',0,.8,-.95,.9]],
  fill(m,r,q){
   m.rod(v(0,.02,-.95),v(0,.4,-.95),.85,.85,0x6a4a30,16,M.wood);m.rod(v(0,.4,-.95),v(0,.58,-.95),.72,.72,0x8f8a86,18,M.rock);m.rod(v(0,.6,-.95),v(0,.78,-.95),.72,.72,0xa29c96,18,M.rock);m.rod(v(0,.78,-.95),v(0,q.H-.2,-.95),.09,.09,oak,8,M.wood);m.loft([[.95,.12],[1.45,.4]].map(([y,k])=>[y,k,k,0,-.95]),0x9a7044,4,M.wood,false,PI/4)
   m.rod(v(0,2.62,-.95),v(0,2.76,-.95),.62,.62,worn,18,M.wood);for(let i=0;i<16;i++){const a=TAU*i/16;m.box(v(sin(a)*.66,2.69,-.95+cos(a)*.66),.07,.12,.07,pale,M.wood)}
   for(let i=0;i<8;i++)G.sack(m,v(1.75-(i%2)*.5,floor(i/4)*.52,.35+(i%4>>1)*.55+.0),i*1.3);G.sack(m,v(-1.7,0,1.6),1);G.sack(m,v(-1.75,0,1.0),2);table(m,-1.75,-.35,.6,1.1,.75);G.basket(m,v(-1.75,.755,-.55));loaf(m,v(-1.75,.755,-.1));bowl(m,v(-1.7,.755,.05));stool(m,-1.05,.2);G.bucket(m,v(1.1,0,1.75))}},
 hut:{w:2.75,d:2.6,H:2.65,R:1.95,win:1.62,colour:0x8a5f3a,roof:0x5f6a3a,cloth:0x5b4a34,hearth:1,small:1,wall:'log',floor:'plank',door:0x5b3a24,smoke:1,
  solids:[[0,-2.03,1.88,.96,1.72],[0,-2.3,1.3,.5,2.6]],items:[['embers','Hearth',0,.82,-1.72,.7],['cot','Fur bed',-1.9,.74,-.2,.8]],
  fill(m,r,q){
   turned(m,-1.95,-.35,0,()=>bed(m,0,0,1.15,0x6a4e36,false));G.hide(m,v(-1.95,.66,.1),.2,1.15,0x7a5230,true);G.hide(m,v(.1,.075,.35),0,1.9,0x5d4630,true)
   table(m,1.95,-.3,.95,1.5,.8);bowl(m,v(1.8,.805,0));cup(m,v(2.1,.805,.15));candle(m,v(1.9,.805,-.75),.2);loaf(m,v(2,.805,-.35),1);stool(m,1.15,-.1);stool(m,1.9,.85)
   turned(m,1.95,1.95,PI,()=>G.rack(m,v()));G.sword(m,v(1.7,.12,1.8),.2);G.shield(m,v(2.25,0,1.6),PI);for(const x of [1.62,1.95]){m.line([v(x,.35,1.86),v(x+.16,.8,1.82),v(x+.16,1.1,1.82),v(x,1.5,1.86)],[.014,.02,.02,.012],0x7a5030,M.wood,5);m.rod(v(x,.35,1.86),v(x,1.5,1.86),.004,.004,0xe6dcc0,3,M.cloth)}
   chest(m,v(-2.05,0,1.7),.9);G.sack(m,v(-1.25,0,2.15),1);barrel(m,2.3,-1.95,.9);for(let i=0;i<9;i++)G.firewood(m,v(-1.62-(i%3)*.0,.0+floor(i/3)*.115,-1.85+(i%3)*.13),0)
   G.antlers(m,v(-q.w+.14,2,.8),half,1);G.antlers(m,v(q.w-.14,2.02,-.4),-half,.86);G.hide(m,v(-q.w+.13,1.65,-1.35),half,1,0x9a6a3c);G.hide(m,v(q.w-.13,1.55,.75),-half,.95,0x6d6258)
   for(let i=0;i<4;i++){m.rod(v(-.7+i*.4,q.H-.3,1.2),v(-.7+i*.4,q.H-.55,1.2),.006,.006,0xb08a55,3,M.wood);m.local(at(v(-.7+i*.4,q.H-.75,1.2),i),()=>i%2?G.models.fish(m):m.loft([[-.14,.03],[-.05,.07],[.1,.06],[.2,.02]],0x8c4636,7,M.cloth))}}},
 mere:{w:2.7,d:2.65,H:2.8,R:2.15,win:1.6,colour:0x8fa3a0,roof:0x5b5247,cloth:0x3f6a72,hearth:1,small:1,wall:'board',floor:'plank',door:0x2f5a62,smoke:1,
  solids:[[0,-2.08,1.88,.96,1.72],[0,-2.35,1.3,.5,2.7]],items:[['embers','Hearth',0,.82,-1.77,.7],['cot','Box bed',1.9,.74,-.3,.8]],
  fill(m,r,q){
   turned(m,1.92,-.4,0,()=>bed(m,0,0,1.2,q.cloth,true));meal(m,-1.7,.1,.95,1.5,r);for(const z of [-.35,.55])turned(m,-.95,z,-half,()=>G.chair(m,v()))
   G.wallNet(m,v(-q.w+.12,2.25,.4),half,2.4,1.1);G.net(m,v(2.1,0,1.95),1);G.fish(m,v(-1.55,.83,-.42),.4);G.fish(m,v(-1.5,.83,.55),1.2);G.anchor(m,v(1.35,.02,2.35),PI);G.basket(m,v(-2.2,0,1.95));G.bucket(m,v(-1.55,0,2.15));barrel(m,-2.25,-1.95,.85);chest(m,v(1.95,0,1.15),.8)
   turned(m,-1.55,-2.2,0,()=>{});for(let i=0;i<5;i++){m.rod(v(-.8+i*.4,q.H-.3,1.35),v(-.8+i*.4,q.H-.5,1.35),.006,.006,0xb8a273,3,M.wood);m.local(at(v(-.8+i*.4,q.H-.7,1.35),i*.6),()=>G.models.fish(m))}}},
 keep:{w:2.7,d:2.7,H:3.4,R:0,win:1.6,colour:0x8d8792,roof:0x4a4650,cloth:0x7a2a2c,hearth:1,small:1,wall:'stone',floor:'flag',door:0x4a3226,smoke:1,tall:12.4,
  solids:[[0,-2.13,1.88,.96,1.72],[0,-2.4,1.3,.5,3.3]],items:[['embers','Hearth',0,.82,-1.82,.7],['cot','Watchman’s bunk',-1.95,.74,.4,.8]],
  fill(m,r,q){
   turned(m,-2,.3,0,()=>bed(m,0,0,1,0x5a5f6a,false));turned(m,2.25,.9,-half,()=>G.rack(m,v()));for(let i=0;i<3;i++)G.sword(m,v(2.05,.1,.5+i*.35),half);G.shield(m,v(2.3,0,-.35),-half);G.shield(m,v(2.3,0,-.95),-half);G.dummy(m,v(1.95,0,2.05),-.8)
   table(m,.95,.3,.9,1.3,.8);openBook(m,v(.95,.803,.35),.3);candle(m,v(.75,.803,-.1),.3);cup(m,v(1.2,.803,.75));G.helm(m,v(1.2,.803,-.1),.5);turned(m,.35,.95,2.6,()=>G.chair(m,v()));G.wallMap(m,v(-q.w+.12,1.9,.6),half,1.5,.95)
   chest(m,v(-1.9,0,1.95),.9);barrel(m,2.2,-2,.9);G.sack(m,v(-2.1,0,-1.5),1);crate(m,-1.45,-2.15,.6);
   m.beam(v(-1.05,0,2.3),v(-1.05,q.H,1.5),.08,.07,oak,M.wood);m.beam(v(-.5,0,2.3),v(-.5,q.H,1.5),.08,.07,oak,M.wood);for(let i=0;i<10;i++)m.rod(v(-1.05,.3+i*.31,2.23-i*.073),v(-.5,.3+i*.31,2.23-i*.073),.026,.026,worn,5,M.wood)}}
})
const sea=(extra)=>({w:2.55,d:2.2,H:2.95,R:2.05,win:1.55,wall:'board',floor:'plank',hearth:1,small:1,smoke:1,solids:[[0,-1.63,1.88,.96,1.72],[0,-1.9,1.3,.5,2.8]],...extra})
Object.assign(rooms,{
 sea0:sea({colour:0x9fb7bd,roof:0x3f5261,cloth:0x2f5a72,door:0x7c3a2c,items:[['embers','Stove',0,.82,-1.3,.7],['cot','Net-mender’s bed',-1.8,.74,.1,.8]],fill(m,r,q){
  turned(m,-1.85,.05,0,()=>bed(m,0,0,1.05,q.cloth,false));turned(m,1.9,-.55,-half,()=>G.loom(m,v()));G.net(m,v(1.65,0,.75),.4);G.net(m,v(1.95,0,1.45),2,.8);table(m,1.05,1.65,1,.55,.72);bottle(m,v(.8,.725,1.65),2);G.basket(m,v(1.2,.725,1.65));stool(m,.75,.95);G.wallNet(m,v(q.w-.12,2.4,.6),-half,2,1);chest(m,v(-1.95,0,1.55),.75);candle(m,v(1.4,.725,1.55),.2);barrel(m,2.05,-1.65,.8)}}),
 sea1:sea({colour:0xd6c49c,roof:0x4d5a63,cloth:0x8a4a34,door:0x2f5a62,items:[['embers','Stove',0,.82,-1.3,.7],['cot','Fisher’s bed',1.8,.74,.1,.8]],fill(m,r,q){
  turned(m,1.88,.05,0,()=>bed(m,0,0,1.05,q.cloth,false));meal(m,-1.55,-.2,.9,1.25,r);turned(m,-.85,-.2,-half,()=>G.chair(m,v()));for(let i=0;i<7;i++){m.rod(v(-1.4+i*.45,q.H-.3,.95),v(-1.4+i*.45,q.H-.48,.95),.006,.006,0xb8a273,3,M.wood);m.local(at(v(-1.4+i*.45,q.H-.7,.95),i*.6),()=>G.models.fish(m))}
  barrel(m,-2,1.6,.95);barrel(m,-1.3,1.72,.85);G.fish(m,v(-1.35,.9,1.7),1);G.anchor(m,v(1.4,.02,1.9),PI);G.bucket(m,v(1.95,0,1.6));G.wallNet(m,v(-q.w+.12,2.4,.3),half,2.2,.9)}}),
 sea2:sea({colour:0xb8685a,roof:0x46525c,cloth:0x38506a,door:0x2f5a62,items:[['embers','Stove',0,.82,-1.3,.7],['cot','Narrow bed',1.85,.74,.1,.8]],fill(m,r,q){
  turned(m,1.92,.05,0,()=>bed(m,0,0,.95,q.cloth,false));table(m,-1.55,-.1,.95,1.5,.8);openBook(m,v(-1.5,.803,.05),1.5);candle(m,v(-1.7,.803,-.6),.3);rolled(m,v(-1.45,.86,.48),.45,.05,0xeadfb8);rolled(m,v(-1.75,.86,.52),.45,.05,0xe0d0a4);bottle(m,v(-1.3,.803,-.55),3);turned(m,-.8,0,-half,()=>G.chair(m,v()))
  turned(m,-2.2,1.35,half,()=>shelf(m,1.3,2.1,4,false,r));G.wallMap(m,v(-q.w+.12,2.05,-.2),half,1.4,.9);chest(m,v(1.75,0,1.6),.9);crate(m,.95,1.8,.5)}})
})
// ------------------------------------------------------------- outsides
export function footing(m,q,detail,r,h=.42){
 sides((s,mat,front)=>m.local(mat,()=>{const l=front?q.w:q.d,z=front?q.d:q.w;box(m,-l-.12,front&&s===1?-.74:l+.12,-.55,h,z+.02,.13,stone,M.rock);if(front&&s===1)box(m,.74,l+.12,-.55,h,z+.02,.13,stone,M.rock)
  if(detail)for(const [a,b] of front&&s===1?[[-l,-.8],[.8,l]]:[[-l,l]])stones(m,(a+b)/2,-.06,z+.12,b-a+.1,r,2,h/2.1)}))
 chamfer(m,v(0,-.03,q.d+.5),1.8,.16,.85,.05,0x6b6468,M.rock)
}
export function doorframe(m,d,c,h=2.34){for(const s of [-1,1])box(m,s*.77-.09,s*.77+.09,0,h,d+.03,.2,c);box(m,-.98,.98,h-.06,h+.2,d+.03,.26,c)}
export const lampAt=(m,x,y,z)=>{m.rod(v(x,y+.5,z-.68),v(x,y+.5,z+.04),.02,.02,iron,5,M.metal);m.rod(v(x,y+.38,z),v(x,y+.5,z),.01,.01,iron,4,M.metal);m.loft([[y+.02,.08,.08,x,z],[y+.27,.11,.11,x,z]],0xffb54b,6,M.glow);m.loft([[y+.27,.145,.145,x,z],[y+.4,.03,.03,x,z]],iron,6,M.metal);m.loft([[y-.02,.07,.07,x,z],[y+.03,.11,.11,x,z]],iron,6,M.metal)}
function farmhouse(m,q,detail){
 const {w,d,H,R}=q,r=rng(311);footing(m,q,detail,r)
 sides((s,mat,front)=>m.local(mat,()=>{
  const l=front?w:d,z=front?d:w,door=front&&s===1
  if(front)m.tri(v(-w,H,d),v(w,H,d),v(0,H+R,d),tint(q.colour,1.05),M.rock)
  for(const x of front?[-1,1]:[-1,0,1])casement(m,x*(front?1.95:2.15),1.5,z+.07,.86,.88,r,detail,{lights:2,shutters:detail&&(front?door:1)?0x3f6675:0})
  if(front)casement(m,0,H+R*.26,d+.06,.62,.56,r,detail,{lights:2})
  // Weather boarding in the gable, limewash below.
  if(front&&detail)for(let j=0;j<8;j++){const y=H+.02+j*R/8.4,k=w*(1-(y-H)/R)-.1;for(const e of [-1,1]){const a=j<4?.42:.02;if(k>a)box(m,min(e*a,e*k),max(e*a,e*k),y,y+R/8.8,d+.02+.012*(j%2),.04,tint(0x7d5e42,.85+.25*r()))}}
  box(m,-l-.05,l+.05,H-.12,H+.06,z+.01,.14,oak)
  if(door){doorframe(m,d,oak);if(detail){lampAt(m,-1.1,1.55,d+.55);for(const e of [-1,1]){flowerBox(m,e*1.95,.76,d+.32,1,r);for(let i=0;i<4;i++)sprig(m,e*(w-.05-.08*i),H-.1,d+.25,H*(.35+.5*r()),e,r);for(let i=0;i<5;i++)bouquet(m,v(e*(1.3+i*.42),.0,d+.62+.2*r()),.75+.5*r(),r,i%3!==1)}}
   // A small porch on turned posts.
   for(const e of [-1,1]){m.rod(v(e*1.0,0,d+1.15),v(e*1.0,2.5,d+1.15),.07,.06,worn,7,M.wood);m.beam(v(e*1,2.45,d+.1),v(e*1,2.45,d+1.35),.1,.12,oak,M.wood)}m.box(v(0,2.5,d+1.15),2.2,.12,.12,oak,M.wood)
   const n=detail?6:2;for(let j=0;j<n;j++){const P=(t,x)=>v(x,3.05-.62*t,d+.05+1.4*t);m.face(P(j/n,-1.3),P(j/n,1.3),P((j+1.15)/n,1.32),P((j+1.15)/n,-1.32),tint(0xa58a4e,.8+.3*r()),M.wood,v(0,1,.4))}m.face(v(-1.32,2.42,d+1.5),v(1.32,2.42,d+1.5),v(1.3,2.28,d+1.44),v(-1.3,2.28,d+1.44),0x7d6c46,M.wood,Z)}
 }))
 thatch(m,w+.5,d+.55,H,R,detail,31);stack(m,d,H,R+.15,detail)
}
function barnhouse(m,q,detail){
 const {w,d,H,R}=q,r=rng(77);footing(m,q,detail,r,.34)
 sides((s,mat,front)=>m.local(mat,()=>{
  const l=front?w:d,z=front?d:w,door=front&&s===1,n=detail?Math.round(l*2/.27):6
  for(let i=0;i<n;i++){const x=-l+(i+.5)*l*2/n,k=l*2/n,top=front?H+R*(1-abs(x)/w)-.08:H,low=door&&abs(x)<.86?2.32:.3;box(m,x-k/2,x+k/2-.01,low,top,z+.08+.015*r(),.05+.02*r(),tint(0x7a4a30,.72+.5*r()))}
  if(detail){for(const e of [-1,1]){m.beam(v(e*l*.98,.4,z+.17),v(e*l*.42,H-.2,z+.17),.13,.06,worn,M.wood);if(front){box(m,e*l-.12,e*l+.12,.3,H,z+.08,.14,oak);m.beam(v(e*w,H,z+.17),v(0,H+R,z+.17),.15,.1,oak,M.wood)}}box(m,-l,l,H-.1,H+.08,z+.1,.12,oak)}
  if(door){doorframe(m,d+.07,oak,2.36);box(m,-.55,.55,H+.35,H+1.45,d+.14,.05,0x2a1a14);for(const e of [-1,1])box(m,e*.6-.06,e*.6+.06,H+.3,H+1.5,d+.13,.1,oak);box(m,-.66,.66,H+1.42,H+1.54,d+.13,.1,oak);m.beam(v(0,H+R-.45,d-.1),v(0,H+R-.45,d+1.35),.16,.16,oak,M.wood);m.rod(v(0,H+R-.5,d+1.2),v(0,H+.9,d+1.2),.016,.016,0xb99a63,5,M.wood);m.oval(v(0,H+.85,d+1.2),.06,.08,.05,iron,6,4,M.metal);if(detail)lampAt(m,1.2,1.8,d+.5)}
 }))
 roof(m,w+.42,d+.5,H,R,q.roof,detail,57)
}
export const SAIL=v(0,8.15,2.35)
function windmill(m,q,detail){
 const {w,d}=q,r=rng(19),n=detail?12:8,tone=[0xb9ae9e,0xa89d90,0xc8bdab]
 // Stone drum: straight inside, tapering outside.
 for(let i=0;i<n;i++){const a=(i+.5)*TAU/n,R0=3.42,skip=cos(a)>.92;m.local(at(v(),a),()=>{const f=(y)=>R0-.13*y,k=y=>f(y)*Math.tan(PI/n);if(!skip){m.face(v(-k(-.5),-.5,f(-.5)),v(k(-.5),-.5,f(-.5)),v(k(5.2),5.2,f(5.2)),v(-k(5.2),5.2,f(5.2)),0x8f857a,M.rock,Z);if(detail)for(let j=0;j<11;j++){const y=.0+j*.47;for(let e=0;e<3;e++){const h=k(y),x0=-h+(e+(j%2)*.0)*h*2/3,x1=x0+h*2/3-.02;m.face(v(x0,y+.012,f(y)+.02),v(x1,y+.012,f(y)+.02),v(x1,y+.45,f(y+.45)+.02),v(x0,y+.45,f(y+.45)+.02),tint(tone[floor(r()*3)],.8+.35*r()),M.rock,v(0,.1,1))}}}
  else{m.face(v(-k(2.5),2.5,f(2.5)),v(k(2.5),2.5,f(2.5)),v(k(5.2),5.2,f(5.2)),v(-k(5.2),5.2,f(5.2)),0x9f9588,M.rock,Z)}})}
 // Doorway passage through the thick wall.
 for(const s of [-1,1]){m.box(v(s*.9,1.2,2.85),.3,2.5,1.3,0xa1978a,M.rock)}m.box(v(0,2.45,2.85),2.1,.34,1.3,0x8d8378,M.rock);doorframe(m,3.42,oak,2.3);chamfer(m,v(0,-.03,3.95),1.9,.16,.8,.05,0x6b6468,M.rock)
 // Boarded upper works, gallery and cap.
 m.loft([[5.15,2.95],[5.3,2.95]],worn,n,M.wood);for(let i=0;i<n;i++){const a=i*TAU/n,p=v(sin(a)*2.88,5.3,cos(a)*2.88),q2=v(sin(a+TAU/n)*2.88,5.3,cos(a+TAU/n)*2.88);m.rod(p,add(p,v(0,.8,0)),.035,.03,oak,5,M.wood);for(const y of [.4,.78])m.rod(add(p,v(0,y,0)),add(q2,v(0,y,0)),.025,.025,worn,4,M.wood);m.beam(v(sin(a)*2.6,4.3,cos(a)*2.6),v(sin(a)*2.85,5.15,cos(a)*2.85),.09,.09,oak,M.wood)}
 for(let i=0;i<n;i++){const a=(i+.5)*TAU/n;m.local(at(v(),a),()=>{const f=y=>2.5-.19*(y-5.2),k=y=>f(y)*Math.tan(PI/n),e=detail?6:1;for(let j=0;j<e;j++){const y=5.2+j*2.9/e,Y=y+2.9/e;m.face(v(-k(y),y,f(y)+.04),v(k(y),y,f(y)+.04),v(k(Y),Y,f(Y)),v(-k(Y),Y,f(Y)),tint(0x8a6a4a,.75+.4*r()),M.wood,Z)}if(i%3===1)casement(m,0,6.3,f(6.3)+.02,.4,.5,r,detail,{lights:1,sill:false})})}
 m.loft([[8.05,2.15],[8.2,2.2],[8.9,1.75],[9.5,.95],[9.85,.08]],0x5d5148,n,M.wood);m.rod(v(0,9.8,0),v(0,10.5,0),.05,.02,0xb97936,5,M.metal)
 m.rod(v(0,SAIL.y,1.3),v(0,SAIL.y,SAIL.z+.1),.17,.15,oak,9,M.wood);if(detail){lampAt(m,.98,1.75,3.95);for(const s of [-1,1])for(let i=0;i<4;i++)bouquet(m,v(s*(1.7+.4*i),0,3.4-.34*i),.8+.4*r(),r,i%2===0)}
}
let sails
export function drawSails(w,r){
 for(const o of w.town.rooms)if(o.type==='mill'){
  if(!sails){const m=new Mesh();for(let i=0;i<4;i++)m.local(at(v(),0,0,i*half),()=>{m.beam(v(0,0,0),v(0,4.5,0),.13,.1,oak,M.wood);for(let j=0;j<9;j++)m.box(v(.42,.9+j*.43,.03),.92,.04,.04,worn,M.wood);for(const x of [.42,.86])m.box(v(x,2.62,.03),.04,3.5,.04,worn,M.wood);for(let j=0;j<8;j++)m.face(v(.06,.92+j*.43,.06),v(.85,.92+j*.43,.1),v(.85,1.33+j*.43,.1),v(.06,1.33+j*.43,.06),tint(0xe3d6b8,.86+.12*(j%2)),M.clothWind,Z)});m.rod(v(0,0,-.1),v(0,0,.16),.26,.2,iron,10,M.metal);sails=m.pack()}
  const spin=w.s.time*(.32+.5*(w.air?.storm||0)),c=xf(o.mat,SAIL);r.draw(sails,o.mat.clone().multiply(at(SAIL,0,-.06,spin)),c,5,.8,true)
 }
}
function loghouse(m,q,detail){
 const {w,d,H,R}=q,r=rng(43),n=9,k=(H-.3)/n,bark=[0x7a5536,0x6b492e,0x86603c];footing(m,q,detail,r,.32)
 for(let j=0;j<n;j++){
  const y=.4+j*k,c=()=>tint(bark[floor(r()*3)],.85+.3*r()),L=.34,sidesN=detail?7:4
  for(const s of [-1,1]){m.rod(v(s*(w+.05),y+k*.5,-d-L),v(s*(w+.05),y+k*.5,d+L),k*.56,k*.53,c(),sidesN,M.wood)
   if(s===-1||y>2.2)m.rod(v(-w-L,y,s*(d+.05)),v(w+L,y,s*(d+.05)),k*.55,k*.52,c(),sidesN,M.wood);else for(const e of [-1,1])m.rod(v(e*.84,y,d+.05),v(e*(w+L),y,d+.05),k*.55,k*.52,c(),sidesN,M.wood)}
  if(detail)for(const s of [-1,1])for(const e of [-1,1])m.rod(v(s*(w+.05),y+k*.5,e*(d+L)),v(s*(w+.05),y+k*.5,e*(d+L+.012)),k*.5,k*.48,0xc49a62,7,M.wood)
 }
 for(let j=0;j<6;j++){const y=H+.05+j*k*.98,x=w*(1-(y-H)/R);if(x>.2)for(const s of [-1,1])m.rod(v(-x-.1,y,s*(d+.03)),v(x+.1,y,s*(d+.03)),k*.54,k*.52,tint(bark[j%3],.9),detail?7:4,M.wood)}
 for(const s of [-1,1]){m.box(v(0,H/2,s*(d-.02)),w*2,s===1?.01:H,.05,dark,M.wood);m.tri(v(-w,H,s*(d-.04)),v(w,H,s*(d-.04)),v(0,H+R,s*(d-.04)),dark,M.wood)}
 for(const s of [-1,1]){casement(m,s*1.8,1.45,d+.2,.72,.72,r,detail,{lights:2});m.local(at(v(),s*half),()=>casement(m,0,1.45,w+.22,.9,.72,r,detail,{lights:2}))}
 doorframe(m,d+.08,oak,2.3)
 // Plank roof under living turf.
 const rows=detail?7:2,cols=detail?14:3,W=w+.62,D=d+.75,P=(s,t,z)=>v(s*W*t,H+R+.26-t*(R+.42)-.06*sin(PI*t),z);
 for(const s of [-1,1])for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const z0=-D+2*D*i/cols,z1=z0+2*D/cols,b=()=>.05*r();m.face(add(P(s,j/rows,z0),v(0,b(),0)),add(P(s,j/rows,z1),v(0,b(),0)),add(P(s,(j+1)/rows,z1),v(0,b(),0)),add(P(s,(j+1)/rows,z0),v(0,b(),0)),tint([0x5c7038,0x6d7d3c,0x4f6334][floor(r()*3)],.8+.4*r()),M.ground,v(s*.6,1,0))
  if(detail&&r()<.8)for(let g=0;g<5;g++){const p=mix(P(s,(j+r())/rows,z0),P(s,(j+r())/rows,z1),r()),h=.1+.16*r(),a=r()*TAU;m.tri(add(p,v(-.02,0,0)),add(p,v(.02,0,.01)),add(p,v(.08*sin(a),h,.08*cos(a))),tint(r()<.12?0xe8e0a0:0x7f9444,.8+.5*r()),M.blade,UP)}}
 for(const s of [-1,1]){m.face(P(s,1,-D),P(s,1,D),add(P(s,1,D),v(0,-.2,0)),add(P(s,1,-D),v(0,-.2,0)),0x4a3626,M.wood,v(s,0,0));for(const f of [-1,1])for(let j=0;j<4;j++)m.beam(P(s,j/4,f*D),P(s,(j+1.05)/4,f*D),.09,.24,worn,M.wood)}
 stack(m,d,H,R,detail)
 for(const s of [-1,1]){m.rod(v(s*1.35,0,d+1.25),v(s*1.35,2.42,d+1.25),.09,.08,bark[0],7,M.wood);m.rod(v(s*1.35,2.36,d),v(s*1.35,2.36,d+1.45),.08,.08,bark[1],6,M.wood)}m.rod(v(-1.7,2.46,d+1.25),v(1.7,2.46,d+1.25),.08,.08,bark[2],6,M.wood);for(let i=0;i<(detail?11:3);i++){const n2=detail?11:3,x=-1.7+3.4*(i+.5)/n2;m.beam(v(x,2.86,d+.1),v(x,2.5,d+1.7),3.4/n2-.02,.05,tint(worn,.8+.4*r()),M.wood,UP)}
 if(!detail)return
 G.antlers(m,v(0,2.9,d+.32),0,1.25);lampAt(m,-1.08,1.55,d+.7);for(let j=0;j<5;j++)for(let i=0;i<9-j%2;i++)m.rod(v(w+.42,.09+j*.15,-1.4+i*.17+(j%2)*.08),v(w+.95,.09+j*.15,-1.4+i*.17+(j%2)*.08),.078,.074,tint(0x8a6440,.8+.4*r()),6,M.wood)
 // Hides drying on a frame, beside the chopping block.
 for(const x of [-2.5,-1.35])m.rod(v(x,0,d+2),v(x,1.75,d+2),.045,.04,worn,6,M.wood);for(const y of [.25,1.65])m.rod(v(-2.6,y,d+2),v(-1.25,y,d+2),.035,.035,worn,6,M.wood);G.hide(m,v(-1.92,.98,d+1.98),0,1.12,0x9a6a3c)
}
function merehouse(m,q,detail){
 const {w,d,H,R}=q,r=rng(88);m.box(v(0,-.29,0),2*w+.3,.6,2*d+.3,stone,M.rock)
 sides((s,mat,front)=>m.local(mat,()=>{
  const l=front?w:d,z=front?d:w,door=front&&s===1,n=detail?Math.round(l*2/.3):5
  for(let j=0;j<(detail?12:5);j++){const e=detail?12:5,y=.1+j*(H-.1)/e,Y=y+(H-.1)/e;for(const [a,b] of door&&y<2.2?[[-l,-.8],[.8,l]]:[[-l,l]])box(m,a,b,y,Y-.012,z+.075+.02*(j%2),.05,tint(q.colour,.76+.36*r()))}
  if(front)for(let i=0;i<n;i++){const x=-l+(i+.5)*l*2/n,k=l*2/n,top=H+R*(1-abs(x)/w)-.06;if(top>H+.05)box(m,x-k/2,x+k/2-.01,H,top,z+.08,.05,tint(0xb9c4bb,.8+.3*r()))}
  for(const x of [-1,1]){box(m,x*l-.1,x*l+.1,.05,H,z+.08,.12,0xe5ddca);casement(m,x*(front?1.75:1.25),1.5,z+.12,.72,.86,r,detail,{lights:2,frame:0xd9d0bc,shutters:detail&&front?0x2f5a62:0})}
  if(front)casement(m,0,H+R*.3,d+.12,.5,.5,r,detail,{lights:2,frame:0xd9d0bc});if(door)doorframe(m,d+.06,0xd9d0bc,2.28)
 }))
 roof(m,w+.42,d+.5,H,R,q.roof,detail,93);stack(m,d,H,R,detail)
 // A deck towards the water, with steps, posts and drying nets.
 for(let i=0;i<(detail?12:3);i++){const n=detail?12:3;m.box(v(-2.7+5.4*(i+.5)/n,.0,d+1.0),5.4/n-.02,.09,1.9,tint(0x9a8466,.8+.35*r()),M.wood)}for(const x of [-2.6,-1.1,1.1,2.6]){m.rod(v(x,-1.4,d+1.85),v(x,abs(x)>2?2.4:.95,d+1.85),.075,.065,worn,7,M.wood)}for(const s of [-1,1])m.rod(v(s*2.6,.9,d+1.85),v(s*1.1,.9,d+1.85),.045,.045,worn,6,M.wood)
 if(!detail)return
 lampAt(m,1.12,1.5,d+.55);m.rod(v(-2.6,2.35,d+1.85),v(-2.6,2.35,d+.1),.035,.035,worn,5,M.wood);for(let i=0;i<6;i++){m.rod(v(-2.6,2.33,d+.35+i*.25),v(-2.6,2.2,d+.35+i*.25),.005,.005,0xb8a273,3,M.wood);m.local(at(v(-2.6,1.98,d+.35+i*.25),half),()=>G.models.fish(m))}for(const x of [2.1,2.3])m.rod(v(x,.05,d+.35),v(x+.12,2.3,d+.12),.025,.02,pale,5,M.wood)
 for(const s of [-1,1])for(let i=0;i<4;i++)sprig(m,s*(w-.08*i),H-.1,d+.2,H*(.3+.45*r()),s,r)
}
function watchtower(m,q,detail){
 const {w,d,tall:T}=q,r=rng(65),ash=[0x8f8894,0x7e7887,0x9d949c,0x86808f,0xa79c9c]
 sides((s,mat,front)=>m.local(mat,()=>{
  const door=front&&s===1,z=w;box(m,-w,w,q.H,T,z-.2,.2,ash[1],M.rock);box(m,-w-.28,w+.28,-.6,.5,z,door?.02:.28,ash[0],M.rock)
  if(detail)courses(m,-w,w,.3,T,z+.1,r,.62,.36,ash,(x,y)=>door&&abs(x)<.9&&y<2.45)
  for(const e of [-1,1]){for(let j=0;j<(detail?17:4);j++){const h=T/(detail?17:4),k=j%2?.34:.22;box(m,e*w-(e>0?k:.1),e*w+(e>0?.1:k),j*h,(j+1)*h-.02,z+.1,.07,tint(0xb0a7a6,.85+.25*r()),M.rock)}}
  for(const y of [5,8.4]){box(m,-w-.08,w+.08,y,y+.16,z+.08,.12,0xb0a7a6,M.rock);quarries(m,0,y+1.55,z+.14,.3,1,r,detail,.2);for(const e of [-1,1])box(m,e*.24-.07,e*.24+.07,y+.98,y+2.15,z+.1,.09,0xb8afac,M.rock)}
  if(!door)casement(m,0,1.75,z+.12,.55,.9,r,detail,{lights:2,frame:0xb8afac})
  // Corbels and battlements.
  for(let i=0;i<7;i++){const x=-w+.05+i*(w*2-.1)/6;box(m,x-.12,x+.12,T-.7,T-.3,z+.1,.22,0xa79c9c,M.rock);box(m,x-.12,x+.12,T-.35,T,z+.1,.42,0x9d949c,M.rock)}
  box(m,-w-.5,w+.5,T-.02,T+.5,z+.12,.4,ash[2],M.rock);for(let i=0;i<5;i++){const x=-w-.12+i*(w*2+.24)/4;box(m,x-.34,x+.34,T+.5,T+1.25,z+.12,.4,tint(ash[i%5],.95),M.rock)}
  if(door){doorframe(m,d+.08,oak,2.34);for(const e of [-1,1])for(let i=0;i<5;i++){const a=PI*(i+.5)/10;m.local(at(v(e*cos(a)*.98,2.42+sin(a)*.62,d+.2),0,0,e>0?a:PI-a),()=>m.box(v(),.26,.3,.24,0xb8afac,M.rock))}
   const flag=(x)=>{m.strip(Array.from({length:7},(_,k)=>v(x-.4,T-1.1-k*.42,z+.5+.05*sin(k*1.4))),Array.from({length:7},(_,k)=>v(x+.4,T-1.1-k*.42-(k===6?.3:0),z+.5+.05*sin(k*1.4+.6))),k=>k===0||k===6?0xc39a55:0x7a2a2c,M.clothWind,Z);m.box(v(x,T-1.05,z+.48),1,.07,.09,oak,M.wood);for(const e of [-.42,.42])m.rod(v(x+e,T-1.05,z+.02),v(x+e,T-1.05,z+.5),.025,.025,iron,5,M.metal)};flag(0)
   if(detail)for(const e of [-1,1])lampAt(m,e*1.35,1.9,d+.7)}
 }))
 m.box(v(0,T-.05,0),w*2+.6,.12,w*2+.6,0x6e6874,M.rock)
 // The beacon basket on the roof.
 m.loft([[T,.5],[T+.5,.36],[T+.62,.7],[T+1,.86]],iron,9,M.metal);for(let i=0;i<6;i++)m.rod(v(.4*sin(i),T+.8,.4*cos(i)),v(-.3*sin(i),T+1.15,-.3*cos(i)),.08,.07,0x6d4a2e,6,M.wood)
 chamfer(m,v(0,-.03,d+.6),2.1,.16,.95,.05,0x6b6468,M.rock)
 if(detail)for(let i=0;i<9;i++)sprig(m,-w+.2+.08*i,6.4-.2*i,d+.16,3.4+2.2*r(),-1,r)
}
export function dressHome(m,type,detail){
 const q=rooms[type]
 if(type==='farm')farmhouse(m,q,detail);else if(type==='barn')barnhouse(m,q,detail);else if(type==='mill')windmill(m,q,detail);else if(type==='hut')loghouse(m,q,detail);else if(type==='mere')merehouse(m,q,detail);else if(type==='keep')watchtower(m,q,detail);else if(type.startsWith('wood'))newHome(m,type,q,detail);else if(type.startsWith('alp'))chalet(m,type,q,detail);else seaHome(m,+type[3],detail)
}
// ------------------------------------------------------------- yards
export function farmYard(m){
 // Post and rail round the pasture, a gate, a trough, a cart and shocks of corn.
 const y=1.55,post=(x,z)=>m.box(v(x,y+.5,z),.13,1.3,.13,oak,M.wood),rail=(a,b,c,d)=>{for(const h of [.42,.92])m.beam(v(a,y+h,b),v(c,y+h,d),.09,.12,worn,M.wood,UP)}
 const x0=57,x1=82,z0=20,z1=27.5,s=2.5
 for(let x=x0;x<=x1;x+=s){post(x,z1);if(!(x>67&&x<72))post(x,z0);if(x<x1){rail(x,z1,x+s,z1);if(!(x>=67&&x<72))rail(x,z0,x+s,z0)}}
 for(let z=z0;z<z1;z+=s){post(x0,z);post(x1,z);rail(x0,z,x0,z+s);rail(x1,z,x1,z+s)}
 m.local(at(v(61,y,26)),()=>{m.box(v(0,.3,0),2.2,.08,.62,worn,M.wood);for(const q of [-1,1]){m.box(v(0,.45,q*.31),2.2,.34,.07,worn,M.wood);m.box(v(q*1.08,.3,0),.08,.6,.66,oak,M.wood)}m.box(v(0,.54,0),2.05,.02,.54,0x4d7f8c,M.metal)})
 m.local(at(v(52,y,3.4),.7),()=>{m.box(v(0,.78,0),1.3,.08,2.3,worn,M.wood);for(const q of [-1,1]){m.box(v(q*.65,1,0),.06,.42,2.3,oak,M.wood);const c=v(q*.82,.55,-.2);for(let i=0;i<12;i++){const a=TAU*i/12,b=a+TAU/12;m.beam(add(c,v(0,sin(a)*.54,cos(a)*.54)),add(c,v(0,sin(b)*.54,cos(b)*.54)),.08,.07,oak,M.wood);if(i%2)m.rod(c,add(c,v(0,sin(a)*.52,cos(a)*.52)),.03,.022,pale,5,M.wood)}m.beam(v(q*.42,.7,1.1),v(q*.36,.12,2.7),.07,.08,oak,M.wood)}for(let i=0;i<7;i++)m.oval(v(-.35+.35*(i%3),1.0+.12*(i>4),-.8+.6*floor(i/3)),.24,.2,.24,[0xc96a22,0x8fb05a,0xd87b2c][i%3],8,5,M.skin)})
 // Scarecrow over the corn.
 m.local(at(v(70,y,10.4),.4),()=>{m.rod(v(0,-.3,0),v(0,2.1,0),.05,.04,oak,6,M.wood);m.rod(v(-.8,1.55,0),v(.8,1.5,0),.04,.04,oak,6,M.wood);m.loft([[.95,.24,.13],[1.3,.2,.12],[1.6,.24,.12],[1.68,.08,.07]],0x7a4a34,9,M.cloth);for(const q of [-1,1]){m.rod(v(q*.2,1.55,0),v(q*.72,1.5,0),.09,.12,0x8a5a3c,7,M.cloth);for(let i=0;i<5;i++)m.rod(v(q*.74,1.5,0),v(q*.95,1.42+.05*i,.06*(i-2)),.01,.003,0xd8b868,3,M.wood)}m.oval(v(0,1.9,0),.15,.17,.15,0xd1b483,9,6,M.cloth);m.loft([[1.98,.3],[2.02,.28],[2.04,.14],[2.26,.06]],0x5b4630,9,M.cloth);for(const q of [-1,1])m.oval(v(q*.05,1.93,.14),.02,.025,.01,0x241a16,5,3)})
}
export function shoreYard(m){
 // Jetty on the lake, a moored punt and reed bundles.
 const y=2.95;for(let i=0;i<17;i++)m.box(v(82.3-i*.37,y-.05,-56),.35,.1,1.7,tint(0x9a8466,.8+.35*abs(sin(i*7))),M.wood)
 for(let i=0;i<4;i++)for(const s of [-1,1])m.rod(v(82-i*1.9,-1.8,-56+s*.82),v(82-i*1.9,y+(i%2?.12:.7),-56+s*.82),.1,.09,worn,7,M.wood)
}
