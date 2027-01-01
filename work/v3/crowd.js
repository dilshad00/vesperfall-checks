import {rng} from './core'
// People made from parts: a kind of body, a face, hair, a beard, clothes and dyes.
// Always the same ones, so that saved games and the model worker agree on them.
// far10 to far39 are men, far40 to far69 women, kid6 to kid23 children (even: girls).
const skins=[0xf2c4a4,0xefba96,0xeab492,0xe0a882,0xd8a482,0xd29a72,0xc4865e,0xb67a54,0xa86c48,0x94603f,0x8c5a3e,0x6f4632],fairHair=[0xe0c078,0xc88a48,0xa85a2c,0x7a5230,0x9a3f22,0x4a3a34,0xcaa46a],darkHair=[0x241a16,0x1c1412,0x2a1e1a,0x3a2a20,0x4a3020],grey=[0xd6d2ca,0xb8b0a8,0xc8c4c0,0x9a948c]
const lightEyes=[0x5f8fae,0x5a8a62,0x6a8296,0x5a7a66,0x6a7a4a,0x5f86b4],darkEyes=[0x46331f,0x3a2a1c,0x4a3a26,0x5a4028]
const cloth=[0x7a7a4c,0x9a5a34,0x5a6e84,0xb0a07a,0x7a8a5a,0xa0523c,0x6a7ea0,0xc89a4a,0x74607a,0x4a7a74,0x8a4a4a,0xd0c4a4,0x5a5f78,0xa8743c,0x6f8a7a,0x8a6a88],dark=[0x5a4a34,0x4a3a2c,0x6a4a34,0x6a3a2c,0x3e4a66,0x4a4a42,0x5a2e2a,0x3f4f3a,0x4a3e54,0x2f4a4a,0x6a5a34],legs=[0x4a4238,0x3c3a3e,0x45403c,0x4e4638,0x3a4048,0x54463a],gown=[0x5a5a40,0x6a3a34,0x4a5672,0x7a5a34,0x584a62,0x3f5a56,0x6a4a4a,0x4a5a3a,0x5f5468]
function look(kind,n){
 const r=rng(n*7349+kind*977+31);r();r();const pick=l=>l[Math.min(l.length-1,Math.floor(r()*l.length))],roll=p=>r()<p,girl=kind===1||kind===2&&n%2===0,child=kind===2,old=!child&&n%5===4
 const tone=(n*5+(kind===1?7:3))%skins.length,fair=tone<6,o={skin:skins[tone],hair:old?pick(grey):fair&&!roll(.25)?pick(fairHair):pick(darkHair),eyes:fair?pick(lightEyes):pick(darkEyes),tunic:pick(cloth),vest:pick(dark),trouser:girl?pick(gown):pick(legs),build:child?.74+.04*r():girl?.83+.07*r():.95+.17*r(),seed:1000+kind*100+n}
 if(girl)o.female=1;if(old)o.age=1
 if(child){Object.assign(o,{young:1,shape:'child',jaw:.97+.06*r(),nose:.97+.07*r(),face:{smile:.0024+.0014*r()}});if(roll(.45))o.freckles=1}
 else{
  o.shape=old?(roll(.65)?'aged':'stout'):['usual','lean','strong','stout','usual','lean','heavy','strong'][(n*3+kind)%8];o.jaw=(girl?.93:.96)+.13*r();o.nose=.92+.24*r()
  o.face={wide:-.045+.09*r(),chin:-.09+.18*r(),lips:-.0012+.003*r()+(girl?.0008:0),mouth:-.08+.17*r(),gap:-.0014+.0028*r(),cheek:-.003+.0065*r()};if(roll(.18))o.freckles=1
 }
 o.style=girl?pick(['braid','loose','bun','long','loose','braid']):child?pick(['short','curly','swept','fringe']):pick(['short','curly','tied','long','swept','fringe','buzz'])
 if(o.style==='buzz'){o.locks='buzz'}
 if(!girl&&!child){const b=r();if(b<.28)o.beard='short';else if(b<.48)o.beard='full';else if(b<(old?.75:.54))o.beard='long';else if(b<.8)o.stubble=1}
 const w=r();if(girl&&!child){if(w<.38)o.apron=pick([0xded2b4,0xe8e0cc,0xd4c8b0,0xc4b48c]);else if(w<.55)o.fine=1;else if(w<.68)o.fur=1}else if(!child){if(w<.16)o.fur=1;else if(w<.28)o.apron=pick([0x6a4a34,0x8a7a5c])}
 if(!o.fur&&roll(.4))o.rolled=1
 return o
}
export const crowd={}
for(let i=0;i<30;i++){crowd['far'+(10+i)]=look(0,i);crowd['far'+(40+i)]=look(1,i)}
for(let i=6;i<24;i++)crowd['kid'+i]=look(2,i)
const names=(a,b,old)=>Array.from({length:b-a},(_,i)=>i).filter(i=>(i%5===4)===old).map(i=>'far'+(a+i))
const lists=[names(10,40,false),names(10,40,true),names(40,70,false),names(40,70,true)]
// A stranger: u is 0 to 1.
export const stranger=(woman,old,u)=>{const l=lists[(woman?2:0)+(old?1:0)];return l[Math.min(l.length-1,Math.floor(u*l.length))]}
const near=(a,b)=>[16,8,0].reduce((d,k)=>d+((a>>k&255)-(b>>k&255))**2,0)
// A child takes after its parents: one of the three most alike in skin and hair.
export function childOf(looks,mother,father,girl,u){
 const p=[mother,father].map(r=>looks[r]).filter(Boolean),list=Array.from({length:24},(_,i)=>i).filter(i=>(i%2===0)===girl),far=i=>{const k=looks['kid'+i];return p.reduce((d,q)=>d+2*near(k.skin,q.skin)+near(k.hair,q.hair)*(q.age?.1:.6),0)}
 return 'kid'+list.sort((a,b)=>far(a)-far(b))[Math.min(2,Math.floor(u*3))]
}
export const SMALL={kidpip:'lad',kidrobin:'herdboy',kidtib:'youth'}
export const invented=role=>/^(far[1-6]\d|kid([6-9]|\d\d))/.test(role)
// Who a child becomes: a grown stranger as like it as can be.
export function grownFrom(looks,role,u){
 const k=looks[role],like=i=>2*near(looks[i].skin,k.skin)+near(looks[i].hair,k.hair);return [...lists[k.female?2:0]].sort((a,b)=>like(a)-like(b))[Math.min(2,Math.floor(u*3))]
}
