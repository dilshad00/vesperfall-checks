import {v,at,add,sin,cos,abs,min,max,lerp,floor,PI,TAU,tint,rng,Z,UP} from './core'
import {MAT as M} from './mesh'
import {SKIN as S,face,block,turned,beam} from './masonry'
import {lionBanner} from './stronghold'
import {drop} from './sink'
// The great dining hall, after the user's picture: a hooded hearth, stone arches
// on round columns, iron rings of candles, and one long table laid for guests.
// It lies in the west wing between the kitchen and the guardroom.
export const HALL={x0:-14.6,x1:-5.94,z0:-5.53,z1:3.28,top:5.2,fire:[-14.6,-1.1],table:[-9.5,-1.1,5.2],kitchen:-7.4,guard:-7.6}
const stone=0xaaa59c,pale=0xbcb6ab,dark=0x77706a,oak=0x65422a,board=0x85562f,gold=0xd8a13c,iron=0x4a4852,red=0x8e1c26,wax=0xf4e2ba
const half=PI/2
export const wick=(m,x,y,z,h,w=.032)=>{turned(m,v(x,y,z),[[0,w],[h*.96,w*.94],[h,w*.7]],8,tint(wax,.72),{k:M.glow,size:1});m.loft([[y+h+.012,.009,.009,x,z],[y+h+.036,.021,.021,x,z],[y+h+.09,.002,.002,x+.008,z]],0xffcc69,6,M.candle,false)}
// ------------------------------------------------- things that can be moved
const whole=(w,h,d)=>[[0,0,0,w/2,h/2,d/2]],box=(x,y,z,w,h,d)=>[x,y,z,w/2,h/2,d/2]
const nums=s=>s.split(',').map(Number)
const plankTop=(m,w,l,y,t,n,c,seed)=>{const r=rng(seed);for(let i=0;i<n;i++){const q=w/n;block(m,v(-w/2+(i+.5)*q,y-t/2+.004*r(),(r()-.5)*.03),q-.008,t,l-.03*r(),tint(c,.86+.24*r()),S.beam,{grain:'z',shift:i*.31+seed*.17})}}
export const kinds={
 // Four thick boards on three trestles, with a runner of red cloth down the middle.
 feast:q=>{const [l]=nums(q),w=1.12,h=.8;return {mat:'wood',burn:1,float:1,tough:5.5,title:'Banquet table',size:[w,h,l],mass:96,hp:110,boxes:[box(0,h/2-.05,0,w,.1,l),...[-1,0,1].map(s=>box(0,-.05,s*(l/2-.62),w*.7,h-.1,.17))],draw:m=>{
  plankTop(m,w,l,h,.085,4,board,3)
  for(const s of [-1,1])block(m,v(s*(w/2-.02),h-.12,0),.06,.1,l-.5,tint(oak,.8),S.beam,{grain:'z'})
  for(const s of [-1,0,1]){const z=s*(l/2-.62);block(m,v(0,h-.13,z),w-.16,.1,.16,tint(oak,.85),S.beam,{grain:'x'});block(m,v(0,.05,z),w-.1,.1,.2,tint(oak,.8),S.beam,{grain:'x'});for(const e of [-1,1]){block(m,v(e*.33,.41,z),.17,.64,.15,oak,S.beam,{grain:'y',shift:s*.3+e*.1});beam(m,v(e*.27,.36,z),v(e*.05,h-.17,z),.07,.07,tint(oak,.9))}}
  block(m,v(0,.27,0),.09,.13,l-1.1,tint(oak,.9),S.beam,{grain:'z'})
  // The runner hangs over both ends, with a gold border and a fringe.
  const W=.25,e=l/2+.012,y=h+.008;for(const [a,b,c] of [[-W,-W+.04,gold],[-W+.04,W-.04,red],[W-.04,W,gold]]){face(m,[v(a,y,e),v(b,y,e),v(b,y,-e),v(a,y,-e)],c,S.jacquard,UP);for(const s of [-1,1]){face(m,s>0?[v(a,.34,e+.012),v(b,.34,e+.012),v(b,y,e),v(a,y,e)]:[v(b,.34,-e-.012),v(a,.34,-e-.012),v(a,y,-e),v(b,y,-e)],tint(c,.9),S.jacquard,v(0,0,s))}}
  for(const s of [-1,1]){face(m,[v(-W,.34,s*(e+.014)),v(W,.34,s*(e+.014)),v(W,.38,s*(e+.014)),v(-W,.38,s*(e+.014))],gold,S.jacquard,v(0,0,s));for(let i=0;i<16;i++){const x=-W+(i+.5)*W/8;m.box(v(x,.31,s*(e+.013)),.014,.06,.006,tint(gold,.8+.2*(i%2)),M.cloth)}}}}},
 form:q=>{const [l]=nums(q),w=.38,h=.47;return {mat:'wood',burn:1,float:1,tough:5.5,title:'Bench',size:[w,h,l],mass:24,hp:34,boxes:[box(0,h/2-.035,0,w,.07,l),...[-1,1].map(s=>box(0,-.035,s*(l/2-.32),w*.8,h-.07,.12))],draw:m=>{
  plankTop(m,w,l,h,.07,2,board,7);for(const s of [-1,1]){const z=s*(l/2-.32);for(const e of [-1,1])beam(m,v(e*.17,0,z+s*.05),v(e*.1,h-.06,z),.09,.1,tint(oak,.92));block(m,v(0,.17,z+s*.03),.3,.06,.06,tint(oak,.8),S.beam,{grain:'x'})}block(m,v(0,h-.1,0),.07,.07,l-.6,tint(oak,.8),S.beam,{grain:'z'})}}},
 seat:()=>({mat:'wood',burn:1,float:1,tough:5.5,title:'Chair',size:[.5,1.02,.5],mass:8,hp:20,boxes:[box(0,-.06,0,.48,.07,.48),box(0,.24,-.21,.46,.52,.06),...[-1,1].flatMap(x=>[-1,1].map(z=>box(x*.2,-.3,z*.2,.06,.42,.06)))],draw:m=>{
  plankTop(m,.48,.48,.47,.05,3,board,5);for(const x of [-1,1]){beam(m,v(x*.2,0,.2),v(x*.2,.44,.19),.055,.055,oak);beam(m,v(x*.2,0,-.22),v(x*.2,1.02,-.24),.055,.055,oak);block(m,v(x*.2,.2,-.01),.035,.045,.38,tint(oak,.85),S.beam,{grain:'z'})}
  for(const z of [.2,-.21])block(m,v(0,.26,z),.38,.045,.035,tint(oak,.85),S.beam,{grain:'x'});for(const y of [.95,.72])block(m,v(0,y,-.235),.38,.1,.035,board,S.beam,{grain:'x'});for(let i=-1;i<=1;i++)block(m,v(i*.1,.6,-.232),.045,.3,.025,oak,S.beam,{grain:'y'})}}),
 // A high-backed chair of the court, carved with a pointed arch.
 stall:()=>({mat:'wood',burn:1,float:1,tough:5.5,title:'Carved chair',size:[.54,1.36,.54],mass:12,hp:26,boxes:[box(0,-.22,0,.52,.08,.52),box(0,.25,-.23,.5,.86,.06),...[-1,1].flatMap(x=>[-1,1].map(z=>box(x*.22,-.47,z*.22,.07,.42,.07)))],draw:m=>{
  plankTop(m,.52,.52,.48,.06,2,board,9);block(m,v(0,.5,.0),.42,.035,.42,red,S.velvet);for(const x of [-1,1]){block(m,v(x*.22,.21,.22),.065,.42,.065,oak,S.beam,{grain:'y'});block(m,v(x*.22,.62,-.23),.065,1.24,.065,oak,S.beam,{grain:'y'});turned(m,v(x*.22,1.24,-.23),[[0,.03],[.03,.045],[.07,.03],[.12,.004]],7,oak,S.beam);block(m,v(x*.22,.16,0),.035,.05,.4,tint(oak,.85),S.beam,{grain:'z'});block(m,v(x*.22,.39,0),.035,.08,.4,tint(oak,.95),S.beam,{grain:'z'})}
  for(const z of [.22,-.22])block(m,v(0,.4,z),.4,.08,.035,tint(oak,.95),S.beam,{grain:'x'});block(m,v(0,.84,-.235),.38,.56,.028,board,S.beam,{grain:'y'})
  const A=[-.22,-.15,-.075,0,.075,.15,.22].map(x=>v(x,1.12+.22*(1-abs(x)/.22)**.7,-.21));for(const [z,n] of [[-.205,Z],[-.255,v(0,0,-1)]])face(m,[v(-.2,1.1,z),v(.2,1.1,z),...A.slice(1,-1).reverse().map(p=>v(p.x,p.y,z))],board,S.beam,n);for(let i=1;i<A.length;i++)beam(m,A[i-1].clone().setZ(-.23),A[i].clone().setZ(-.23),.035,.075,oak)
  for(const s of [-1,1]){m.beam(v(s*.13,.62,-.215),v(s*.13,.92,-.215),.022,.02,tint(oak,.7),M.wood);m.beam(v(s*.13,.92,-.215),v(0,1.1,-.215),.022,.02,tint(oak,.7),M.wood)}m.beam(v(0,.62,-.215),v(0,1.08,-.215),.018,.02,tint(oak,.7),M.wood);m.oval(v(0,1.17,-.2),.036,.036,.012,tint(oak,.75),8,4,M.wood)}}),
 goblet:()=>({mat:'metal',tough:99,bounce:.24,title:'Goblet',size:[.096,.18,.096],mass:.45,hp:9,draw:m=>{turned(m,v(),[[0,.044],[.008,.046],[.016,.03],[.03,.011],[.05,.016],[.066,.01],[.084,.022],[.1,.04],[.14,.047],[.18,.044]],12,gold,{k:M.metal,size:1});turned(m,v(0,.158,0),[[0,.001],[.001,.041]],10,0x4a0f1c,{k:M.metal,size:1},{caps:false})}}),
 knife:()=>({mat:'metal',tough:99,bounce:.2,title:'Kitchen knife',size:[.05,.02,.32],mass:.3,hp:9,draw:m=>{block(m,v(0,.01,-.1),.03,.02,.12,oak,S.beam,{grain:'z'});m.face(v(-.02,.012,-.04),v(-.02,.012,.12),v(.012,.012,.16),v(.022,.012,-.04),0xc4c8cc,M.metal,UP);m.face(v(-.02,.006,-.04),v(.022,.006,-.04),v(.012,.006,.16),v(-.02,.006,.12),0x9a9ea4,M.metal,v(0,-1,0))}}),
 cutting:()=>({mat:'wood',burn:1,float:1,tough:9,title:'Cutting board',size:[.34,.03,.5],mass:1.2,hp:14,draw:m=>{block(m,v(0,.015,0),.34,.03,.5,0xb8854c,S.beam,{grain:'z'});m.oval(v(0,.031,.2),.03,.002,.02,0x3a2616,8,4,M.wood)}}),
 pin:()=>({mat:'wood',burn:1,float:1,tough:9,title:'Rolling pin',size:[.46,.07,.07],mass:.7,hp:12,draw:m=>m.local(at(v(-.15,.035,0),0,0,-half),()=>{turned(m,v(),[[0,.03],[.01,.034],[.29,.034],[.3,.03]],10,0xc49a62,S.beam);for(const [a,b] of [[-.08,0],[.3,.38]])turned(m,v(0,a,0),[[0,.012],[.02,.018],[b-a,.014]],7,0xa87a46,S.beam)})}),
 platter:()=>({mat:'metal',tough:99,bounce:.24,title:'Pewter plate',size:[.3,.03,.3],mass:.6,hp:9,draw:m=>turned(m,v(),[[0,.09],[.006,.1],[.024,.142],[.03,.15],[.028,.142],[.012,.1],[.01,.002]],16,0xa9a7a4,{k:M.metal,size:1},{caps:false})}),
 // A brass stand with three lights, or one thick candle.
 branch:k=>({mat:'metal',tough:99,bounce:.2,title:'Candlestick',size:k==='1'?[.17,.4,.17]:[.42,.5,.16],mass:1.6,hp:12,draw:m=>{
  turned(m,v(),[[0,.078],[.012,.08],[.026,.05],[.05,.02],[.1,.026],[.125,.014],[.19,.016],[.21,.03],[.225,.016]],12,gold,{k:M.metal,size:1})
  if(k==='1'){turned(m,v(0,.22,0),[[0,.02],[.02,.075],[.03,.078]],12,gold,{k:M.metal,size:1});wick(m,0,.25,0,.12,.045)}
  else{for(const s of [-1,1]){m.line([v(0,.2,0),v(s*.08,.19,0),v(s*.16,.22,0),v(s*.165,.285,0)],[.012,.012,.011,.01],gold,M.metal,6);turned(m,v(s*.165,.28,0),[[0,.012],[.012,.036],[.02,.036]],9,gold,{k:M.metal,size:1});wick(m,s*.165,.3,0,.13,.02)}m.rod(v(0,.2,0),v(0,.32,0),.012,.01,gold,7,M.metal);turned(m,v(0,.315,0),[[0,.012],[.012,.036],[.02,.036]],9,gold,{k:M.metal,size:1});wick(m,0,.335,0,.14,.02)}}})
}
// ------------------------------------------------------------- the hall
// A wall of real masonry, x from a to b, cut into panes small enough to take the
// light of the fire. open: [centre, half width, height of the springing].
function lining(m,a,b,h,open,s=S.castle,c=stone,q=.75){
 const cuts=new Set([a,b]);for(const [o,w] of open)for(const x of [o-w,o+w])if(x>a&&x<b)cuts.add(x);const X=[...cuts].sort((x,y)=>x-y)
 for(let i=1;i<X.length;i++){const l=X[i-1],r=X[i],gap=open.find(([o,w])=>(l+r)/2>o-w&&(l+r)/2<o+w),n=Math.ceil((r-l)/q)
  if(!gap){const k=Math.ceil(h/q);for(let x=0;x<n;x++)for(let y=0;y<k;y++){const x0=lerp(l,r,x/n),x1=lerp(l,r,(x+1)/n),y0=h*y/k,y1=h*(y+1)/k;face(m,[v(x0,y0,0),v(x1,y0,0),v(x1,y1,0),v(x0,y1,0)],c,s,Z,{size:2.5})}}
  else{const [o,w,sp]=gap,A=x=>sp+w*1.05*Math.sqrt(max(0,1-((x-o)/w)**2)),N=10;for(let x=0;x<N;x++){const x0=lerp(l,r,x/N),x1=lerp(l,r,(x+1)/N),y0=A(x0),y1=A(x1),t=max(y0,y1),e=min(h,t+.8);face(m,[v(x0,y0,0),v(x1,y1,0),v(x1,e,0),v(x0,e,0)],c,s,Z,{size:2.5});for(let y=e;y<h-.01;y+=.8)face(m,[v(x0,y,0),v(x1,y,0),v(x1,min(h,y+.8),0),v(x0,min(h,y+.8),0)],c,s,Z,{size:2.5})}
   // Dressed stones round the opening.
   for(let k=0;k<11;k++){const t=(k+.5)*PI/11;m.local(at(v(o+cos(t)*(w+.13),sp+sin(t)*(w+.13)*1.05,.05),0,0,t-half),()=>block(m,v(),w*PI/11+.02,.28,.14,tint(pale,.88+.2*(k%2)),S.ashlar,{shift:k*.23}))}
   for(const e of [-1,1])for(let k=0;k<4;k++)block(m,v(o+e*(w+.13),sp*(k+.5)/4,.05),.28,sp/4-.012,.14,tint(pale,.88+.2*(k%2)),S.ashlar,{shift:k*.31})}}
}
export function column(m,x,z,y,r,arc=TAU,start=0,s=S.castle){
 turned(m,v(x,0,z),[[0,r+.2],[.16,r+.2],[.2,r+.13],[.3,r+.13],[.38,r+.03],[.42,r]],arc<TAU?9:16,pale,S.ashlar,{arc,start,caps:arc===TAU})
 const n=4;for(let i=0;i<n;i++)turned(m,v(x,lerp(.42,y-.42,i/n),z),[[0,r],[(y-.84)/n,r-.01]],arc<TAU?9:16,tint(stone,.94+.1*(i%2)),s,{arc,start,caps:false})
 turned(m,v(x,y-.42,z),[[0,r],[.05,r+.06],[.1,r+.02],[.26,r+.17],[.3,r+.2],[.42,r+.2]],arc<TAU?9:16,pale,S.ashlar,{arc,start,caps:arc===TAU})
}
// An arch of wedge stones from a to b in the plane they share.
function arch(m,a,b,rise,w,d){const n=14;let p=a;for(let i=1;i<=n;i++){const t=i/n,q=v(lerp(a.x,b.x,t),lerp(a.y,b.y,t)+rise*sin(t*PI)**.8,lerp(a.z,b.z,t));beam(m,p,q,w,d,tint(pale,.9+.14*(i%2)),S.ashlar,Z);p=q}}
// Its own frame: +z out of the wall.
export function hearth(m,far,{top:high=HALL.top,slab=0,arms=null,hood=null}={}){
 const w=2.5,h=1.55,D=1.05
 block(m,slab?v(0,.06,slab/2):v(0,.06,D*.75),w+1.5,.12,slab||D*1.9,tint(pale,.8),S.ashlar)
 // Fire box of blackened brick.
 for(let i=0;i<6;i++)for(let j=0;j<5;j++){const x0=-w/2+i*w/6,x1=x0+w/6,y0=.12+j*.42,y1=y0+.42;face(m,[v(x0,y0,.06),v(x1,y0,.06),v(x1,y1,.06),v(x0,y1,.06)],tint(0xa86a50,.5+.16*Math.hypot((i-2.5)*.4,j*.7)),S.brick,Z)}
 for(const s of [-1,1])face(m,[v(s*w/2,.12,.06),v(s*w/2,.12,D-.2),v(s*w/2,2.2,D-.2),v(s*w/2,2.2,.06)],tint(0xa86a50,.62),S.brick,v(-s,0,0))
 // Jambs in dressed stone with a rounded shaft in front of each.
 for(const s of [-1,1]){for(let k=0;k<4;k++)block(m,v(s*(w/2+.29),.12+(k+.5)*.42,D/2),.58,.41,D,tint(stone,.9+.18*((k+(s>0))%2)),S.ashlar,{shift:k*.37});block(m,v(s*(w/2+.29),1.93,D/2-.02),.58,.3,D-.04,tint(stone,.95),S.ashlar);if(!far)turned(m,v(s*(w/2+.16),.12,D+.02),[[0,.16],[.1,.16],[.14,.1],[1.42,.1],[1.5,.16],[1.68,.18]],10,pale,S.ashlar)}
 // A flat arch of wedges, then the heavy mantel.
 const n=9;for(let i=0;i<n;i++){const x=lerp(-w/2,w/2,(i+.5)/n),lift=.2*(1-(2*(i+.5)/n-1)**2);m.local(at(v(x,h+.24+lift,D-.17),0,0,(.5-(i+.5)/n)*.42),()=>block(m,v(),w/n+.03,.5,.34,tint(pale,.86+.2*(i%2)),S.ashlar,{shift:i*.29}))}
 block(m,v(0,2.12,D-.14),w+1.16,.2,.3,stone,S.ashlar);block(m,v(0,2.34,D/2+.06),w+1.5,.13,D+.26,pale,S.ashlar);block(m,v(0,2.47,D/2+.1),w+1.7,.14,D+.36,tint(pale,1.06),S.ashlar)
 // The hood climbs to the ceiling, course by course.
 const top=high-2.54,K=7;for(let k=0;k<K;k++){const W=t=>lerp((w+1.1)/2,.78,t**.8),Q=t=>lerp(D+.02,.62,t**.8),t0=k/K,t1=(k+1)/K,y0=2.54+top*t0,y1=2.54+top*t1,c=tint(stone,.92+.12*(k%2));for(let i=0;i<4;i++){const f=i/4,g=(i+1)/4;face(m,[v(lerp(-W(t0),W(t0),f),y0,Q(t0)),v(lerp(-W(t0),W(t0),g),y0,Q(t0)),v(lerp(-W(t1),W(t1),g),y1,Q(t1)),v(lerp(-W(t1),W(t1),f),y1,Q(t1))],c,hood||(arms?S.ashlar:S.castle),v(0,.25,.97).normalize())}for(const s of [-1,1])face(m,[v(s*W(t0),y0,0),v(s*W(t0),y0,Q(t0)),v(s*W(t1),y1,Q(t1)),v(s*W(t1),y1,0)],tint(c,.9),hood||(arms?S.ashlar:S.castle),v(s,.2,0).normalize())}
 if(far)return
 if(arms)arms();else m.local(at(v(0,4.72,.74),0,-.2),()=>lionBanner(m,0,0,.03,.92,1.85,rng(5)))
 // Fire dogs and split logs.
 for(const s of [-1,1]){m.line([v(s*.62,.13,.85),v(s*.62,.3,.8),v(s*.62,.3,.25)],[.028,.028,.028],iron,M.metal,6);m.rod(v(s*.62,.12,.85),v(s*.62,.56,.87),.024,.02,iron,7,M.metal);m.oval(v(s*.62,.6,.87),.05,.05,.05,iron,8,6,M.metal)}
 for(const [x,y,z,a,l] of [[0,.4,.42,.05,1.5],[-.05,.39,.66,-.08,1.4],[.06,.56,.54,.12,1.25]])m.local(at(v(x,y,z),a,0,half),()=>turned(m,v(0,-l/2,0),[[0,.1],[l,.085]],8,tint(0x6b4630,.75),S.beam))
}
// An iron ring on chains, with a candle on every other rivet.
export function ringLight(m,x,y,z,R,n,high=HALL.top){m.local(at(v(x,y,z)),()=>{
 for(const [q,s] of [[R+.012,1],[R-.012,-1]])for(let i=0;i<24;i++){const a=i*TAU/24,b=(i+1)*TAU/24,P=(t,h)=>v(sin(t)*q,h,cos(t)*q);face(m,[P(a,-.05),P(b,-.05),P(b,.05),P(a,.05)],iron,S.iron,v(sin((a+b)/2)*s,0,cos((a+b)/2)*s))}
 for(const h of [-.05,.05])for(let i=0;i<24;i++){const a=i*TAU/24,b=(i+1)*TAU/24;m.rod(v(sin(a)*R,h,cos(a)*R),v(sin(b)*R,h,cos(b)*R),.016,.016,iron,5,M.metal)}
 for(const a of [0,half])m.beam(v(-sin(a)*R,0,-cos(a)*R),v(sin(a)*R,0,cos(a)*R),.03,.05,iron,M.metal)
 const top=high-.55-y;for(let i=0;i<4;i++){const a=i*half+PI/4,p=v(sin(a)*R,.05,cos(a)*R),q=v(sin(a)*.06,min(1.15,top),cos(a)*.06),L=8;for(let k=0;k<L;k++){const t=(k+.5)/L,c=v(lerp(p.x,q.x,t),lerp(p.y,q.y,t),lerp(p.z,q.z,t));m.oval(c,k%2?.012:.024,.084,k%2?.024:.012,iron,5,3,M.metal)}}
 m.oval(v(0,min(1.15,top),0),.08,.05,.08,iron,8,5,M.metal);m.rod(v(0,min(1.15,top),0),v(0,high-y-.1,0),.018,.018,iron,6,M.metal)
 for(let i=0;i<n;i++){const a=(i+.5)*TAU/n,X=sin(a)*R,Q=cos(a)*R;turned(m,v(X,.05,Q),[[0,.02],[.03,.022],[.045,.065],[.06,.068]],9,iron,{k:M.metal,size:1});wick(m,X,.1,Q,.15,.026)}
})}
// Leaded panes in a stone frame; the evening stands behind them.
export function lattice(m,x,y,z,yaw,w,h){m.local(at(v(x,y,z),yaw),()=>{
 const a=w/2,A=X=>h+a*1.2*Math.sqrt(max(0,1-(X/a)**2)),N=8;for(let i=0;i<N;i++){const x0=-a+i*w/N,x1=x0+w/N,k=6;for(let j=0;j<k;j++){const y0=X=>A(X)*j/k,y1=X=>A(X)*(j+1)/k;m.face(v(x0,y0(x0),.01),v(x1,y0(x1),.01),v(x1,y1(x1),.01),v(x0,y1(x0),.01),tint(0x9fc0dc,.62+.3*j/k+.12*((i*3+j*5)%4)/4),M.outlook,Z)}}
 for(let i=-7;i<=7;i++)for(const s of [-1,1]){let p=null;for(let t=0;t<=22;t++){const X=-a+w*t/22,Y=s*X*1.35+i*.27+h*.62,on=Y>0&&Y<A(X);if(on){const q=v(X,Y,.022);if(!p)p=[q,q];p[1]=q}if((!on||t===22)&&p){if(p[0]!==p[1])m.rod(p[0],p[1],.007,.007,0x33343a,4,M.metal);p=null}}}
 for(let i=0;i<9;i++){const t=(i+.5)*PI/9;m.local(at(v(cos(t)*(a+.09),h+sin(t)*(a*1.2+.09),.06),0,0,t-half),()=>block(m,v(),a*PI/9*1.12,.22,.2,tint(pale,.9+.16*(i%2)),S.ashlar,{shift:i*.2}))}
 for(const s of [-1,1])block(m,v(s*(a+.1),h/2,.06),.2,h,.2,pale,S.ashlar);block(m,v(0,-.07,.1),w+.6,.14,.32,pale,S.ashlar);block(m,v(0,h*.62,.03),.05,h*1.24,.05,pale,S.ashlar)
})}
export function diningHall(m,r,far){
 const {x0,x1,z0,z1,top,fire}=HALL,X=(x0+x1)/2,Q=(z0+z1)/2,w=x1-x0,d=z1-z0,q=far?1.6:.75
 // Floor and the boards above.
 const n=Math.ceil(w/q),k=Math.ceil(d/q);for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=lerp(x0,x1,i/n),b=lerp(x0,x1,(i+1)/n),e=lerp(z0,z1,j/k),f=lerp(z0,z1,(j+1)/k);face(m,[v(a,.012,f),v(b,.012,f),v(b,.012,e),v(a,.012,e)],0xa8a29a,S.ashlar,UP,{size:4});face(m,[v(a,top-.04,e),v(b,top-.04,e),v(b,top-.04,f),v(a,top-.04,f)],0x7a563a,S.plank,v(0,-1,0))}
 // Masonry on all four sides.
 m.local(at(v(x0+.03,0,Q),half),()=>lining(m,-d/2,d/2,top,[],S.castle,stone,q));m.local(at(v(x1-.03,0,Q),-half),()=>lining(m,-d/2,d/2,top,[[-4.6-Q,.95,2]],S.castle,stone,q))
 m.local(at(v(X,0,z0+.03)),()=>lining(m,-w/2,w/2,top,[[HALL.guard-X,.8,1.9]],S.castle,stone,q));m.local(at(v(X,0,z1-.03),PI),()=>lining(m,-w/2,w/2,top,[[X-HALL.kitchen,.8,1.9]],S.castle,stone,q))
 // Two arches cross the hall on half columns, with a beam between every pair.
 for(const z of [-3.55,1.35]){for(const s of [-1,1])column(m,s<0?x0+.03:x1-.03,z,3.1,.36,PI,s<0?0:PI);arch(m,v(x0+.2,3.08,z),v(x1-.2,3.08,z),1.72,.5,.42);if(!far)for(let i=0;i<8;i++){const t0=i/8,t1=(i+1)/8,A=t=>3.3+1.72*sin(t*PI)**.8;for(const s of [-1,1])face(m,[v(lerp(x0,x1,t0),min(top,A(t0)),z+s*.17),v(lerp(x0,x1,t1),min(top,A(t1)),z+s*.17),v(lerp(x0,x1,t1),top,z+s*.17),v(lerp(x0,x1,t0),top,z+s*.17)],tint(stone,.95),S.castle,v(0,0,s))}}
 for(let i=0;i<(far?4:9);i++)block(m,v(X,top-.17,lerp(z0+.3,z1-.3,i/(far?3:8))),w,.24,.22,tint(oak,.7),S.beam,{grain:'x',shift:i*.37})
 m.local(at(v(fire[0]+.02,0,fire[1]),half),()=>hearth(m,far))
 lattice(m,x0+.05,1.75,-4.55,half,.78,1.25);lattice(m,x0+.05,1.75,2.35,half,.78,1.25);for(const x of [-12.6,-10.4])lattice(m,x,1.75,z0+.05,0,.8,1.3)
 
}
// The banner on the inner wall and everything that hangs or stands for good.
export function diningLights(m,r){
 const [x,z]=HALL.table;ringLight(m,x,3.35,z+1.35,.72,10);ringLight(m,x,3.35,z-1.35,.72,10)
 m.local(at(v(HALL.x1-.06,4.4,-1.1),-half),()=>lionBanner(m,0,0,0,1.15,2.6,r))
 // Stone stands with thick candles beside the hearth and the arches.
 for(const [a,b] of [[-13.0,-3.1],[-13.0,.9],[-6.6,-2.9],[-6.6,1.95]]){turned(m,v(a,0,b),[[0,.2],[.08,.2],[.12,.14],[.7,.11],[.78,.17],[.86,.19]],12,pale,S.ashlar);for(const [i,h] of [[0,.22],[1,.15],[2,.11]])wick(m,a+.07*sin(i*2.1),.86,b+.07*cos(i*2.1),h,.034)}
}
export function layFeast(m,r){
 const [x,z,l]=HALL.table;drop(m,'feast:'+l,v(x,.012,z));for(const s of [-1,1])for(const e of [-1,1])drop(m,'form:2.4',v(x+s*.93,.012,z+e*1.28));for(const s of [-1,1])drop(m,'seat',v(x,.012,z+s*(l/2+.52)),s>0?PI:0)
 drop(m,'seat',v(-13.6,.012,1.45),half);drop(m,'seat',v(-13.6,.012,-3.75),half)
 const y=.824;for(let i=0;i<6;i++){const q=z-l/2+.5+i*(l-1)/5;for(const s of [-1,1]){drop(m,'platter',v(x+s*.4,y,q));drop(m,'goblet',v(x+s*.31,y,q+.23))}}
 for(let i=0;i<5;i++){const q=z-l/2+.62+i*(l-1.24)/4;drop(m,'branch:'+(i%2?3:1),v(x,y,q),half);if(i<4){const u=q+(l-1.24)/8;if(i%2)drop(m,'loaf',v(x,y,u),.6);else drop(m,'jug',v(x+.05,y,u));}}
}
