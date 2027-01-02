import {sin,cos,abs,min,max,hypot,floor,clamp,hash,PI,TAU} from './core'
import {outside,region,lakesAround,sitesAround,siteBy,woods,lakeEdge} from './beyond'
import {river,shore,trail,gladePath,villageBuildings} from './layout'
import {homes,LONE,HOSPITAL,ACADEMY} from './places'
import {baseH} from './terrain'
import mapURL from '../art/book/map.webp'
// The map of the wide country. The traveller draws it by walking: only what has
// been seen is inked in, and places get their names when somebody reaches them.
const STAGES=10,CELL=120,key=(x,z)=>floor(x/CELL)+','+floor(z/CELL)
export function stepAtlas(w){
 const s=w.s,p=w.p;if(s.zone||p.away||w.number%45)return
 if(outside(p.x,p.z)<-30)return
 const a=s.atlas??={seen:[],found:[]},k=key(p.x,p.z);if(!a.seen.includes(k)){a.seen.push(k);if(a.seen.length>900)a.seen.shift()}
 for(const q of sitesAround(p.x,p.z,20))if(!a.found.includes(q.id)&&hypot(q.x-p.x,q.z-p.z)<q.R+16){a.found.push(q.id);w.event('found place',q.id);if(!w.silent&&(q.kind==='hamlet'||q.kind==='farm'))w.say(q.name+' · now on your map',2.6)}
}
export const foundSites=s=>(s.atlas?.found||[]).map(id=>siteBy(...id.slice(4).split(',').map(Number))).filter(Boolean)
const OLD=[['Bellwick',0,4],['High Court',0,-80],['Saltmere',150,4],['Frosthold',-126,-128]]
// ---- the painting of the Vale: where on it any point of the world lies, 0 to 1 from the left and the
// top. It was taken from the south without perspective and then painted over, so one formula will do.
const SEEN={x0:-180,x1:200,u0:-95,u1:158.333},LEAN=.93
export const onMap=(x,z,y=baseH(x,z,0))=>[(x-SEEN.x0)/(SEEN.x1-SEEN.x0),(SEEN.u1-y*Math.cos(LEAN)+z*sin(LEAN))/(SEEN.u1-SEEN.u0)]
// The other way round: which land lies under a point of the painting. High ground hides what is
// behind it, so the first ground is taken that one meets coming from the south.
export function fromMap(X,Y){
 const x=SEEN.x0+X*(SEEN.x1-SEEN.x0),v=SEEN.u1-Y*(SEEN.u1-SEEN.u0),up=z=>baseH(x,z,0)*Math.cos(LEAN)-z*sin(LEAN);let z=150,a=up(z);for(;z>-240;z-=2){const b=up(z-2);if(a<=v&&b>=v)return [x,z-2*(b>a?(v-a)/(b-a):0)];a=b}return [x,-v/sin(LEAN)]
}
// The part of the painting that is shown, and which land its corners are taken for.
const U0=22,V0=18,U1=1076,V1=714,PAGE=733.3,landX=u=>-180+380*u/1100,landZ=v=>(v/PAGE*253.333-158.333+1.4)/.802
// Which stretch of land fits on the page: everything seen, never too close. The country is seen
// from the south at a slant, like the painting of the Vale: depth is drawn shorter by TILT.
const TILT=.8
export function frame(s,p,A=1.5){
 let x0=-190,x1=210,z0=-170,z1=170;const put=(x,z,m)=>{x0=min(x0,x-m);x1=max(x1,x+m);z0=min(z0,z-m);z1=max(z1,z+m)};for(const k of s.atlas?.seen||[]){const [i,j]=k.split(',').map(Number);put((i+.5)*CELL,(j+.5)*CELL,265)}put(p.x,p.z,230);for(const q of s.villages||[])put(q.x,q.z,120);z0-=(z1-z0)*.12
 const span=max(x1-x0,(z1-z0)*A*TILT,1000),deep=span/A/TILT,cx=(x0+x1)/2,cz=(z0+z1)/2;const at=(x,z)=>[(x-cx+span/2)/span,(z-cz+deep/2)/deep],a=at(landX(U0),landZ(V0)),b=at(landX(U1),landZ(V1)),w=b[0]-a[0],h=b[1]-a[1]
 // Inside the painting places lie where they are painted, heights and all; outside the land is flat.
 const vale=(X,Y)=>[a[0]+(X*1100-U0)/(U1-U0)*w,a[1]+(Y*PAGE-V0)/(V1-V0)*h],spot=(x,z)=>{const [X,Y]=onMap(x,z),u=X*1100,v=Y*PAGE;return u>U0+6&&u<U1-6&&v>V0+6&&v<V1-6&&outside(x,z)<12?vale(X,Y):at(x,z)}
 const from=(u,v)=>{const X=((u-a[0])/w*(U1-U0)+U0)/1100,Y=((v-a[1])/h*(V1-V0)+V0)/PAGE;return X*1100>U0+6&&X*1100<U1-6&&Y*PAGE>V0+6&&Y*PAGE<V1-6?fromMap(X,Y):[cx-span/2+u*span,cz-deep/2+v*deep]}
 const c0=vale(0,0),c1=vale(1,1);return {x:cx-span/2,z:cz-deep/2,span,deep,A,at,spot,from,page:[c0[0],c0[1],c1[0]-c0[0],c1[1]-c0[1]]}
}
// ------------------------------------------------------------- the paint box
// Everything on this map is cut out of the painting of the Vale (book.js): x, y, half width and
// half height as they lie in a copy of it 1100 wide. So near and far country are one picture.
const FINE=4096/1100,ART=2048/1100,BOX={
 orange:[[777,571,17],[848,633,16],[764,592,20],[323,131,20],[151,216,18],[40,210,19],[75,682,18],[723,234,18]],
 gold:[[708,596,14],[799,602,24],[748,611,16],[552,338,18],[808,297,21],[638,338,19],[754,182,17],[97,194,16]],
 green:[[746,551,16],[620,526,19],[597,409,16],[259,566,18],[590,408,18],[675,262,14]],
 pine:[[168,580,16],[121,586,15],[223,639,16],[283,601,17],[204,629,15],[826,568,14],[723,587,14],[850,578,9]],
 birch:[[77,585,15],[89,617,14],[60,600,14],[60,470,14]],
 deep:[[200,330,28],[300,330,28],[370,290,26],[180,470,26],[330,420,26]],
 snow:[[60,110,20],[250,60,17],[100,160,18],[40,70,17],[205,150,17]],
 rock:[[640,235,27],[655,205,22],[985,330,22],[1012,235,20],[560,262,20]],
 grass:[[905,270,20],[935,320,18],[860,150,16],[950,240,16],[905,215,14]],
 sea:[[1046,60,17],[1054,105,19],[1056,140,18],[1060,175,15],[1062,640,14]],
 sand:[[960,522,20],[915,508,16],[985,440,14]],blossom:[[773,550,12]]
},HOUSES={barn:[653,475.5,17,14],shed:[658,505,17,14.5],hut:[500,446.5,11.5,11],red:[590,447,13.5,11],brown:[554,502,12.5,12.5],sod:[494,497,11,8.5],church:[551,440,20,27],tower:[804,530,12.5,23],keep:[495,421,11.5,15],mill:[707,519,14,17],field:[725.5,480,39,22],school:[667,561,33,44],tents:[377,491,23,15],stones:[618,569,19.5,14.5]}
let art=null;const cuts=new Map(),later=[]
export function paints(){if(art||typeof Image==='undefined')return art?.done?art:null;art=new Image();art.onload=()=>{art.done=true;for(const f of later.splice(0))f()};art.src=mapURL;return null}
if(typeof __TEST__!=='undefined'&&__TEST__)paints()
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=max(1,Math.round(w));c.height=max(1,Math.round(h));return c}
// One piece with a soft rim. hard: a house keeps its walls and only loses its corners.
function cut([x,y,a,b=a],hard){
 const k=x+','+y;let q=cuts.get(k);if(q)return q;const W=2*a*FINE,H=2*b*FINE;q=sheet(W,H);const c=q.getContext('2d');c.drawImage(art,(x-a)*FINE,(y-b)*FINE,W,H,0,0,W,H);c.globalCompositeOperation='destination-in'
 if(hard){c.filter='blur(2px)';c.beginPath();c.roundRect?c.roundRect(4,4,W-8,H-8,hard*2):c.rect(4,4,W-8,H-8);c.fill();c.filter='none'}
 else{c.setTransform(W/2,0,0,H/2,W/2,H/2);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(.7,'#000');g.addColorStop(.86,'rgba(0,0,0,.72)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2)}
 cuts.set(k,q);return q
}
let last=null
const fallen=(s,id)=>{const q=s.ruins?.['0'+id];return !!q&&(q.fallen||(q.lost?.length||0)>50)}
// What the traveller has built, gathered into heaps of neighbours: a cabin is one sign on the map.
const ownWorks=s=>{const l=[];for(const q of s.works?.list||[]){const x=(q.a[0]??q.a.x)||0,z=(q.a[2]??q.a.z)||0;let o=l.find(o=>hypot(o.x/o.n-x,o.z/o.n-z)<9);if(!o)l.push(o={x:0,z:0,n:0});o.x+=x;o.z+=z;o.n++}return l.filter(o=>o.n>=5).map(o=>({x:o.x/o.n,z:o.z/o.n,n:o.n}))}
// The sheet is always thought of as 2048 points wide. part = {u0,v0,u1,v1,w,h} asks for a piece of it, drawn
// anew with w x h points of its own, so that what one holds close to the eye is as fine as the screen.
export function ink(canvas,s,f,part=null){
 const W=2048,H=Math.round(2048/f.A),{u0,v0,u1,v1}=part||{u0:0,v0:0,u1:1,v1:1},cw=canvas.width=part?part.w:W,ch=canvas.height=part?part.h:H,S=cw/((u1-u0)*W),c=canvas.getContext('2d'),put0=c=>{c.setTransform(S,0,0,ch/((v1-v0)*H),-u0*W*S,-v0*ch/(v1-v0));c.imageSmoothingQuality='high'}
 const B0=s.built||[],ruined=[...homes,...LONE,...villageBuildings,...B0].filter(o=>o.id&&fallen(s,o.id)),mine=ownWorks(s)
 const sign=[f.x,f.z,f.span,f.A,(s.atlas?.seen||[]).length,(s.atlas?.found||[]).length,(s.villages||[]).length,(s.farms||[]).length].map(x=>Math.round(x*10)).join()+B0.map(b=>b.stage>=STAGES?'h':b.stage>4?'f':'g').join('')+'/'+ruined.map(o=>o.id)+'/'+mine.map(o=>Math.round(o.x)+':'+Math.round(o.z))
 if(!part&&last?.sign===sign){c.drawImage(last.page,0,0);return}
 put0(c);paper(c,W,H);if(!paints()){later.push(()=>canvas.isConnected&&ink(canvas,s,f,part));return}
 // Only what can be seen on this piece is drawn.
 const see={x0:u0*W-90,x1:u1*W+90,y0:v0*H-90,y1:v1*H+90},from=(a,step)=>max(0,floor(a/step)),seenAt=(X,Y)=>X>see.x0&&X<see.x1&&Y>see.y0&&Y<see.y1
 const k=W/f.span,ky=k*TILT,seen=new Set(s.atlas?.seen||[]),P=(x,z)=>[(x-f.x)*k,(z-f.z)*ky],pick=(l,h)=>l[floor(h*l.length*.9999)]
 const known=(x,z)=>{const deep=x-shore(z);const out=outside(x,z);if(out<8&&deep<60)return 1;const i=floor(x/CELL),j=floor(z/CELL);let b=9;for(let a=-2;a<=2;a++)for(let d=-2;d<=2;d++)if(seen.has((i+a)+','+(j+d)))b=min(b,hypot(x-(i+a+.5)*CELL,z-(j+d+.5)*CELL)/CELL);let told=0;for(const q of s.villages||[])told=max(told,clamp((112-hypot(x-q.x,z-q.z))/36));return max(told,out<75?clamp(1.4-max(0,deep)/150)*clamp((75-out)/60):0,clamp((1.95-b)*1.6))}
 const land=sheet(cw,ch),g=land.getContext('2d'),q=max(.36,k/5.2*1.2),put=(p,X,Y,z=1,flip=false,hard=0)=>{if(!seenAt(X,Y))return;const m=cut(p,hard),w=m.width*q*z*ART/FINE,h=m.height*q*z*ART/FINE;if(flip){g.save();g.translate(X,Y);g.scale(-1,1);g.drawImage(m,-w/2,-h/2,w,h);g.restore()}else g.drawImage(m,X-w/2,Y-h/2,w,h)}
 put0(g)
 // The ground first: meadow, sand along the coast, and the sea.
 const B=30*q,cols=Math.ceil(W/B)+1,rows=Math.ceil(H/B)+1,hue={plains:'rgba(196,190,88,.3)',autumn:'rgba(176,120,46,.26)',amber:'rgba(206,150,40,.28)',pines:'rgba(28,70,44,.34)',birches:'rgba(170,196,84,.22)',mountains:'rgba(150,146,140,.5)'},coast=[]
 for(let j=from(see.y0,B);j<rows&&j*B<see.y1;j++)for(let i=from(see.x0,B);i<cols&&i*B<see.x1;i++){
  const X=i*B,Y=j*B,x=f.x+X/k,z=f.z+Y/ky;if(known(x,z)<=0)continue;const off=x-shore(z),h=hash(i*7+1,j*3+5)
  if(off>-16)coast.push([X,Y,off,h,i]);else{put(pick(BOX.grass,h),X,Y,1.5,h>.5);const t=outside(x,z)<0?null:hue[region(x,z)];if(t){g.fillStyle=t;g.beginPath();g.arc(X,Y,B*.95,0,TAU);g.fill()}}}
 for(const [X,Y,off,h] of coast)if(off<8)put(pick(BOX.sand,h),X,Y,1.55,h>.5);for(const [X,Y,off,h] of coast)if(off>=-2)put(pick(BOX.sea,h),X+(off<8?B*.4:0),Y,1.6,h>.5)
 const line=(pts,color,width,dash)=>{g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash||[]);g.lineCap=g.lineJoin='round';g.beginPath();pts.forEach(([x,z],i)=>{const [X,Y]=P(x,z);i?g.lineTo(X,Y):g.moveTo(X,Y)});g.stroke();g.setLineDash([])},along=(a,b,g,n=6)=>{const l=[];for(let t=a;t<=b+.01;t+=n)l.push(g(t));return l},x0=f.x-20,x1=f.x+f.span+20,z0=f.z-20,z1=f.z+f.deep+20,wob=(t,a)=>a*(sin(t*.071)+.6*sin(t*.163+2))
 // The coast: wet sand, two lines of surf that never run quite together.
 for(const [o,color,w] of [[-3,'rgba(120,86,48,.35)',7],[3,'rgba(255,255,255,.9)',4.2],[10,'rgba(255,255,255,.55)',2.6],[20,'rgba(220,240,250,.35)',2]])line(along(z0,z1,z=>[shore(z)+o+wob(z*(1+o*.02),2.4),z]),color,max(1.2,w*q*1.6))
 // Water in the land: a dark bank, blue water, light on it.
 const flow=along(x0,min(x1,shore(-24)+6),x=>[x,river(x)]);for(const [color,w] of [['#3a3524',13],['#1c5f93',10.5],['#2f86b8',7],['rgba(190,228,240,.55)',1.6]])line(flow,color,max(w*.36,w*k*.62))
 for(const l of lakesAround((x0+x1)/2,(z0+z1)/2,f.span)){const [X,Y]=P(l.x,l.z);if(X<-60||Y<-60||X>W+60||Y>H+60||known(l.x,l.z)<=0)continue
  const z=max(1,13/(l.r*k)),way=o=>{g.beginPath();for(let i=0;i<=40;i++){const a=i/40*TAU,R=lakeEdge(l,a)*z*k+o;i?g.lineTo(X+sin(a)*R,Y+cos(a)*R*TILT):g.moveTo(X+sin(a)*R,Y+cos(a)*R*TILT)}g.closePath()}
  way(7*q);g.fillStyle='#a58a5a';g.fill();way(2.6*q);g.fillStyle='#4a3a24';g.fill();g.save();way(0);g.clip();const S=cut(BOX.sea[1]),D=l.r*k*z*3.4+24;g.fillStyle='#1d5f90';g.fillRect(X-D,Y-D,2*D,2*D);g.drawImage(S,X-D/2,Y-D/2,D,D);g.restore();way(-3*q);g.strokeStyle='rgba(214,238,246,.5)';g.lineWidth=max(1,1.6*q);g.stroke()}
 for(const pts of [along(max(96,z0),z1,z=>[trail(z)+wob(z,1.6),z]),along(x0,min(-100,x1),x=>[x,gladePath(x)+wob(x,1.6)])])if(pts.length>1)for(const [color,w] of [['rgba(70,48,24,.55)',7.4],['#b98d55',5.4],['#dcb981',3]])line(pts,color,max(w*.5,w*k*.55))
 // Then everything that stands, from the back to the front: woods, rocks and what people built.
 const found=new Set(s.atlas?.found||[]),sites=sitesAround((x0+x1)/2,(z0+z1)/2,f.span).filter(o=>known(o.x,o.z)>.4).map(o=>({...o,P:P(o.x,o.z)})),stand=[]
 const T=24*q*(k<1.1?1.1:1),near=(X,Y)=>sites.some(o=>abs(o.P[0]-X)<(found.has(o.id)?46:16)*q*1.7&&abs(o.P[1]+4*q-Y)<(found.has(o.id)?30:14)*q*1.7)||(s.villages||[]).some(v=>{const [a,b]=P(v.x,v.z);return abs(a-X)<26*k&&abs(b-Y)<24*k})||B0.some(v=>{const [a,b]=P(v.x,v.z);return abs(a-X)<15*q&&abs(b-Y)<15*q}),lakes=lakesAround((x0+x1)/2,(z0+z1)/2,f.span)
 for(let j=from(see.y0,T*.8);j*T*.8<min(H+T,see.y1);j++)for(let i=from(see.x0,T);i*T<min(W+T,see.x1);i++){
  const h=hash(i*3+1,j*5+2),u=hash(j*7+3,i+9),X=(i+(j%2)*.5+(h-.5)*.6)*T,Y=(j+(u-.5)*.6)*T*.8,x=f.x+X/k,z=f.z+Y/ky;if(known(x,z)<=0||x>shore(z)-14||outside(x,z)<-20)continue
  const w=T/k;if(abs(z-river(x))<9+w*.7||z>90&&abs(x-trail(z))<5+w*.6||x<-95&&abs(z-gladePath(x))<5+w*.6||lakes.some(l=>hypot(x-l.x,(z-l.z))<l.r*max(1,13/(l.r*k))*1.12+w*.8)||near(X,Y))continue
  const R=region(x,z),d=woods(x,z);let l=null,o=.92+.42*u
  if(R==='mountains'){l=h<.42?BOX.rock:h<.75?BOX.snow:null;o*=l===BOX.rock?1.25:.95}
  else if(h<(R==='plains'?d*.62:d*1.05+.03))l=R==='autumn'?(u<.55?BOX.orange:u<.75?BOX.gold:BOX.pine):R==='amber'?(u<.72?BOX.gold:BOX.orange):R==='birches'?(u<.6?BOX.birch:BOX.green):R==='plains'?(u<.7?BOX.green:BOX.pine):u<.88?BOX.pine:BOX.green
  if(l)stand.push([Y,()=>put(pick(l,hash(i+31,j*3)),X,Y,o,h*7%1>.5)])}
 const house=(n,X,Y,z=1)=>stand.push([Y+HOUSES[n][3]*q*z*1.2,()=>{g.fillStyle='rgba(28,22,10,.3)';g.beginPath();g.ellipse(X+3*q,Y+HOUSES[n][3]*ART*q*z*.82,HOUSES[n][2]*ART*q*z*1.02,HOUSES[n][3]*ART*q*z*.32,0,0,TAU);g.fill();put(HOUSES[n],X,Y,z,false,n==='stones'||n==='tents'?0:n==='church'||n==='mill'||n==='tower'||n==='keep'?9:5)}])
 for(const o of sites){const [X,Y]=o.P,U=ART*q,h=hash(o.x,o.z);if(!found.has(o.id))continue
  if(o.kind==='hamlet'){const L=['barn','red','hut','brown','shed','sod'],n=floor(h*6);[[0,-15],[-31,-6],[30,-5],[-15,13],[20,14]].forEach(([a,b],i)=>house(L[(n+i)%6],X+a*U,Y+b*U,1.12));if(h>.5)house('church',X-2*U,Y-34*U,.86)}
  else if(o.kind==='farm'){house('field',X+18*U,Y+17*U,.8);house('barn',X-16*U,Y-6*U,1.15);house('mill',X+22*U,Y-13*U,1.05)}
  else house({hut:'hut',camp:'tents',ruin:'tower',stones:'stones'}[o.kind]||'keep',X,Y,1.25)}
 // New villages: the green with its fire, a path to every door, the houses where they really stand,
 // bare timber where somebody is still building, and the fields that go with them.
 const spot=(x,z)=>{const [u,v]=f.spot(x,z);return [u*W,v*H]},scale=k*380/1100/(ART*q),kinds=['hut','brown','red','shed'],isNew=b=>b.stage<STAGES
 const timbers=(X,Y,z)=>{const a=9*ART*q*z,h=8*ART*q*z;g.fillStyle='rgba(120,86,48,.75)';g.beginPath();g.ellipse(X,Y+h*.7,a*1.25,h*.55,0,0,TAU);g.fill();g.lineCap='round';for(const [color,w] of [['#3a2413',2.6],['#c48b4c',1.35]]){g.strokeStyle=color;g.lineWidth=max(.7,w*q*2*z);g.beginPath();for(const e of [-1,0,1]){g.moveTo(X+e*a,Y+h*.7);g.lineTo(X+e*a,Y-h*.25)}g.moveTo(X-a,Y-h*.25);g.lineTo(X+a,Y-h*.25);g.moveTo(X-a,Y+h*.2);g.lineTo(X+a,Y+h*.2);g.moveTo(X-a,Y-h*.25);g.lineTo(X-a*.5,Y-h);g.lineTo(X+a*.5,Y-h);g.lineTo(X+a,Y-h*.25);g.stroke()}}
 const rubble=(X,Y,z)=>{const a=9*ART*q*z;g.fillStyle='rgba(44,32,22,.72)';g.beginPath();g.ellipse(X,Y+a*.3,a*1.35,a*.75,0,0,TAU);g.fill();for(let i=0;i<15;i++){const e=i*2.4,r=a*1.15*Math.sqrt(i/15),x=X+r*sin(e),y=Y+a*.25+r*.5*Math.cos(e),l=a*(.18+.3*hash(i,3));g.save();g.translate(x,y);g.rotate(hash(i,5)*3);g.fillStyle=['#8d8378','#6b4a2c','#a8a095','#4a3422'][i%4];g.strokeStyle='#241810';g.lineWidth=max(.5,q*z);g.beginPath();g.rect(-l,-l*.3,2*l,l*.6);g.fill();g.stroke();g.restore()}}
 const inside1=(x,z)=>{const [a,b]=f.at(x,z),[c,d]=f.spot(x,z);return a!==c||b!==d},late=[],add=(x,z,draw)=>{const [X,Y]=spot(x,z);if(seenAt(X,Y))(inside1(x,z)?late:stand).push([Y,()=>draw(X,Y,inside1(x,z)?scale*1.05:1)])}
 const into=(n,X,Y,z)=>{g.fillStyle='rgba(28,22,10,.32)';g.beginPath();g.ellipse(X+2*q*z,Y+HOUSES[n][3]*ART*q*z*.8,HOUSES[n][2]*ART*q*z,HOUSES[n][3]*ART*q*z*.3,0,0,TAU);g.fill();put(HOUSES[n],X,Y,z,false,n==='field'||n==='school'?4:n==='church'||n==='tower'?9:5)}
 for(const v of s.villages||[]){const [X,Y]=P(v.x,v.z);if(!seenAt(X,Y))continue;g.fillStyle='rgba(168,132,82,.55)';g.beginPath();g.ellipse(X,Y,6.5*k,5*k,0,0,TAU);g.fill();for(const b of B0)if(b.village===v.id)line([[v.x,v.z],[(v.x+b.x)/2+2*sin(b.x),(v.z+b.z)/2],[b.x+sin(b.angle)*3,b.z+Math.cos(b.angle)*3]],'rgba(184,146,92,.9)',max(1.6,1.5*k));g.fillStyle='#e8742a';g.beginPath();g.arc(X,Y,max(1.6,.8*k),0,TAU);g.fill();g.fillStyle='#ffd873';g.beginPath();g.arc(X,Y,max(.8,.4*k),0,TAU);g.fill()}
 for(const o of s.farms||[])add(o.x,o.z,(X,Y,z)=>into('field',X,Y,z*.36))
 B0.forEach((b,i)=>add(b.x,b.z,(X,Y,z)=>fallen(s,b.id)?rubble(X,Y,z):isNew(b)?timbers(X,Y,z):into(kinds[(i*7+b.id.length)%4],X,Y,z)))
 for(const o of ruined)if(!B0.includes(o))add(o.x,o.z,(X,Y,z)=>rubble(X,Y,z*1.25))
 for(const o of mine)add(o.x,o.z,(X,Y,z)=>{into('hut',X,Y,z*1.05);const a=ART*q*z;g.strokeStyle='#2a170c';g.lineWidth=max(1,.9*a);g.beginPath();g.moveTo(X+9*a,Y-2*a);g.lineTo(X+9*a,Y-20*a);g.stroke();g.fillStyle='#c22a1c';g.beginPath();g.moveTo(X+9*a,Y-20*a);g.lineTo(X+19*a,Y-16.500*a);g.lineTo(X+9*a,Y-13*a);g.fill()})
 add(ACADEMY.x,ACADEMY.z,(X,Y,z)=>into('school',X,Y,z*1.15));add(HOSPITAL.x,HOSPITAL.z,(X,Y,z)=>into('church',X,Y,z*.95))
 stand.sort((a,b)=>a[0]-b[0]);for(const e of stand)e[1]()
 // The Vale itself is the painting, with an edge that runs into the country round it.
 {const a=P(landX(U0),landZ(V0)),b=P(landX(U1),landZ(V1)),w=b[0]-a[0],h=b[1]-a[1],m=sheet(cw,ch),t=m.getContext('2d');put0(t);t.drawImage(art,U0*FINE,V0*FINE,(U1-U0)*FINE,(V1-V0)*FINE,a[0],a[1],w,h);t.globalCompositeOperation='destination-out'
  const e=max(7,w*.035);for(let i=0;i<260;i++){const r=e*(.5+.8*hash(i,3)),on=hash(i,8)*2*(w+h);let x,y;if(on<w)[x,y]=[on,0];else if(on<w+h)[x,y]=[w,on-w];else if(on<2*w+h)[x,y]=[on-w-h,h];else[x,y]=[0,on-2*w-h];x+=a[0];y+=a[1];if(x+r<see.x0||x-r>see.x1||y+r<see.y0||y-r>see.y1)continue;const c0=t.createRadialGradient(x,y,r*.35,x,y,r);c0.addColorStop(0,'#000');c0.addColorStop(1,'rgba(0,0,0,0)');t.fillStyle=c0;t.fillRect(x-r,y-r,2*r,2*r)}g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(m,0,0);g.restore()}
 late.sort((a,b)=>a[0]-b[0]);for(const e of late)e[1]()
 // What has only been heard of: a question in red ink.
 g.textAlign='center';for(const o of sites)if(!found.has(o.id)){const [X,Y]=o.P;g.font='italic '+Math.round(30*max(.8,q*1.6))+'px Fell,serif';g.lineWidth=5;g.strokeStyle='#f3e2b8';g.strokeText('?',X,Y+9);g.fillStyle='#96210f';g.fillText('?',X,Y+9)}
 // Only what has been seen stays, with a torn, uneven edge.
 const Q=10,mw=Math.ceil(W/Q)+1,mh=Math.ceil(H/Q)+1;let mask=last?.sign===sign?last.mask:null;if(!mask){mask=sheet(mw,mh);const mc=mask.getContext('2d'),im=mc.createImageData(mw,mh);for(let j=0;j<mh;j++)for(let i=0;i<mw;i++){const x=f.x+i*Q/k,z=f.z+j*Q/ky,a=known(x,z),n=sin(i*.31+sin(j*.23)*2)*.12+sin(j*.37+sin(i*.19)*2.4)*.12+(hash(i,j)-.5)*.22;im.data[(j*mw+i)*4+3]=255*clamp((a+n-.36)*3.2)}mc.putImageData(im,0,0)}
 g.globalCompositeOperation='destination-in';g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(mask,0,0,mw*Q,mh*Q);g.globalCompositeOperation='source-over'
 c.save();c.setTransform(1,0,0,1,0,0);c.shadowColor='rgba(74,44,16,.85)';c.shadowBlur=min(60,26*S);c.drawImage(land,0,0);if(!part){c.shadowBlur=7;c.drawImage(land,0,0)}c.restore()
 rose(c,W,H);if(!part){last={sign,mask,page:sheet(W,H)};last.page.getContext('2d').drawImage(canvas,0,0)}
}
// Old paper: stains, fibres, darker towards the edge.
function paper(c,W,H){
 c.fillStyle='#e6cf9c';c.fillRect(0,0,W,H);for(let i=0;i<210;i++){const x=W*hash(i,1),y=H*hash(i,2),r=50+250*hash(i,3),g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hash(i,4)<.5?'rgba(142,92,40,.09)':'rgba(255,246,214,.15)');g.addColorStop(1,'rgba(200,160,90,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
 c.lineWidth=1;for(let i=0;i<900;i++){const x=W*hash(i,11),y=H*hash(i,12),l=6+26*hash(i,13),a=(hash(i,14)-.5)*.9;c.strokeStyle=hash(i,15)<.5?'rgba(120,80,36,.1)':'rgba(255,250,226,.16)';c.beginPath();c.moveTo(x,y);c.lineTo(x+l*Math.cos(a),y+l*sin(a));c.stroke()}
 const v=c.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,W*.62);v.addColorStop(0,'rgba(90,52,18,0)');v.addColorStop(1,'rgba(90,52,18,.34)');c.fillStyle=v;c.fillRect(0,0,W,H)
}
function rose(c,W,H){
 c.save();c.translate(118,132);c.fillStyle='rgba(243,226,184,.82)';c.beginPath();c.arc(0,0,74,0,TAU);c.fill();c.strokeStyle='#5e3416';c.lineWidth=2.4;for(const r of [74,68,30]){c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.lineWidth=1.3}
 for(let i=0;i<32;i++){c.save();c.rotate(i*TAU/32);c.beginPath();c.moveTo(0,-68);c.lineTo(0,i%4?-63:-58);c.stroke();c.restore()}
 for(const [n,r,w] of [[4,46,9],[4,64,12]])for(let i=0;i<n;i++){c.save();c.rotate(i*PI/2+(r===46?PI/4:0));for(const e of [-1,1]){c.beginPath();c.moveTo(0,-r);c.lineTo(e*w,-w);c.lineTo(0,0);c.closePath();c.fillStyle=e<0?(r===64&&!i?'#a3291a':'#5e3416'):'#f3e2b8';c.fill();c.stroke()}c.restore()}
 c.restore();c.fillStyle='#5e3416';c.font='34px Fell,serif';c.textAlign='center';c.fillText('N',118,48)
 c.strokeStyle='#6b3f1e';c.lineWidth=5;c.strokeRect(17,17,W-34,H-34);c.lineWidth=1.6;c.strokeRect(27,27,W-54,H-54);c.fillStyle='#6b3f1e';for(const [x,y] of [[22,22],[W-22,22],[22,H-22],[W-22,H-22]]){c.save();c.translate(x,y);c.rotate(PI/4);c.fillRect(-9,-9,18,18);c.restore()}
}
export const OLDPLACES=OLD
