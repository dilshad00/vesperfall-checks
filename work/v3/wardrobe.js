import {v,sin,cos,abs,tint,rgb} from './core'
import {looks} from './body'
import {Sheet,cutCape} from './cloth'
// What the traveller wears: single garments, each in a colour of its own.
// A cape that is taken off falls to the ground and stays there until somebody
// picks it up.
export const DYES=[['Red',0xb8352a],['Crimson',0x7a1f26],['Blue',0x2f4f86],['Green',0x3f6b3f],['Violet',0x5b3d86],['Gold',0xb98a34],['Brown',0x6b4a30],['Grey',0x6d7078],['Black',0x2a2a30],['White',0xd9d3c4]]
export const OUTER=[['jerkin','Jerkin'],['robe','Long robe'],['plate','Breastplate'],['none','None']]
export const PARTS=[['cape','Cape'],['scarf','Scarf'],['gloves','Gloves'],['shirt','Shirt'],['fur','Fur collar'],['helm','Helmet']]
export const usual=()=>({cape:1,scarf:1,gloves:1,shirt:1,fur:0,outer:'jerkin',dye:{cape:0,shirt:0,outer:1,legs:7}})
export const wearing=s=>s.wear??=usual()
const dyeOf=(k,i)=>k==='cape'&&i===0?0xd4201b:k==='outer'&&i===1?0x8c2c26:k==='legs'&&i===7?0x34374c:DYES[i][1]
// The body model for what is worn now. The usual clothes are the old model.
export function wearRole(s){
 const w=wearing(s),d=w.dye,key=w.scarf&&w.gloves&&w.shirt&&!w.fur&&!w.helm&&w.outer==='jerkin'&&d.shirt===0&&d.outer===1&&d.legs===7&&d.cape===0?'wayfarer':'wayfarer+'+[w.scarf,w.gloves,w.shirt,w.fur,w.helm?1:0,w.outer,d.shirt,d.outer,d.legs,d.cape].join('')
 if(!looks[key])looks[key]={...looks.wayfarer,wear:{...w},helm:w.helm?1:0,outer:w.outer,tunic:dyeOf('shirt',d.shirt),vest:dyeOf('outer',d.outer),trouser:w.outer==='robe'?dyeOf('outer',d.outer):dyeOf('legs',d.legs),scarf:dyeOf('cape',d.cape)}
 return key
}
export const capeCut=dye=>(cols,rows)=>new Sheet(cols,rows,cutCape(1.27),(u,w,inside)=>{
 const e=abs(u)>.955||w>.968,base=dye?DYES[dye][1]:0xd4201b,trim=dye===5?0x6b4a30:dye?0xd2a455:0xc96b32;return tint(e?trim:base,(inside?.6:1)*(.93+.07*sin(u*17))*(.9+.12*w))
})
export function toggle(w,part){
 const s=w.s,c=wearing(s);if(part!=='cape'){c[part]=c[part]?0:1;return}
 if(c.cape){c.cape=0;const p=w.p,yaw=p.walkYaw??p.yaw;s.coat={zone:s.zone,x:p.x-sin(yaw)*.75,z:p.z-cos(yaw)*.75,yaw,dye:c.dye.cape,at:s.time};w.coatSheet=null;w.fx('soft',v(p.x,p.y+.3,p.z),0)}
 else if(!s.coat)c.cape=1
 else w.say('Your cape lies where you left it.',2)
}
export function pickUp(w){const s=w.s,c=wearing(s);if(!s.coat)return;c.cape=1;c.dye.cape=s.coat.dye;s.coat=null;w.coatSheet=null;w.fx('swish',w.p.eye,0);w.say('You put the cape round your shoulders.',1.6);w.event('coat',1)}
// The cape on the ground: the same cloth, without shoulders in it.
export function drawCoat(w,r){
 const s=w.s,c=s.coat;if(!c||c.zone!==s.zone)return
 const eye=r.cam.position,d=Math.hypot(c.x-eye.x,c.z-eye.z);if(d>40)return
 const y=w.land.floor(c.x,c.z);let q=w.coatSheet
 if(!q||q.key!==c.x+','+c.z){q=w.coatSheet=capeCut(c.dye)(11,11);q.key=c.x+','+c.z;const fresh=s.time-(c.at??-9)<3;q.lay(c.x,y+(fresh?1.25:.12),c.z,c.yaw,s.time,fresh)}
 if(d<22)q.step(s.time,null,[],(x,z)=>w.land.floor(x,z),v(.15,0,.06),.3,w.space.around(c.x,c.z,1.5).filter(b=>!b.body));else if(!q.mesh.stamp)q.weave()
 r.draw(q.mesh,undefined,v(c.x,y+.2,c.z),1.6,1,true,.82)
}
