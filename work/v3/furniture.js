import data from '../art/props.bin'
import {v} from './core'
import {MAT as M} from './mesh'
// Furniture from the Fantasy Props MegaKit by Quaternius (CC0, art/PROPS-LICENSE.txt),
// made ready by art-tools/convert-props.py. Every piece is a thing like all others:
// it can be carried, thrown, burned and broken (things.js).
let head=null,at0=0,view=null
const table=()=>{if(!head){const b=data;view=new DataView(b.buffer,b.byteOffset,b.byteLength);const n=view.getUint32(0,true);head=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n)));at0=4+n}return head}
export function propInto(m,name,k=1){
 const [ov,nv,oi,ni,sc,lo]=table()[name],V=view,p=v(),n=v(),first=m.count
 for(let i=0,o=at0+ov;i<nv;i++,o+=14){p.set((V.getUint16(o,true)*sc+lo[0])*k,(V.getUint16(o+2,true)*sc+lo[1])*k,(V.getUint16(o+4,true)*sc+lo[2])*k);n.set(V.getInt8(o+6),V.getInt8(o+7),V.getInt8(o+8)).normalize();m.vertex(p,n,V.getUint8(o+9)<<16|V.getUint8(o+10)<<8|V.getUint8(o+11),V.getUint8(o+12))}
 for(let i=0,o=at0+oi;i<ni;i++,o+=2)m.i.push(first+V.getUint16(o,true));return m
}
const wood={mat:'wood',burn:1,tough:8,bounce:.1}
const F=(title,model,size,mass,hp,more={})=>[title,model,size,mass,hp,more]
// name: title, model, measures, weight, how much it stands
const list={
 oakbed:F('Oak bed','bed1',[1.88,.8,2.41],72,90,{boxes:[[0,.3,0,1.84,.6,2.3]]}),oakbench:F('Long bench','bench',[2.78,.53,.53],26,60),bookcase2:F('Tall bookcase','bookcase',[1.46,2.54,.43],58,80,{wall:.9}),lectern2:F('Lectern','lectern',[.5,1.44,.5],16,40),
 cabinet2:F('Cabinet','cabinet',[1.36,1,.36],40,70),candelabra:F('Standing candelabra','candelabra',[.66,1.31,.66],11,40,{mat:'metal',burn:0}),candlestick:F('Three candles','candlestick',[.44,.46,.14],1.6,20,{mat:'metal',burn:0}),bigpot:F('Cauldron','cauldron',[.94,.8,.9],30,99,{mat:'metal',burn:0,tough:99}),
 oakchair:F('Oak chair','chair',[.56,1.12,.54],8,30),oakchest:F('Iron-bound chest','chest',[1.24,.7,.74],34,80),nightstand:F('Small shelf','nightstand',[.68,1.2,.38],12,35),archshelf:F('Arched shelf','shelf',[1.24,1.58,.31],30,60),
 oakstool:F('Oak stool','stool',[.46,.58,.46],5,26),oaktable:F('Long table','table',[2.84,.81,1.08],54,90),vase:F('Wide vase','vase',[.64,.51,.64],7,8,{mat:'clay',burn:0,tough:2}),urn:F('Urn','urn',[.34,.48,.34],4,7,{mat:'clay',burn:0,tough:2}),
 weaponrack:F('Weapon rack','weapons',[1.38,1.1,.9],30,60),workbench:F('Workbench','workbench',[2,.89,1],58,90),kegstand:F('Keg on a stand','keg',[1.34,1.25,.72],60,80),marketstall:F('Market stall','stall',[1.84,2.6,.93],60,80,{boxes:[[0,.45,0,1.8,.9,.85],[-.86,1.7,0,.1,1.7,.8],[.86,1.7,0,.1,1.7,.8]]})
}
export const furnitureKinds={}
for(const [k,[title,model,size,mass,hp,more]] of Object.entries(list))furnitureKinds[k]=()=>{const {boxes,...q}=more;return {...wood,title,size,mass,hp,...q,...(boxes?{boxes:boxes.map(([x,y,z,w,h,d])=>[x,y-size[1]/2,z,w/2,h/2,d/2])}:{}),draw:m=>propInto(m,model)}}
void M
