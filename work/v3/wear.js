import {abs} from './core'
import {mainBone,restPose} from './sculpt'
// Painted clothes. A sheet shows one person four times, straight on and without
// perspective: front, side, back, and the side once more without arm, strap and
// bag. The card lays the pictures back onto the body in its resting pose, so a
// garment needs no seams of its own. Sheets are painted over our own models
// (testing/watch.js sheet_<role>), so everything lies where it belongs.
export const WIDE=1536,HIGH=1024
// Points per metre, and the middle of each view (points from the left).
export const plan=(scale,deep=.5)=>{const a=.56*scale,b=deep*scale/2,gap=(WIDE-4*a-4*b)/5;return {scale,x:[gap+a,2*gap+2*a+b,3*gap+3*a+2*b,4*gap+4*a+3*b],foot:HIGH-24}}
// In the resting pose the arms hang out at a slant. What lies beyond this line is arm.
export const isArm=(x,y,build=1)=>y>.66&&abs(x)>(.150+(1.44-y)*.5)*(.55+.45*build)&&(y<1.33||abs(x)>.2*build)
// All sheets lie in one picture of 4096 x 4096: three beside each other, four rows.
export const ATLAS=4096,CELL=[ATLAS/3,ATLAS/4.5]
// role: whose template it was. The order here is the order in art/wear.webp.
export const SHEETS=[
 {role:'wayfarer',scale:468,deep:.5},
 {role:'guard',scale:468,deep:.5},
 {role:'una',scale:440,deep:.72},
 {role:'king',scale:440,deep:.72},
 {role:'forester',scale:468,deep:.5},
 {role:'soldier',scale:468,deep:.5},
 {role:'bandit',scale:468,deep:.5},
 {role:'farmer',scale:468,deep:.5},
 {role:'goodwife',scale:440,deep:.72},
 {role:'angler',scale:440,deep:.72},
 {role:'priest',scale:440,deep:.72},
 {role:'lady',scale:440,deep:.72}
]
export const sheetOf=role=>SHEETS.findIndex(q=>q.role===role)
// The dye, seven bits a colour, finer in the dark.
const pack=c=>{const q=x=>Math.round(Math.sqrt(Math.min(1,Math.max(0,x/2)))*127);return q(c[0])*16384+q(c[1])*128+q(c[2])}
const own=new Set(['wayfarer','guard','una','king','forester','soldier','bandit'])
// Which painting somebody wears. The people of the village share undyed ones, and
// their own colours are laid over the wool.
export function outfit(role,s,robe,heavy){
 const plain=role.split(/[~+]/)[0].replace('_bare','');if(own.has(plain)&&!role.includes('+'))return {sheet:sheetOf(plain),dyed:false}
 // The riders of Karth wear the same mail, but black and crimson.
 if(heavy)return {sheet:sheetOf('guard'),dyed:plain==='soldierkarth'}
 return {sheet:s.young?s.female?'girl':'boy':sheetOf(s.female?(s.hood?'priest':s.fine?'lady':s.apron||plain==='cook'||plain==='host'?'goodwife':'angler'):robe||s.hood?'priest':'farmer'),dyed:true}
}
// Arms are as long in broad people as in slight ones, and only sit further out.
const reach=build=>restPose(build).J[1].S.x
const arm=code=>{const a=mainBone(code);return a>2&&a<9||a===28||a===29}
// Every point of cloth, leather and metal learns which sheet it belongs to, where on
// it the point lies, and which colour is laid over the painting (1 is as painted).
// parts: [first point, end, sheet or -1 for none, dyed]. Points outside of them take
// the sheet of the outfit. Faces, skin and hair have pictures of their own.
// 'legs' are trousers without a tunic over them, dyed anew; under the jerkin of the
// painting they go on as below it. Three sheets are mixed ones: 'plain' is a leather apron (the back of the vest above
// the belt, the back of a skirt below it), 'boy' and 'girl' have sleeves without bracers.
export function sew(m,build,fit,parts,buildOf,wide=()=>1){
 const V=m.v,one=pack([1,1,1]),from=V.slice(),is=new Int8Array(V.length/12).fill(-1),how=new Map();let at=0
 const pick=(n,y,limb)=>typeof n==='number'?n:n==='legs'?0:n==='boy'?sheetOf(limb?'angler':'farmer'):sheetOf(y>1.03&&!limb?'farmer':'angler')
 // Lays point i onto sheet q, as point o of the mesh.
 const lay=(i,o,q,n,dyed)=>{
  const a=i*12,S=SHEETS[q],P=plan(S.scale,S.deep),b=buildOf(S.role),x=from[a]
  for(let k=0;k<12;k++)V[o*12+k]=from[a+k]
  V[o*12+6]=(arm(from[a+10])?x+Math.sign(x)*(reach(b)-reach(build)):x*b/build/wide(from[a+1]))+(n==='plain'?(P.x[2]-P.x[0])/S.scale:0)
  V[o*12+7]=n==='legs'&&from[a+1]>.8?1.6-from[a+1]:from[a+1];V[o*12+8]=dyed?pack([from[a+6],from[a+7],from[a+8]]):one;V[o*12+9]=from[a+9]+100*(q+1)
 }
 const some=(start,end,n,dyed)=>{
  if(n<0)return
  for(let i=start;i<end;i++){const kind=from[i*12+9];if(kind>=30||dyed&&kind!==0&&kind!==1&&kind!==6)continue
   const q=pick(n,from[i*12+1],arm(from[i*12+10]));lay(i,i,q,n,dyed);is[i]=q;if(typeof n!=='number')how.set(i,[n,dyed])}
 }
 for(const [a,b,n,dyed] of parts){some(at,a,fit.sheet,fit.dyed);some(a,b,n,dyed);at=b}
 some(at,is.length,fit.sheet,fit.dyed)
 // A triangle lies on one sheet. Where two meet, its points are doubled.
 if(how.size){const twins=new Map(),I=m.i;for(let t=0;t<I.length;t+=3){const q=is[I[t]];if(q<0||is[I[t+1]]===q&&is[I[t+2]]===q)continue
  for(let k=1;k<3;k++){const i=I[t+k];if(is[i]===q||!how.has(i))continue;const key=i*16+q;let o=twins.get(key);if(o===undefined){o=V.length/12;for(let z=0;z<12;z++)V.push(0);lay(i,o,q,...how.get(i));twins.set(key,o)}I[t+k]=o}}}
 return m
}
