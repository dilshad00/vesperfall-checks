import {smooth,lerp,clamp,exp} from './core'
// Kinds of bodies. One man, one woman and one child are modelled; the types bend
// them, and since all clothes are wrapped around the body they follow by themselves.
// Factors for the width of chest, waist and hips and the thickness of arms and legs;
// belly is metres to the front.
export const SHAPES={
 usual:{chest:1,waist:1,hip:1,arm:1,leg:1,belly:0},
 lean:{chest:.93,waist:.89,hip:.94,arm:.87,leg:.9,belly:-.004},
 strong:{chest:1.07,waist:1.02,hip:1.02,arm:1.15,leg:1.08,belly:0},
 stout:{chest:1.07,waist:1.19,hip:1.1,arm:1.1,leg:1.07,belly:.05},
 heavy:{chest:1.13,waist:1.28,hip:1.1,arm:1.17,leg:1.02,belly:.075},
 aged:{chest:.94,waist:1.05,hip:.99,arm:.84,leg:.88,belly:.024},
 child:{chest:.92,waist:1.02,hip:.95,arm:.8,leg:.78,belly:.006}
}
// Somebody who has gone without food, at the very end: skin on bones. s.thin runs from 0 to 1.
const STARVED={chest:.77,waist:.55,hip:.72,arm:.46,leg:.48,belly:-.02},mixes=new Map()
export function shapeOf(s){
 const q=SHAPES[s.shape]||SHAPES.usual;if(!s.thin)return q
 const id=(s.shape||'usual')+s.thin;let o=mixes.get(id);if(!o){o={};for(const k in q)o[k]=lerp(q[k],STARVED[k],s.thin);mixes.set(id,o)}return o
}
// t: 0 at the hips, 1 at the shoulders, which belong to the skeleton and stay.
export function widthAt(q,t){return t<=0?q.hip:t<.36?lerp(q.hip,q.waist,smooth(0,.36,t)):t<.72?lerp(q.waist,q.chest,smooth(.36,.72,t)):lerp(q.chest,1,smooth(.72,1,t))}
export const bellyAt=(q,t,z)=>q.belly*exp(-(((t-.27)/.27)**2))*smooth(-.03,.07,z)
// Skirts and aprons hang from rings; h counts them from the belt (0) to the hem (4).
export function girth(s,h){const q=shapeOf(s),f=1-clamp(h/4);const k=s.young?1.16:Math.max(q.hip,lerp(q.hip,q.waist,.55));const w=s.young?1.12:lerp(1,k,f);return {side:w,front:w+q.belly*3.6*f*f}}
