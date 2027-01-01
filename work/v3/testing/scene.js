import {Renderer} from '../render'
import {Mesh,MAT} from '../mesh'
import {v,at,UP,add,sub} from '../core'
import {drawPerson,pose} from '../motion'
import {Terrain} from '../terrain'
import {Wilds} from '../wilds'
import {Buildings} from '../buildings'
const r=new Renderer(document.querySelector('canvas'))
r.ready.then(()=>{
 r.configure('balanced')
 const s={dirt:{},cuts:{},stumps:{},zone:0,food:2,lodge:7,stock:3}
 const land=new Terrain(s),wilds=new Wilds(land),town=new Buildings(land)
 const views={pass:[0,43,2.6,0,8,4],walk:[0,31,1.7,-1,10,3.1],gate:[0,13,1.7,0,-12,2.5],valley:[-4,28,1.75,0,-6,1.1],wood:[-1.2,11.4,1.5,-4.7,11.7,1.17],river:[.3,-17,1.7,.3,-42,5.4],cook:[2.53,6.253,1.54,4.63,4.95,1.1],square:[-.67,6.44,1.73,5,1.79,2.1],castle:[0,-47,1.6,0,-80,10]}
 window.inspectFrame=n=>{
  let [x,z,y,x2,z2,h]=views[n]||views.pass
  const now=performance.now()
  r.begin(v(x,y+land.floor(x,z),z),v(x2,h+land.floor(x2,z2),z2),62,1)
  wilds.draw(r);town.draw(r,1);drawPerson(r,{role:'cook',x:4.92,y:0,z:4.93,yaw:-Math.PI/2,action:'stir',start:.5,duration:1,focus:v(4.12,.81,4.93)},1,(x,z)=>land.floor(x,z))
  drawPerson(r,{role:'forester',x:-4.75,y:0,z:11.24,yaw:0,action:'fell',start:.47,duration:1,focus:v(-4.75,.752,12.22)},1,(x,z)=>land.floor(x,z))
  const then=performance.now()
  r.end()
  return {cpu:then-now,gl:performance.now()-then,tris:r.tris,calls:r.calls,err:r.gl.getError()}
 }
})
