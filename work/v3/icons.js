import {Mesh,MAT as M,ring} from './mesh'
import {v,at,mul,sin,cos,TAU,PI,rng,tint,rgb,min,max,abs,floor,hypot,clamp} from './core'
import {prop,logMesh} from './props'
import {gear} from './gear'
import {models,hide} from './goods'
import {bottle,rolled} from './rooms'
import {bowMesh} from './bow'
import {kinds,specOf,meshOf} from './things'
import {swordMesh} from './shops'
import {coilMesh} from './lasso'
import {piece} from './woodcraft'
import {DYES} from './wardrobe'
import {hasArt,paintInto} from './painted'
// Pictures of things for the bag and the shops. Every picture is the real model,
// drawn once by a small rasterizer on the processor. It needs no graphics
// context of its own, so it cannot disturb the game's.
const cream=0xe6d6b4,crust=0xc98a3e,iron=0x7d8d98,brass=0xd2a34e,oak=0x55331f
// A garment lies flat, as on a tailor's table: x across, y up, z towards us.
const torso=(m,c,rows,k=M.cloth)=>m.loft(rows.map(([y,x,z])=>[y,x,z]),c,18,k)
// A soft tube whose rings share their corners, so that no gaps open at a bend.
const tube=(m,pts,R,c,k=M.cloth,n=12,shut=false)=>{
 const j=m.count,L=pts.length,at0=i=>shut?pts[(i%(L-1)+L-1)%(L-1)]:pts[max(0,min(L-1,i))];let side=v(0,0,1)
 for(let i=0;i<L;i++){const d=at0(i+1).clone().sub(at0(i-1)).normalize(),q=side.clone().addScaledVector(d,-side.dot(d)).normalize(),u=d.clone().cross(q),ra=typeof R==='number'?R:R[min(i,R.length-1)];side=q
  for(let h=0;h<n;h++){const a=h*TAU/n,N=q.clone().multiplyScalar(cos(a)).addScaledVector(u,sin(a));m.vertex(pts[i].clone().addScaledVector(N,ra),N,typeof c==='function'?c(i,h):c,k);if(i){const o=j+(i-1)*n+h,p=j+(i-1)*n+(h+1)%n;m.i.push(o,p,p+n,o,p+n,o+n)}}}
}
const sleeve=(m,s,c,to=v(s*.4,-.16,0),r=.075,k=M.cloth)=>tube(m,[v(s*.12,.19,0),v(s*.2,.17,0),v(s*.27,.1,.01),v(s*.27+(to.x-s*.27)*.5,(.1+to.y)/2,.012),to],[.06,.075,r,r*.95,r*.9],c,k,14)
const make={
 apple:m=>{for(let i=0;i<5;i++){const a=TAU*i/5;m.oval(v(sin(a)*.026,0,cos(a)*.026),.058,.062,.058,i%2?0xc8372a:0xb82c24,12,8,M.skin)}m.rod(v(0,.045,0),v(.012,.095,0),.006,.004,oak,6,M.wood);m.tri(v(.01,.075,0),v(.06,.1,.01),v(.035,.065,.02),0x6d9a3c,M.skin);m.tri(v(.06,.1,.01),v(.01,.075,0),v(.045,.115,-.01),0x86b04a,M.skin)},
 bread:m=>m.append(prop('bread')),
 cheese:m=>{const a=v(0,0,-.13),n=8,h=.085,c=0xeab84c,p=[];for(let i=0;i<=n;i++){const q=(i/n-.5)*1.15;p.push(v(sin(q)*.25,0,-.13+cos(q)*.25))}const up=q=>v(q.x,h,q.z);for(let i=0;i<n;i++){m.face(p[i],p[i+1],up(p[i+1]),up(p[i]),0xb9762c,M.skin);m.tri(up(a),up(p[i]),up(p[i+1]),0xe6b850,M.skin)}m.face(a,p[0],up(p[0]),up(a),c,M.skin);m.face(p[n],a,up(a),up(p[n]),c,M.skin);const r=rng(4);for(let i=0;i<9;i++){const s=i%2,q=s?p[n]:p[0],t=.2+.65*r();m.oval(v(a.x+(q.x-a.x)*t,.018+.05*r(),a.z+(q.z-a.z)*t),.013,.011,.013,0xb27c26,8,5,M.skin)}},
 fish:m=>{models.fish(m)},
 pie:m=>{m.loft([[0,.11],[.05,.145],[.058,.15]],0xa86a2e,20,M.wood);m.oval(v(0,.055,0),.135,.045,.135,0xdca04c,20,8,M.skin);for(let i=0;i<20;i++){const a=i*TAU/20;m.oval(v(sin(a)*.14,.062,cos(a)*.14),.022,.017,.022,i%2?0xc98a3e:0xd69a4a,8,5,M.skin)}for(const s of [-1,0,1])m.box(v(s*.042,.099-.01*abs(s),0),.012,.008,.07,0x7a3a1c,M.wood)},
 roast:m=>{m.rod(v(0,0,0),v(0,.012,0),.17,.18,0x8a5a34,18,M.wood);m.oval(v(-.02,.075,0),.115,.075,.085,0x8a4322,14,9,M.skin);m.oval(v(.03,.085,.02),.07,.06,.07,0xa3562c,12,8,M.skin);m.rod(v(.07,.075,0),v(.19,.1,0),.014,.012,0xeee2c8,8,M.skin);for(const s of [-1,1])m.oval(v(.2,.1+s*.011,0),.017,.015,.015,0xf4ead2,8,5,M.skin);for(let i=0;i<6;i++){const a=i*1.1+2;m.oval(v(sin(a)*.13,.02,cos(a)*.13),.022,.014,.022,i%2?0x7f9a3e:0xd87b2c,7,5,M.skin)}},
 mead:m=>m.append(prop('jug')),
 meat:m=>{m.oval(v(0,.03,0),.13,.036,.095,0x9c2f2c,18,8,M.skin);m.oval(v(.0,.036,0),.112,.036,.078,0xc24a42,18,8,M.skin);m.oval(v(.045,.056,.012),.03,.02,.024,0xf0e2cc,10,6,M.skin);m.oval(v(.047,.064,.012),.014,.016,.012,0xc98a7a,8,5,M.skin);for(const [x,z,w] of [[-.05,.02,.045],[-.02,-.035,.05],[-.07,-.02,.026]])m.box(v(x,.069,z),w,.006,.007,0xeec8b4,M.skin);m.line(Array.from({length:12},(_,i)=>{const a=1.7+i*.28;return v(sin(a)*.125,.036,cos(a)*.09)}),.014,0xf2e4ca,M.skin,6)},
 bandage:m=>m.append(prop('dressing')),
 draught:m=>flask(m,0xc8322c),focus:m=>flask(m,0x3f7fe0),
 arrows:m=>{const r=rng(5);for(let i=0;i<7;i++)m.append(gear('arrow'),at(v((i%3-1)*.022,(r()-.5)*.03,(i/3|0)*.02-.02),i,0,(i%3-1)*.035));ring(m,v(),.045,.04,.33,.38,0x7a4a26,10,M.wood)},
 whet:m=>{m.box(v(0,.02,0),.26,.045,.09,0x8b98a0,M.rock);m.box(v(0,.045,0),.25,.006,.082,0xaab6bc,M.rock);m.box(v(0,-.012,0),.3,.022,.13,0x7a5232,M.wood)},
 sword:m=>m.append(swordMesh(0).plain),sword1:m=>m.append(swordMesh(1).plain),sword2:m=>m.append(swordMesh(2).plain),
 axe:m=>m.append(prop('axe')),axe1:m=>{m.append(prop('axe'));for(const y of [.6,.8])ring(m,v(),.027,.027,y-.1,y-.08,brass,9);m.oval(v(0,.78,0),.026,.026,.026,brass,8,6,M.metal)},
 bow0:m=>m.append(bowMesh(0,0)),bow1:m=>m.append(bowMesh(0,1)),bow2:m=>m.append(bowMesh(0,2)),
 spade:m=>m.append(prop('spade')),
 pickaxe:m=>m.append(prop('pickaxe')),
 hoe:m=>m.append(prop('hoe')),
 plate:m=>{const c=0x9fb0bc;torso(m,c,[[-.23,.15,.1],[-.16,.155,.105],[-.06,.175,.125],[.06,.2,.135],[.16,.19,.12],[.23,.12,.085]],M.metal);for(const s of [-1,1]){m.oval(v(s*.215,.17,0),.085,.07,.085,0x8a9aa6,14,8,M.metal);m.oval(v(s*.235,.12,0),.075,.06,.075,0x758694,14,8,M.metal)}m.box(v(0,.0,.128),.014,.34,.014,brass,M.metal);for(const y of [-.23,-.19,-.15])ring(m,v(),.165,.115,y-.012,y+.012,brass,18);ring(m,v(),.12,.088,.215,.24,brass,16)},
 helm:m=>kinds.helm().draw(m),
 robe:(m,c)=>{torso(m,c,[[-.52,.27,.12],[-.3,.22,.105],[-.06,.165,.09],[.08,.185,.1],[.17,.17,.095],[.24,.07,.06]]);for(const s of [-1,1]){sleeve(m,s,c,v(s*.42,-.2,0),.1);m.rod(v(s*.41,-.19,0),v(s*.43,-.23,0),.092,.1,brass,10,M.cloth)}m.box(v(0,-.14,.1),.03,.74,.02,brass,M.cloth);ring(m,v(),.17,.095,-.075,-.045,brass,18,M.cloth);ring(m,v(),.272,.122,-.525,-.495,brass,18,M.cloth)},
 jerkin:(m,c)=>{torso(m,c,[[-.3,.2,.105],[-.18,.18,.1],[-.06,.16,.095],[.08,.185,.105],[.17,.165,.095],[.22,.08,.06]]);ring(m,v(),.166,.1,-.09,-.05,0x4a2c1a,18,M.wood);m.box(v(0,-.07,.1),.045,.05,.02,brass,M.metal);for(const y of [.03,.08,.13])m.box(v(0,y,.108),.05,.01,.01,0xd8c39a,M.cloth);for(const s of [-1,1]){m.oval(v(s*.175,.165,0),.06,.055,.07,tint(c,.82),12,7,M.cloth)}},
 shirt:(m,c)=>{torso(m,c,[[-.28,.18,.095],[-.1,.165,.09],[.08,.185,.1],[.17,.165,.09],[.225,.075,.06]]);for(const s of [-1,1])sleeve(m,s,c);ring(m,v(),.078,.062,.215,.24,tint(c,.75),14,M.cloth);m.box(v(0,.14,.1),.012,.12,.01,tint(c,.55),M.cloth)},
 legs:(m,c)=>{torso(m,c,[[.06,.15,.09],[.14,.145,.088],[.2,.15,.09]]);for(const s of [-1,1])m.line([v(s*.075,.1,0),v(s*.09,-.14,.01),v(s*.1,-.38,0)],[.083,.07,.058],c,M.cloth,12);ring(m,v(),.153,.093,.175,.21,0x4a2c1a,18,M.wood);m.box(v(0,.192,.095),.04,.04,.012,brass,M.metal)},
 cape:(m,c)=>{const n=16,rows=9,q=(i,j)=>{const u=i/n*2-1,w=j/rows,f=sin(u*11)*.028*w;return v(u*(.15+.2*w**.7),.32-.72*w-.03*u*u,f-.09*(1-u*u)*(1-w)+.02*w)};for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const e=j===rows-1||i===0||i===n-1;m.face(q(i,j+1),q(i+1,j+1),q(i+1,j),q(i,j),tint(e?0xd2a455:c,.86+.18*sin((i/n*2-1)*11+1.4)),M.cloth)}for(const s of [-1,1])m.oval(v(s*.13,.3,.03),.024,.024,.015,brass,9,6,M.metal);m.line([v(-.13,.3,.035),v(0,.265,.06),v(.13,.3,.035)],.009,brass,M.metal,6)},
 scarf:(m,c)=>{for(let j=0;j<2;j++)tube(m,Array.from({length:31},(_,i)=>{const a=i*TAU/30;return v(sin(a)*(.135-.014*j),.062*j+.022*sin(a*2+j*2)+.01*sin(a*5),cos(a)*(.11-.012*j))}),.046,(i,h)=>tint(c,(.88+.16*sin(h*2.1+i*.5))*(1-.08*j)),M.cloth,14,true);tube(m,[v(.05,.03,.1),v(.075,-.04,.145),v(.085,-.13,.15),v(.07,-.23,.14),v(.075,-.3,.14)],[.03,.042,.05,.056,.058],(i,h)=>tint(c,(i>3?.66:.95)+.1*sin(h*2)),M.cloth,14)},
 gloves:m=>{for(const s of [-1,1])m.local(at(v(s*.085,s*.015,0),0,0,-s*.16),()=>{const c=0x6d4a2e;m.loft([[-.16,.05,.036],[-.06,.042,.032],[0,.05,.028],[.05,.05,.025]],c,12,M.cloth);for(let i=0;i<4;i++)m.line([v(-.036+i*.024,.04,0),v(-.041+i*.027,.115-.012*abs(i-1.5),.006)],[.0135,.0115],c,M.cloth,8);m.line([v(-s*.04,-.02,.004),v(-s*.082,.045,.012)],[.017,.013],c,M.cloth,8);ring(m,v(),.053,.039,-.165,-.13,0x4a2c1a,12,M.cloth)})},
 fur:m=>{const r=rng(9);tube(m,Array.from({length:31},(_,i)=>{const a=i*TAU/30;return v(sin(a)*.15,0,cos(a)*.12)}),.05,0x8a653e,M.cloth,12,true);for(let i=0;i<520;i++){const a=r()*TAU,b=r()*TAU,c=cos(b),R=.15+.045*c,Q=.12+.045*c,p=v(sin(a)*R,.045*sin(b),cos(a)*Q);m.rod(p,v(p.x+.028*sin(a)*c+.012*(r()-.5),p.y+.028*sin(b)-.012,p.z+.028*cos(a)*c),.011,.001,tint([0x9a7448,0xc7a070,0xb08a5a][i%3],.75+.45*r()),4,M.cloth)}},
 quiver:m=>m.append(gear('quiver')),lasso:m=>m.append(coilMesh()),
 log:m=>m.append(logMesh(),mul(at(v(),0,0,PI/2),new (at().constructor)().makeScale(.17,.75,.17))),
 hide:m=>hide(m,v(),0,1,0x9a6c40,true),
 bell:m=>{m.rod(v(0,.0,0),v(0,.34,0),.014,.024,0xc9d6de,10,M.metal);m.oval(v(0,-.03,0),.055,.06,.055,0xdbe6ec,14,9,M.metal);m.oval(v(0,.37,0),.03,.03,.012,0xb8c6ce,10,6,M.metal)},
 key:m=>{m.rod(v(0,-.16,0),v(0,.08,0),.013,.013,brass,9,M.metal);m.line(Array.from({length:15},(_,i)=>v(sin(i*TAU/14)*.05,.128+cos(i*TAU/14)*.05,0)),.012,brass,M.metal,7);for(const y of [-.15,-.11])m.box(v(.034,y,0),.055,.022,.014,brass,M.metal)},
 scale:m=>{const n=12;for(let i=0;i<n;i++){const a=i*TAU/n,b=a+TAU/n,p=q=>v(sin(q)*.11,cos(q)*(cos(q)>0?.17:.11),0);m.tri(v(0,0,.05),p(b),p(a),i%2?0x4f8fa8:0x6fb4c4,M.metal);m.tri(v(0,0,-.02),p(a),p(b),0x2f5a6c,M.metal)}},
 coins:m=>m.append(gear('coinbag')),
 stone:m=>{for(const [x,y,z,r] of [[-.12,.09,0,.12],[.12,.08,.03,.1],[0,.2,-.02,.1]])m.oval(v(x,y,z),r*1.2,r*.8,r,[0x8a867e,0x7a766f,0x98938a][(x*9+3)|0]||0x8a867e,7,5,M.rock)},
 stick:m=>{for(const [x,y,r] of [[-.05,0,.1],[.04,.02,-.12],[0,.05,.02]])m.append(meshOf(specOf('stick')),at(v(x,y-.5,x*.6),0,0,r,v(1.9,1,1.9)))},
 billet:m=>{for(const [y,z,a] of [[0,-.1,.1],[0,.1,-.14],[.15,0,.05]])m.local(at(v(0,y,z),a),()=>m.append(piece(.25),mul(at(v(),0,0,PI/2),new (at().constructor)().makeScale(.14,.9,.14))))},
 fibre:m=>{const r=rng(17);for(let i=0;i<46;i++){const x=(r()-.5)*.2,z=(r()-.5)*.1,c=tint(i%3?0xc9a566:0x9a7a42,.8+.4*r());m.line([v(x*1.5,-.3,z),v(x*.45,0,z*.5),v(x*1.7+.03*(r()-.5),.3,z*1.4)],[.007,.009,.004],c,M.cloth,4)}for(const y of [-.03,.0,.03])ring(m,v(),.062,.045,y-.012,y+.012,0x8a5a34,12,M.cloth)},
 rope:m=>{const n=120,P=[];for(let i=0;i<=n;i++){const u=i/n,a=u*TAU*4.2,R=.15+.012*sin(a*.7);P.push(v(sin(a)*R,.05+.014*sin(a*2.1)+.05*(u-.5),cos(a)*R))}P.push(v(P[n].x+.05,.03,P[n].z+.09),v(P[n].x+.05,.01,P[n].z+.2));tube(m,P,.021,(i,h)=>tint(0xc9a46a,.72+.4*((i+h*2)%5)/4),M.cloth,7)},
 feather:m=>{for(const [a,c] of [[-.25,0xf0ebe0],[.1,0xd8d2c4],[.42,0xb8b0a2]])m.local(at(v(),0,0,a),()=>{m.rod(v(0,-.24,0),v(0,.26,0),.004,.002,0xe8dcc0,5,M.cloth);for(const s of [-1,1])for(let i=0;i<14;i++){const y=-.12+i*.026,w=.05*sin(PI*min(1,(i+1.6)/15))+.006;m.face(v(0,y,.002),v(s*w,y+.035,.004),v(s*w,y+.057,.004),v(0,y+.026,.002),tint(c,.84+.18*((i*7%5)/4)),M.cloth,v(0,0,1));m.face(v(0,y+.026,.0),v(s*w,y+.057,.002),v(s*w,y+.035,.002),v(0,y,.0),tint(c,.8),M.cloth,v(0,0,-1))}})},
 fire:m=>{const r=rng(8);for(let i=0;i<11;i++){const a=i*TAU/11;m.oval(v(sin(a)*.36,.05,cos(a)*.36),.085+.02*r(),.07+.02*r(),.08,tint(0x7d7a78,.75+.4*r()),7,5,M.rock)}m.oval(v(0,.01,0),.27,.03,.27,0x2a201c,14,4,M.rock);for(let i=0;i<5;i++){const a=i*TAU/5+.3;m.rod(v(sin(a)*.27,.05,cos(a)*.27),v(-sin(a)*.05,.3,-cos(a)*.05),.038,.03,tint(0x5a3622,.8+.4*r()),7,M.wood)}for(let i=0;i<7;i++){const a=i*2.4;m.oval(v(sin(a)*.1,.05,cos(a)*.1),.035,.025,.035,0xff8a2c,6,4,M.glow)}}
}
function flask(m,c){m.loft([[0,.045],[.012,.075],[.05,.092],[.09,.084],[.128,.045],[.15,.026],[.19,.024],[.196,.034],[.212,.034]],c,18,M.metal);m.rod(v(0,.2,0),v(0,.245,0),.022,.026,0xb98a55,12,M.wood);ring(m,v(),.03,.03,.135,.15,brass,14,M.metal);m.oval(v(-.035,.075,.068),.014,.022,.01,0xfdf6ea,9,6,M.glow)}
// The same things as models, z metres long, for hands and mats.
const made=new Map()
export function itemMesh(key,z=0){
 const id=key+z;let m=made.get(id);if(m)return m;m=new Mesh();const d=dyed.exec(key),name=d?d[1]:key;(make[name]||make.coins)(m,usualTone[name]||0)
 if(z){let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<m.v.length;i+=12)for(let j=0;j<3;j++){lo[j]=min(lo[j],m.v[i+j]);hi[j]=max(hi[j],m.v[i+j])}const k=z/max(...hi.map((q,j)=>q-lo[j]));for(let i=0;i<m.v.length;i+=12){m.v[i]=(m.v[i]-(lo[0]+hi[0])/2)*k;m.v[i+1]=(m.v[i+1]-(name==='fire'?0:(lo[1]+hi[1])/2))*k;m.v[i+2]=(m.v[i+2]-(lo[2]+hi[2])/2)*k}}
 made.set(id,m.pack());return m
}
// How each lies in the picture: turn, tip, roll and how much of the frame it fills.
const stout={sword:1.7,sword1:1.7,sword2:1.75,axe:1.2,axe1:1.2,bow0:1.9,bow1:1.9,bow2:2,spade:1.25,pickaxe:1.3,hoe:1.25,arrows:1.5}
const lay={pickaxe:[.5,.1,2.36],hoe:[.5,.1,2.36],stick:[.3,.1,-.6],billet:[.5,.4,.1],fibre:[.3,.2,.5],rope:[.4,.75,0],feather:[.25,.1,-.3],fire:[.4,.5,0],sword:[.5,.1,-.78],sword1:[.5,.1,-.78],sword2:[.5,.1,-.78],axe:[1.25,.12,-.7],axe1:[1.25,.12,-.7],bow0:[1.45,.05,-.6],bow1:[1.45,.05,-.6],bow2:[1.45,.05,-.6],spade:[.5,.1,2.36],arrows:[.4,.1,-.75],quiver:[.4,.1,-.45],
 plate:[.42,.12,0],helm:[.55,.16,0],robe:[.3,.06,0],jerkin:[.38,.1,0],shirt:[.3,.08,0],legs:[.35,.06,0],cape:[.35,.05,0],scarf:[.35,.35,0],gloves:[.15,.05,0],fur:[.3,.55,0],
 fish:[1.35,.05,-.75],log:[.55,.42,-.18],hide:[.2,1.15,.2],bandage:[.6,.45,.35],meat:[.4,.95,0],pie:[.4,.72,0],cheese:[-.55,.55,0],bread:[.45,.55,.0],roast:[.35,.5,0],whet:[.6,.6,0],apple:[.3,.25,.1],key:[.45,.1,.7],scale:[.35,.1,.2],bell:[.4,.1,.5],mead:[-.5,.2,0]}
const dyed=/^(robe|jerkin|shirt|legs|cape|scarf)(\d)?$/,usualTone={cape:0xd4201b,scarf:0xd4201b,jerkin:0x8c2c26,legs:0x34374c,shirt:0xb8352a,robe:0x5b3d86}
const S=208,OUT=104
// key is the name of a thing, and for cloth the number of its dye.
export function picture(key){
 const g=/^dye(\d+)$/.exec(key),d=dyed.exec(key),name=d?d[1]:key,m=new Mesh()
 if(g){const c=DYES[+g[1]][1];m.loft([[0,.06],[.02,.1],[.075,.145],[.085,.15]],0x9a6a42,20,M.wood);m.oval(v(0,.075,0),.128,.05,.128,c,20,8,M.cloth);const r=rng(+g[1]+3);for(let i=0;i<14;i++)m.oval(v((r()-.5)*.17,.11+.012*r(),(r()-.5)*.17),.02,.014,.02,tint(c,.85+.5*r()),7,5,M.cloth)}
 else if(key.startsWith('thing:')){const q=specOf(key.slice(6));m.append(meshOf(q))}
 else if(make[name])make[name](m,d?d[2]!=null?DYES[+d[2]][1]:usualTone[name]:0);else m.append(gear('coinbag'))
 return raster(m,...(lay[name]||(g?[.4,.62,0]:[.45,.28,0])),stout[name])
}
export const drawable=key=>hasArt(key)||/^dye\d+$/.test(key)||!!make[dyed.exec(key)?.[1]||key]
// Returns OUT x OUT pixels, red green blue alpha.
export function raster(m,yaw,tip,roll,fat=1){
 const V=m.v,n=V.length/12,T=mul(at(v(),0,0,roll),mul(at(v(),0,tip),mul(at(v(),yaw),new (at().constructor)().makeScale(fat,1,fat)))),e=T.elements,P=new Float32Array(n*3),N=new Float32Array(n*3);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9
 for(let i=0;i<n;i++){const o=i*12,x=V[o],y=V[o+1],z=V[o+2],a=V[o+3],b=V[o+4],c=V[o+5];const X=e[0]*x+e[4]*y+e[8]*z,Y=e[1]*x+e[5]*y+e[9]*z;P[i*3]=X;P[i*3+1]=Y;P[i*3+2]=e[2]*x+e[6]*y+e[10]*z;N[i*3]=e[0]*a+e[4]*b+e[8]*c;N[i*3+1]=e[1]*a+e[5]*b+e[9]*c;N[i*3+2]=e[2]*a+e[6]*b+e[10]*c;x0=min(x0,X);x1=max(x1,X);y0=min(y0,Y);y1=max(y1,Y)}
 const k=S*.86/max(x1-x0,y1-y0,1e-6),cx=(x0+x1)/2,cy=(y0+y1)/2,C=new Float32Array(S*S*3),D=new Float32Array(S*S).fill(-1e9),A=new Uint8Array(S*S)
 for(let i=0;i<n;i++){P[i*3]=S/2+(P[i*3]-cx)*k;P[i*3+1]=S/2-(P[i*3+1]-cy)*k}
 const I=m.i
 for(let t=0;t<I.length;t+=3){
  const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ax=P[a],ay=P[a+1],bx=P[b],by=P[b+1],qx=P[c],qy=P[c+1],w=(bx-ax)*(qy-ay)-(by-ay)*(qx-ax);if(abs(w)<1e-6)continue
  const l=max(0,floor(min(ax,bx,qx))),r=min(S-1,floor(max(ax,bx,qx))+1),u=max(0,floor(min(ay,by,qy))),d=min(S-1,floor(max(ay,by,qy))+1),va=a*4,vb=b*4,vc=c*4,kind=V[va+9]
  for(let y=u;y<=d;y++)for(let x=l;x<=r;x++){
   const X=x+.5,Y=y+.5,f=((bx-X)*(qy-Y)-(by-Y)*(qx-X))/w,g=((qx-X)*(ay-Y)-(qy-Y)*(ax-X))/w,h=1-f-g;if(f<-1e-4||g<-1e-4||h<-1e-4)continue
   const z=f*P[a+2]+g*P[b+2]+h*P[c+2],o=y*S+x;if(z<=D[o])continue
   let nx=f*N[a]+g*N[b]+h*N[c],ny=f*N[a+1]+g*N[b+1]+h*N[c+1],nz=f*N[a+2]+g*N[b+2]+h*N[c+2],q=hypot(nx,ny,nz)||1;if(nz<0)q=-q;nx/=q;ny/=q;nz/=q
   D[o]=z;A[o]=1
   // A warm lamp from the upper left, cool light from behind on the right.
   const key=max(0,-.5*nx+.62*ny+.6*nz),rim=max(0,.8*nx+.15*ny+.12*nz)*(1-nz)**1.2,shine=max(0,-.33*nx+.42*ny+.845*nz)**(kind===M.metal?26:14)*(kind===M.metal?.85:kind===M.skin?.22:.06),lit=kind===M.glow?1.25:.3+.12*ny+.82*key
   for(let j=0;j<3;j++){const col=f*V[va+6+j]+g*V[vb+6+j]+h*V[vc+6+j];C[o*3+j]=col*lit*[1.06,1,.9][j]+rim*[.32,.42,.56][j]*(kind===M.metal?1.1:.5)+shine*[1,.95,.84][j]}
  }
 }
 // Dark line where near passes in front of far, then two pixels become one.
 const out=new Uint8ClampedArray(OUT*OUT*4),deep=k*.022
 for(let y=0;y<OUT;y++)for(let x=0;x<OUT;x++){let R=0,G=0,B=0,a=0;for(let j=0;j<4;j++){const X=x*2+(j&1),Y=y*2+(j>>1),o=Y*S+X;if(!A[o])continue;let e=1;if(X>0&&X<S-1&&Y>0&&Y<S-1)for(const p of [o-1,o+1,o-S,o+S])if(!A[p]||(D[p]-D[o])*k>deep*k&&D[p]>D[o])e=min(e,A[p]?.62:.55);R+=C[o*3]*e;G+=C[o*3+1]*e;B+=C[o*3+2]*e;a++}
  if(a){const o=(y*OUT+x)*4;out[o]=255*(R/a);out[o+1]=255*(G/a);out[o+2]=255*(B/a);out[o+3]=255*a/4}}
 return out
}
const done=new Map(),queue=[];let busy=false
const put=(c,px)=>c.getContext('2d').putImageData(new ImageData(px,OUT,OUT),0,0)
// The page opens at once; the pictures follow, a few in every frame.
function work(){busy=false;const t=performance.now();while(queue.length&&performance.now()-t<9){const [c,key]=queue.shift();let px=done.get(key);if(!px)done.set(key,px=picture(key));put(c,px);c.classList.add('drawn')}if(queue.length){busy=true;requestAnimationFrame(work)}}
export function icon(key,className=''){
 const c=document.createElement('canvas');c.width=c.height=OUT;c.className='pic '+className;if(hasArt(key)){paintInto(c,key,OUT);return c}const px=done.get(key);if(px){put(c,px);c.classList.add('drawn')}else{queue.push([c,key]);if(!busy){busy=true;requestAnimationFrame(work)}}return c
}
