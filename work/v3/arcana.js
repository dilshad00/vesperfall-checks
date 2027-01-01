import {tumble} from './impact'
import {staggerDragon} from './skywatch'
import {v,add,scale,at,dist,max,cos,sin,round,smooth,towards} from './core'
import {nearXZ} from './timber'
import {remember,interrupt,hostile} from './citizens'
import {costOf} from './equipment'
import {prop} from './props'
import {blast,outrage} from './things'
import {hurtBeast} from './fauna'

// Wind travels as a front. A wave can affect a given body only once, and
// solid scenery between the caster and a target breaks line of effect.
export function castGale(w){
 const p=w.p,forward=towards(p.yaw)
 const origin=v(p.x,p.y+1.043,p.z)
 let length=10.35
 for(let i=.39;i<=length;i+=.199){
    const q=add(origin,scale(forward,i))
    q.y=w.land.floor(q.x,q.z)+1.031
    if(w.space.around(q.x,q.z,.117).some(o=>!o.rad&&w.space.contact(q.x,q.z,q.y-.275,.56,.117,o))){
       length=max(.19,i-.16);w.gustWall?.(q,forward,i);break
    }
 }
 const waves=w.s.waves??=[]
 waves.push({x:p.x,y:origin.y,z:p.z,yaw:p.yaw,zone:w.s.zone,born:w.s.time,length,touched:[]})
 p.mana-=costOf(w.s,4)
 w.fx('gale',p.eye);w.event('gale',p.id)
}
export function advanceGale(w){
 const waves=w.s.waves
 if(!waves?.length)return
 for(let i=waves.length-1;i>=0;i--){
   const wave=waves[i],age=w.s.time-wave.born,d=age*12.23
   if(d>wave.length+1.35){waves.splice(i,1);continue}
   if(wave.zone!==w.s.zone)continue
   const dir=towards(wave.yaw)
   function reach(key,q,ignore=null){
     const dx=q.x-wave.x,dz=q.z-wave.z
     const z=dir.x*dx+dir.z*dz
     if(z<=.038||z>wave.length+.13||z>d+.6||z<d-1.293)return 0
     if(wave.touched.includes(key))return 0
     const side=Math.abs(dx*dir.z-dz*dir.x),span=.74+z*.295
     if(side>span||Math.abs(q.y-w.land.floor(q.x,q.z)-1.1)>1.93)return 0
     if(!w.space.line(wave,q,.068,ignore,true))return 0
     wave.touched.push(key)
     return (1-.051*z)*(1-.41*side/span)
   }
   if(w.dragon?.state==='hostile'&&(reach('rhyl',w.dragon.face)||reach('rhyl',w.dragon.chest)))staggerDragon(w)
   for(const log of w.timber.bodies){
     if(log===w.timber.held||log.hinge||log.tree)continue
     const nearest=nearXZ(log,add(wave,scale(dir,d)))
     const factor=reach('log-'+log.id,nearest)
     if(!factor)continue
     w.timber.shove(log,nearest,dir,factor)
     w.fx('thump',nearest,4);w.event('windblown',log.id)
   }
   // Force takes everything that is not nailed down with it.
   let shoved=0
   const front=add(wave,scale(dir,d))
   for(const b of w.loose?.near(front.x,front.z,.9+d*.32)||[]){
     if(b===w.hold?.b)continue
     const z=dir.x*(b.c.x-wave.x)+dir.z*(b.c.z-wave.z)
     if(z<=.1||z>wave.length+.4||z>d+.6||z<d-1.3||wave.touched.includes(b.id))continue
     const side=Math.abs((b.c.x-wave.x)*dir.z-(b.c.z-wave.z)*dir.x);if(side>.85+z*.32||Math.abs(b.c.y-wave.y)>2.1)continue
     if(b.rad>.3&&!w.space.line(wave,b.c,.03,b.box,true)&&z>2.5)continue
     wave.touched.push(b.id);blast(w,b,dir,(1-.045*z)*(1-.3*side/(.85+z*.32))*(.85+.3*Math.random()));shoved++
   }
   if(shoved>2)outrage(w,front,'threw the furniture about')
   for(const a of w.folk)if(a.fall&&!wave.touched.includes('body'+a.id)){const z=dir.x*(a.x-wave.x)+dir.z*(a.z-wave.z),side=Math.abs((a.x-wave.x)*dir.z-(a.z-wave.z)*dir.x);if(z>.1&&z<d+.6&&z>d-1.3&&z<wave.length&&side<1+z*.3){wave.touched.push('body'+a.id);a.fall.rest=false;a.fall.life=0;a.fall.quiet=0;a.fall.shove={x:dir.x*7.5,y:3.2,z:dir.z*7.5}}}
   for(const b of [...w.beasts||[]]){if(wave.touched.includes('b'+b.id)||b.kind==='trout')continue;const z=dir.x*(b.x-wave.x)+dir.z*(b.z-wave.z),side=Math.abs((b.x-wave.x)*dir.z-(b.z-wave.z)*dir.x);if(z>.1&&z<d+.6&&z>d-1.3&&z<wave.length&&side<.9+z*.3){wave.touched.push('b'+b.id);b.speed=0;b.yaw=wave.yaw;b.fear=w.s.time+6;hurtBeast(w,b,7,'wind',dir,'player')}}
   for(const a of w.folk){
     if(a.hp<=0)continue
     const factor=reach(a.id,v(a.x,a.y+(a.role==='wolf'?.45:1.03),a.z))
     if(!factor)continue
     const foe=hostile(w,a)
     if(a.actionLocked||a.carry||a.seat>=0||a.dish)interrupt(w,a)
     if(!(factor>.42&&tumble(w,a,dir,24+34*factor,.5+.8*factor)))a.gust={x:dir.x,z:dir.z,born:w.s.time,strength:factor*(foe?1.13:.869)}
     if(!foe){
       const repeat=a.lastGust!=null&&w.s.time-a.lastGust<19
       remember(a,'Your wind spell knocked me off balance.')
       a.lastGust=w.s.time;a.trust=max(-5,a.trust-1)
       if(repeat||a.role==='guard'){
         w.s.law++;w.s.alarm={x:a.x,z:a.z,end:w.s.time+38}
         w.record(a.name+' called for the guard after your wind spell.')
       }else{
         a.scared=w.s.time+3.46
         w.say(a.name+' recoils. Mind where you cast.',1.9)
       }
     }
     w.event('gust',a.id)
   }
   const mid=add(wave,scale(dir,d))
   for(const o of w.space.around(mid.x,mid.z,.91+d*.311)){
     if(!o.rad||o.stone||o.felled||!o.cut)continue
     const q=v(o.x,o.y+1.02,o.z),factor=reach('tree-'+o.id,q,o)
     if(factor&&o.cut.hits>=Math.ceil(3*o.size+1)-1){
       w.timber.fall(o,w.p,dir.clone(),q)
     }
   }
 }
}


// Show the same expanding front that reaches the logs and villagers.
export function drawWind(w,r){
 for(const g of w.s.waves||[]){
   const age=w.s.time-g.born,d=age*12.23
   if(g.zone!==w.s.zone||d>g.length+.82)continue
   const forward=towards(g.yaw)
   const width=.641+d*.309
   const fade=smooth(.219,1.947,d)*(1-smooth(g.length-.41,g.length+.82,d))
   if(fade<.007)continue
   const right=v(forward.z,0,-forward.x)
   for(let j=0;j<2;j++){
     const z=max(.01,d-j*.386),q=add(g,scale(forward,z))
     q.y=w.land.floor(q.x,q.z)+.444+.652*j+sin(age*9+j)*.183
     r.draw(prop('windline'),at(q,g.yaw,.225*sin(age*6+j),.133*cos(age*7+j),v(width*(j?-.856:1),.684+.116*d,.611+.077*d)),q,width+1,1,false,fade)
   }
   for(let j=0;j<13;j++){
     const phase=j*2.3999+age*6.2,t=sin(j*1.817+.716)
     const z=d-.53-.547*cos(phase)-.43*t*t
     if(z<.179)continue
     const leaf=add(g,scale(forward,z)).addScaledVector(right,t*width*.853+.171*sin(phase))
     leaf.y=w.land.floor(leaf.x,leaf.z)+.429+.264*sin(phase)+.627*(1+cos(j*1.431))*smooth(.37,4,d)
     const size=(.053+.023*sin(j*4.416))*fade
     r.draw(prop('windleaf'),at(leaf,phase,phase*1.795,phase*.919,size),leaf,.139,1,false)
   }
 }
}
