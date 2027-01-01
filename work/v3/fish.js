import {v,at,mul,sin,cos,abs,min,max,clamp,lerp,smooth,floor,hypot,rng,noise,rgb,PI,TAU,Matrix4} from './core'
import {Mesh,MAT as M} from './mesh'
import {pair} from './sculpt'
// Everything that swims. A fish is one skin on a spine of seven joints: nose +z, joint 0 in
// the snout, joint 6 at the root of the tail fin. The outline is given at a few places
// between nose (0) and tail (1), the coat is painted into the corners. Whales bend up and
// down, eels in long waves, rays beat their wings. All sizes are real, in metres.
export const JOINTS=7
const P={ // [place, height above the middle, below, half width], as parts of the length
 trout:[[0,.014,.016,.014],[.012,.022,.025,.021],[.04,.037,.039,.032],[.12,.062,.062,.05],[.26,.09,.094,.064],[.42,.1,.108,.066],[.6,.078,.082,.048],[.76,.05,.05,.026],[.9,.034,.034,.013],[1,.036,.036,.006]],
 deep:[[0,.016,.018,.016],[.012,.027,.028,.023],[.05,.056,.052,.038],[.14,.11,.092,.058],[.28,.168,.146,.076],[.42,.182,.164,.076],[.58,.14,.128,.056],[.74,.076,.072,.03],[.88,.044,.044,.014],[1,.05,.05,.006]],
 long:[[0,.01,.016,.026],[.06,.022,.024,.03],[.16,.042,.04,.036],[.3,.058,.06,.044],[.5,.062,.068,.046],[.68,.058,.06,.036],[.8,.044,.044,.022],[.91,.026,.026,.011],[1,.03,.03,.005]],
 torpedo:[[0,.01,.012,.011],[.014,.021,.022,.019],[.06,.05,.048,.04],[.18,.09,.088,.072],[.34,.118,.12,.09],[.5,.112,.114,.082],[.68,.074,.074,.05],[.84,.034,.032,.024],[.94,.014,.014,.016],[1,.016,.016,.008]],
 shark:[[0,.008,.008,.014],[.012,.016,.013,.027],[.05,.03,.022,.046],[.13,.056,.05,.07],[.26,.088,.076,.082],[.42,.092,.08,.076],[.6,.064,.056,.05],[.78,.036,.032,.026],[.92,.022,.02,.015],[1,.024,.022,.007]],
 eel:[[0,.006,.008,.008],[.03,.014,.014,.014],[.08,.02,.02,.018],[.2,.024,.026,.02],[.4,.025,.028,.02],[.6,.024,.027,.018],[.8,.02,.022,.012],[.93,.012,.014,.006],[1,.003,.003,.002]],
 wels:[[0,.012,.014,.05],[.05,.036,.036,.082],[.13,.058,.066,.094],[.22,.064,.086,.086],[.36,.06,.082,.066],[.55,.05,.056,.04],[.75,.036,.038,.022],[.9,.024,.026,.011],[1,.02,.02,.004]],
 whale:[[0,.008,.012,.02],[.05,.036,.05,.056],[.14,.064,.09,.084],[.27,.086,.112,.1],[.42,.088,.1,.094],[.6,.064,.062,.062],[.78,.036,.034,.032],[.92,.018,.017,.018],[1,.012,.012,.012]],
 dolphin:[[0,.008,.012,.014],[.05,.016,.018,.02],[.095,.024,.024,.026],[.125,.06,.036,.046],[.2,.082,.066,.068],[.34,.1,.096,.084],[.5,.092,.086,.074],[.68,.056,.052,.044],[.85,.03,.026,.02],[1,.014,.014,.01]]
}
const mixc=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k),C=h=>{const c=rgb(h);return [c[0],c[1],c[2]]},hsh=(a,b=0)=>{const x=sin(a*127.1+b*311.7)*43758.5453;return x-floor(x)}
// ---- coats: u from nose to tail, a from the back (0) to the belly (pi), s the side
const blot=(u,a,s,n,size,seed)=>{let k=0;for(let i=0;i<n;i++){const U=.14+.78*hsh(i,seed+s*3),A=hsh(i*1.7,seed+s*5)*1.7,d=hypot((u-U)*1.0,(a-A)*.11);k=max(k,1-smooth(size*.55,size,d))}return k}
export const coats={
 plain:()=>0,
 bars:(n,w)=>(u,a)=>smooth(1-w,1-w*.35,sin(u*n*TAU))*smooth(2.2,1.3,a)*smooth(.16,.26,u)*(1-smooth(.86,.95,u)),
 mackerel:(u,a)=>smooth(.1,.5,sin(u*92+sin(a*5+u*13)*1.9))*smooth(1.45,1.0,a)*smooth(.16,.24,u),
 pike:(u,a,s)=>{const row=floor(a*4.2),o=hsh(row,3),x=(u*17+o*2+row*.5)%1;return smooth(.34,.1,abs(x-.5)*1.05)*smooth(.42,.2,abs(a*4.2-row-.5)*.8)*smooth(.15,.25,u)*(1-smooth(2.3,2.7,a))},
 marble:(u,a,s)=>smooth(.5,.72,noise(u*15+7,a*2.6+s*4)*.65+.35*noise(u*37,a*6+s*9)),
 speckle:(u,a,s)=>blot(u,a,s,58,.0135,3)
}
// ---- one skin
function body(m,q,n,rings){
 const L=q.L,prof=P[q.form],F=q.fat||1,W=(q.wide||1)*F,hi=q.high||1,at0=u=>{let i=1;while(i<prof.length-1&&prof[i][0]<u)i++;const a=prof[i-1],b=prof[i],k=clamp((u-a[0])/(b[0]-a[0])),s=k*k*(3-2*k)*.55+k*.45;return [lerp(a[1],b[1],s)*F*hi,lerp(a[2],b[2],s)*F*hi,lerp(a[3],b[3],s)*W].map(x=>x*L)}
 const back=C(q.back),side=C(q.side),belly=C(q.belly),mark=C(q.mark??q.back),second=q.mark2!=null&&C(q.mark2),pat=q.coat||coats.plain
 for(let j=0;j<=rings;j++){
  const u=(j/rings)**.86,[t,b,w]=at0(u),z=L*(.5-u),B=boneAt(u)
  for(let i=0;i<=n;i++){
   const A=TAU*i/n,s=A>PI?-1:1,a=A>PI?TAU-A:A,sx=sin(A),cy=cos(A),x=sx*w*(q.box?abs(sx)**-.25:1),y=cy>0?cy*t:cy*b
   let c=a<1.25?mixc(back,side,smooth(q.edge?.95:.35,1.25,a)):mixc(side,belly,smooth(1.35,q.low??2.2,a));const k=pat(u,a,s);if(k>0)c=mixc(c,mark,k*(q.strength??.8));if(second){const e=(q.coat2||coats.plain)(u,a,s);if(e>0)c=mixc(c,second,e)}
   // A stripe along the flank, a line for the gills, a darker mouth.
   if(q.stripe!=null)c=mixc(c,C(q.stripe),smooth(.24,.08,abs(a-1.42))*smooth(.1,.2,u)*(q.stripeK??.8));const g=q.gill??.2;if(!q.whale&&!q.gills&&abs(u-g-.025*sin(a))<.009&&a>.6&&a<2.5)c=c.map(x=>x*.74);if(!q.whale&&u<g&&u>.05)c=c.map(x=>x*(1-.1*(1-smooth(0,.12,abs(u-g*.75)))));
   const jaw=q.jaw??.09;if(u<jaw&&abs(a-(q.mouth??1.95))<.16)c=c.map(x=>x*.4)
   const scale=q.scales?1+q.scales*(hsh(j*3.1+(i%2),i)-.5):1+.05*(hsh(j,i)-.5);c=c.map(x=>x*scale)
   m.vertex(v(x,y+(q.arch||0)*L*sin(PI*u),z),v(sx/max(.2,w/((t+b)/2)),cy,0).normalize(),c,q.skin??M.skin,1,B)
   if(j&&i){const k=m.count-1,N=n+1;m.i.push(k-N-1,k-1,k,k-N-1,k,k-N)}
  }
 }
 return at0
}
const hex=c=>c
const boneAt=u=>{const s=clamp(u)*(JOINTS-1),i=min(JOINTS-2,floor(s));return pair(i,i+1,s-i)}
// ---- fins are thin sheets with rays, fixed along a line of the body
function fin(m,q,at0,o){
 const L=q.L,n=o.n||8,[u0,u1]=o.u,rows=[],c0=C(o.c??q.fin),c1=C(o.tip??o.c??q.fin)
 for(let i=0;i<=n;i++){const f=i/n,u=lerp(u0,u1,f),[t,b]=at0(u),y=o.under?-b*.94:t*.94,h=o.h*L*o.shape(f),B=boneAt(min(1,u)),spike=o.spiny?(i%2?.72:1):1;rows.push([v(0,y+(q.arch||0)*L*sin(PI*u),L*(.5-u)),v(0,(o.under?-1:1)*h*spike,-h*(o.sweep??.55)),B,boneAt(min(1,u+.05))])}
 for(let k=0;k<n;k++)for(let r=0;r<2;r++){const [A,a,Ba,Bb]=rows[k],[D,d,Bc,Bd]=rows[k+1],p=(X,x,e)=>v(X.x,X.y+x.y*e,X.z+x.z*e),e0=r/2,e1=(r+1)/2,col=e=>hex(mixc(c0,c1,e).map(x=>x*(k%2?.86:1.06))),i=m.count;m.vertex(p(A,a,e0),v(1,.2,0).normalize(),col(e0),M.skin,1,Ba);m.vertex(p(D,d,e0),v(1,.2,0).normalize(),col(e0),M.skin,1,Bc);m.vertex(p(D,d,e1),v(1,.2,0).normalize(),col(e1),M.skin,1,Bd);m.vertex(p(A,a,e1),v(1,.2,0).normalize(),col(e1),M.skin,1,Bb);m.i.push(i,i+1,i+2,i,i+2,i+3)}
}
const shapes={sail:f=>sin(PI*min(1,f*1.15+.02))**.6*(1-.45*f),tri:f=>f<.28?f/.28:(1-f)/.72*.9+.04,low:f=>sin(PI*f)**.4,spiny:f=>sin(PI*(f*.88+.08))**.55,falcate:f=>f<.42?(f/.42)**.8:((1-f)/.58)**1.9}
// The tail fin: lobes above and below, forked, crescent, round or pointed. Flat for whales.
function tail(m,q,o){
 const L=q.L,z=-L*.5,n=10,c0=C(o.c??q.fin),c1=C(o.tip??o.c??q.fin),B=pair(6,6,0),pt=(f,e)=>{const s=f*2-1,a=abs(s),H=o.h*L*(s<0?(o.low??1):1),len=o.l*L*(o.kind==='fork'?.45+.75*a**1.3:o.kind==='moon'?.24+.95*a**1.7:o.kind==='point'?1-.75*a**1.6:o.kind==='up'?(s>0?.3+1.1*a:.34+.32*a):1-.22*a*a),y=s*H*(.24+.76*e),Z=z+.012*L-len*e;return o.flat?v(y,0,Z):v(0,y,Z)}
 for(let i=0;i<n;i++)for(let r=0;r<3;r++){const f0=i/n,f1=(i+1)/n,e0=r/3,e1=(r+1)/3,N=o.flat?v(0,1,.1).normalize():v(1,.15,0).normalize(),col=e=>hex(mixc(c0,c1,e).map(x=>x*(i%2?.88:1.05))),k=m.count;for(const [f,e] of [[f0,e0],[f1,e0],[f1,e1],[f0,e1]])m.vertex(pt(f,e),N,col(e),M.skin,1,B);m.i.push(k,k+1,k+2,k,k+2,k+3)}
}
// Fins in pairs, behind the gills or under the belly.
function paired(m,q,at0,o){
 const L=q.L,u=o.u,[t,b,w]=at0(u),z=L*(.5-u),B=boneAt(u),c0=C(o.c??q.fin),c1=C(o.tip??o.c??q.fin);void t
 for(const s of [-1,1]){const root=v(s*w*(o.out??.86),-b*(o.y??.45),z),dir=v(s*cos(o.down??.5),-sin(o.down??.5),0),n=5;for(let i=0;i<n;i++){const P2=(f,e)=>{const w0=o.w*L*(o.round?sin(PI*(.18+.75*e))**.7:1-.72*e);return root.clone().addScaledVector(dir,o.l*L*e).add(v(0,0,-(f-.15)*w0-(o.sweep??.6)*o.l*L*e))};for(let r=0;r<2;r++){const k=m.count,N=v(s*.35,.9,0).normalize();for(const [f,e] of [[i/n,r/2],[(i+1)/n,r/2],[(i+1)/n,(r+1)/2],[i/n,(r+1)/2]])m.vertex(P2(f,e),N,hex(mixc(c0,c1,e).map(x=>x*(i%2?.87:1.05))),M.skin,1,B);m.i.push(k,k+1,k+2,k,k+2,k+3)}}}
}
function eyes(m,q,at0,fine){
 const u=q.eyeU??.075,r=(q.eye??.014)*q.L,[t,b,w]=at0(u);void b;for(const s of [-1,1]){const y=(q.eyeY??.3)*t+(q.arch||0)*q.L*sin(PI*u),x=s*w*(q.eyeX??.86),z=q.L*(.5-u);m.bone(0);m.oval(v(x,y,z),r*.62,r,r,q.iris??0xd9c47a,fine?9:6,fine?6:4,M.metal);m.oval(v(x+s*r*.3,y,z),r*.42,r*.6,r*.6,0x0b0a0c,fine?8:5,fine?5:3,M.metal)}
}
const whisk=(m,q,l,c)=>{for(const [x,y,z,X,Y,Z,r] of l)for(const s of [-1,1])m.bone(0).line([v(s*x,y,z),v(s*(x+X)*.5+s*.01*q.L,y+Y*.35,z+Z*.45),v(s*X,Y+y,z+Z)].map(p=>p.multiplyScalar(q.L)),[r*q.L,r*.7*q.L,r*.25*q.L],c,M.skin,4)}
const F=(o)=>({fin:0x8a7a58,belly:0xe9e2cf,form:'trout',habitat:'river',shoal:1,speed:.5,rush:3.2,deep:.5,hp:6,...o})
// ------------------------------------------------------------- the list, small to large
export const water={
 stickleback:F({name:'Stickleback',L:.07,back:0x5a6b4a,side:0x9db08a,belly:0xd2553a,low:1.7,iris:0x58c0d8,eye:.026,fin:0xb5b08a,coat:coats.bars(7,.5),mark:0x46573a,strength:.5,habitat:'still',shoal:9,spikes:3,dorsal:[.6,.84,.07,'tri'],anal:[.62,.84,.055,'tri'],tail:['round',.09,.1],what:'Three spines on the back and a red throat. The males build nests.'}),
 minnow:F({name:'Minnow',L:.09,back:0x4e5a3a,side:0xb4a878,belly:0xf0e8d2,stripe:0x3a3a2c,fin:0xb8a27a,habitat:'river still',shoal:16,eye:.02,dorsal:[.46,.6,.09,'tri'],anal:[.6,.72,.07,'tri'],tail:['fork',.09,.13],what:'The smallest of the river. Always many, never still.'}),
 bleak:F({name:'Bleak',L:.17,back:0x3e6a72,side:0xd6dfe0,belly:0xf6f6f0,fin:0xa9b4ae,scales:.14,skin:6,habitat:'river',shoal:14,eye:.02,iris:0xe6e6d2,deep:.2,dorsal:[.54,.66,.09,'tri'],anal:[.58,.78,.07,'tri'],tail:['fork',.1,.15],what:'A flash of silver just under the surface.'}),
 perch:F({name:'Perch',L:.32,form:'deep',high:.82,back:0x4a5a2e,side:0xa7a24e,belly:0xf0ead0,coat:coats.bars(6.5,.85),mark:0x2a3520,strength:.9,scales:.14,fin:0xd2502a,habitat:'river still',shoal:6,iris:0xe0a040,dorsal:[.26,.54,.12,'spiny',0x6a6a44],dorsal2:[.57,.76,.09,'tri',0x8a8450],anal:[.62,.76,.09,'tri'],tail:['fork',.11,.14],what:'Striped like a tiger, and hunts like one. Mind the spines.'}),
 roach:F({name:'Roach',L:.28,form:'deep',high:.86,back:0x3f5560,side:0xb9c4c2,belly:0xf2f0e4,scales:.24,skin:6,fin:0xd8582c,habitat:'river still',shoal:10,iris:0xd8482a,dorsal:[.44,.6,.13,'tri',0x9a6a50],anal:[.64,.77,.09,'tri'],tail:['fork',.12,.16,0xa06a50],what:'Silver, with red eyes and red fins.'}),
 grayling:F({name:'Grayling',L:.42,back:0x586a72,side:0xa8a6a0,belly:0xe8e2d4,scales:.2,skin:6,coat:coats.speckle,mark:0x2c2a30,fin:0x9a7a78,habitat:'river',shoal:5,dorsal:[.3,.56,.17,'sail',0x7a5a78,0xc8605a],anal:[.7,.8,.07,'tri'],adipose:1,tail:['fork',.1,.14],what:'The lady of the stream. Her back fin is a painted sail.'}),
 trout:F({name:'Brown trout',L:.46,back:0x5a4c2c,side:0xb08a4a,belly:0xeedcae,coat:coats.speckle,mark:0x2e2018,coat2:(u,a,s)=>blot(u,a+.55,s,16,.012,21),mark2:0xd0402a,fin:0x9a7440,habitat:'river still',shoal:4,rush:4.2,dorsal:[.4,.56,.11,'tri'],anal:[.7,.8,.08,'tri'],adipose:1,tail:['fork',.1,.12],what:'Red spots with pale rings. Stands behind stones and waits.'}),
 goldfish:F({name:'Golden carp',L:.3,form:'deep',high:.92,back:0xe0641a,side:0xf29a2c,belly:0xffe2a4,scales:.16,skin:6,coat:(u,a,s)=>smooth(.56,.66,noise(u*6+3,a*1.1+s*3)),mark:0xfff2dc,strength:1,fin:0xf6b060,habitat:'pond',shoal:7,dorsal:[.34,.68,.13,'sail'],anal:[.68,.78,.09,'tri'],tail:['fork',.15,.22],what:'Somebody let them go here long ago.'}),
 carp:F({name:'Carp',L:.78,form:'deep',high:.86,wide:1.25,back:0x54492a,side:0xa8823e,belly:0xe8cf94,scales:.34,skin:6,fin:0x7a5a34,habitat:'still',shoal:3,speed:.3,deep:.85,hp:16,whiskers:'carp',dorsal:[.34,.7,.12,'sail'],anal:[.72,.8,.08,'tri'],tail:['fork',.13,.17],what:'Old, heavy and careful. Rolls in the mud at dusk.'}),
 salmon:F({name:'Salmon',L:.95,back:0x3c5058,side:0xb6b6ae,belly:0xf2ece0,coat:coats.speckle,mark:0x1e2024,stripe:0xc06a5c,stripeK:.45,fin:0x6a6c68,skin:6,scales:.1,habitat:'river coast',shoal:3,speed:.9,rush:5,hp:16,leaps:1,dorsal:[.4,.54,.1,'tri'],anal:[.7,.8,.08,'tri'],adipose:1,tail:['fork',.11,.12],what:'Comes up from the sea in autumn, and leaps whatever stands in its way.'}),
 eel:F({name:'Eel',L:.9,form:'eel',back:0x3a3a26,side:0x6a6438,belly:0xd8cf9c,fin:0x4a4a2e,habitat:'river still',shoal:1,speed:.4,deep:.95,wave:1.9,bend:1.7,eye:.008,eyeU:.03,gill:.09,dorsal:[.3,.995,.026,'low'],anal:[.45,.995,.024,'low'],pect:[.105,.035,.028],tail:['point',.018,.03],what:'Hides by day. Nobody in the valley knows where they are born.'}),
 pike:F({name:'Pike',L:1.15,form:'long',jaw:.13,mouth:1.7,back:0x3c4a26,side:0x75803e,belly:0xe8e2c0,coat:coats.pike,mark:0xd2cf8a,strength:.85,fin:0x9a6a34,habitat:'river still',shoal:1,speed:.22,rush:6.5,hp:26,hunts:1,beak:1,iris:0xe8c040,dorsal:[.72,.86,.1,'tri'],anal:[.74,.87,.09,'tri'],tail:['fork',.1,.12],what:'Hangs in the reeds like a log. The log has seven hundred teeth.'}),
 sturgeon:F({name:'Sturgeon',L:2.3,form:'long',wide:1.15,back:0x4a4a44,side:0x7e7a6c,belly:0xe4dccb,fin:0x5e5a50,habitat:'lake',shoal:1,speed:.35,deep:.95,hp:60,scutes:1,snout:1,whiskers:'sturgeon',eye:.007,eyeU:.1,mouth:2.7,dorsal:[.8,.9,.075,'tri'],anal:[.83,.91,.06,'tri'],tail:['up',.09,.13],what:'Armoured with bone. There were sturgeon before there were kings.'}),
 wels:F({name:'Wels catfish',L:2.1,form:'wels',back:0x2e302a,side:0x55543f,belly:0xcfc4a6,low:2.5,coat:coats.marble,mark:0x23241f,strength:.65,fin:0x3a3a30,habitat:'still',shoal:1,speed:.25,deep:.97,wave:1.3,hp:60,hunts:1,whiskers:'wels',eye:.006,eyeU:.09,eyeY:.7,mouth:1.7,jaw:.07,iris:0xb8a45a,dorsal:[.27,.32,.05,'tri'],anal:[.46,.97,.05,'low'],tail:['round',.045,.05],what:'As long as a boat is wide. It has taken a dog, says Edda.'}),
 herring:F({name:'Herring',L:.26,back:0x2c5066,side:0xc4d0d6,belly:0xf4f6f4,scales:.18,skin:6,fin:0x8c9a9c,habitat:'coast',shoal:26,speed:.9,dorsal:[.44,.56,.09,'tri'],anal:[.72,.84,.04,'tri'],tail:['fork',.12,.16],what:'A cloud of silver that thinks with one mind.'}),
 mackerel:F({name:'Mackerel',L:.38,form:'torpedo',fat:.82,back:0x1f6a6c,side:0xb8cccb,belly:0xf6f8f4,edge:1,coat:coats.mackerel,mark:0x0e2430,strength:.95,skin:6,fin:0x5a7a7a,habitat:'coast',shoal:18,speed:1.4,rush:6,dorsal:[.32,.46,.09,'tri'],dorsal2:[.6,.7,.05,'tri'],finlets:1,anal:[.62,.72,.05,'tri'],tail:['moon',.12,.12],what:'Never rests. If it stops swimming, it drowns.'}),
 bass:F({name:'Sea bass',L:.62,back:0x4a5c66,side:0xb4bfc2,belly:0xf4f2ea,scales:.24,skin:6,fin:0x7a8488,habitat:'coast',shoal:5,speed:.7,hp:12,dorsal:[.3,.5,.1,'spiny'],dorsal2:[.55,.72,.09,'tri'],anal:[.62,.74,.08,'tri'],tail:['fork',.12,.13],what:'Hunts in the white water under the pier.'}),
 cod:F({name:'Cod',L:.95,fat:1.12,back:0x5c5a34,side:0xa8995c,belly:0xf0e8d4,low:2,coat:coats.marble,mark:0x5a4a26,strength:.55,stripe:0xeee4c4,stripeK:.6,fin:0x7a6c40,habitat:'coast',shoal:4,speed:.45,deep:.9,hp:16,chin:1,dorsal:[.26,.4,.09,'tri'],dorsal2:[.43,.6,.07,'tri'],dorsal3:[.64,.8,.06,'tri'],anal:[.46,.62,.06,'tri'],tail:['round',.075,.08],what:'Half of Saltmere was built with cod.'}),
 flounder:F({name:'Flounder',L:.42,kind:'flat',back:0x6e5c3c,belly:0xf0e8da,fin:0x7a6844,mark:0xc8703a,habitat:'coast',shoal:2,speed:.3,deep:1,bed:1,what:'Lies on the sand and is the sand. Both eyes on one side.'}),
 tuna:F({name:'Tuna',L:2.1,form:'torpedo',back:0x14304e,side:0x9fb2be,belly:0xeef2f2,edge:1,skin:6,fin:0x20384c,habitat:'deep',shoal:5,speed:2.4,rush:9,hp:60,eye:.012,dorsal:[.32,.48,.09,'tri'],dorsal2:[.54,.63,.12,'falcate',0xd8b430],anal:[.58,.67,.12,'falcate',0xd8b430],finlets:2,pect:[.25,.17,.035],tail:['moon',.16,.13],what:'Warm blooded, and faster than any horse.'}),
 swordfish:F({name:'Swordfish',L:2.6,form:'torpedo',fat:.86,back:0x2a3040,side:0x7a7e88,belly:0xdcdcd8,skin:6,fin:0x2a2e3a,habitat:'deep',shoal:1,speed:2,rush:9,hp:80,leaps:1,sword:1,eye:.018,iris:0x5a86b0,dorsal:[.2,.36,.16,'falcate'],anal:[.6,.7,.08,'falcate'],pect:[.27,.14,.035],tail:['moon',.17,.14],what:'It does not fence. It simply arrives.'}),
 sunfish:F({name:'Ocean sunfish',L:1.9,kind:'sun',back:0x6c757c,belly:0xc4c8c6,mark:0xa8b0b2,fin:0x5a646c,habitat:'deep',shoal:1,speed:.3,deep:.15,hp:90,what:'A head that forgot to grow a body. Likes to lie in the sun.'}),
 ray:F({name:'Eagle ray',L:1.5,kind:'ray',back:0x2c3644,belly:0xf0f0ea,mark:0xd8dce0,fin:0x2c3644,habitat:'coast deep',shoal:2,speed:.8,deep:.8,hp:40,what:'Flies slowly through the water, spotted like the night.'}),
 shark:F({name:'Porbeagle shark',L:2.7,form:'shark',fat:1.08,back:0x46525c,side:0x66727c,belly:0xf0efe9,edge:1,low:1.6,gills:1,gill:9,mouth:2.55,jaw:.11,fin:0x46525c,habitat:'deep',shoal:1,speed:1.2,rush:6.5,deep:.5,hp:120,hunts:1,bite:14,eye:.007,iris:0x15181c,dorsal:[.36,.5,.13,'falcate'],dorsal2:[.78,.83,.03,'tri'],anal:[.79,.84,.03,'tri'],pect:[.27,.19,.075],tail:['up',.13,.12],what:'Curious rather than cruel. But very curious.'}),
 dolphin:F({name:'Dolphin',L:2.4,form:'dolphin',fat:1.16,whale:1,back:0x3c4a58,side:0x8b97a2,belly:0xeceae6,low:2,fin:0x3a4654,mouth:1.8,jaw:.1,habitat:'coast deep',shoal:5,speed:2,rush:7,deep:.25,hp:110,breath:1,leaps:2,eye:.007,eyeU:.15,eyeY:-.1,iris:0x2a2622,dorsal:[.46,.6,.1,'falcate'],pect:[.27,.15,.06],tail:['moon',.13,.1],what:'Comes to look at boats, and at you.'}),
 whale:F({name:'Humpback whale',L:12.5,form:'whale',fat:1.12,whale:1,back:0x23282e,side:0x3a4148,belly:0xd8d6d0,low:2.3,grooves:1,fin:0x2a2f36,mouth:1.55,jaw:.2,habitat:'deep',shoal:1,speed:1.1,rush:2.4,deep:.45,hp:900,breath:1,leaps:.4,eye:.0032,eyeU:.2,eyeY:-.45,iris:0x1c1a18,dorsal:[.62,.7,.025,'falcate'],pect:[.27,.3,.05,0x2a2f36,0xd8d6d0],tail:['moon',.17,.085],what:'Sings. On still nights one hears it as far as the inn.'}),
 turtle:F({name:'Sea turtle',L:1.1,kind:'turtle',back:0x5e5226,belly:0xe2d29a,mark:0xc0a350,fin:0x5c6a42,habitat:'coast deep',shoal:1,speed:.5,deep:.4,hp:50,breath:1,what:'Older than anybody in Saltmere.'}),
 jelly:F({name:'Moon jelly',L:.36,kind:'jelly',back:0xd8c8ee,belly:0xf4e8fa,mark:0xc48ad0,fin:0xe6d6f4,habitat:'coast deep',shoal:9,speed:.1,deep:.35,hp:2,what:'Drifts, glows a little, and has no opinion.'}),
 squid:F({name:'Squid',L:.6,kind:'squid',back:0xc06a50,belly:0xf2d8cc,mark:0x8a3428,fin:0xc87a62,habitat:'deep',shoal:6,speed:.7,rush:6,deep:.6,hp:8,what:'Swims backwards and writes in the water.'}),
 damsel:F({name:'Banded damsel',L:.17,form:'deep',high:1.28,back:0xe6ecec,side:0xf6faf6,belly:0xffffff,coat:(u)=>max(smooth(.045,.03,abs(u-.13)),smooth(.075,.055,abs(u-.42)),smooth(.075,.055,abs(u-.74))),mark:0x10141c,strength:1,fin:0x1a2028,habitat:'reef',shoal:9,eye:.026,iris:0x20242c,dorsal:[.26,.72,.16,'spiny',0x141a22],anal:[.52,.76,.15,'sail',0x141a22],pelvic:1,tail:['fork',.12,.13,0xeef4f4],what:'Black and white, and always several of them.'}),
 clown:F({name:'Clownfish',L:.13,form:'deep',high:.92,wide:1.2,back:0xd8561a,side:0xf2742a,belly:0xf89a4a,coat:(u)=>max(smooth(.05,.035,abs(u-.2)),smooth(.05,.035,abs(u-.5)),smooth(.04,.025,abs(u-.84))),mark:0xfdfbf4,strength:1,fin:0xf2742a,habitat:'reef',shoal:4,speed:.3,deep:.93,eye:.026,dorsal:[.26,.74,.1,'sail'],anal:[.56,.76,.1,'sail'],tail:['round',.11,.12,0xf2742a,0x1a1410],what:'Lives among the arms of the anemone, and fears nothing there.'}),
 angel:F({name:'Emperor angelfish',L:.34,form:'deep',high:1.3,back:0x2a3a8a,side:0x3454b8,belly:0x4a6ac8,coat:(u,a)=>smooth(-.25,.35,sin(u*36+sin(a)*1.6))*smooth(.24,.3,u),mark:0xf4cc3a,strength:.95,fin:0xf4b03a,habitat:'reef',shoal:2,speed:.35,eye:.02,iris:0xf4cc3a,dorsal:[.3,.86,.13,'sail',0xf0c04a],anal:[.5,.84,.13,'sail',0x3a4a9a],tail:['round',.12,.13,0xf4c83a],what:'Painted by somebody with too much time.'}),
 parrot:F({name:'Parrotfish',L:.55,form:'deep',high:.88,wide:1.15,back:0x1a8a86,side:0x35b0a0,belly:0xe88a9a,low:1.9,scales:.3,coat:(u,a)=>smooth(.62,.75,noise(u*11,a*4)),mark:0xe87aa0,strength:.7,fin:0x2a6ac0,habitat:'reef',shoal:4,speed:.45,eye:.016,iris:0xf0a040,dorsal:[.24,.8,.08,'low',0x3a78c8,0xe88aa0],anal:[.56,.8,.07,'low'],tail:['moon',.13,.12,0x3a78c8,0xf0c04a],what:'It eats stone, and leaves sand.'}),
 moray:F({name:'Moray eel',L:1.3,form:'eel',fat:1.9,back:0x3a4a1e,side:0x5c6e2c,belly:0x9a9a5a,coat:coats.marble,mark:0xd8c868,strength:.75,fin:0x46561f,habitat:'reef',shoal:1,speed:.3,deep:1,wave:1.7,bend:1.6,eye:.009,eyeU:.04,gill:.1,mouth:1.6,jaw:.055,hunts:1,dorsal:[.12,.995,.04,'low'],anal:[.45,.995,.026,'low'],pect:[.1,.004,.003],tail:['point',.022,.03],what:'Opens and closes its mouth. It is only breathing. Probably.'}),
 blueshark:F({name:'Blue shark',L:2.9,form:'shark',fat:.8,back:0x1c3f78,side:0x4a7ab0,belly:0xf2f4f2,edge:1,low:1.7,gills:1,gill:9,mouth:2.6,jaw:.1,fin:0x1f4478,habitat:'deep',shoal:2,speed:1.1,rush:6,deep:.4,hp:90,hunts:1,bite:10,eye:.008,iris:0x0e1014,dorsal:[.42,.54,.1,'falcate'],dorsal2:[.8,.84,.026,'tri'],anal:[.8,.84,.026,'tri'],pect:[.26,.24,.06],tail:['up',.13,.15],what:'Long wings, long tail, long patience.'}),
 angler:F({name:'Anglerfish',L:.5,form:'deep',high:1.05,wide:1.9,back:0x241c22,side:0x3a2c30,belly:0x54424a,scales:.4,fin:0x3a2c30,habitat:'deep',shoal:1,speed:.12,deep:.92,lure:1,mouth:1.35,jaw:.2,eye:.012,iris:0xb8e8d8,dorsal:[.6,.8,.07,'spiny'],anal:[.66,.8,.06,'spiny'],tail:['round',.09,.12],what:'First one sees the light. Then one sees the teeth.'}),
 octopus:F({name:'Octopus',L:.9,kind:'octopus',back:0xa8482c,belly:0xe8b89a,mark:0x6a2418,fin:0xb85a3a,habitat:'reef',shoal:1,speed:.22,rush:3.4,deep:1,bed:1,hp:12,what:'It has been watching you for some time.'}),
 seahorse:F({name:'Seahorse',L:.17,kind:'seahorse',back:0xd89a2c,belly:0xf4d88a,mark:0x9a5a1c,fin:0xf0c868,habitat:'reef',shoal:3,speed:.05,rush:.4,deep:.86,hp:2,what:'The fathers carry the children. The mothers visit in the morning.'}),
 crab:F({name:'Shore crab',L:.2,kind:'crab',back:0x7a4a2a,belly:0xd8b888,mark:0xb8602c,fin:0x8a5a34,habitat:'coast',shoal:4,speed:.25,rush:.9,deep:1,bed:1,hp:5,what:'Everything it does, it does sideways.'}),
 crayfish:F({name:'Crayfish',L:.16,kind:'crayfish',back:0x5a3a24,belly:0xb88a5a,mark:0x8a4a2c,fin:0x6a4428,habitat:'river still',shoal:3,speed:.12,rush:1.6,deep:1,bed:1,hp:3,what:'Lives under stones. Only in clean water.'}),
 starfish:F({name:'Starfish',L:.26,kind:'star',back:0xd8642c,belly:0xf0c89a,mark:0xf2b070,fin:0xd8642c,habitat:'coast',shoal:4,speed:0,deep:1,bed:1,hp:3,what:'It is moving. Come back tomorrow.'})
}
for(const k in water)water[k].kind0=k
// ------------------------------------------------------------- those that are no fish in shape
const frame=n=>{const x=v(1,0,0).addScaledVector(n,-n.x).normalize();return [x,n,v().crossVectors(x,n)]}
const odd={
 flat(m,q,n){ // a leaf with a frill, eyes on top
  const L=q.L,R=n>10?14:8,A=n>10?20:12,c=C(q.back),mk=C(q.mark);for(let j=0;j<=R;j++){const u=j/R,w=L*.3*sin(PI*clamp(u*.96+.02))**.72,z=L*(.5-u*.86);for(let i=0;i<=A;i++){const s=i/A*2-1,x=s*w*1.18,h=.034*L*(1-min(1,abs(s)*1.02)**2.2)*sin(PI*u)**.5,edge=abs(s)>.84,k=blot(u,abs(s)*1.4,s>0?1:-1,11,.03,7),g=.82+.36*noise(u*22+3,s*9+5);m.vertex(v(x,h+.004*L,z),v(s*.4,1,0).normalize(),hex(mixc(edge?C(q.fin).map(e=>e*(j%2?1:.8)):c,mk,k*.9).map(e=>e*g)),M.skin,1,boneAt(u*.9));if(i&&j){const k0=m.count-1,N=A+1;m.i.push(k0-N-1,k0-1,k0,k0-N-1,k0,k0-N)}}}
  tail(m,{...q,L:L*.72},{kind:'round',h:.12,l:.22,flat:1});for(const s of [0,1]){m.bone(0);m.oval(v(.035*L+s*.05*L,.05*L,L*(.4-s*.03)),.018*L,.02*L,.02*L,0xc8b060,8,5,M.metal);m.oval(v(.035*L+s*.05*L,.064*L,L*(.4-s*.03)),.01*L,.01*L,.012*L,0x0c0a08,6,4,M.metal)}
 },
 ray(m,q,n){ // bones: 0 body, 1/2 left wing, 3/4 right wing, 5/6 tail
  const L=q.L,W=L*.86,A=n>10?14:8,R=n>10?12:7,c=C(q.back),be=C(q.belly);for(const up of [1,-1])for(const s of [-1,1])for(let j=0;j<=R;j++)for(let i=0;i<=A;i++){const e=i/A,u=j/R,front=L*(.26-.2*e**1.3),back0=-L*(.16-.02*e+.1*sin(PI*e)),z=lerp(front,back0*(1-.55*e)-.1*L*e,u),x=s*W*e,h=.085*L*(1-e)**1.7*sin(PI*clamp(u*.92+.04))**.6,k=blot(u,e*1.6,s,26,.02,11);let col=up>0?mixc(c,C(q.mark),k*.9):be;m.vertex(v(x,up*h*(up>0?1:.7),z),v(0,up,0),hex(col.map(y=>y*(.94+.1*hsh(i,j)))),M.skin,1,e<.5?pair(0,s<0?1:3,e*2):pair(s<0?1:3,s<0?2:4,e*2-1));if(i&&j){const k0=m.count-1,N=A+1;m.i.push(k0-N-1,k0-1,k0,k0-N-1,k0,k0-N)}}
  m.bone(0);m.oval(v(0,.03*L,.27*L),.085*L,.055*L,.11*L,q.back,10,6,M.skin);for(const s of [-1,1]){m.oval(v(s*.075*L,.045*L,.29*L),.014*L,.018*L,.018*L,0xb8a878,7,5,M.metal);m.oval(v(s*.083*L,.046*L,.293*L),.009*L,.011*L,.011*L,0x0a0a0c,6,4,M.metal)}
  m.bone(5).line([v(0,.02*L,-.14*L),v(0,.015*L,-.5*L)],[.018*L,.009*L],q.back,M.skin,6);m.bone(6).line([v(0,.015*L,-.5*L),v(0,.01*L,-1.1*L)],[.009*L,.002*L],q.back,M.skin,5)
 },
 sun(m,q,n){
  const L=q.L,R=n>10?16:9,A=n>10?18:10,c=C(q.back),be=C(q.belly),mk=C(q.mark);for(let j=0;j<=R;j++){const u=j/R,h=L*.34*sin(PI*clamp(u*.8+.03))**.62,w=L*.115*sin(PI*clamp(u*.86+.03))**.7,z=L*(.5-u*.86);for(let i=0;i<=A;i++){const a=TAU*i/A,k=smooth(.5,.75,noise(u*7+2,cos(a)*4+(sin(a)>0?9:3)));let col=mixc(mixc(c,be,smooth(.2,-.5,cos(a))),mk,k*.55);if(j===R)col=col.map(x=>x*.7);m.vertex(v(sin(a)*w,cos(a)*h,z),v(sin(a)*2.6,cos(a),.2-u*.4).normalize(),hex(col),M.skin,1,boneAt(u*.8));if(i&&j){const k0=m.count-1,N=A+1;m.i.push(k0-N-1,k0-1,k0,k0-N-1,k0,k0-N)}}}
  const f=()=>[L*.3,L*.3,L*.1];for(const s of [1,-1]){const at0=()=>f();fin(m,{...q,L},at0,{u:[.62,.82],h:.46,shape:x=>sin(PI*(x*.8+.12))**.8,under:s<0,sweep:.28})}
  // The frill where other fish have a tail.
  {const c0=C(q.fin);for(let i=0;i<12;i++){const k=m.count,y0=L*.27*(i/6-1),y1=L*.27*((i+1)/6-1),B=pair(5,6,.5),l=y=>-L*(.36+.09*(1-(y/(L*.28))**2)+.012*(i%2));for(const [y,z] of [[y0,-.33*L],[y1,-.33*L],[y1,l(y1)],[y0,l(y0)]])m.vertex(v(0,y,z),v(1,0,0),hex(c0.map(x=>x*(i%2?.85:1.05))),M.skin,1,B);m.i.push(k,k+1,k+2,k,k+2,k+3)}}
  paired(m,q,()=>[L*.3,L*.3,L*.11],{u:.36,l:.1,w:.08,y:-.05,down:.1,round:1});m.bone(0);for(const s of [-1,1]){m.oval(v(s*.07*L,.07*L,.4*L),.012*L,.022*L,.022*L,0xc8c0a8,8,5,M.metal);m.oval(v(s*.078*L,.07*L,.402*L),.008*L,.013*L,.013*L,0x0a0a0c,7,4,M.metal)}m.oval(v(0,.0,.488*L),.02*L,.018*L,.016*L,0x4a4648,8,5,M.skin)
 },
 turtle(m,q,n){ // 0 shell, 1 head, 2/3 front flippers, 4/5 hind
  const L=q.L,R=n>10?12:7,A=n>10?20:12,c=C(q.back),mk=C(q.mark);for(let j=0;j<=R;j++){const e=j/R*PI/2;for(let i=0;i<=A;i++){const a=TAU*i/A,rx=.33*L*sin(e),rz=(cos(a)>0?.38:.46)*L*sin(e),x=sin(a)*rx,z=cos(a)*rz-.02*L,plate=smooth(.12,.03,min(abs((a*13/TAU)%1-.5)*1.0,.5)+(j<R-3?.2:0))+smooth(.1,.02,abs(abs(x)/L-.14))*(j<R-2?1:0);m.vertex(v(x,.17*L*cos(e),z),v(sin(a)*sin(e),cos(e)+.3,cos(a)*sin(e)).normalize(),hex(mixc(c,mk,clamp(plate)*.8).map(y=>y*(.86+.3*noise(x*30/L+9,z*30/L+4)))),M.skin,1,0);if(i&&j){const k0=m.count-1,N=A+1;m.i.push(k0-N-1,k0-1,k0,k0-N-1,k0,k0-N)}}}
  m.bone(0).oval(v(0,-.01*L,-.03*L),.29*L,.075*L,.39*L,q.belly,14,6,M.skin);for(const [x,z,w,l] of [[0,.24,.1,.085],[0,.1,.115,.085],[0,-.05,.115,.09],[0,-.2,.1,.08],[0,-.33,.075,.06],[.17,.17,.085,.09],[.2,.0,.09,.095],[.19,-.17,.085,.09],[.13,-.31,.07,.07]])for(const s of x?[-1,1]:[1]){const rz=z>-.02?.38:.46,e2=(x/.33)**2+((z+.02)/rz)**2,y=.17*Math.sqrt(max(0,1-e2)),n=v(s*x/.33**2,y/.17**2,(z+.02)/rz**2).normalize();m.local(new Matrix4().makeBasis(...frame(n)).setPosition(v(s*x*L,(y-.006)*L,z*L)),()=>{m.oval(v(),w*L*.98,.016*L,l*L,q.back,9,5,M.skin);m.oval(v(0,.006*L,0),w*L*.72,.015*L,l*L*.72,q.mark,9,5,M.skin)})}m.bone(1).oval(v(0,.03*L,.47*L),.075*L,.07*L,.1*L,q.fin,11,7,M.skin);m.line([v(0,.02*L,.34*L),v(0,.03*L,.45*L)],[.065*L,.06*L],q.fin,M.skin,9);for(const s of [-1,1]){m.oval(v(s*.058*L,.052*L,.515*L),.014*L,.016*L,.016*L,0x14100c,7,5,M.metal)}m.oval(v(0,.015*L,.56*L),.03*L,.026*L,.024*L,0xc8b878,7,5,M.skin)
  const flip=(b,s,z,l,w,sw)=>{const N=7,c0=C(q.fin),c1=C(q.mark);m.bone(b);for(let i=0;i<N;i++){const k=m.count,p=(e,f)=>v(s*(.26*L+l*L*e),-.005*L-.02*L*e,z*L+w*L*(f-.5)*(1-.62*e**1.5)*sin(PI*(.3+.55*(1-e)))-sw*L*e*e);for(const [e,f] of [[i/N,0],[(i+1)/N,0],[(i+1)/N,1],[i/N,1]])m.vertex(p(e,f),v(0,1,0),hex(mixc(c0,c1,.35*hsh(i,f)).map(x=>x*(i%2?.88:1.05))),M.skin,1,b);m.i.push(k,k+1,k+2,k,k+2,k+3)}}
  for(const s of [-1,1]){flip(s<0?2:3,s,.24,.46,.2,.34);flip(s<0?4:5,s*.8,-.34,.18,.15,.14)}
 },
 jelly(m,q,n){ // 0 the bell, 1 the arms
  const L=q.L,R=n>10?9:6,A=n>10?20:12,c=C(q.back),mk=C(q.mark);for(let j=0;j<=R;j++){const e=j/R*1.72;for(let i=0;i<=A;i++){const a=TAU*i/A,r=.5*L*sin(min(e,PI/2))*(e>PI/2?.93:1),y=.3*L*cos(e),ring=smooth(.09,.03,abs(hypot(.42*sin(e*1.0),0)-.24-.05*abs(sin(a*2))))*(e<1.1?1:0);m.vertex(v(sin(a)*r,y,cos(a)*r),v(sin(a)*sin(e),cos(e),cos(a)*sin(e)).normalize(),hex(mixc(c,mk,ring*.9).map(x=>x*(i%2?.95:1.05))),M.skin,1,0);if(i&&j){const k0=m.count-1,N=A+1;m.i.push(k0-N-1,k0-1,k0,k0-N-1,k0,k0-N)}}}
  m.bone(1);for(let i=0;i<4;i++){const a=i*PI/2+.4,x=sin(a),z=cos(a);m.line([v(x*.06*L,0,z*.06*L),v(x*.15*L,-.28*L,z*.15*L),v(x*.1*L,-.55*L,z*.12*L),v(x*.17*L,-.85*L,z*.1*L)],[.03*L,.026*L,.018*L,.004*L],q.belly,M.skin,5)}for(let i=0;i<(n>10?22:9);i++){const a=i/22*TAU*(n>10?1:2.4),x=sin(a),z=cos(a),l=.35+.3*hsh(i);m.line([v(x*.44*L,-.02*L,z*.44*L),v(x*.47*L,-l*.5*L,z*.45*L),v(x*.42*L,-l*L,z*.44*L)],[.006*L,.005*L,.002*L],q.fin,M.skin,3)}
 },
 squid(m,q,n){ // nose is the mantle tip; arms trail behind. bones 0..6 along
  const L=q.L,prof=[[0,.004],[.06,.035],[.2,.066],[.4,.075],[.56,.066],[.6,.05],[.66,.056],[.72,.045]],A=n>10?14:8,c=C(q.back),be=C(q.belly),mk=C(q.mark);prof.forEach(([u,r],j)=>{for(let i=0;i<=A;i++){const a=TAU*i/A,k=smooth(.62,.75,hsh(i*3+j*7,j));m.vertex(v(sin(a)*r*L,cos(a)*r*L,L*(.5-u)),v(sin(a),cos(a),.1).normalize(),hex(mixc(mixc(c,be,smooth(.1,-.8,cos(a))),mk,k*.6)),M.skin,1,boneAt(u));if(i&&j){const k0=m.count-1,N=A+1;m.i.push(k0-N-1,k0-1,k0,k0-N-1,k0,k0-N)}}})
  for(const s of [-1,1]){const k=m.count,B=boneAt(.14);for(const p of [v(s*.03*L,.02*L,.49*L),v(s*.17*L,.02*L,.33*L),v(s*.06*L,.02*L,.2*L)])m.vertex(p,v(0,1,0),q.fin,M.skin,1,B);m.i.push(k,k+1,k+2);m.bone(4);m.oval(v(s*.05*L,.0,-.13*L),.02*L,.026*L,.026*L,0xe8dcc0,8,5,M.metal);m.oval(v(s*.062*L,0,-.13*L),.011*L,.015*L,.015*L,0x0a0a0c,6,4,M.metal)}
  for(let i=0;i<10;i++){const a=i/10*TAU,long=i===2||i===8,l=long?.62:.3+.05*hsh(i),x=sin(a),y=cos(a);m.bone(5).line([v(x*.03*L,y*.03*L,-.2*L),v(x*.045*L,y*.045*L,-(.2+l*.45)*L)],[.012*L,.009*L],q.back,M.skin,5);m.bone(6).line([v(x*.045*L,y*.045*L,-(.2+l*.45)*L),v(x*.03*L,y*.03*L,-(.2+l)*L)],[.009*L,long?.012*L:.003*L],q.mark,M.skin,5)}
 },
 octopus(m,q,n){ // 0 the head, 1 to 4 the arms, two and two
  const L=q.L,mk=C(q.mark),c=C(q.back),A=n>10?18:10,R=n>10?12:7;for(let j=0;j<=R;j++){const e=j/R*PI;for(let i=0;i<=A;i++){const a=TAU*i/A,g=.82+.3*noise(sin(a)*4+3,e*4);m.vertex(v(sin(a)*sin(e)*.125*L,(.2+.13*cos(e))*L,(cos(a)*sin(e)*.13-.05-.1*cos(e))*L),v(sin(a)*sin(e),cos(e),cos(a)*sin(e)),mixc(c,mk,smooth(.5,.75,noise(a*3,e*5))*.7).map(x=>x*g),M.skin,1,0);if(i&&j){const k0=m.count-1,N=A+1;m.i.push(k0-N-1,k0-1,k0,k0-N-1,k0,k0-N)}}}
  m.bone(0).oval(v(0,.1*L,.03*L),.09*L,.075*L,.09*L,q.back,11,6,M.skin);for(const s of [-1,1]){m.oval(v(s*.07*L,.155*L,.075*L),.026*L,.03*L,.028*L,q.back,8,5,M.skin);m.oval(v(s*.082*L,.162*L,.092*L),.013*L,.008*L,.013*L,0x0c0a08,7,4,M.metal)}
  for(let i=0;i<8;i++){const a=(i+.5)/8*TAU,l=.46+.08*hsh(i),N=n>10?7:4,P2=Array.from({length:N+1},(_,j)=>{const u=j/N,b=a+.7*u*u*(i%2?1:-1);return v(sin(b)*(.05+l*u)*L,(.07*(1-u)**1.6+.02+.05*max(0,u-.72)*(i%3))*L,cos(b)*(.05+l*u)*L)});m.bone(1+(i>>1)).line(P2,P2.map((_,j)=>.036*L*(1-.9*j/N)),q.back,M.skin,n>10?6:4);if(n>10)for(let j=1;j<N;j++)m.oval(P2[j].clone().add(v(0,-.012*L,0)),.012*L,.006*L,.012*L,q.belly,5,3,M.skin)}
 },
 seahorse(m,q){const L=q.L,pts=[[.0,.5,.0,.055],[.0,.44,.02,.06],[0,.36,-.03,.05],[0,.26,-.05,.078],[0,.12,-.03,.095],[0,-.02,-.02,.08],[0,-.15,-.03,.05],[0,-.28,-.01,.034],[0,-.38,.05,.026],[0,-.43,.13,.02],[0,-.39,.19,.015],[0,-.33,.17,.01]];const N=pts.length-1,cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),fine=Array.from({length:N*5+1},(_,i)=>{const j=Math.min(N-1,i/5|0),t=i/5-j,e=k=>pts[Math.max(0,Math.min(N,k))];return [0,1,2,3].map(k=>cr(e(j-1)[k],e(j)[k],e(j+1)[k],e(j+2)[k],t))});m.bone(0).line(fine.map(p=>v(p[0]*L,p[1]*L,p[2]*L)),fine.map((p,i)=>Math.max(.006,p[3])*L*(i>8&&i%3===0?1.1:1)),q.back,M.skin,11);m.oval(v(0,.47*L,.02*L),.06*L,.065*L,.075*L,q.back,9,6,M.skin);m.rod(v(0,.455*L,.07*L),v(0,.43*L,.22*L),.022*L,.02*L,q.belly,7,M.skin);for(const s of [-1,1]){m.oval(v(s*.052*L,.485*L,.045*L),.014*L,.018*L,.018*L,0x100c08,6,4,M.metal);m.tri(v(s*.04*L,.43*L,-.03*L),v(s*.1*L,.44*L,-.08*L),v(s*.05*L,.37*L,-.08*L),q.fin,M.skin,v(0,0,-1))}for(let i=0;i<5;i++)m.rod(v(0,.52*L,(.03-.02*i)*L),v(0,.58*L,(.02-.035*i)*L),.012*L,.003*L,q.mark,4,M.skin);for(let i=0;i<5;i++)m.tri(v(0,(.22-.03*i)*L,-.12*L),v(0,(.19-.03*i)*L,-.12*L),v(0,(.23-.04*i)*L,-.22*L),q.fin,M.skin,v(1,0,0))},
 crab(m,q,n){ // 0 shell, 1 left legs, 2 right legs, 3 left claw, 4 right claw
  const L=q.L,r=rng(5);m.bone(0).oval(v(0,.16*L,0),.36*L,.11*L,.27*L,q.back,n>10?16:9,7,M.skin);m.oval(v(0,.13*L,0),.34*L,.08*L,.25*L,q.belly,12,5,M.skin);for(let i=0;i<9;i++)m.oval(v((r()-.5)*.5*L,.25*L-.05*L*r(),(r()-.5)*.34*L),.025*L,.012*L,.025*L,q.mark,6,4,M.skin);for(const s of [-1,1]){m.rod(v(s*.09*L,.2*L,.22*L),v(s*.1*L,.29*L,.26*L),.014*L,.012*L,q.back,5,M.skin);m.oval(v(s*.1*L,.3*L,.262*L),.02*L,.022*L,.02*L,0x0c0a0a,7,5,M.metal)}
  for(const s of [-1,1]){m.bone(s<0?1:2);for(let i=0;i<4;i++){const z=(.12-.11*i)*L,o=(.12-.1*i)*L;m.line([v(s*.3*L,.14*L,z),v(s*.56*L,.27*L,z+o*.6),v(s*.76*L,.02*L,z+o*1.4)],[.028*L,.022*L,.007*L],q.fin,M.skin,5)}m.bone(s<0?3:4).line([v(s*.28*L,.14*L,.17*L),v(s*.46*L,.17*L,.3*L),v(s*.36*L,.16*L,.46*L)],[.035*L,.032*L,.045*L],q.back,M.skin,6);m.oval(v(s*.32*L,.16*L,.52*L),.075*L,.055*L,.1*L,q.mark,9,6,M.skin);m.rod(v(s*.35*L,.17*L,.58*L),v(s*.25*L,.165*L,.7*L),.028*L,.006*L,q.belly,5,M.skin);m.rod(v(s*.28*L,.15*L,.57*L),v(s*.2*L,.15*L,.68*L),.022*L,.005*L,q.belly,5,M.skin)}
 },
 crayfish(m,q){ // spine like a fish
  const L=q.L;m.bone(0).oval(v(0,.09*L,.22*L),.085*L,.08*L,.2*L,q.back,11,7,M.skin);for(let i=0;i<5;i++)m.bone(1+i).oval(v(0,.075*L,(.02-.085*i)*L),(.075-.007*i)*L,(.062-.006*i)*L,.055*L,i%2?q.mark:q.back,9,5,M.skin);m.bone(6);for(const s of [-1,-.45,0,.45,1])m.oval(v(s*.075*L,.05*L,-.44*L-.015*L*(1-abs(s))),.036*L,.01*L,.065*L,q.mark,7,4,M.skin);m.bone(0)
  for(const s of [-1,1]){m.oval(v(s*.04*L,.14*L,.4*L),.014*L,.014*L,.014*L,0x0c0a0a,6,4,M.metal);m.line([v(s*.02*L,.12*L,.42*L),v(s*.12*L,.2*L,.62*L),v(s*.3*L,.18*L,.78*L)],[.006*L,.004*L,.001*L],q.back,M.skin,3);m.line([v(s*.07*L,.07*L,.32*L),v(s*.19*L,.08*L,.42*L),v(s*.16*L,.07*L,.55*L)],[.022*L,.02*L,.03*L],q.back,M.skin,6);m.oval(v(s*.15*L,.07*L,.62*L),.042*L,.03*L,.085*L,q.mark,8,5,M.skin);m.rod(v(s*.165*L,.07*L,.68*L),v(s*.12*L,.07*L,.78*L),.02*L,.004*L,q.back,5,M.skin);m.rod(v(s*.13*L,.07*L,.68*L),v(s*.1*L,.07*L,.75*L),.014*L,.003*L,q.back,5,M.skin);for(let i=0;i<4;i++)m.line([v(s*.06*L,.06*L,(.24-.06*i)*L),v(s*.17*L,.1*L,(.25-.075*i)*L),v(s*.23*L,.0,(.24-.09*i)*L)],[.011*L,.009*L,.003*L],q.fin,M.skin,4)}
 },
 star(m,q,n){const L=q.L,A=n>10?50:25,R=6,c=C(q.back),mk=C(q.mark);for(let j=0;j<=R;j++)for(let i=0;i<=A;i++){const a=TAU*i/A,arm=.5+.5*cos(a*5),r=.5*L*(j/R)*(.34+.66*arm**1.5),h=.075*L*(1-(j/R)**2)*(.6+.4*arm)+.004*L,k=hsh(i*3,j)>.72?1:0;m.vertex(v(sin(a)*r,h,cos(a)*r),v(sin(a)*.4,1,cos(a)*.4).normalize(),hex(mixc(c,mk,k*.8).map(x=>x*(.85+.25*arm))),M.skin,1,0);if(i&&j){const k0=m.count-1,N=A+1;m.i.push(k0-N-1,k0-1,k0,k0-N-1,k0,k0-N)}}}
}
// ------------------------------------------------------------- a whole animal
const cache=new Map()
// Built no longer than this and enlarged when drawn: the shader for bodies expects the size of a person.
const unit=q=>min(q.L,1.5)
export function fishMesh(k,near=1){
 const key=k+(near?'':'-');let m=cache.get(key);if(m)return m;let q=water[k];m=new Mesh();q={...q,L:unit(q)};const n=near?22:9,rings=near?q.L>.25?64:40:12
 if(q.kind)odd[q.kind](m,q,n);else{
  const at0=body(m,q,n,rings),f=(d,under)=>d&&fin(m,q,at0,{u:[d[0],d[1]],h:d[2],shape:shapes[d[3]],spiny:d[3]==='spiny',c:d[4],tip:d[5],under,n:near?10:4,sweep:d[3]==='falcate'?.8:.5})
  f(q.dorsal);f(q.dorsal2);f(q.dorsal3);f(q.anal,true);if(q.adipose)fin(m,q,at0,{u:[.8,.84],h:.032,shape:shapes.tri,n:3,sweep:1})
  if(q.finlets)for(let i=0;i<6;i++)for(const under of [false,true])fin(m,q,at0,{u:[.71+i*.04,.732+i*.04],h:.018,shape:shapes.tri,n:2,sweep:1,under,c:q.finlets>1?0xd8b430:q.fin})
  const [kind,h,l,c]=q.tail;tail(m,q,{kind:kind==='moon'?'moon':kind,h,l,c,flat:q.whale,low:kind==='up'?.62:1})
  const p=q.pect||[.24,.1,.05];paired(m,q,at0,{u:p[0],l:p[1],w:p[2],c:p[3],tip:p[4],y:q.whale?.5:.4,down:q.whale||q.gills?.35:.6,round:!q.whale&&!q.gills&&q.L<1.4,sweep:q.whale?.75:.6});if(!q.whale&&q.form!=='eel')paired(m,q,at0,{u:q.form==='long'?.52:.47,l:.06,w:.04,y:.9,out:.45,down:1.1,sweep:.8})
  eyes(m,q,at0,near)
  if(q.spikes)for(let i=0;i<3;i++){const u=.3+.12*i,[t]=at0(u);m.bone(boneAt(u)).rod(v(0,t*.9,q.L*(.5-u)),v(0,t+.05*q.L,q.L*(.47-u)),.006*q.L,.001*q.L,0xe0d8b0,4,M.skin)}
  if(q.gills)for(let e=0;e<5;e++){const u=.195+e*.017,[t,b,w]=at0(u);m.bone(boneAt(u));for(const s of [-1,1])m.line([.95,1.3,1.65,1.98].map(a=>v(s*sin(a)*w*1.006,(cos(a)>0?cos(a)*t:cos(a)*b)*1.006,q.L*(.5-u+.012*sin(a*1.6)))),.0022*q.L,0x1c2024,M.skin,3)}
  if(q.lure){m.bone(0).line([v(0,.13*q.L,.3*q.L),v(0,.32*q.L,.42*q.L),v(0,.33*q.L,.58*q.L),v(0,.24*q.L,.66*q.L)],[.012*q.L,.009*q.L,.007*q.L,.006*q.L],q.back,M.skin,5);m.oval(v(0,.22*q.L,.67*q.L),.03*q.L,.036*q.L,.03*q.L,0xc8fff0,8,6,M.glow);for(let i=0;i<9;i++){const a=(i/8-.5)*2.2;m.rod(v(sin(a)*.09*q.L,-.02*q.L,(.36+.09*cos(a))*q.L),v(sin(a)*.092*q.L,(.02+.02*(i%2))*q.L,(.375+.09*cos(a))*q.L),.006*q.L,.001*q.L,0xe8e8d8,4,M.skin)}}
  if(q.sword)m.bone(0).rod(v(0,.002*q.L,.485*q.L),v(0,.006*q.L,.9*q.L),.013*q.L,.002*q.L,0x3a3e4a,7,M.skin)
  if(q.snout)m.bone(0).rod(v(0,-.002*q.L,.47*q.L),v(0,.014*q.L,.575*q.L),.024*q.L,.006*q.L,q.back,9,M.skin)
  if(q.beak){m.bone(0).oval(v(0,.004*q.L,.478*q.L),.036*q.L,.019*q.L,.062*q.L,q.back,14,7,M.skin);m.oval(v(0,-.013*q.L,.482*q.L),.033*q.L,.014*q.L,.064*q.L,q.belly,14,7,M.skin)}
  if(q.scutes)for(let i=0;i<13;i++){const u=.17+i*.052,[t,b,w]=at0(u);void b;m.bone(boneAt(u));m.oval(v(0,t*1.02,q.L*(.5-u)),.009*q.L,.013*q.L,.017*q.L,0xa8a28e,6,4,M.skin);for(const s of [-1,1])m.oval(v(s*w*.98,t*.1,q.L*(.5-u)),.006*q.L,.011*q.L,.014*q.L,0xa8a28e,6,4,M.skin)}
  if(q.whiskers==='wels')whisk(m,q,[[.055,-.002,.46,.2,.01,-.06,.0055],[.025,-.03,.45,.05,-.055,.02,.003],[.038,-.03,.44,.08,-.05,0,.003]],0x35362f)
  if(q.whiskers==='carp')whisk(m,q,[[.014,-.02,.49,.03,-.04,.0,.004]],0x8a6a3a)
  if(q.whiskers==='sturgeon')whisk(m,q,[[.008,-.012,.53,.01,-.04,-.005,.0025],[.018,-.012,.525,.022,-.04,-.005,.0025]],0xb0a894)
  if(q.chin)m.bone(0).rod(v(0,-.03*q.L,.44*q.L),v(0,-.062*q.L,.43*q.L),.006*q.L,.002*q.L,0xe0d4b0,5,M.skin)
  if(q.grooves&&near)for(let i=-5;i<=5;i++){const l=[];for(let j=0;j<=9;j++){const u=.05+.045*j,[t,b,w]=at0(u);void t;const a=PI+i*.13;l.push([v(sin(a)*w*1.004,cos(a)*b*1.004,q.L*(.5-u)),boneAt(u)])}for(let j=1;j<l.length;j++){m.bone(l[j][1]);m.rod(l[j-1][0],l[j][0],.0016*q.L,.0016*q.L,0x8a8884,3,M.skin,false)}}
  if(q.grooves)for(let i=0;i<14;i++){const u=.03+.012*i,[t,b,w]=at0(u);void b;const s=i%2?1:-1;m.bone(0).oval(v(s*w*.4*hsh(i),t*.96,q.L*(.5-u)),.0035*q.L,.0025*q.L,.0035*q.L,0x4a5056,6,4,M.skin)}
 }
 cache.set(key,m.pack());return m
}
// ------------------------------------------------------------- how it moves
// b: x y z yaw pitch roll speed, beat (phase of the tail), curl (a turn, bends the whole body)
export function fishPose(k,b,t){
 const real=water[k],q={...real,L:unit(real)},s0=(b.size||1)*real.L/q.L,base=mul(at(v(b.x,b.y,b.z),b.yaw,-(b.pitch||0),b.roll||0),at(v(),0,0,0,s0)),ph=b.beat||0,go=clamp(b.go2??.4),out=[]
 if(!q.kind||q.kind==='flat'||q.kind==='sun'||q.kind==='squid'||q.kind==='crayfish'){
  // The chain is walked from the middle: head and tail swing round it.
  const l=q.L/(JOINTS-1),wave=q.wave||1,bend=(q.bend||1)*(q.kind==='sun'?.25:q.kind==='crayfish'?.12:q.kind==='squid'?.3:q.gills?.8:1),A=j=>(.05+.3*(j/6)**1.7)*bend*(.35+.75*go)*sin(ph-j*.78*wave)+(b.curl||0)*.16*(j-1.5)/3,flat=q.whale||q.kind==='flat'||q.kind==='crayfish'
  const ang=Array.from({length:JOINTS},(_,j)=>A(j)),pos=[v(0,0,0)];for(let j=1;j<JOINTS;j++){const a=(ang[j-1]+ang[j])/2,d=flat?v(0,-sin(a)*l,-cos(a)*l):v(sin(a)*l,0,-cos(a)*l);pos.push(pos[j-1].clone().add(d))}
  const mid=pos[2].clone();for(let j=0;j<JOINTS;j++){const P0=pos[j].sub(mid);P0.z+=q.L*(.5-2/6);out.push(mul(base,mul(flat?at(P0,0,-ang[j],0):at(P0,-ang[j],0,0),at(v(0,0,-q.L*(.5-j/6))))))}return out
 }
 if(q.kind==='ray'){const f=sin(ph)*(.2+.22*go),g=sin(ph-.9)*(.22+.25*go),W=q.L*.86;out.push(base);for(const s of [-1,1]){const one=mul(base,at(v(),0,0,-s*0+s*f));out.push(one,mul(one,mul(at(v(s*W*.5,0,0),0,0,s*g),at(v(-s*W*.5,0,0)))))}const y=.18*sin(ph*.5);out.push(mul(base,mul(at(v(0,0,-.14*q.L),y),at(v(0,0,.14*q.L)))));out.push(mul(out[5],mul(at(v(0,0,-.5*q.L),y*1.6),at(v(0,0,.5*q.L)))));return out}
 if(q.kind==='turtle'){const piv=(x,z,yaw,roll,pitch=0)=>mul(base,mul(at(v(x*q.L,0,z*q.L),yaw,pitch,roll),at(v(-x*q.L,0,-z*q.L))));out.push(base,piv(0,.36,.25*(b.curl||0)+.08*sin(t*.7+b.seed),0,.06*sin(t*.5)));for(const s of [-1,1])out.push(piv(s*.26,.24,s*.35*sin(ph-.6),s*(.15+.55*sin(ph))));for(const s of [-1,1])out.push(piv(s*.2,-.34,s*.25*sin(ph*.5+s),s*.12*sin(ph*.5)));return out}
 if(q.kind==='jelly'){const c=sin(ph),k=1-.16*max(0,c);return [mul(base,at(v(),0,0,0,v(k,1+.2*max(0,c),k))),mul(base,at(v(0,0,0),.1*sin(t*.4),.12*sin(t*.6+b.seed),.1*sin(t*.5),v(k,1+.12*sin(ph-1),k)))]}
 if(q.kind==='octopus'){const g=clamp(b.speed*1.5),jet=b.speed>1?1:0;return [mul(base,at(v(0,.012*q.L*sin(t*1.6+b.seed),0),0,-.5*jet)),...[0,1,2,3].map(i=>mul(base,at(v(0,.01*q.L*sin(ph+i),0),.16*sin(t*.8+i*1.7+b.seed)*(1-jet),.12*sin(ph*.7+i*1.6)*(.3+g))))]}
 if(q.kind==='seahorse')return [mul(base,at(v(0,.06*q.L*sin(t*1.4+b.seed),0),.2*sin(t*.5+b.seed),.1*sin(t*.9+b.seed)))]
 if(q.kind==='crab'){const g=clamp(b.speed*4),f=ph;return [mul(base,at(v(0,.012*q.L*g*sin(f*2),0))),mul(base,at(v(0,0,.02*q.L*g*sin(f)),0,.1*g*sin(f))),mul(base,at(v(0,0,-.02*q.L*g*sin(f)),0,-.1*g*sin(f))),mul(base,at(v(),0,-.25*(b.angry||0)+.03*sin(t*1.3+b.seed))),mul(base,at(v(),0,-.25*(b.angry||0)+.03*sin(t*1.1+b.seed+2)))]}
 return [base]
}
export const jointsOf=k=>({ray:7,turtle:6,jelly:2,crab:5,star:1,octopus:5,seahorse:1}[water[k].kind]||JOINTS)
