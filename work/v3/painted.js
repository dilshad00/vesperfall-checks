import sheet from '../art/icons.webp'
import {DYES} from './wardrobe'
// Painted icons for every spell, weapon and thing (art-tools/convert-icons.py). Names in the order of the sheet.
const NAMES=('ember mend gale grasp storm frost blast curse raise matter sunfall palehand earth water air nature '+
 'sword sword1 sword2 sword3 axe axe1 bow0 bow1 bow2 spade pickaxe hoe lasso arrows thrall restless '+
 'apple bread cheese fish pie roast mead meat bandage draught focus whet log hide bell key '+
 'scale coins stone stick billet fibre rope feather fire plate helm gloves fur dye broom life '+
 'robe jerkin shirt legs cape scarf book lantern chest weapons tools horse shield pack map ascend').split(' ')
const at=new Map(NAMES.map((n,i)=>[n,i]));at.set('dig',at.get('spade'));at.set('bow',at.get('bow0'));at.set('quiver',at.get('arrows'))
const cloth=/^(robe|jerkin|shirt|legs|cape|scarf)(\d)?$/,usual={cape:0xd4201b,scarf:0xd4201b,jerkin:0x8c2c26,legs:0x34374c,shirt:0xb8352a,robe:0x5b3d86}
// Which cell shows this thing, and in which colour it is dyed. null: nothing is painted for it.
export function cellOf(key){const d=cloth.exec(key),g=/^dye(\d+)$/.exec(key);if(g)return {i:at.get('dye'),dye:DYES[+g[1]]?.[1]};if(d)return {i:at.get(d[1]),dye:d[2]!=null?DYES[+d[2]]?.[1]:usual[d[1]]};return at.has(key)?{i:at.get(key)}:null}
export const hasArt=key=>!!cellOf(key)
// For buttons: a piece of the sheet as a background.
let styled=false
export function art(key){
 const c=cellOf(key);if(!c)return '';if(!styled&&typeof document!=='undefined'){styled=true;const s=document.createElement('style');s.textContent='.art{background-image:url('+sheet+')}';document.head.appendChild(s)}
 return '<span class="art" style="background-position:'+(c.i%10/9*100).toFixed(3)+'% '+((c.i/10|0)/7*100).toFixed(3)+'%"></span>'
}
let image=null,ready=false;const waiting=[]
const load=()=>{if(image||typeof Image==='undefined')return;image=new Image();image.onload=()=>{ready=true;for(const f of waiting.splice(0))f()};image.src=sheet}
// On a canvas: cloth is undyed on the sheet and takes its colour here.
export function paintInto(c,key,size){
 const q=cellOf(key);load();const go=()=>{const g=c.getContext('2d',{willReadFrequently:q.dye!=null});g.drawImage(image,q.i%10*128+1,(q.i/10|0)*128+1,126,126,0,0,size,size)
  if(q.dye!=null){const p=g.getImageData(0,0,size,size),d=p.data,[r,b,l]=[q.dye>>16&255,q.dye>>8&255,q.dye&255],skin=key.startsWith('jerkin');for(let i=0;i<d.length;i+=4){const R=d[i],G=d[i+1],B=d[i+2],hi=Math.max(R,G,B),lo=Math.min(R,G,B),sat=hi?(hi-lo)/hi:0,k=skin?Math.min(1,Math.max(0,(hi-34)/30)):Math.min(1,Math.max(0,(hi-40)/34))*Math.min(1,Math.max(0,(.46-sat)/.12));if(k<=0)continue;const y=Math.min(1.35,(.3*R+.59*G+.11*B)/(skin?70:150)),w=Math.max(0,y-1)*90;d[i]=R+(r*y+w-R)*k;d[i+1]=G+(b*y+w-G)*k;d[i+2]=B+(l*y+w-B)*k}g.putImageData(p,0,0)}
  c.classList.add('drawn')};if(ready)go();else waiting.push(go)
}
