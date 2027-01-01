import {v,at,sin,cos,abs,PI,tint,rng,lerp,Z,UP} from './core'
import {MAT as M} from './mesh'
import {SKIN as S,face,block,turned,beam} from './masonry'
import {hearth,lattice,ringLight,wick} from './banquet'
import {skin,gap,frame,rug,sconce} from './throne'
import {drop} from './sink'
import * as G from './goods'
import * as J from './joinery'
// The four smaller rooms of the castle, after the user's pictures: the king's
// bedroom, the alchemist's library, the kitchen, and the guardroom with the cell.
const half=PI/2,stone=0xaaa59c,flag=0xa8a094,oak=0x65422a,board=0x85562f,gold=0xd8a13c,iron=0x4a4852,red=0x7c1820,top=5.16
export const ROOMS={
 bed:{x0:5.92,x1:14.6,z0:-9.5,z1:-.22,top},library:{x0:5.92,x1:14.6,z0:.22,z1:9.5,top},
 kitchen:{x0:-14.6,x1:-5.92,z0:3.72,z1:9.5,top},guard:{x0:-14.6,x1:-5.92,z0:-9.5,z1:-5.97,top}}
const WELL=8.02,WZ=-7.86,CROSS=10.4
export const BED=[13.4,-2.35]
export const kitchenFire=[-10.6,9.48],bedFire=[10.6,-9.48]
// Where the stair to the gallery hangs into a room the ceiling stays open.
const well=s=>(a,b,e,f)=>{const near=s>0?a<WELL&&e<WZ:b>-WELL&&e<WZ;if(!near)return null;const l=[];if(f>WZ)l.push([a,b,WZ,f]);if(s>0?b>WELL:a<-WELL)l.push(s>0?[Math.max(a,WELL),b,e,Math.min(f,WZ)]:[a,Math.min(b,-WELL),e,Math.min(f,WZ)]);return l}
const walls=(m,q,far,wall,doors,clear={})=>{for(const side of 'wesn'){const [a,b]='we'.includes(side)?[q.z0,q.z1]:[q.x0,q.x1];J.onWall(m,q,side,X=>{const g=(doors[side]||[]).map(([c,w,s])=>gap(X(c),w,0,s)),l=Math.min(X(a),X(b)),r=Math.max(X(a),X(b));
  // The wall towards the hall is lower where the stair comes through.
  const inner=q.z0<-9&&(q.x0>0?side==='w':side==='e');if(inner){const c=X(WZ);wall(m,c<l+2?c:l,c<l+2?r:c,top,g,[]);skin(m,c<l+2?l:c,c<l+2?c:r,0,()=>2.62,[],stone,S.castle,.9)}else wall(m,l,r,top,g,(clear[side]||[]).map(([c,w])=>[X(c),w]))
  for(const [i,k] of g.entries())frame(m,k,far,doors[side][i][3]||0,.24)})}}
// ------------------------------------------------------------- the king's bedroom
function bedroom(m,r,far){
 const q=ROOMS.bed;J.floorOf(m,q,S.flag,flag,far);J.ceiling(m,q,far,{well:well(1)});walls(m,q,far,(m,a,b,h,g,clear)=>J.timbered(m,a,b,h,g,far,{clear}),{w:[[-4.6,.95,2]],n:[[CROSS,.8,1.9,.46]]},{e:[[-5.9,1.8]]})
 J.onWall(m,q,'e',X=>{J.casement(m,X(-5.9),1.05,1.7,2.1,2,{sill:.36});if(!far)J.curtains(m,X(-5.9),.55,1.95,2.85)})
 m.local(at(v(bedFire[0],0,bedFire[1]),0,0,0,.74),()=>hearth(m,far,{top:top/.74,slab:1.36,arms:()=>{}}))
 rug(m,9.3,-4.35,2.9,4.1,0x7c2028,far);if(far)return
 J.onWall(m,q,'s',()=>{m.local(at(v(bedFire[0],2.62,.62)),()=>{J.picture(m,0,0,.01,.01,0)});J.picture(m,13.2,2.5,1.0,1.25,1);J.wallCandles(m,12.4,1.95);J.wallCandles(m,8.75,1.95)})
 J.onWall(m,q,'n',X=>{J.picture(m,X(7.6),2.45,1.5,1.05,0);J.wallCandles(m,X(9.15),2.05)});J.onWall(m,q,'e',X=>{J.picture(m,X(BED[1]),3.62,.9,.7,0)})
 J.onWall(m,q,'w',X=>{J.wallCandles(m,X(-6.1),2.05);J.picture(m,X(-2.0),2.4,1.1,1.35,1)})
 // What stands on the mantel and on the sill.
 for(const [x,k,c] of [[9.75,1,0x5f7468],[11.45,.9,0xa8583a]])J.pot(m,v(x,1.88,-8.85),k,c,0);for(const x of [10.2,11])wick(m,x,1.88,-8.82,.16,.03);J.pot(m,v(14.36,1.0,-6.35),1,0xa8583a,0);J.pot(m,v(14.36,1.0,-5.5),.8,0xc9b48c,2)
}
function layBedroom(m){
 const drawn=(key,x,z,yaw,y=.012,s=1)=>drop(m,key,v(x,y,z),yaw,s)
 drawn('bed:2.05,'+red+',2',BED[0],BED[1],-half);drawn('coffer',11.85,BED[1],-half);for(const s of [-1,1]){const z=BED[1]+s*1.42;drawn('stand',14.2,z,-half);drawn('branch:3',14.2,z,half,.7);}
 drawn('book:0.07,0.24,'+0x6e2a24,14.05,-.78,.4,.695);drawn('coffer',13.85,-5.9,-half,.012,.9);drawn('plant:1.5',14.1,-7.6,0);drawn('armchair',9.5,-7.0,2.75);drawn('armchair',11.7,-7.0,-2.75);drawn('stand',10.6,-6.6,0);drawn('goblet',10.5,-6.6,0,.7);drawn('jug',10.72,-6.66,1,.7)
 drawn('desk:0.75,1.5,0',6.45,-1.6,0);drawn('stall',7.25,-1.6,-half);drawn('tome',6.45,-1.7,half,.82);drawn('branch:1',6.4,-1.1,0,.82);drawn('tomes:2',6.42,-2.1,.4,.82);drawn('bookcase:1.3,2.4,9',8.35,-.45,PI);drawn('chest',7.1,-8.7,0)
}
// ------------------------------------------------------------- the alchemist's library
function library(m,r,far){
 const q=ROOMS.library;J.floorOf(m,q,S.flag,flag,far);J.ceiling(m,q,far,{});walls(m,q,far,(m,a,b,h,g,clear)=>{skin(m,a,b,0,()=>h,g,stone,S.castle,far?1.6:.8);if(!far){const n=Math.max(2,Math.round((b-a)/2.9));for(let i=0;i<=n;i++){const x=lerp(a+.12,b-.12,i/n);if(g.some(k=>abs(x-k.o)<k.w+.35)||clear.some(([c,w])=>abs(x-c)<w/2+.3))continue;block(m,v(x,h/2,.07),.24,h,.17,oak,S.beam,{grain:'y',shift:i*.4,skip:'b'});for(const s of [-1,1])if(x+s*.7>a&&x+s*.7<b)beam(m,v(x,h-1,.08),v(x+s*.68,h-.28,.08),.15,.12,tint(oak,.9))}block(m,v((a+b)/2,h-.14,.06),b-a,.26,.16,tint(oak,.85),S.beam,{grain:'x',skip:'b'})}},{w:[[5.2,.95,2]],s:[[CROSS,.8,1.9]]},{e:[[6.4,1.05],[2.9,1.05]]})
 for(const z of [6.4,2.9])lattice(m,q.x1-.02,1.35,z,-half,1.05,1.75);if(far)return
 const n=rng(5);J.herbs(m,v(7.7,3.95,4.2),1.7,0x6b8a3a,1);J.herbs(m,v(8.25,3.9,3.7),1.5,0x55793a,2,0xe0d8a0);J.herbs(m,v(8.9,3.95,4.1),1.6,0x7a9446,3);for(const [x,z] of [[7.7,4.2],[8.25,3.7],[8.9,4.1]])m.rod(v(x,4.1,z),v(x,5,z),.006,.006,0xb89a62,4,M.wood)
 J.onWall(m,q,'e',X=>{J.wallCandles(m,X(7.75),2.15);J.wallCandles(m,X(1.55),2.15)});J.onWall(m,q,'w',X=>{J.wallCandles(m,X(3.75),2.2)})
 for(const [z,k,c] of [[6.05,.9,0x5f7468],[6.75,.8,0xa8583a],[2.9,1,0xc9b48c]])J.pot(m,v(14.45,1.36,z),k,c,1)
}
function layLibrary(m){
 const d=(key,x,z,yaw,y=.012,s=1)=>drop(m,key,v(x,y,z),yaw,s);let n=1
 for(const x of [7.2,9.05,10.9,12.75])d('bookcase:1.75,3.1,'+n++,x,9.27,PI);for(const x of [7.0,8.55])d('bookcase:1.4,3.1,'+n++,x,.45,0);for(const x of [12.2,13.65])d('bookcase:1.35,2.9,'+n++,x,.45,0);d('bookcase:1.5,2.9,'+n++,14.37,4.65,-half)
 // Shelves of potions beside the door.
 const shelf=(z)=>{d('shelf:1.7,2.5,4',6.18,z,half);for(let j=0;j<4;j++)for(let i=0;i<5;i++){const Z0=z-.62+i*.31,y=.165+(2.357/4)*j;if(j===0)d('tomes:'+(i+n),6.2,Z0,half,y,.8);else if((i*7+j*3)%4)d('flask:'+((i+j*2)%5),6.2,Z0,i,y,1+.25*((i+j)%2));else d('bottle:'+(i+j)%6,6.2,Z0,0,y)}for(const [i,c] of [[-.4,0],[.05,1],[.45,3]])d('flask:'+c,6.2,z+i,0,2.68,1.5)}
 shelf(2.35);shelf(7.95)
 d('desk:1.15,2.6,1',10,4.75,half);const y=.82;d('globe',9.55,4.85,.4,y,1.1);d('tome',10.35,4.5,PI,y);d('tomes:1',10.95,4.95,.3,y);d('tomes:3',9.05,4.55,1.2,y,.8);for(const [x,z,h] of [[9.2,5.05,.3],[9.05,4.95,.2],[9.32,4.93,.16]])d('candle:'+h,x,z,0,y);d('flask:0',10.75,4.6,0,y,.9);d('scroll:0.4,0.03,'+0xeadfb8,10.4,5.08,.3,y)
 d('seat',10.1,5.75,PI);d('seat',8.15,4.75,half);d('desk:0.8,1.9,0',14.05,6.4,0);d('seat',13.25,6.4,half);d('tome',14.0,6.2,-half,y);d('branch:3',14.15,7.05,half,y);d('tomes:4',14.1,5.75,.2,y);d('flask:2',13.95,6.75,0,y,.8);d('orrery',7.4,7.0,0);d('plant:1.7',14.1,8.6,0);d('plant:1.3',14.15,3.55,0)
}
// ------------------------------------------------------------- the kitchen
function kitchen(m,r,far){
 const q=ROOMS.kitchen;J.floorOf(m,q,S.flag,flag,far,{brick:7});J.ceiling(m,q,far,{});walls(m,q,far,(m,a,b,h,g,clear)=>J.timbered(m,a,b,h,g,far,{panel:false,foot:1.05,clear}),{e:[[5.2,.95,2]],s:[[-7.4,.8,1.9,.46]]},{w:[[6.85,1.6]]})
 J.onWall(m,q,'w',X=>{for(const z of [6.85])J.casement(m,X(z),1.35,1.5,1.35,2)})
 m.local(at(v(...[kitchenFire[0],0,kitchenFire[1]]),PI),()=>{hearth(m,far,{top,slab:1.36,hood:S.field,arms:()=>{if(far)return;for(const [x,k] of [[-1.05,.2],[-.5,.17],[1.1,.18]])m.local(at(v(x,2.56+k,.98),0,half-.16),()=>turned(m,v(),[[0,k*.55],[.012,k*.62],[.02,k*.95],[.034,k],[.036,k*.93]],18,0xc46f3c,{k:M.metal,size:1}));for(const [x,k] of [[0,1],[.3,.8],[.62,1.1]])J.pot(m,v(x,2.54,1.1),k,[0xa8583a,0x7a6a5a,0x5f7468][k*3%3|0],1);wick(m,1.45,2.54,1.12,.16,.03)}})
  if(far)return;J.cauldron(m,v(.62,1.02,.62),.95,.75);m.rod(v(.62,1.95,.62),v(1.2,1.95,.2),.02,.02,iron,6,M.metal)
  // A joint on the spit.
  for(const s of [-1,.32]){m.rod(v(s*1.02,.12,.98),v(s*1.02,.98,.98),.018,.015,iron,6,M.metal);m.oval(v(s*1.02,.99,.98),.03,.03,.03,iron,7,5,M.metal)}m.rod(v(-1.2,.92,.98),v(.5,.92,.98),.012,.012,iron,6,M.metal);m.local(at(v(-.38,.92,.98),0,0,half),()=>m.loft([[-.24,.05],[-.18,.1],[0,.125],[.16,.1],[.24,.045]],0x9a4a2a,10,M.cloth))
  for(const [x,y] of [[1.72,1.55],[1.86,1.45]])J.ladle(m,v(x,y,1.09));for(let i=0;i<3;i++)m.rod(v(1.66+i*.1,.05,1.2+.02*i),v(1.68+i*.1,.92,1.1),.012,.01,iron,6,M.metal)})
 m.local(at(v(-7.55,0,q.z1-.02),PI),()=>J.oven(m,far));J.onWall(m,q,'w',X=>m.local(at(v(X(4.65),0,0)),()=>J.sink(m,far)));J.ropeRug(m,-10.6,7.75,1.05,.42);if(!far)J.ropeRug(m,-13.2,5.35,.5,.5);if(far)return
 // Two rails under the ceiling, hung with food and copper.
 for(const [x,z0,z1,o] of [[-10.4,4.35,7.6,0],[-12.6,5.2,8.4,5]]){for(const z of [z0,(z0+z1)/2,z1])m.rod(v(x,3.0,z),v(x,5,z),.012,.012,iron,5,M.metal);m.rod(v(x,3,z0-.1),v(x,3,z1+.1),.018,.018,iron,7,M.metal);const n=11;for(let i=0;i<n;i++){const p=v(x,2.86,lerp(z0,z1,i/(n-1))),t=(i+o)%11;if(t===0||t===7)J.herbs(m,p,1.15,t?0x55793a:0x7a8f3e,i+3);else if(t===1)J.string(m,p,11,.036,0xe6dcc6);else if(t===2||t===3)J.ham(m,p,i,1);else if(t===4||t===5)J.sausages(m,p,i*.4);else if(t===6)J.string(m,p,9,.05,0xc4803a);else if(t===8||t===9)J.pan(m,v(p.x,p.y+.12,p.z),.14+.02*(i%2),half);else J.herbs(m,p,.9,0x9a3a2a,i)}}
 J.onWall(m,q,'w',X=>{for(const y of [1.65,2.2]){block(m,v(X(8.45),y,.13),.9,.04,.24,board,S.beam,{grain:'x'});for(const e of [-.34,.34])block(m,v(X(8.45)+e,y-.08,.08),.05,.13,.14,oak,S.beam)}for(let i=0;i<4;i++){J.pot(m,v(X(8.45)-.32+i*.21,2.22,.13),.95+.1*(i%2),[0xa8583a,0x5f7468,0x8c4a30,0xc9b48c][i],i);J.jar(m,v(X(8.45)-.32+i*.21,1.67,.13),1.1,[0xc98a2a,0xb08a42,0x7a2a22,0x6f8a3a][i])}})
 J.onWall(m,q,'s',X=>{block(m,v(X(-13.1),1.95,.04),.9,.08,.04,board,S.beam,{grain:'x'});for(let i=0;i<4;i++)J.ladle(m,v(X(-13.1)-.33+i*.22,1.94,.09),[0x8a6a42,iron,0xc46f3c,iron][i],.045+.01*(i%2),.3)});J.onWall(m,q,'n',X=>J.string(m,v(X(-12.65),2.3,.1),12,.034,0xe6dcc6))
 J.logPile(m,-13.2,8.95,half,5,.62);for(const [x,z,k] of [[-11.95,4.12,1],[-11.5,4.15,.85],[-6.4,6.55,1]])J.sack(m,v(x,.012,z),k);m.rod(v(-12.78,.02,9.1),v(-12.7,1.5,9.36),.016,.014,board,6,M.wood);m.loft([[.0,.1,.05,-12.78,9.1],[.12,.09,.04,-12.775,9.12],[.26,.02,.02,-12.765,9.14]],0xb89a52,8,M.cloth);m.local(at(v(-8.75,0,9.1),0,.1),()=>{m.rod(v(0,.4,0),v(0,1.7,0),.018,.018,board,6,M.wood);block(m,v(0,.22,0),.26,.44,.02,board,S.beam,{grain:'y'})})
}
function layKitchen(m,r){
 const d=(key,x,z,yaw=0,y=.012,s=1)=>drop(m,key,v(x,y,z),yaw,s),y=.872
 d('worktop:1.2,2.9,2',-10.4,5.95);for(let i=0;i<2;i++)G.cabbage(m,v(-10.6+.3*i,y,4.85+.1*i),i);d('loaf',-10.2,5.5,.4,y,1.2);d('loaf',-10.15,5.85,1.1,y,1.2);d('jug',-10.75,5.35,0,y,1.2);d('bowl',-10.7,6.0,0,y);d('bowl',-10.1,6.35,0,y);d('knife',-10.6,6.35,.8,y);d('cutting',-10.45,6.7,.1,y);d('fish',-10.4,6.72,.4,y+.05,1);d('pin',-10.2,7.1,1.2,y);G.cheese(m,v(-10.75,y,7.0))
 d('worktop:0.8,2,5',-14.1,6.95);d('jug',-14.15,6.3,1,y,1.3);d('basket',-14.1,7.55,0,y,.9);G.cabbage(m,v(-14.05,y,6.7),2);d('bowl',-14,7.05,0,y)
 d('larder:1.75,2.3,1',-13.55,9.24,PI,.012);d('larder:1.8,2.4,2',-6.18,7.9,-half);d('larder:1.9,2.2,3',-9.75,3.98);d('barrel',-13.35,4.14,0,.012,.9);d('barrel',-12.62,4.12,.6,.012,.9);d('cask',-6.45,9.1,.4);G.pumpkin(m,v(-6.5,.012,4.15));G.bucket(m,v(-13.4,.012,5.9));G.basket(m,v(-8.4,.012,4.2));for(const z of [5.3,6.6])d('stool',-9.35,z)
}
// ------------------------------------------------------------- the guardroom
function guard(m,r,far){
 const q=ROOMS.guard;J.floorOf(m,q,S.flag,tint(flag,.92),far);J.ceiling(m,q,far,{well:well(-1),girder:false});walls(m,q,far,(m,a,b,h,g)=>skin(m,a,b,0,()=>h,g,stone,S.castle,far?1.6:.8),{n:[[-7.6,.8,1.9,.46]]})
}
export const parts={bedroom,library,kitchen,guard}
export function chambers(m,r,far){bedroom(m,r,far);library(m,r,far);kitchen(m,r,far);guard(m,r,far)}
export function chamberLights(m){ringLight(m,10,3.75,4.75,.62,8,5);ringLight(m,9.3,3.75,-4.5,.62,8,5)}
export function layChambers(m,r){layBedroom(m);layLibrary(m);layKitchen(m,r)}
// What lights them, for the baked light and for loose things.
const warm=[1,.6,.3],day=[.86,.9,.94]
export const chamberLamps=[[...kitchenFire,0]].map(([x,z])=>[x,.9,z-1,5,[1,.5,.2]]).concat([[bedFire[0],.8,bedFire[1]+.9,3.6,[1,.52,.22]],[10,3.8,4.75,4.6,[1,.74,.44]],[9.3,3.8,-4.5,4.2,[1,.74,.44]],[13.6,2.4,-5.9,4.2,day],[13.5,2.6,6.4,3.8,day],[13.5,2.6,2.9,3.8,day],[-13.6,2.1,6.85,3.6,day],[-7.55,1.3,8,1.6,[1,.45,.18]],[-10.2,3.6,5.4,3,[1,.76,.5]],[13.9,1.2,-3.77,1,warm],[13.9,1.2,-.93,1,warm],[7,2.2,2.35,1.5,[.6,.5,1]],[7,2.2,7.95,1.5,[.6,.5,1]],[-8.6,3,-7.4,2.6,warm]])
export const chamberLight=k=>({bed:{lamp:[9.6,3.9,-4.6],lampK:9,fire:[10.6,1,-8.1]},library:{lamp:[10,3.8,4.75],lampK:9,fire:[9.2,1.4,4.9]},kitchen:{lamp:[-10.3,3.9,6],lampK:9,fire:[-10.6,1,8]},guard:{lamp:[-9.5,3.6,-7.6],lampK:7,fire:[-6.9,2.4,-7.4]}})[k]
export const chamberShine=[[14.5,2.1,-5.9,1.7,2.1],[14.5,2.4,6.4,1,1.9],[14.5,2.4,2.9,1,1.9]]
export const chamberSolids=[[kitchenFire[0],8.95,3.75,1.1,3],[bedFire[0],-9.05,2.8,.95,3],[-7.55,8.95,1.55,1.1,2.1],[-14.2,4.65,.8,1.5,1]]
