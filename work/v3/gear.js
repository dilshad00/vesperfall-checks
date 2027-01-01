import {Mesh,MAT as M,ring} from './mesh'
import {v,at,add,mix,sin,cos,TAU,PI,rng,tint} from './core'
import {models} from './goods'
// Tools of the trades. Like the props, a haft runs along +Y from the grip and
// the working edge looks along +Z, unless a line says otherwise.
const iron=0x5f6b74,edge=0xcfdde0,ash=0x99532a,pale=0xb98a55,hide=0x562e21,oak=0x55331f,cream=0xe6d6b4
const make={
 tongs:m=>{for(const s of [-1,1]){m.line([v(s*.03,-.14,0),v(s*.022,.1,0),v(-s*.018,.24,0),v(-s*.012,.36,0)],[.009,.009,.01,.008],iron,M.metal,6)}m.oval(v(0,.17,0),.016,.016,.02,edge,7,5,M.metal)},
 // The glowing bar sticks out of the tongs.
 hotbar:m=>{m.box(v(0,.44,0),.036,.24,.02,0x8a4a34,M.metal);m.box(v(0,.63,0),.042,.2,.024,0xffa23c,M.glow);m.box(v(0,.755,0),.036,.06,.02,0xffd98a,M.glow)},
 plane:m=>{m.box(v(0,.045,0),.075,.07,.27,pale,M.wood);m.box(v(0,.09,-.09),.03,.07,.05,ash,M.wood);m.oval(v(0,.1,.09),.022,.026,.022,ash,8,5,M.wood);m.local(at(v(0,.085,-.005),0,-.6),()=>m.box(v(),.05,.09,.008,edge,M.metal));for(let i=0;i<3;i++)m.oval(v(.01*i-.01,.095+.012*i,.03),.022,.014,.02,0xe2bd84,6,4,M.wood)},
 needle:m=>{m.rod(v(0,-.02,0),v(0,.075,0),.0022,.0008,edge,4,M.metal);m.line([v(0,-.02,0),v(-.03,-.06,.02),v(-.07,-.05,.03)],.0014,cream,M.cloth,3)},
 // Work in the lap: a shirt or a piece of net over the left hand.
 shirt:m=>{const c=0xd8c8a4,n=8;for(let j=0;j<=7;j++)for(let i=0;i<=n;i++){const x=(i/n-.5)*.34,y=.02-.05*j-.16*(i/n-.5)**2*(1+j*.3),z=.035*sin(i*1.7+j*.9)*(.3+j*.13)+(j<2?.05-.03*j:0);m.vertex(v(x,y,z),v(.4*cos(i*1.7),.15,1).normalize(),tint(j%7===6?0x8a4a34:c,.86+.16*sin(i*1.7+j*.9)),M.cloth);if(i&&j){const a=m.count-1;m.i.push(a-n-2,a-1,a-n-1,a-n-1,a-1,a);m.i.push(a-n-2,a-n-1,a-1,a-n-1,a,a-1)}}},
 mesh:m=>{const q=(i,j)=>v((i/7-.5)*.5,.03-.075*j-.1*(i/7-.5)**2*(1+j),.04*sin(i*1.4+j)*(.4+j*.12));for(let i=0;i<=7;i++)for(let j=0;j<=8;j++){if(i<7)m.rod(q(i,j),q(i+1,j+(i+j)%2*.35),.0035,.0035,0xb8a273,3,M.wood);if(j<8)m.rod(q(i,j),q(i,j+1),.0035,.0035,0xb8a273,3,M.wood)}for(let i=1;i<7;i+=2)m.oval(q(i,8),.03,.03,.025,i%4===1?0xc4523a:0xe3c25c,7,5,M.wood)},
 scraper:m=>{m.rod(v(-.2,0,0),v(-.12,0,0),.018,.016,ash,8,M.wood);m.rod(v(.12,0,0),v(.2,0,0),.016,.018,ash,8,M.wood);m.box(v(0,0,.012),.25,.006,.045,edge,M.metal)},
 scythe:m=>{const p=[v(0,-.32,0),v(.02,.3,.01),v(-.02,.85,0),v(.05,1.3,.02)];m.line(p,[.02,.021,.02,.018],ash,M.wood,8);for(const y of [0,.52])m.rod(v(0,y,0),v(.01,y+.01,.13),.014,.014,hide,7,M.wood);let l=[v(.05,1.3,.02),v(.05,1.26,.02)];for(let i=1;i<=8;i++){const u=i/8,x=.05-.72*u,y=1.31-.13*u*u*2+.03*sin(u*PI),w=.055*(1-u*.9),q=[v(x,y,.02),v(x,y-w,.02)];m.face(l[0],q[0],q[1],l[1],iron,M.metal,v(0,0,1));m.face(l[1],q[1],q[0],l[0],edge,M.metal,v(0,0,-1));l=q}},
 fork:m=>{m.rod(v(0,-.2,0),v(0,1.16,0),.017,.018,ash,8,M.wood);m.rod(v(-.1,1.16,0),v(.1,1.16,0),.011,.011,iron,6,M.metal);for(const x of [-.1,0,.1])m.line([v(x,1.16,0),v(x,1.32,.035),v(x*.95,1.5,.03)],[.009,.008,.003],iron,M.metal,5)},
 hayload:m=>{const r=rng(8);m.oval(v(0,1.38,.05),.2,.13,.12,0xb8963f,9,6,M.wood);for(let i=0;i<60;i++){const a=r()*TAU,b=r()*TAU,p=v(.18*sin(a)*cos(b),1.38+.11*sin(b),.05+.11*cos(a)*cos(b));m.rod(p,add(p,v((r()-.5)*.24,(r()-.6)*.14,(r()-.5)*.18)),.0045,.002,i%3?0xd8b458:0xa8842f,3,M.wood)}},
 knife:m=>{m.rod(v(0,-.055,0),v(0,.05,0),.013,.012,hide,8,M.wood);m.box(v(0,.056,0),.012,.012,.03,iron,M.metal);const a=v(0,.06,-.011),b=v(0,.06,.013),c=v(0,.2,.011),d=v(0,.235,-.009);for(const s of [-1,1])m.face(add(a,v(s*.0025,0,0)),b,c,add(d,v(0,0,0)),s>0?edge:iron,M.metal,v(s,.05,.2).normalize())},
 cleaver:m=>{m.rod(v(0,-.07,0),v(0,.06,0),.015,.014,hide,8,M.wood);m.box(v(0,.16,.022),.007,.19,.1,iron,M.metal);m.box(v(0,.16,.077),.003,.19,.014,edge,M.metal)},
 quill:m=>{m.rod(v(0,-.04,0),v(0,.12,0),.003,.0025,0xe8e0cc,5,M.cloth);for(const s of [-1,1])m.face(v(0,.03,0),v(s*.018,.06,.002),v(s*.013,.17,.01),v(0,.21,.016),0xf2ecdc,M.cloth,v(0,.2,1))},
 pail:m=>m.local(at(v(0,-.4,0)),()=>models.bucket(m)),
 satchel:m=>{m.local(at(v(0,-.3,0),0,0,0,.7),()=>models.basket(m));m.line([v(-.14,-.17,0),v(-.09,-.02,0),v(0,.012,0),v(.09,-.02,0),v(.14,-.17,0)],.009,oak,M.wood,5)},
 basin:m=>{m.loft([[0,.1],[.02,.13],[.09,.17],[.1,.17]],0xa87b42,14,M.wood,false);m.rod(v(0,.03,0),v(0,.07,0),.13,.155,0xd8b45c,14,M.wood);const r=rng(3);for(let i=0;i<26;i++)m.oval(v((r()-.5)*.22,.074,(r()-.5)*.22),.009,.007,.009,i%3?0xe6c876:0xb98a3a,4,3)},
 load:m=>{m.local(at(v(),0,0,PI/2),()=>m.local(at(v(0,-.33,0),0,0,0,1.02),()=>models.sack(m)))},
 dough:m=>{m.oval(v(0,.05,0),.15,.055,.115,0xf0dcb4,14,7,M.skin);m.oval(v(.03,.09,-.01),.07,.03,.06,0xf4e4c2,10,5,M.skin)},
 rag:m=>{m.oval(v(0,.008,0),.09,.022,.07,0xd8d4c6,9,5,M.cloth);m.oval(v(.03,.02,.03),.05,.02,.04,0xc8c4b4,7,4,M.cloth)},
 linen:m=>{m.oval(v(0,0,0),.13,.05,.08,0xe2d8c0,10,6,M.cloth);m.oval(v(.06,.02,.02),.06,.04,.06,0xd2c6aa,8,5,M.cloth)},
 can:m=>{m.local(at(v(0,-.33,0),0,0,0,.92),()=>{m.loft([[0,.11],[.2,.12],[.23,.09]],0x7c8a8f,12,M.metal);m.rod(v(0,.04,.1),v(0,.24,.34),.02,.014,0x7c8a8f,8,M.metal);m.oval(v(0,.25,.355),.035,.012,.035,0x99a6a8,8,4,M.metal);m.line([v(0,.2,-.09),v(0,.33,-.07),v(0,.36,.02),v(0,.24,.09)],.011,iron,M.metal,6)})},
 spear:m=>{m.rod(v(0,-1.0,0),v(0,1.05,0),.0165,.0155,ash,8,M.wood);ring(m,v(),.021,.021,.98,1.08,iron,8);const b=[v(-.034,1.14,0),v(0,1.34,0),v(.034,1.14,0),v(0,1.07,0)];for(const s of [-1,1]){m.tri(b[3],b[2],add(v(0,1.15,0),v(0,0,s*.012)),edge,M.metal,v(.5,0,s).normalize());m.tri(b[2],b[1],v(0,1.15,s*.012),edge,M.metal,v(.5,.2,s).normalize());m.tri(b[1],b[0],v(0,1.15,s*.012),iron,M.metal,v(-.5,.2,s).normalize());m.tri(b[0],b[3],v(0,1.15,s*.012),iron,M.metal,v(-.5,0,s).normalize())}m.rod(v(0,-1.04,0),v(0,-.96,0),.008,.02,iron,8,M.metal)},
 lute:m=>{m.local(at(v()),()=>{m.oval(v(0,-.16,-.03),.15,.2,.09,0xa8642c,14,9,M.wood);m.oval(v(0,-.16,.035),.146,.196,.018,0xdcb070,14,5,M.wood);m.oval(v(0,-.1,.052),.038,.038,.004,0x3a2018,10,4,M.wood);m.box(v(0,.2,.03),.042,.42,.026,oak,M.wood);m.local(at(v(0,.41,.02),0,-.9),()=>m.box(v(0,.06,0),.05,.14,.022,oak,M.wood));for(let i=0;i<4;i++)m.rod(v(-.013+i*.009,-.28,.056),v(-.011+i*.0075,.4,.048),.0011,.0011,0xf0e6cc,3,M.metal);m.box(v(0,-.28,.05),.07,.012,.014,oak,M.wood)})},
 ball:m=>{m.oval(v(),.046,.046,.046,0xc4402c,10,7,M.cloth);ring(m,v(),.0465,.0465,-.006,.006,0xe8c25c,10,M.cloth)},
 orb:m=>{m.oval(v(),.085,.085,.085,0x7fb8ff,16,10,M.glow);m.oval(v(),.1,.1,.1,0x4a6ad0,16,10,M.ghost)},
 letter:m=>{m.box(v(),.12,.004,.17,0xeadcb8,0);m.oval(v(0,.004,.02),.018,.005,.018,0xa22c24,8,4,M.wood)},
 bow:m=>{ // Grip at the origin, limbs along Y, belly towards the archer (-Z).
  for(const s of [-1,1])m.line([v(0,s*.06,0),v(0,s*.3,-.012),v(0,s*.55,-.075),v(0,s*.72,-.165),v(0,s*.79,-.175)],[.016,.0155,.013,.009,.006],0x8a4e26,M.wood,8);m.rod(v(0,-.07,0),v(0,.07,0),.019,.019,hide,9,M.wood);for(const s of [-1,1])m.rod(v(0,s*.075,0),v(0,s*.09,0),.02,.019,0xd2a34e,8,M.metal)},
 arrow:m=>{ // Nock at the origin, head along +Y.
  m.rod(v(),v(0,.72,0),.0052,.0048,0xc9a06a,6,M.wood);m.loft([[.7,.012,.004],[.735,.013,.004],[.785,.001]],0x9fb0b6,6,M.metal);for(let i=0;i<3;i++){const a=i*TAU/3,d=v(sin(a),0,cos(a));for(const s of [1,-1]){const n=v(cos(a)*s,0,-sin(a)*s);m.face(v(0,.03,0),add(v(0,.035,0),d.clone().multiplyScalar(.026)),add(v(0,.12,0),d.clone().multiplyScalar(.022)),v(0,.155,0),i?0xe8e2d2:0xb8352a,M.cloth,n)}}},
 quiver:m=>{m.loft([[-.26,.042,.036],[-.24,.05,.042],[.14,.058,.048],[.17,.062,.052]],0x6a4026,10,M.wood);for(const y of [-.18,.1])ring(m,v(),.057,.049,y,y+.03,0xa06c36,10,M.wood);const r=rng(4);for(let i=0;i<7;i++){const x=(r()-.5)*.07,z=(r()-.5)*.055;m.local(at(v(x,.42+.03*r(),z),r()*3,PI+.06*(r()-.5),.08*(r()-.5)),()=>make.arrow(m))}},
 stave:m=>{m.line([v(0,-.02,0),v(.006,.25,0),v(-.004,.5,.004),v(0,.74,0)],[.017,.018,.016,.012],0xc79a62,M.wood,8);m.rod(v(0,-.03,0),v(0,-.018,0),.017,.017,0xe6c48c,8,M.wood)},
 cord:m=>m.rod(v(),v(0,1,0),.0055,.0055,0xcaa66c,6,M.cloth),
 strand:m=>{const r=rng(6);for(let i=0;i<14;i++)m.line([v(),v((r()-.5)*.05,-.09,(r()-.5)*.05),v((r()-.5)*.12,-.2-.06*r(),(r()-.5)*.1)],[.004,.004,.002],tint(0xc9a566,.8+.4*r()),M.cloth,4)},
 curl:m=>{for(let i=0;i<7;i++){const a=i*.8,b=a+.8;m.face(v(.012*sin(a),.012*cos(a),-.006),v(.012*sin(b),.012*cos(b),-.006),v(.012*sin(b),.012*cos(b),.006),v(.012*sin(a),.012*cos(a),.006),0xeccb92,M.wood)}},
 coinbag:m=>{m.loft([[0,.03,.03],[.02,.05,.045],[.06,.05,.045],[.085,.02,.02],[.11,.032,.03]],0x7a4a26,9,M.cloth);m.rod(v(0,.08,0),v(0,.092,0),.022,.022,0xd2a34e,8,M.metal)}
}
const cache=new Map()
export function gear(name){let m=cache.get(name);if(!m){m=new Mesh();make[name](m);cache.set(name,m.pack())}return m}
// ---- what stands at a place of work. The worker is at the origin and looks along +Z.
const bench=(m,w,d,h,c=pale)=>{m.box(v(0,h-.03,0),w,.06,d,c,M.wood);for(const x of [-1,1])for(const z of [-1,1])m.box(v(x*(w/2-.07),(h-.06)/2-.06,z*(d/2-.06)),.07,h+.06,.07,oak,M.wood);m.box(v(0,.2,0),w-.16,.05,.05,oak,M.wood)}
const place={
 anvil:m=>{m.local(at(v(.02,0,.6),0,0,0,1.36),()=>models.anvil(m));m.local(at(v(-.62,0,.35),0,0,0,.95),()=>models.bucket(m))},
 trestle:m=>{m.local(at(v(0,0,.56)),()=>{bench(m,1.5,.42,.84);m.box(v(.05,.875,0),1.15,.05,.2,0xd2a468,M.wood);const r=rng(5);for(let i=0;i<22;i++)m.oval(v((r()-.5)*1.5,.012,(r()-.5)*.9),.03,.018,.022,i%2?0xe6c48c:0xd2a868,5,4,M.wood)})},
 block:m=>{m.local(at(v(0,0,.72)),()=>{m.rod(v(0,-.05,0),v(0,.44,0),.23,.21,0x6d4a2e,12,M.wood);m.rod(v(0,.44,0),v(0,.446,0),.205,.205,0xc99a5c,12,M.wood)});const r=rng(12);for(let i=0;i<13;i++)m.local(at(v(.72+.3*(r()-.5),.07+.12*(i>8)+.1*(i>11),.55+.5*(r()-.5)),r()*.7+1.2),()=>models.log(m))},
 board:m=>m.local(at(v(0,0,.5)),()=>{bench(m,1.3,.56,.88);m.oval(v(.42,.92,.08),.09,.05,.08,0xf0dcb4,10,6,M.skin);m.oval(v(-.45,.92,.1),.07,.045,.07,0xd8a45c,10,6,M.skin);m.oval(v(-.3,.92,.18),.07,.045,.07,0xd29a50,10,6,M.skin);m.oval(v(0,.885,0),.26,.004,.17,0xf4ecdc,12,4,M.cloth)}),
 tub:m=>m.local(at(v(0,0,.5)),()=>{bench(m,.8,.5,.46,oak);m.loft([[.46,.22],[.5,.26],[.74,.31],[.76,.31]],0x96653c,14,M.wood,false);m.loft([[.74,.285],[.48,.24]],0x6b4a30,14,M.wood,false);for(const y of [.52,.68])ring(m,v(),.268+(y-.52)*.24,.268+(y-.52)*.24,y,y+.03,iron,14);m.rod(v(0,.66,0),v(0,.69,0),.28,.285,0x8fb4bf,14,M.wood);const r=rng(9);for(let i=0;i<14;i++)m.oval(v((r()-.5)*.36,.695,(r()-.5)*.36),.035,.016,.03,0xf2f6f6,6,4,M.skin)}),
 frame:m=>m.local(at(v(0,0,.72),0,-.1),()=>{for(const x of [-.62,.62])m.rod(v(x,-.08,0),v(x,1.75,0),.035,.03,oak,8,M.wood);for(const y of [.32,1.64])m.rod(v(-.7,y,0),v(.7,y,0),.03,.03,oak,8,M.wood);const n=9,q=(i,j)=>{const x=i/n*2-1,y=j/n*2-1,w=.46+.05*y*y-.09*Math.abs(Math.sin(y*3.1));return v(x*w,.98+y*.56-.04*Math.abs(x)**3*(y>0?1:-1),-.015-.03*(1-x*x)*(1-y*y))};for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){m.vertex(q(i,j),v(.1*(i-n/2)/n,.05,-1).normalize(),tint(0xc09468,.86+.2*sin(i*1.9+j*.7)*sin(j*1.1)+.08*((i*j)%3)),M.cloth);if(i&&j){const a=m.count-1;m.i.push(a-n-2,a-n-1,a-1,a-n-1,a,a-1,a-n-2,a-1,a-n-1,a-n-1,a-1,a)}}for(let i=0;i<7;i++){const y=i/6*2-1,c=q(0,Math.round((y+1)/2*n)),d=q(n,Math.round((y+1)/2*n));m.rod(c,v(-.62,c.y,0),.006,.006,0xb8a273,3,M.wood);m.rod(d,v(.62,d.y,0),.006,.006,0xb8a273,3,M.wood)}}),
 heap:m=>{const r=rng(31);m.local(at(v(.1,0,1.3)),()=>{m.loft([[-.05,.62,.5],[.18,.52,.42],[.4,.3,.25],[.52,.06,.05]],0xb8963f,13,M.wood);for(let i=0;i<150;i++){const a=r()*TAU,h=r()*.48,k=.6-h*.95,p=v(sin(a)*k,h,cos(a)*k*.82);m.rod(p,add(p,v((r()-.5)*.26,(r()-.4)*.12,(r()-.5)*.26)),.006,.002,i%3?0xd8b458:0xa8842f,3,M.wood)}})},
 desk:m=>m.local(at(v(0,0,.52)),()=>{bench(m,.95,.5,.98,ash);m.local(at(v(0,1.03,-.02),0,-.26),()=>{m.box(v(),.5,.02,.36,oak,M.wood);m.box(v(0,.014,0),.36,.008,.28,0xeadcb8,0);for(let i=0;i<9;i++)m.box(v(-.02+.02*(i%3),.02,.1-.025*i),.26-.05*(i%3),.002,.006,0x4a3a34,0)});m.rod(v(.4,.98,.1),v(.4,1.05,.1),.03,.022,0x2a3040,9,M.metal)}),
 chest:m=>m.local(at(v(0,0,.62)),()=>{m.box(v(0,.21,0),.86,.38,.46,oak,M.wood);m.box(v(0,.4,0),.78,.02,.38,0x2a1a10,M.wood);for(const x of [-.3,.3])m.box(v(x,.21,0),.05,.4,.475,iron,M.metal);m.local(at(v(0,.4,.23),0,-1.95),()=>{m.box(v(0,.03,.23),.88,.07,.46,ash,M.wood);for(const x of [-.3,.3])m.box(v(x,.03,.23),.05,.085,.47,iron,M.metal)});for(const [x,z,c] of [[-.2,.04,0xb3a482],[.05,-.04,0x6a5a48],[.24,.05,0x8a4a34]])m.oval(v(x,.42,z),.14,.05,.13,c,9,5,M.cloth)}),
 chopping:m=>m.local(at(v(0,0,.56)),()=>{bench(m,1.35,.6,.84,0x8a5a34);m.box(v(-.02,.88,-.02),.62,.075,.4,0xc09058,M.wood);const joint=(x,z,s,c)=>{m.oval(v(x,.93,z),.1*s,.05*s,.075*s,c,11,7,M.skin);m.oval(v(x+.01,.965,z),.07*s,.018,.05*s,0xe8c4b0,9,5,M.skin);m.oval(v(x-.09*s,.935,z),.022,.022,.022,0xf0e8d8,7,5,M.skin)};joint(-.08,0,1,0x9a3430);joint(.46,.08,.9,0x8a2c2a);joint(.5,-.14,.75,0xa84038)})
}
const places=new Map()
export function station(kind){let m=places.get(kind);if(!m){m=new Mesh();place[kind](m);places.set(kind,m.pack())}return m}
export const hasStation=k=>!!place[k]
