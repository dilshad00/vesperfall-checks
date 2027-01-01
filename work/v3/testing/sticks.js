// Quick look at movement without the renderer: node testing/sim.mjs testing/sticks.js "<json list of rows>" | python testing/sticks.py out.png
// A row: {name, view:'side'|'back'|'front'|'top', n, a(u) as an object of fields; fields may be [from,to]}
import {pose} from '../motion'
import {clips,sample} from '../moves'
import {v,xf} from '../core'
import {stage} from '../fight'
const rows=JSON.parse(process.argv[3]),out=[]
const P=m=>[m.elements[12],m.elements[13],m.elements[14]].map(x=>+x.toFixed(4)),val=(q,u)=>Array.isArray(q)&&q.length===2&&typeof q[0]==='number'?q[0]+(q[1]-q[0])*u:q
for(const r of rows){const n=r.n||10,fr=[];for(let i=0;i<n;i++){const u=i/(r.loop?n:n-1),a={id:'s',role:'wayfarer',seed:6,hp:100,x:0,y:0,z:0,yaw:0,gait:1,wield:0,drawn:1,start:0,duration:1,action:'walk',stride:0,speed:0};for(const k in r.a)a[k]=val(r.a[k],u);a.run??=Math.max(0,Math.min(1,(a.speed-1.52)/3.11))
 const q=pose(a,(r.t0||3)+u*(r.t||1),()=>0),B=q.bones,sword=q.items.find(o=>o.mesh?.fine||o.mesh===a.blade)||q.items[0];const tip=q.items.length?q.items.map(o=>[P(o.matrix),xf(o.matrix,v(0,1.127,0)).toArray()]):[]
 fr.push({head:q.head.toArray(),neck:P(B[2]),hip:P(B[0]),R:[P(B[24]),P(B[3]),P(B[4]),P(B[5])],L:[P(B[25]),P(B[6]),P(B[7]),P(B[8])],r:[P(B[9]),P(B[10]),P(B[11]),xf(B[11],v(0,-.06,.17)).toArray()],l:[P(B[12]),P(B[13]),P(B[14]),xf(B[14],v(0,-.06,.17)).toArray()],items:tip})}out.push({name:r.name,view:r.view||'side',frames:fr})}
console.log('STICKS'+JSON.stringify(out));process.exit(0)
