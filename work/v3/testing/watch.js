import {chestOf,tie as tieUp,liftTied} from '../lasso'
import {LASSO} from '../equipment'
import {green} from '../greens'
import {washing} from '../washline'
import {sitOn,standUp} from '../sitting'
import {found} from '../growth'
import {JUDGE,onScaffold} from '../gallows'
import {swordMesh} from '../shops'
import {prop} from '../props'
import {Matrix4} from '../core'
import {ARMS,STRIP,spot,plainOf} from '../arms'
import {tumble} from '../impact'
import {grab} from '../grasp'
import {beginFall as beginFall} from '../impact'
import {wearing,wearRole,toggle,drawCoat} from '../wardrobe'
import {gameHours,rotOf,growOf} from '../decay'
import {spadeful,crater} from '../dirt'
import {plot,finish,mound,trench} from '../graveyard'
import {sitesAround} from '../beyond'
import {figureOf,bodySubject,lowCamera,titleCamera,travellerCamera} from '../wayfarer'
import {World} from '../world'
import {callBroom} from '../broom'
import {castRaise,graveSpot,drawMended} from '../raise'
import {explode,burstAt} from '../blast'
import {own} from '../routine'
import {placesOf} from '../homelife'
import {cycle,clips} from '../moves'
import {tasks} from '../work'
import {station} from '../gear'
import {birth} from '../kin'
import {nerithOf} from '../nerith'
import {docks} from '../layout'
import {startDuel,freeze} from '../lessons'
import {spawn,shatter} from '../things'
import {breach,collapse,torch} from '../destroy'
import {rooms} from '../rooms'
import {critter,critterPose,bonesOf} from '../critters'
import {drawDead,buildBody,bodyAt,skinFor,looks,waiting} from '../body'
import {restPose} from '../sculpt'
import {plan,isArm,WIDE,HIGH} from '../wear'
import {Mesh} from '../mesh'
import {draft,bodyDetails} from '../body'
import {pose} from '../motion'
import {Renderer} from '../render'
import {drawWorld,camera,chapters,prepareScene} from '../view'
import {villageBuildings,site,half} from '../layout'
import {PI,at,v,xf} from '../core'
import {kindleTree} from '../flames'
import {stepFlood} from '../flood'
import {drawLiving} from '../body'
import {makeAltar,light,sacrifice} from '../altar'
import {cabin,worksOf,U,chopWork} from '../works'
import {makeSledge,useSledge} from '../haul'
import {LAKE} from '../places'
import {layOut,layoutSpot,planOf,siteDeeds} from '../blueprint'
import {raiseCircle,addRing,offer} from '../altar'
import {specOf} from '../things'
import {Quaternion} from 'three'
import {sever,partOfSite} from '../maim'
import {gush} from '../gore'
import {addArms,useArms} from '../shops'
import {takeOff,blink,liftUp,mark} from '../ascend'
import {stepOffices} from '../offices'
// A close look at one hand (0 right, 1 left) and its arm, from ahead and outside: _near at the end of a strip_ or shove_.
const nearHand=(w,j)=>{const b=bodySubject(w),f=figureOf(w),H=f.hands[j],E=f.bones[j?7:4].elements,s=j?1:-1,a=b.yaw,x=Math.cos(a)*s,z=-Math.sin(a)*s,m=v((H.x*2+E[12])/3,(H.y*2+E[13])/3,(H.z*2+E[14])/3);return {eye:v(m.x+x*.95+Math.sin(a)*.5,m.y+.16,m.z+z*.95+Math.cos(a)*.5),target:m,fov:44,subject:b}}
import {drag} from '../choices'
import {release} from '../grasp'
import {breakRock,raiseStones} from '../quarry'
import {hoeAt} from '../hoe'
import {shrubsNear} from '../flora'
import {sunfall} from '../sunfall'
import {water,fishMesh,fishPose} from '../fish'
import {volumeOf} from '../ponds'
import {lows} from '../places'
import {makeSwimmer} from '../aquatic'
import {waterNow} from '../flood'
import {shore} from '../layout'
import {places} from '../sunken'
import {lakesAround} from '../beyond'
import {ink,frame} from '../atlas'
import {raid} from '../population'
import {moodOf} from '../moods'
const sin0=Math.sin
const min2=(a,b)=>a<b?a:b
const r=new Renderer(document.querySelector('canvas'))
r.ready.then(()=>{
 r.configure('balanced')
 let w=new World(),last=-1
 for(const [q,d] of waiting())if(d===2)buildBody(q,d)
 let shown=null
 window.lab={get w(){return w},r,draw:()=>drawWorld(w,r,shown),film:n=>drawWorld(w,r,null,n)}
 const hypot2=(a,Z)=>Math.hypot(a.x,a.z-Z)
 const habitAt=i=>{for(let n=1;n<400;n++){const len=9+i%4*1.3,k=Math.floor(Math.abs(Math.sin(n*12.99+i*7.3))*43758)%8;if(k===i%6)return (n-i*.61)*len+1.4}return 0}
 // old-<any scene>: the same with the grass and leaves from before 12.0
 window.inspectFrame=name=>{const lush=!name.startsWith('old-');if(green.leaves!==lush||green.grass!==lush){green.leaves=green.grass=lush;green.rev++}if(!lush)name=name.slice(4);shown=null;if(r.sitter){r.sitter=null;r.resize()}

  let [n,t]=name.split('_')
  if(name.split('_').includes('fine'))r.configure('fine')
  if(name.split('_').includes('light'))r.configure('light')
  if(name.split('_').includes('low'))r.configure('low')
  if(name.split('_').includes('balanced'))r.configure('balanced')
  r.instanced=!name.includes('_single')&&!!r.instances
  {const l=/^look_/.test(name)?name.split('_'):[],saga=/^saga/.test(l[1]||''),m=moodOf(l[2]||'natural');r.sagaKind=l[1]==='sagasky'?1:l[1]==='sagaclear'?2:0;if(!!r.saga!==saga||(r.mood||0)!==m){r.saga=saga;r.mood=m;r.setPost()}if(l.length){const ink=l[1]==='pixel'||l[1]==='retro';if(r.ink!==ink||!!r.retro!==(l[1]==='retro')){r.ink=ink;r.retro=l[1]==='retro';r.resize()}}}
  if(!/^look_/.test(name)&&(r.ink!==/ink|retro/.test(name)||!!r.retro!==name.includes('retro'))){r.ink=/ink|retro/.test(name);r.retro=name.includes('retro');r.resize()}
  let id=chapters.findIndex(x=>x.title.toLowerCase()===n)
  let a=performance.now(),q
  if(id>=0){
    let time=+t||chapters[id].frame
    if(last!==id||w.s.time>time||w.s.zone||w.p.mount||w.accident&&id!==7||w.folk.some(a=>a.hp<=0)||w.p.x< -14){w=new World();w.p.mount=false;w.warp(.7,11.8);w.s.safe=true}
    last=id;prepareScene(w,id);while(w.s.time+1/120<time)w.step(1/60,{},true)
    q=camera(w,id,r.cam.aspect)
  }else{
    last=-1;w=new World()
    if(['alpine','leaf','looking','portal','crossing','riding','trail','swordview'].includes(n)){
      let z=+t||91
      w.p.mount=n!=='looking'&&n!=='swordview'
      w.warp(0,z,PI,n==='leaf'?-.127:n==='swordview'?-.079:-.022)
    }
    if(['ridecam','sidehorse','horse','gallop','horsejump','horsecut','horsemove'].includes(n)){
      w.p.mount=true;w.warp(0,91,PI,-.042);w.p.view=1;w.s.safe=true
      const moving=n!=='horse'
      for(let i=0;i<Math.round((+t||0)*60);i++)w.step(1/60,moving?{z:1,run:n==='gallop'}:{})
      if(n==='horsejump'){w.jump();for(let i=0;i<19;i++)w.step(1/60,{z:1})}
      if(n==='horsecut'){w.hit();for(let i=0;i<13;i++)w.step(1/60,{z:1})}
      q=travellerCamera(w,r.cam.aspect)
      if(q&&n!=='ridecam'){
        q.eye=v(w.p.x+2.93,w.p.y+2.21,w.p.z+(n==='sidehorse'||n==='gallop'?0:-2.786))
        q.target=v(w.p.x,w.p.y+1.39,w.p.z-.12)
        q.fov=46
      }
    }
    // Life indoors: home_<house>_<hour>_<seconds>[_up|_stairs|_top]
    if(n==='home'){
      const [,id,h='19',sec='20']=name.split('_'),o=w.town.rooms.find(o=>o.id===id),R=rooms[o.type],p=(x,y,z)=>xf(o.mat,v(x,y,z));w.p.mount=false;w.s.safe=true;w.s.clock=+h;w.s.night=+h>20.2||+h<5.7;w.air.rain=0;w.s.weather={kind:'clear',until:1e9,count:0}
      const up=name.includes('up'),e=up?p(-2.4,R.H+1.55,-2.3):name.includes('stairs')?p(1.2,1.6,2.1):p(R.w*.62,1.75,R.d*.78),g=up?p(1.6,R.H+.5,.6):name.includes('stairs')?p(-3.1,1.5,-.3):p(-R.w*.5,.75,-R.d*.45);w.warp(o.mid.x,o.mid.z);w.space.rebuild()
      for(const a of w.s.actors)if(own(a)===id&&a.hp>0&&!a.asleep){const l=placesOf(w,o).list.filter(q=>q.kind==='floor'),q=l[a.seed%l.length];Object.assign(a,{x:q.x,z:q.z,y:w.land.floor(q.x,q.z),route:[],action:'idle',actionLocked:false,seat:-1,carry:null,dish:null})}
      const x=e.x,z=e.z;for(let k=0;k<+sec*60;k++){w.halt=0;w.p.x=o.mid.x+30;w.p.z=o.mid.z;w.step(1/60)}
      w.p.x=x;w.p.z=z;w.p.y=e.y-1.6;w.p.eye.copy(e);let V={eye:e,target:g,fov:74};if(name.includes('top')){w.p.x=o.mid.x;w.p.z=o.mid.z;w.p.y=o.floor+(name.includes('high')?R.H+.03:0);w.p.view=3;w.p.above={a:PI*1.25,tilt:.85,dist:13};w.aboveNow=null;V=null}
      drawWorld(w,r,V,w.s.night?1:0);drawWorld(w,r,V,w.s.night?1:0);return [w.folk.filter(a=>own(a)===id).map(a=>a.name+': '+a.task).join(', '),r.calls,r.gl.getError(),0,0]
    }
    // The castle from fixed places: castle_<a to f>[_night|_dusk]
    if(n==='castle'){
      const V={a:[[34,34,-26],[1,46,-88],50],b:[[-6,34.6,-60],[1,42,-86],66],c:[[2,30,66],[0,40,-86],38],d:[[-34,46,-40],[2,44,-88],56],e:[[30,14,-22],[14,36,-80],62],f:[[4,35.4,-73],[-3,41,-84],70],g:[[-5,36.2,-65.6],[-20,34.6,-69.5],64],h:[[22,20,-47],[21.4,23,-64],70],i:[[-34,23,-36],[-8,38,-78],66],j:[[47,7.5,-58.5],[27,14,-60],62],n:[[-113,60,-117],[-130,56,-131],74],o:[[-88,51,-98],[-124,58,-126],60],m:[[41,20,-50],[29,10,-61],70],k:[[27,16.6,-53.4],[21.6,18.5,-62],74],l:[[2,50,-60],[-120,52,-124],50]}[t],dark=name.includes('night'),dusk=name.includes('dusk');w.p.mount=false;w.s.safe=true;w.s.clock=dark?22:dusk?18.8:10.5;w.s.night=dark;w.air.rain=0;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(V[0][0],V[0][2]);for(let k=0;k<12;k++)w.step(1/60);w.p.eye.set(...V[0]);r.farAt=null
      const view={eye:v(...V[0]),target:v(...V[1]),fov:V[2]};for(let k=0;k<2;k++)drawWorld(w,r,view,dark?1:0);const b=performance.now();drawWorld(w,r,view,dark?1:0);return [Math.round(performance.now()-b),r.calls,r.tris,w.town.objects.find(o=>o.type==='castle').near.i.length/3+'/'+w.town.objects.find(o=>o.type==='castle').far.i.length/3,r.gl.getError()]
    }
    // Destruction: wreck_<building>_<how>_<seconds>[_side][_near][_night]. how: hit, blast, twice, thrice, fall, axe
    if(n==='wreck'){
      const [,id,how,sec='1']=name.split('_'),o=w.town.objects.find(o=>o.id===id),R=rooms[o.type]||{w:3,d:3,H:3},T=+sec,dark=name.includes('night'),D=name.includes('near')?4.5:name.includes('far')?17:9.5
      w.p.mount=false;w.s.safe=true;w.s.clock=dark?22:10.5;w.s.night=dark;w.air.rain=0;w.s.weather={kind:'clear',until:1e9,count:0};w.wild=false
      const M4=o.mat||at(o.mid),e=xf(M4,name.includes('side')?v(R.w+D*.8,0,R.d+D*.45):v(D*.42,0,R.d+D));w.warp(e.x,e.z);w.folk=w.folk.filter(a=>Math.hypot(a.x-o.mid.x,a.z-o.mid.z)>9)
      const look=p=>{const q=w.p.eye;w.p.yaw=Math.atan2(p.x-q.x,p.z-q.z);w.p.pitch=Math.atan2(q.y-p.y,Math.hypot(p.x-q.x,p.z-q.z));w.updateLook()};look(xf(M4,v(0,2.6,0)))
      let slow=0,sum=0,n=0;const run=t=>{for(let k=0;k<Math.round(t*60);k++){w.halt=0;const b=performance.now();w.step(1/60);const c=performance.now()-b;slow=Math.max(slow,c);sum+=c;n++}}
      run(.3);const hit=(x,y,z)=>explode(w,xf(M4,v(x,y,z)),1.1,null,null)
      if(how==='hit')breach(w,o,v(R.w*.5,1.2,R.d),.7,null,w.forward);if(how==='fall')collapse(w,o,v(0,0,1))
      w.folk=how==='mend'?w.s.actors.filter(a=>a.hp>0&&a.zone===0&&!a.asleep):w.folk;if(how==='blast'||how==='twice'||how==='thrice'){hit(R.w*.6,1.1,R.d+.3);if(how!=='blast'){run(.8);hit(-R.w*.5,1.1,R.d+.3)}if(how==='thrice'){run(.8);hit(R.w*.9,1.2,-R.d*.3);run(.6);hit(-R.w,1.2,-R.d*.3)}}
      if(how==='mend'){hit(R.w*.6,1.1,R.d+.3);run(1);w.s.clock=9;for(let k=0;k<T*60;k++){w.fires?.clear();for(const b of w.loose.bodies)b.fire=null;w.halt=0;w.step(1/60)}}else{slow=sum=n=0;run(T)}look(xf(M4,v(0,name.includes('near')?1.4:2.6,0)));const V=name.includes('clean')?(w.clouds=[],w.blasts=[],w.puffs=[],w.fires?.clear(),w.jolt=w.glare=0,{eye:v(w.p.eye.x,w.p.eye.y+1.2,w.p.eye.z),target:xf(M4,v(0,name.includes('near')?1.4:2.1,0)),fov:58}):null;drawWorld(w,r,V,dark?1:0);const b=performance.now();drawWorld(w,r,V,dark?1:0);const q=w.s.ruins?.['0'+id]
      return [Math.round(performance.now()-b),'lost '+(q?.lost?.length||0)+(q?.fallen?' FALLEN':''),'bodies '+w.loose.bodies.filter(b=>b.spec.scrap).length+' awake '+w.loose.awake,'step max '+slow.toFixed(0)+' mean '+(sum/Math.max(1,n)).toFixed(1),r.gl.getError()]
    }
    // From above: above_<x>_<z>_<yaw>_<turn>_<seconds walked>[_hour N][_night]
    if(n==='above'){
      const [,x,z,yaw,turn='45',sec='0']=name.split('_'),dark=name.includes('night');w.p.mount=name.includes('ride');w.s.safe=true;w.s.magic=true;w.s.clock=dark?22.5:10.5;w.s.night=dark;w.air.rain=0;w.warp(+x,+z,+yaw*PI/180,0);w.p.view=3;w.p.above={a:+turn*PI/180,tilt:name.includes('steep')?1:.68,dist:name.includes('close')?10:name.includes('wide')?25:16.5}
      for(let k=0;k<40+60*sec;k++){w.halt=0;w.step(1/60,k>=40?{z:1}:{});if(k%4===0)travellerCamera(w,r.cam.aspect)}
      if(name.includes('fire')){w.p.tool=2;w.p.mana=100;w.pressed=true;for(let k=0;k<50;k++){w.p.mana=100;w.step(1/60,{cast:true});if(k%5===0)drawWorld(w,r,null,dark?1:0)}}
      drawWorld(w,r,null,dark?1:0);const b=performance.now();drawWorld(w,r,null,dark?1:0);return [Math.round(performance.now()-b),w.focus?.type+' '+(w.focus?.obj?.id||''),r.open?.id||'-',r.calls+'/'+r.tris,r.gl.getError()]
    }
    // From the sky: sky_<x>_<z>_<height>_<yaw in degrees>[_hour]
    // People of a wide place: settler_<kind>_<number>_<who>
    if(n==='settler'){const [,kind,num,who]=name.split('_'),q=sitesAround(-200,1200,2400).filter(q=>q.kind===kind).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[+num];w.p.mount=false;w.s.safe=true;w.s.clock=10.5;w.air.rain=0;w.warp(q.x+2,q.z+q.R*.6);for(let k=0;k<420;k++){w.beasts=[];w.step(1/60)}const l=w.s.actors.filter(a=>a.town===q.id),a=l[+who];let best=null;for(let i=0;i<16;i++){const u=a.yaw+(i%2?1:-1)*(i>>1)*.4+.3,E=v(a.x+Math.sin(u)*3.1,a.y+1.55,a.z+Math.cos(u)*3.1);if(w.space.line(E,v(a.x,a.y+1.2,a.z),.1,null,true)){best=E;break}}drawWorld(w,r,{eye:best||v(a.x,a.y+2,a.z+3),target:v(a.x,a.y+.95,a.z),fov:58},0);drawWorld(w,r,{eye:best||v(a.x,a.y+2,a.z+3),target:v(a.x,a.y+.95,a.z),fov:58},0);return [a.name,a.calling,a.task,r.calls,r.gl.getError()]}
    // The first place of a kind in the wide country: wide_<kind>_<number>_<turn>_<hour>[_high]
    if(n==='wide'){const [,kind,num,turn,hour]=name.split('_'),q=sitesAround(-200,1200,2400).filter(q=>q.kind===kind).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))[+num],high=name.includes('high'),A=+turn*PI/180;w.p.mount=false;w.s.safe=true;w.s.clock=+hour;w.s.night=+hour>20||+hour<6;w.air.rain=0;const d=high?q.R+22:q.kind==='hamlet'||q.kind==='farm'?q.R-3:q.R+3,X=q.x+Math.sin(A)*d,Z=q.z+Math.cos(A)*d;w.warp(X,Z);for(let k=0;k<40;k++)w.step(1/60);const y=w.land.floor(X,Z)+(high?16:1.75);drawWorld(w,r,{eye:v(X,y,Z),target:v(q.x,q.y+1.6,q.z),fov:70},w.s.night?1:0);return [q.name,q.x.toFixed(0)+','+q.z.toFixed(0),r.calls,r.tris,r.gl.getError()]}
    if(n==='sky'){
      const [,x,z,h,yaw,H]=name.split('_').map(Number),hr=H>=0?H:11;w.p.mount=false;w.s.safe=true;w.s.clock=+hr;w.s.night=+hr>20.5||+hr<5;w.air.rain=0;if(name.includes('wet')){w.s.weather={kind:'storm',until:1e9,count:0};Object.assign(w.air,{storm:1,rain:1,fog:.38,wet:1})}else if(name.includes('grey'))Object.assign(w.air,{storm:.55,rain:0});w.warp(x,z,yaw*PI/180,.42);w.p.view=1;callBroom(w);for(let k=0;k<70;k++)w.step(1/60)
      const g=w.land.floor(x,z);w.p.y=g+h;w.p.broom.camY=w.p.y;w.p.pitch=name.includes('up')?-.12:.1;for(let k=0;k<60;k++){w.p.y=g+h;w.p.x=x;w.p.z=z;w.p.vy=0;w.step(1/60,{z:.9})}
      for(let k=0;k<(+hr===11?2:1);k++)drawWorld(w,r,null,w.s.night?1:0);const b=performance.now();drawWorld(w,r,null,w.s.night?1:0)
      return [Math.round(performance.now()-b),[w.p.x,w.p.y,w.p.z].map(Math.round).join(),r.calls,r.tris,r.gl.getError()]
    }
    // Held spells: cast_<fire|storm|ball|curse|throw>_<seconds>[_out][_night]
    if(n==='cast'&&isNaN(+t)){
      const [,kind,sec='1']=name.split('_'),out=name.includes('out'),dark=name.includes('night');w.p.mount=false;w.s.safe=true;w.s.magic=true;w.s.clock=dark?.5:10;w.s.night=dark;w.warp(33,67.5,PI,.0);w.p.view=out?1:0;w.p.mana=100;w.folk=[]
      const a=w.s.actors.find(a=>a.id===(name.includes('knight')?'tomas':'crow'));Object.assign(a,{zone:0,x:33.4,z:60.6,y:w.land.floor(33.4,60.6),hp:kind==='curse'?100:900,maxHP:100,yaw:0,nextStrike:1e9});w.folk=[a]
      for(let k=0;k<20;k++)w.step(1/60);w.p.tool={fire:2,storm:7,ball:9,throw:9,curse:10}[kind];const T=+sec
      const go=(q,i)=>{for(let k=0;k<Math.round(q*60);k++){w.halt=0;w.p.mana=100;w.step(1/60,i);if(kind!=='curse')Object.assign(a,{x:33.4,z:60.6});if(k%6===0&&out)drawWorld(w,r,null,dark?1:0)}}
      if(kind==='curse'){w.hit();go(.34+T,{})}else{w.pressed=true;go(kind==='throw'?1.9:T,{cast:true});if(kind==='throw')go(T,{})}
      const b=performance.now();drawWorld(w,r,null,dark?1:0);return [Math.round(performance.now()-b),!!w.cast,r.puffs.length,r.calls,r.gl.getError()]
    }
    // The raised: raise_<thrall|restless|life|grave|wolf|hug>_<seconds>_<hours dead>[_night]
    if(n==='raise'){
      const [,kind,sec='1',dead='60']=name.split('_'),T=+sec,dark=name.includes('night');w.p.mount=false;w.s.safe=true;w.s.magic=true;w.s.clock=dark?23:10;w.s.night=dark;w.warp(56,4.6,PI,.12);w.p.view=0;w.folk=[];w.wild=false
      const get=id=>w.s.actors.find(a=>a.id===id),go=t=>{for(let k=0;k<Math.round(t*60);k++){w.halt=0;w.step(1/60)}},put=(id,x,z,yaw)=>{const a=get(id);Object.assign(a,{x,z,y:w.land.floor(x,z),yaw,route:[],action:'idle',actionLocked:false,asleep:false});w.folk.push(a);return a},way={thrall:0,restless:1,life:2,grave:0,wolf:0,hug:2}[kind]
      const a=put('wat',56,.6,0),now=(w.s.day||0)*24+w.s.clock;w.s.raise=name.includes('true')?2:way;let at=v(56,w.land.floor(56,.4)+.2,.4)
      if(kind==='wolf'){w.folk=[];a.hp=0;const o=w.dropCarcass({kind:'wolf',x:56,z:.6,y:w.land.floor(56,.6),yaw:.8,seed:1});o.died=now-+dead;go(1);at=o.c.clone()}
      else if(kind==='grave'){a.hp=0;Object.assign(a,{buried:true,fall:null,diedAt:now-+dead});w.folk=[];w.s.graves=[{yard:'farm',slot:1,id:'wat',name:'Wat',day:1,flowers:2,kin:[]}];w.load();w.p.mount=false;w.folk=[];const k=graveSpot('farm',1);w.s.graves=[{yard:'farm',slot:1,id:'wat',name:'Wat',day:1,flowers:2,kin:[]}];Object.assign(w.s.actors.find(a=>a.id==='wat'),{hp:0,buried:true,fall:null,diedAt:now-+dead});w.land.dirt&&0;at=v(k.x,w.land.floor(k.x,k.z)+.2,k.z)}
      else{w.damage(a,300,'timber',false,v(a.x,a.y+1.2,a.z),v(.4,0,-.6));go(2.6);a.fall.died=now-+dead;at=v(...a.fall.points[0])}
      w.warp(at.x+.3,at.z+(kind==='grave'?3.4:3.6),PI,0);const e=w.p.eye;w.p.yaw=Math.atan2(at.x-e.x,at.z-e.z);w.p.pitch=Math.atan2(e.y-at.y-.15,3.6);w.updateLook();w.p.tool=11;w.p.mana=100;castRaise(w)
      if(name.includes('dig')){const k=graveSpot('farm',1),y=w.land.floor(k.x,k.z),e=name.includes('near')?v(k.x+.5,y+.95,k.z+1.7):v(k.x+.75,y+1.62,k.z+2.35);w.warp(k.x+2.2,k.z+3.4,PI);for(const q of [...w.loose.bodies])if(Math.hypot(q.c.x-k.x,q.c.z-k.z)<4)w.loose.remove(q);for(let k=0;k<Math.round(T*60);k++){w.halt=0;w.step(1/60)}drawWorld(w,r,{eye:e,target:v(k.x,y+(T>7?.85:T>4.6?.5:.22),k.z+.3),fov:50},dark?1:0);return [a.task,T,r.gl.getError(),0,0]}
      if(kind==='hug'){const m=put('maud',at.x+.1,at.z-3,0);m.trust=5;go(2.8);m.reunion={id:'wat',kind:'joy',at:w.s.time,till:w.s.time+99};a.reunion={id:'maud',kind:'joy',at:w.s.time,till:w.s.time+99};go(T);w.p.pitch=.02}else{const q=kind==='wolf'?null:a;for(let k=0;k<T*60;k++){w.halt=0;w.step(1/60);if(q&&k>170&&kind!=='grave'){q.yaw=0}}if(T>2.6)w.p.pitch=.04}
      if(name.includes('side')){const q=kind==='wolf'?w.beasts.find(b=>b.undead):a,y=w.land.floor(q.x,q.z),e=q.yaw+.9;w.updateLook();drawWorld(w,r,{eye:v(q.x+Math.sin(e)*2.5,y+1.35,q.z+Math.cos(e)*2.5),target:v(q.x,y+(kind==='wolf'?.55:1),q.z),fov:52},dark?1:0);return [q.task||q.kind,q.undead?.rot,r.gl.getError(),0,0]}
      w.updateLook();const b=performance.now();drawWorld(w,r,null,dark?1:0);return [Math.round(performance.now()-b),a.task,r.calls,r.tris,r.gl.getError()]
    }
    // Explosions: boom_<fire|frost|storm|small>_<ms after>[_night]
    // Sunfall: sun_<hold|fly|ms after it lands>[_first|_pixel]
    if(n==='sun'){const [,what,way]=name.split('_'),X=46,Z=20;w.p.mount=false;w.s.safe=true;w.s.magic=true;w.s.crimeAt=1e9;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X+38,Z,-PI/2,.02);w.p.view=way==='first'?0:1;w.folk=[];const run=(t,i={})=>{for(let k=0;k<Math.round(t*60);k++){w.halt=0;w.beasts=[];w.folk=[];w.p.mana=100;w.p.hp=100;w.step(1/60,i)}}
      w.equip(18);run(1);if(what==='hold'||what==='fly'){w.pressed=true;run(2.7,{cast:true});if(what==='fly')run(.55)}else{sunfall(w,v(X,w.land.floor(X,Z)+.3,Z),1);run(+what/1000)}
      const b=performance.now();for(let k=0;k<3;k++)drawWorld(w,r,way==='first'?null:travellerCamera(w,r.cam.aspect));return [Math.round(performance.now()-b),'fires '+(w.fires?.size||0),'clouds '+r.puffs?.length,r.calls,r.gl.getError(),r.tris]}
    // A river or lake in a drought: drought_<0 to 1>_<river|bed|lake|beck|mouth>
    if(n==='drought'){let q;const [,k,at='river']=name.split('_'),P={river:[6,-14,2,-34,3.2,.2],bed:[2,-20.5,9,-27,1.7,-1.6],lake:[70,-41,60,-62,2.6,.4],beck:[60,-27,63,-38,2.6,1.4],mouth:[150,-13,170,-26,5,-.6]}[at];w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.folk=[];w.warp(P[0],P[1],0,.1);w.s.drought=+k;w.p.x=P[0]-9;for(let i=0;i<20;i++){w.halt=0;w.beasts=[];w.folk=[];w.step(1/60)}
      volumeOf(w,'river');for(const [i,d] of [['river',1.75],['beck',.9],['lake',4.4],['pond',1.6]])if(+k)lows[i]=d*+k;w.s.drought=0;w.pondsWas=-1;q={eye:v(P[0],w.land.floor(P[0],P[1])+P[4],P[1]),target:v(P[2],P[5],P[3]),fov:60};w.p.x=P[0]+(P[0]-P[2])*.6;w.p.z=P[1]+(P[1]-P[3])*.6;for(let i=0;i<4;i++)drawWorld(w,r,q);return [JSON.stringify(lows),r.calls,r.tris,'-',r.gl.getError()]}
    // An explosion beside a house: ruin_<house>_<ball|sun>_<seconds after>
    if(n==='ruin'){let q;const bang=explode,sun=sunfall,R=rooms,X=(m,p)=>p.clone().applyMatrix4(m),[,id,what,sec='1']=name.split('_'),o=w.town.objects.find(o=>o.id===id),Q=R[o.type],p=X(o.mat,v(Q.w*.5,1.2,Q.d+(what==='sun'?3:.8))),e=X(o.mat,v(Q.w*.5+9,5,Q.d+17));w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.folk=[];w.warp(e.x,e.z,0,0);const run=t=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100;w.step(1/60)}};run(1.5);what==='sun'?sun(w,v(p.x,w.land.floor(p.x,p.z)+.4,p.z),1):bang(w,p,1.3);run(+sec)
      q={eye:v(e.x,w.land.floor(e.x,e.z)+4.6,e.z),target:v(o.mid.x,o.mid.y+1.6,o.mid.z),fov:62};for(let k=0;k<4;k++)drawWorld(w,r,q);if(+sec>5){w.fires?.clear();for(let k=0;k<420;k++){if(k%4===0){w.halt=0;w.beasts=[];w.folk=[];w.step(1/60)}r.frame++;if(k%12===0)drawWorld(w,r,q)}w.clouds=[];const G=r.gl,N=G.drawingBufferWidth*G.drawingBufferHeight*4,look=()=>{drawWorld(w,r,q);drawWorld(w,r,q);const a=new Uint8Array(N);G.readPixels(0,0,G.drawingBufferWidth,G.drawingBufferHeight,G.RGBA,G.UNSIGNED_BYTE,a);return [a,r.calls]};const [A,ca]=look();r.noHeaps=true;const [B,cb]=look();r.noHeaps=false;const [,cc]=look();let far=0,n=0;for(let i=0;i<N;i++){const d=Math.abs(A[i]-B[i]);if(d>8)n++;far=Math.max(far,d)}return ['calls '+ca+' in heaps, '+cb+' piece by piece, again '+cc,'heaps '+w.loose.heaps?.list.size+' of '+w.loose.bodies.filter(b=>b.heap).length+' pieces','other pixels '+n+' most '+far,r.tris,r.gl.getError()]}const a=performance.now();drawWorld(w,r,q);return [Math.round(performance.now()-a)+' ms',r.calls,r.tris,'cells '+(Object.values(w.s.ruins||{}).reduce((n,q)=>n+q.lost.length,0)),r.gl.getError()]}
    // Lakes in the hills: tarn_<n: which, by the way to the lake of the user's picture>_<metres above it>[_low]
    if(n==='tarn'){const [,k,up='11',low]=name.split('_'),all=[];for(let x=-1500;x<100;x+=230)for(let z=-1500;z<1500;z+=230)for(const q of lakesAround(x,z,240))if(!all.some(o=>o.id===q.id))all.push(q);all.sort((a,b)=>Math.hypot(a.x+130,a.z-545)-Math.hypot(b.x+130,b.z-545));const o=all[+k];w.p.mount=false;w.s.safe=true;w.s.clock=17;w.s.weather={kind:'clear',until:1e9,count:0};w.folk=[];if(low){w.s.lows={lake:1.2,river:.3,[o.id]:+low||0};w.pondsOn=false}w.warp(o.x,o.z+o.r*.9,Math.PI,0);for(let i=0;i<90;i++){w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100;w.p.x=o.x;w.p.z=o.z+o.r*1.7;w.step(1/60)}
      const q={eye:v(o.x,o.level+ +up,o.z+o.r*1.25),target:v(o.x,o.level,o.z-o.r*.2),fov:66};for(let i=0;i<4;i++)drawWorld(w,r,q);const G=r.gl,px=new Uint8Array(4),look=[];for(const [u,t] of [[.5,.5],[.4,.45],[.6,.55]]){G.readPixels(G.drawingBufferWidth*u|0,G.drawingBufferHeight*t|0,1,1,G.RGBA,G.UNSIGNED_BYTE,px);look.push([...px.slice(0,3)].join(' '))}console.log('LAKES',o.id,o.x.toFixed(0),o.z.toFixed(0),'r',o.r.toFixed(0),'level',o.level.toFixed(1),'deep',(o.level-w.land.ground(o.x,o.z)).toFixed(1),'colours',look.join(' | '),'grove',r.grove);return [o.id,(o.level-w.land.ground(o.x,o.z)).toFixed(1)+' m',look.join('|'),r.calls,r.gl.getError()]}
    // The map of the wide country: chart_<how far walked>
    if(n==='chart'){const far=+name.split('_')[1]||0,s=w.s,seen=[];for(let z=0;z<=far;z+=60)for(const dx of [0,-90,60])seen.push(Math.floor((dx-40)/120)+','+Math.floor(z/120));for(let x=0;x<=far*.7;x+=60)seen.push(Math.floor(-x/120)+','+Math.floor(-20/120));s.atlas={seen:[...new Set(seen)],found:sitesAround(0,300,900).slice(0,14).map(q=>q.id)};let c=document.getElementById('chart');if(!c){c=document.createElement('canvas');c.id='chart';c.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:99';document.body.appendChild(c)}const t0=performance.now();ink(c,s,frame(s,{x:-60,z:far*.8},16/9));return ['chart',Math.round(performance.now()-t0)+' ms',0,0,r.gl.getError()]}
    // Twelve moments of one deed, as a strip: strip_<chain|over|thrust|finish|throw|recall|palms|orb|act name>_<side|front|back|play>[_night]
    if(n==='strip'){let X=0,Z=13;const GO0=['idle','walk','jog','run','turn','about','start','stop','roll','rollside','hop','dash','left','right','back','guard','pivot'];const [,what,view='side',night]=name.split('_');if(GO0.includes(what)&&view!=='eye'){X=0;Z=40}else if(view!=='play'&&view!=='eye'){let best=1e9;for(let x=-120;x<=120;x+=6)for(let z=-60;z<=120;z+=6){const h=w.land.floor(x,z);let q=0;for(let i=0;i<8;i++)for(const R of [3,6,9])q=Math.max(q,Math.abs(w.land.floor(x+Math.sin(i*.785)*R,z-3+Math.cos(i*.785)*R)-h)/(R+3)*6);if(x>10&&x<70&&z>10&&z<70)q+=4;q+=w.space.around(x+1,z-3,8).length*.6+shrubsNear(w.land,x+2,z-3,9).length*.3+(waterNow(x,z)?9:0)+(waterNow(x+6,z)?9:0);if(q<best){best=q;X=x;Z=z}}}w.s.law=1;w.p.mount=false;w.s.safe=true;w.s.magic=true;w.s.crimeAt=1e9;w.s.clock=night&&night!=='near'?22.5:10;w.s.night=!!night&&night!=='near';w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X,Z,Math.PI,0);w.p.view=view==='eye'?0:1;w.p.tool=0;w.p.armed=true;w.s.fang=false;const foe=w.s.actors.find(a=>a.id==='tomas'),GO={idle:[{},1.5],walk:[{z:.45},1.1],jog:[{z:1},.75],run:[{z:1,run:true},.7],turn:[{x:1},.8],about:[{z:-1,run:true},1],start:[{z:1,run:true},.9],stop:[{},.9],roll:[{z:1},1.05],rollside:[{x:1},1.05],hop:[{},.7],dash:[{x:1},.75],left:[{x:-.6},1],right:[{x:.6},1],back:[{z:-.6},1],guard:[{guard:true,x:.8},1],pivot:[{},1.2]}[what],far=GO?(['hop','dash','left','right','back'].includes(what)?4.5:40):/^cast/.test(what)?12:{throw:9,recall:9,orb:8,palms:6}[what]||1.7;w.folk=[foe];Object.assign(foe,{zone:0,x:X,z:Z-far,y:w.land.floor(X,Z-far),yaw:0,hp:what==='chain'||what==='palms'?900:100,nextStrike:1e9});
      const go=(k,i={})=>{for(let j=0;j<k;j++){if(w.halt>0){w.halt-=1/60;continue}w.beasts=[];w.folk=[foe];foe.nextStrike=1e9;w.p.hp=100;if(far>3&&!foe.fall&&!foe.tumble){foe.x=X;foe.z=Z-far;foe.speed=0;foe.yaw=0}w.step(1/60,i)}},cam=()=>{const p=w.p,cf=GO?1.2:far,m=cf>3?cf*.45:GO?0:.6,q={side:[GO?3.4:4.3+cf*.42,1.5,-m],front:[-1.6,1.6,-m-3.2],back:[1.4,1.9,3.2],high:[3,3.4,-m]}[view];if(view==='play'||view==='eye')return null;const E=k=>{const x=p.x+q[0]*k,z=p.z+q[2];return v(x,Math.max(p.y+q[1],w.land.floor(x,z)+1.3),z)},C=v(p.x,p.y+1.2,p.z-m*.5);cam.k??=w.space.line(E(1),C,.1,null,true)?1:w.space.line(E(-1),C,.1,null,true)?-1:.6;return {eye:E(cam.k),target:v(p.x,p.y+1,p.z-m),fov:50,subject:null}};
      {const e=w.p.eye;w.p.pitch=far>3?Math.atan2(e.y-foe.y-1.2,far)-(w.p.slope||0):.04;w.updateLook()}let input=()=>({}),len=1,each=()=>{};const mage=()=>{w.equip(19);w.p.mana=100};if(GO)w.s.wear={...w.s.wear,cape:0,scarf:1,gloves:1,shirt:1,fur:0,outer:'jerkin',dye:{cape:0,shirt:0,outer:1,legs:7}};if(GO){const warm={walk:{z:.45},jog:{z:1},run:{z:1,run:true},turn:{z:1},about:{z:1,run:true},stop:{z:1,run:true},roll:{z:1},rollside:{z:1}}[what]||{};go(70,warm);input=()=>GO[0];len=GO[1];if(what.startsWith('roll')||what==='hop'||what==='dash')w.dodge(GO[0]);if(what==='pivot')w.p.yaw+=1.9}else if(/^cast/.test(what)){const n=+what.slice(4);w.equip(n);w.p.mana=100;go(40);len=.95;if(n===9||n===18){let t=0;input=()=>({cast:t++<50});w.pressed=true;len=1.5}else if(n===2||n===7){w.p.swing={born:w.s.time,length:.68,tool:n,hit:false}}else w.hit()}else if(what==='chain'){w.hit();len=3;each=()=>{if(w.p.swing&&!w.p.swing.next)w.hit()}}else if(what==='throw'){w.hit();go(90,{cast:true});len=1.5}else if(what==='recall'){w.hit();go(90,{cast:true});go(80);w.hit();len=1.5}else if(what==='palms'){mage();w.hit();len=1.7;each=()=>{if(w.p.swing&&!w.p.swing.next)w.hit()}}else if(what==='orb'){mage();w.hit();go(36,{cast:true});len=2.2;let t=0;input=()=>({cast:t++<66})}else if(what==='finish'){foe.reel=foe.openUntil=1e9;w.hit();len=1.7}else if(what==='thrust'){foe.z-=2;w.p.vz=-5.4;w.hit();len=1}else{const n={slash:0,back:1,rise:2,over:3}[what]??0;w.p.chain={n,until:1e9};w.hit();len=1.05}
      go(20*0);const S=document.querySelector('canvas'),cw=640,ch=Math.round(640*S.height/S.width);let c=document.getElementById('chart');if(!c){c=document.createElement('canvas');c.id='chart';document.body.appendChild(c)}c.width=cw*3;c.height=ch*4;const g=c.getContext('2d'),steps=Math.max(1,Math.round(len*60/12));for(let k=0;k<12;k++){for(let j=0;j<steps;j++){each();go(1,input())}const V=cam();drawWorld(w,r,name.includes('_near')?nearHand(w,0):V?{...V,subject:bodySubject(w)}:travellerCamera(w,S.width/S.height),night&&night!=='near'?1:0);g.drawImage(S,(k%3)*cw,Math.floor(k/3)*ch,cw,ch)}return [what,w.p.swing?.act,foe.hp,r.calls,r.gl.getError()]}
    // Sitting down and getting up, and walking through the washing, twelve moments: sit_<stool|oakchair|oakbench|...>_<side|play|eye>, wash_<0|1|2>_<side|play|eye>
    if(n==='sit'||n==='wash'){const [,what,view='side']=name.split('_');w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=w.air.storm=0;w.s.wear={...w.s.wear,cape:view==='play'?1:0,scarf:1,gloves:1,shirt:1,fur:0,outer:'jerkin',dye:{cape:0,shirt:0,outer:1,legs:7}};w.p.tool=0;w.p.armed=false;let X=52,Z=24,yaw=Math.PI/2,b=null,f
     if(n==='wash'){const l=washing(w).list[+what||0],c=l.pieces[3].c;f=[l.dz,-l.dx];X=l.x+l.dx*c-f[0]*1.9;Z=l.z+l.dz*c-f[1]*1.9;yaw=Math.atan2(f[0],f[1])}else f=[Math.sin(yaw),Math.cos(yaw)]
     w.warp(X,Z,yaw,view==='eye'?0:.05);w.p.view=view==='eye'?0:1;const keep=()=>{w.halt=0;w.beasts=[];w.folk=[]};keep();if(n==='sit'){const y=w.land.floor(X+1.1,Z);b=w.spawnThing(what,v(X+1.1,y+w.specFor(what).size[1]/2+.01,Z),new Quaternion().setFromAxisAngle(v(0,1,0),-Math.PI/2+.3));for(let i=0;i<30;i++){keep();w.step(1/60)}sitOn(w,b)}
     const S=document.querySelector('canvas'),cw=640,ch=Math.round(640*S.height/S.width);let c=document.getElementById('chart');if(!c){c=document.createElement('canvas');c.id='chart';document.body.appendChild(c)}c.width=cw*3;c.height=ch*4;const g=c.getContext('2d'),l=[f[1],-f[0]];for(let i=0;i<4;i++)drawWorld(w,r,null)
     for(let k=0;k<12;k++){const per=n==='sit'?k<6?9:k===7?40:8:9;if(n==='sit'&&k===8)standUp(w);for(let j=0;j<per;j++){keep();w.step(1/60,n==='wash'?{z:.8}:{});if(j%3===0)drawWorld(w,r,n==='wash'?null:travellerCamera(w,S.width/S.height))}const p=w.p,cam=view==='side'?{eye:v(X+f[0]*.9+l[0]*(n==='wash'?3.4:2.3)+f[0]*(n==='wash'?2.6:0),p.y+1.5,Z+f[1]*.9+l[1]*(n==='wash'?3.4:2.3)+f[1]*(n==='wash'?2.6:0)),target:v(X+f[0]*1.1+(n==='wash'?f[0]*.9:0),p.y+.95,Z+f[1]*1.1+(n==='wash'?f[1]*.9:0)),fov:54,subject:bodySubject(w)}:travellerCamera(w,S.width/S.height);drawWorld(w,r,cam);g.drawImage(S,(k%3)*cw,Math.floor(k/3)*ch,cw,ch)}
     return [what,!!w.p.seated,r.calls,r.gl.getError()]}
    // Hands on what stands in the way, twelve moments: shove_<door|crate|barrel|stool|table|man|counter>_<left|right|mid>_<side|play|eye>[_run][_steel]
    if(n==='shove'){const [,what,where='mid',view='side']=name.split('_'),fast=name.includes('_run'),off={left:-.45,right:.45,mid:.03}[where];w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=w.air.storm=0;w.s.wear={...w.s.wear,cape:view==='play'?1:0,scarf:1,gloves:1,shirt:1,fur:0,outer:'jerkin',dye:{cape:0,shirt:0,outer:1,legs:7}};w.p.tool=0;w.p.armed=name.includes('steel');let man=null,X=0,Z=34,yaw=Math.PI,side=1
     if(what==='door'||what==='counter'){const room=w.town.rooms.find(o=>o.id==='inn'),b=what==='counter'?w.loose.bodies.find(b=>b.spec.name==='counter'):null,e=b?v(b.c.x+1.7,0,b.c.z+.3):xf(room.mat,v(off*.6,0,room.door.z+2)),g=b?v(b.c.x,0,b.c.z+.3):xf(room.mat,v(off*.6,0,room.door.z-1));X=e.x;Z=e.z;yaw=Math.atan2(g.x-X,g.z-Z)}
     w.warp(X,Z,yaw,view==='eye'?-.12:0);w.p.view=view==='eye'?0:1;const f=[Math.sin(yaw),Math.cos(yaw)],l=[f[1],-f[0]],spot=(a,b)=>{const x=X+f[0]*a-l[0]*b,z=Z+f[1]*a-l[1]*b;return v(x,w.land.floor(x,z),z)};w.folk=[];w.beasts=[]
     const q=spot(1.75,off);if(what==='man'){man=w.s.actors.find(a=>a.id==='jonas');Object.assign(man,{x:q.x,y:q.y,z:q.z,yaw:yaw+2.6,seat:-1,actionLocked:null})}else if(!['door','counter'].includes(what)){const k={crate:['crate:1',.52],barrel:['barrel',.5],stool:['stool',.24],table:[w.loose.bodies.find(b=>b.spec.name==='table')?.kind||'crate:1',.42]}[what];w.spawnThing(k[0],v(q.x,q.y+k[1],q.z))}
     const S=document.querySelector('canvas'),cw=640,ch=Math.round(640*S.height/S.width);let c=document.getElementById('chart');if(!c){c=document.createElement('canvas');c.id='chart';document.body.appendChild(c)}c.width=cw*3;c.height=ch*4;const g=c.getContext('2d'),per=fast?4:what==='man'?5:7
     for(let k=0;k<8;k++){w.beasts=[];w.folk=man?[man]:[];w.step(1/60,{z:1,run:fast})}
     for(let k=0;k<12;k++){for(let j=0;j<per;j++){w.halt=0;w.beasts=[];w.folk=man?[man]:[];w.step(1/60,{z:1,run:fast})}const p=w.p,cam=view==='side'?{eye:v(p.x+l[0]*2.1*(where==='left'?-1:1)+f[0]*.9,p.y+1.45,p.z+l[1]*2.1*(where==='left'?-1:1)+f[1]*.9),target:v(p.x+f[0]*.35,p.y+.98,p.z+f[1]*.35),fov:54,subject:bodySubject(w)}:travellerCamera(w,S.width/S.height);drawWorld(w,r,name.includes('_near')?nearHand(w,where==='left'?1:0):cam);g.drawImage(S,(k%3)*cw,Math.floor(k/3)*ch,cw,ch)}
     return [what,where,JSON.stringify(w.p.touch?.hands.map(h=>+h.k.toFixed(2))),r.calls,r.gl.getError()]}
    // Alderwick: alder_<out|gate|court|hall|magic|letters|sword|bow|back>
    if(n==='alder'){const what=name.split('_')[1];w.p.mount=false;w.s.safe=true;w.s.weather={kind:'clear',until:1e9,count:0};const H={hall:12.5,letters:11,sword:9.6,bow:9.6,magic:9.6}[what]||10,C=[-78,94];w.warp(C[0],C[1]-29,0,0);w.p.view=0;for(let j=0;j<60*(H!==10?110:3);j++){w.halt=0;w.beasts=[];w.p.hp=100;w.s.clock=H;w.step(1/60)}for(let j=0;j<30;j++)w.step(1/60)
     const q=w.folk.filter(a=>a.class?.what===what&&a.class.there),b=what==='bow'?q[0]:null,E={out:[-46,34,38,-78,16,96,60],gate:[-78,8.6,59,-78,14,92,62],back:[-118,30,126,-78,14,96,58],court:[-69.5,8.4,77,-82,10.5,104,70],hall:[-78,8.1,95.5,-78,8.4,112,68],magic:[-88.6,8,88,-98,7.4,88,68],letters:[-67.3,8,88,-58,7.2,88,68],sword:[-66.8,8.3,71.4,-60.4,6.9,76.6,62],bow:[-84.6,8.3,80.2,-93,7,74.4,62]}[what],e=v(E[0],E[1],E[2]),y=w.land.floor(E[0],E[2]);if(e.y<y+1.4)e.y=y+1.6;for(let j=0;j<4;j++)drawWorld(w,r,{eye:e,target:v(E[3],E[4],E[5]),fov:E[6],subject:null});console.log('ALDER',w.folk.filter(a=>a.class).map(a=>a.name+': '+a.task+(a.class.there?'':' (on the way)')).join(' | '));return [what,q.length,r.calls,r.gl.getError()]}
    // The hospital: ward_<out|in|bed|surgery>, and the mages' rite, twelve moments: rite_<side>
    if(n==='ward'){const what=name.split('_')[1];w.p.mount=false;w.s.safe=true;w.s.clock=10.5;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(what==='out'?-58:-58.6,what==='out'?34:44,0,0);w.p.view=0;const ill=['hask','maren','linnet','dunstan','orr'].map(id=>w.s.actors.find(a=>a.id===id));if(what!=='out')for(const a of ill)a.hp=36;for(let j=0;j<60*(what==='out'?2:200);j++){w.halt=0;w.beasts=[];w.p.hp=100;w.step(1/60);if(what==='bed'&&w.folk.some(a=>a.visit?.there&&a.visit.step===1&&a.actionLocked&&w.s.time-a.start>1)||what==='in'&&ill.filter(a=>a.abed&&a.abed!=='sky').length>=3)break}
     const y=w.land.floor(-58,46),n1=w.folk.find(a=>a.visit?.there),E={out:[v(-66.5,y+4.2,33),v(-58,y+3.4,46)],in:[v(-58.2,y+1.9,43.2),v(-58,y+1.3,54)],surgery:[v(-58.4,y+1.9,51.2),v(-57.6,y+1,57)],bed:n1?[v(n1.x+(n1.x>-58?-1.9:1.9),y+1.75,n1.z-1.7),v(n1.x+(n1.x>-58?.7:-.7),y+.8,n1.z+.2)]:[v(-58.2,y+1.9,43.2),v(-58,y+1.3,54)]}[what];for(let j=0;j<4;j++)drawWorld(w,r,{eye:E[0],target:E[1],fov:what==='out'?58:64,subject:null});console.log('WARD',w.folk.filter(a=>a.patient||a.visit).map(a=>a.name+': '+a.task).join(' | '));return [what,r.calls,r.gl.getError()]}
    if(n==='bier'){w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(-58,18,0,0);w.p.view=0;const a=w.s.actors.find(a=>a.id==='linnet'),run=(k,stop)=>{for(let j=0;j<k;j++){w.halt=0;w.beasts=[];w.p.hp=100;w.step(1/60);if(stop?.())return}};run(60);a.hp=14
     const S=document.querySelector('canvas'),cw=640,ch=Math.round(640*S.height/S.width);let c=document.getElementById('chart');if(!c){c=document.createElement('canvas');c.id='chart';document.body.appendChild(c)}c.width=cw*3;c.height=ch*3;const g=c.getContext('2d'),log=[],plan=[['wait',2],['lift',.8],['lift',2.6],['borne',2],['borne',6],['borne',12],['set',.6],['set',1.6],['lie',3]]
     for(let k=0;k<9;k++){run(60*120,()=>a.patient?.phase===plan[k][0]&&w.s.time-a.patient.t>=plan[k][1]||a.patient?.phase==='lie'&&k<8);const y=w.land.floor(a.x,a.z),s=k>5?-1:1;for(let j=0;j<2;j++)drawWorld(w,r,{eye:v(a.x+(a.x>-58&&k>5?-2.1:2.3),y+1.9,a.z+2.2*s),target:v(a.x,y+.8,a.z),fov:64,subject:null});g.drawImage(S,(k%3)*cw,Math.floor(k/3)*ch,cw,ch);log.push(a.patient?.phase+' '+a.task)}
     console.log('BIER',log.join(' | '));return [a.hp,r.calls,r.gl.getError()]}
    if(n==='rite'){w.p.mount=false;w.s.safe=true;w.s.clock=19;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(-76,6,0,0);w.p.view=0;const a=w.s.actors.find(a=>a.id==='mael');a.x=-64;a.z=2;a.y=w.land.floor(-64,2);for(const [i,id] of ['ysolde','merlec','ansel','thane'].entries()){const b=w.s.actors.find(b=>b.id===id);b.x=-60+i;b.z=5;b.y=w.land.floor(b.x,b.z)}const run=(k,stop)=>{for(let j=0;j<k;j++){w.halt=0;w.beasts=[];w.p.hp=100;w.s.clock=Math.min(w.s.clock,20);w.step(1/60);if(stop?.())return}};run(10);w.damage(a,999,'sword',false)
     const S=document.querySelector('canvas'),cw=640,ch=Math.round(640*S.height/S.width);let c=document.getElementById('chart');if(!c){c=document.createElement('canvas');c.id='chart';document.body.appendChild(c)}c.width=cw*3;c.height=ch*4;const g=c.getContext('2d'),log=[],O=['call','lift','walk','circle','rise','down'],P=(ph,t)=>run(60*260,()=>!w.s.rite&&a.hp>0||w.s.rite&&(O.indexOf(w.s.rite.phase)>O.indexOf(ph)||w.s.rite.phase===ph&&w.s.time-w.s.rite.t>=t)),plan=[['call',1.5],['lift',.5],['lift',3.6],['walk',4],['walk',9],['circle',3],['rise',2],['rise',8],['rise',13.4],['rise',14.1],['down',1.6],['down',3.9]]
     for(let k=0;k<12;k++){P(...plan[k]);const q=w.s.rite||{x:a.x,y:a.y,z:a.z},ring=q.phase==='circle'||q.phase==='rise'||q.phase==='down'||!w.s.rite,e=ring?v(q.x+3.4,w.land.floor(q.x,q.z)+2,q.z+4.9):v(q.x+3.1,w.land.floor(q.x,q.z)+2.1,q.z+3.3);for(let j=0;j<2;j++)drawWorld(w,r,{eye:e,target:v(q.x,w.land.floor(q.x,q.z)+(ring?1.5:.9),q.z),fov:58,subject:null});g.drawImage(S,(k%3)*cw,Math.floor(k/3)*ch,cw,ch);log.push((q.phase||'over')+' '+(w.folk.filter(b=>b.riter).length))}
     console.log('RITE',log.join(' | '));return [a.hp,r.calls,r.gl.getError()]}
    // Somebody takes over the work of one who died, twelve moments: office_<king|soldier|mage|healer|craft>
    if(n==='office'){const what=name.split('_')[1],dead={king:['mael'],soldier:['tomas','hale'],mage:['ansel'],healer:['rin'],craft:['bram']}[what];w.p.mount=false;w.s.safe=true;w.s.clock=10;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(what==='mage'?46:what==='king'||what==='soldier'?3.2:-1,what==='mage'?64:what==='king'||what==='soldier'?-94.6:-3,0,0);w.p.view=0;for(const id of dead){const a=w.s.actors.find(a=>a.id===id);Object.assign(a,{hp:0,buried:true,fall:null})}w.folk=w.folk.filter(a=>a.hp>0);w.folkChanged=true
     const run=(k,stop)=>{for(let j=0;j<k;j++){w.halt=0;w.beasts=[];w.p.hp=100;w.step(1/60);if(stop?.())return true}return false},V=()=>Object.values(w.s.vacant||{}).find(q=>dead.includes(q.id)),who=()=>{const q=V();return q?.who&&w.s.actors.find(a=>a.id===q.who)};let last=null;run(60*200,()=>{const q=V(),b=who();if(b)last=b;return what==='king'?q?.phase==='speak':b?.office?.there&&(what!=='mage'||b.office.at)})
     const S=document.querySelector('canvas'),cw=640,ch=Math.round(640*S.height/S.width);let c=document.getElementById('chart');if(!c){c=document.createElement('canvas');c.id='chart';document.body.appendChild(c)}c.width=cw*3;c.height=ch*4;const g=c.getContext('2d'),log=[]
     for(let k=0;k<12;k++){const q=V(),b=who()||last;if(what==='king'&&k===4)run(60*80,()=>V()?.phase==='crown');run(what==='king'?(k<4?190:72):what==='mage'?k<9?190:110:what==='soldier'?150:95);const o=who()||last||b,i=what==='king',f=i?v(1.9,1.9,-94.2):null,eye=i?v(2.5,w.land.floor(2.5,-95)+1.9,-95):v(o.x+sin0(o.yaw)*2.1+1.1,w.land.floor(o.x,o.z)+1.6,o.z+Math.cos(o.yaw)*2.1+.7),target=i?v(.1,w.land.floor(0,-98.6)+1.05,-98.9):v(o.x,w.land.floor(o.x,o.z)+1,o.z);void f;for(let j=0;j<2;j++)drawWorld(w,r,{eye,target,fov:i?62:54,subject:null});g.drawImage(S,(k%3)*cw,Math.floor(k/3)*ch,cw,ch);log.push((q?.phase||'done')+':'+(o?.task||''))}
     console.log('OFFICE',log.join(' | '));return [what,last?.name,last?.role,r.calls,r.gl.getError()]}
    // Ascendant, twelve moments beside each other: hero_<leap|hover|race|blink|shots|fists|star|beam|shatter|skid|slam|carry>_<play|side>[_night]
    if(n==='hero'){const [,what,view='play',dark]=name.split('_'),X=0,Z=what==='race'||what==='star'?80:44;w.p.mount=false;w.s.safe=true;w.s.magic=true;w.s.cheats={...w.s.cheats,focus:true};w.s.clock=dark?23:16.6;w.s.night=!!dark;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=w.air.storm=0;w.s.wear={...w.s.wear,cape:0,scarf:0,gloves:1,shirt:1,fur:0,outer:'jerkin',dye:{cape:0,shirt:1,outer:1,legs:7}};w.warp(X,Z,Math.PI,0);w.equip(20);w.p.view=1;w.folk=[];w.beasts=[]
     let folk=[];const foe=(d,x,hp)=>{const a=w.s.actors.filter(a=>a.role==='bandit'&&!folk.includes(a))[0];Object.assign(a,{x:X+x,z:w.p.z-d,y:w.land.floor(X+x,w.p.z-d),hp,maxHP:hp,zone:0,nextStrike:1e9,yaw:0});folk.push(a);return a},go=(k,i={})=>{for(let j=0;j<k;j++){if(w.halt>0){w.halt-=1/60;continue}w.beasts=[];w.folk=folk.filter(a=>!a.gone);w.p.hp=100;w.p.mana=100;for(const a of folk)a.nextStrike=1e9;w.step(1/60,i)}},aim=c=>{const e=w.p.eye;w.p.yaw=Math.atan2(c.x-e.x,c.z-e.z);w.p.pitch=-Math.atan2(c.y-e.y,Math.hypot(c.x-e.x,c.z-e.z))-(w.p.slope||0);w.updateLook()},body=a=>v(a.x,a.y+1.1,a.z)
     let input=()=>({}),per=5,each=()=>{},a=null;go(20)
     if(what==='leap'){per=4;w.jump();input=()=>({up:true})}else if(what==='hover'){takeOff(w);go(60,{up:true});per=14}else if(what==='race'){takeOff(w);go(70,{up:true});per=12;w.p.pitch=.02;input=()=>({z:1,run:true})}
     else if(what==='blink'){takeOff(w);go(50,{up:true});per=4;each=k=>{if(k===1)blink(w,{x:.9,z:.5});if(k===7)blink(w,{})}}
     else if(what==='shots'){a=foe(13,1,900);foe(16,-3,900);takeOff(w);go(36,{up:true});go(20);per=5;each=()=>{aim(body(a));w.hit()}}
     else if(what==='fists'){a=foe(1.7,0,900);takeOff(w);go(12,{up:true});per=6;each=()=>{if(!w.p.swing){aim(body(a));w.hit()}else w.p.swing.next=true}}
     else if(what==='star'){a=foe(44,0,400);foe(46,2.4,400);takeOff(w);go(110,{up:true});aim(body(a));go(70,{z:1,run:true});aim(body(a));per=5;each=k=>{if(k===1)w.hit()}}
     else if(what==='beam'){a=foe(22,0,900);foe(24,2.6,300);if(view!=='ground'){takeOff(w);go(40,{up:true})}aim(body(a));per=9;input=()=>({beam:per2<11});each=k=>{aim(body(a));per2=k}}
     else if(what==='shatter'){a=foe(1.7,0,50);a.maxHP=300;takeOff(w);go(16,{up:true});per=4;each=k=>{if(k===0){aim(body(a));w.p.fists={n:2,until:w.s.time+9};w.hit()}if(k===5)per=9}}
     else if(what==='turn'){takeOff(w);go(70,{up:true});go(70,{z:1,run:true});per=9;input=()=>({z:1,run:true,lookX:per2<6?-1.1:1.2});each=k=>{per2=k}}
     else if(what==='ram'){w.warp(-60,24,-Math.PI/2,0);w.equip(20);w.p.view=1;takeOff(w);w.p.yaw=-Math.PI/2;go(24,{up:true});w.p.y=w.land.ground(-60,24)+1.7;per=5;input=()=>{w.p.yaw=-Math.PI/2;w.p.pitch=0;w.p.y=Math.max(w.p.y,w.land.ground(w.p.x,w.p.z)+1.4);return {z:1,run:true}};go(26,input())}
     else if(what==='walk'){per=9;input=()=>per2<2?{}:per2<6?{z:.5}:{z:1,run:true,x:per2>8?.5:0};each=k=>{per2=k}}
     else if(what==='cruise'){takeOff(w);go(70,{up:true});per=14;input=()=>({z:1,x:per2>3&&per2<8?.8:0});each=k=>{per2=k}}
     else if(what==='skid'){takeOff(w);go(70,{up:true});w.p.pitch=.34;go(40,{z:1,run:true});per=5;input=()=>({z:w.p.broom?1:0,run:true,guard:!!w.p.broom})}
     else if(what==='slam'){takeOff(w);go(150,{up:true});w.p.pitch=1.1;per=6;input=()=>({z:w.p.broom?1:0,run:true,guard:!!w.p.broom})}
     else if(what==='carry'){a=w.s.actors.find(a=>a.id==='jonas');Object.assign(a,{x:X,z:Z-1.2,y:w.land.floor(X,Z-1.2),zone:0,hp:100,seat:-1,actionLocked:false});folk=[a];go(3);liftUp(w,a);per=12;input=()=>per2<5?{}:per2<7?{up:true}:per2<10?{z:1,lookX:.5}:{};each=k=>{per2=k}}
     var per2=0;if(view==='eyes'){if(w.p.broom){w.p.broom.mode=2;w.p.broom.eyes=1}else w.p.view=0}const S=document.querySelector('canvas'),cw=640,ch=Math.round(640*S.height/S.width);let c=document.getElementById('chart');if(!c){c=document.createElement('canvas');c.id='chart';document.body.appendChild(c)}c.width=cw*3;c.height=ch*4;const g=c.getContext('2d');for(let i=0;i<3;i++)drawWorld(w,r,travellerCamera(w,S.width/S.height),dark?1:0)
     for(let k=0;k<12;k++){each(k);go(per,input());const V=travellerCamera(w,S.width/S.height),p=w.p,m=a&&!a.gone?v((p.x+a.x)/2,p.y+.9,(p.z+a.z)/2):v(p.x,p.y+.9,p.z-1),far=view==='side'?what==='carry'?2.7:Math.min(9,Math.max(3.6,a?Math.hypot(p.x-a.x,p.z-a.z)*.8+2.6:4)):0,q=view==='side'&&V?{...V,eye:v(m.x+far*(what==='shots'?-1:1),Math.max(m.y+.9,w.land.floor(m.x+far*(what==='shots'?-1:1),m.z+.6)+.6),m.z+.6),target:m,fov:54,roll:0}:V;if(view==='hit'&&w.beam?.b){const b=w.beam.b,d=w.beam.dir;q.eye=v(b.x+6.5,Math.max(b.y+2.4,w.land.floor(b.x+6.5,b.z+4)+1.2),b.z+4);q.target=v(b.x,b.y+.8,b.z);q.fov=62;q.roll=0;q.subject=V.subject}drawWorld(w,r,q,dark?1:0);g.drawImage(S,(k%3)*cw,Math.floor(k/3)*ch,cw,ch)}
     return [what,!!w.p.broom,(w.sky||[]).length+" lights",r.calls,r.gl.getError(),r.tris]}
    // The enchanted sword, twelve moments: brand_<stand|hand|swing|throw|crowd|lift>_<near|side|play|eye>[_night]
    if(n==='brand'){const [,what,view='side',dark]=name.split('_');w.p.mount=false;w.s.safe=true;w.s.clock=dark?23:11;w.s.night=!!dark;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=w.air.storm=0;w.s.wear={...w.s.wear,cape:view==='play'?1:0,scarf:1,gloves:1,shirt:1,fur:0,outer:'jerkin',dye:{cape:0,shirt:0,outer:1,legs:7}};addArms(w.s,'sword',3);useArms(w,'sword',3);w.p.tool=0;w.p.armed=true;w.p.view=view==='eye'?0:1
     const town=what==='crowd'||what==='lift',X=town?3:0,Z=town?14:40;w.warp(town?X+6:X,town?Z+6:Z,town?-2.36:Math.PI,0);let foe=null,folk=null;const plantIt=()=>{w.hurled={p:v(X,w.land.floor(X,Z)+.47,Z),v:v(),f:v(1,0,0),th:-Math.PI/2,om:0,phase:'stuck',tier:3,born:w.s.time,zone:0,struck:new Set(),trail:[],far:9,struckEarth:true}}
     const go=(k,i={})=>{for(let j=0;j<k;j++){if(w.halt>0){w.halt-=1/60;continue}w.beasts=[];if(folk)w.folk=folk;w.p.hp=100;w.step(1/60,i)}}
     if(!town){foe=['edric','tomas','hale'].map(id=>w.s.actors.find(a=>a.id===id)).filter(Boolean);folk=what==='swing'||what==='throw'?foe:[];foe.forEach((a,i)=>Object.assign(a,{role:a.role,zone:0,x:X+[0,1.9,-2][i],z:Z-(what==='throw'?9:1.6)-[0,1.4,1.8][i],hp:900,nextStrike:1e9}));w.s.law=1}
     if(what==='stand'){w.warp(X+1.6,Z+2.2,-2.4,0);plantIt();go(10)}else if(town){go(40);plantIt();if(what==='lift'){const worthyOne=a=>{w.s.worthy=a.id};const a=w.folk.find(a=>a.hp>60&&!['guard','soldier','king'].includes(a.role)&&Math.hypot(a.x-X,a.z-Z)<30);a.nature=.95;for(let i=0;i<14&&!w.folk.some(a=>a.marvel?.there);i++)go(60);const b=w.folk.find(b=>b===a&&b.marvel)||w.folk.find(b=>b.marvel?.there);b.nature=.95;worthyOne(b);w.hurled.nextTry=1e9;Object.assign(b.marvel,{as:'try',at:null,start:w.s.time,till:w.s.time+90});for(let i=0;i<400&&b.marvel?.at==null;i++)go(2)}}else go(30)
     if(what==='swing')w.hit();if(what==='throw'){w.p.pitch=.1;w.updateLook();w.hit();go(80,{cast:true})}
     const S=document.querySelector('canvas'),cw=640,ch=Math.round(640*S.height/S.width);let c=document.getElementById('chart');if(!c){c=document.createElement('canvas');c.id='chart';document.body.appendChild(c)}c.width=cw*3;c.height=ch*4;const g=c.getContext('2d'),per={stand:7,hand:7,swing:7,throw:7,crowd:400,lift:48}[what]
     for(let k=0;k<12;k++){if(what==='swing'&&w.p.swing)w.p.swing.next=true;for(let j=0;j<per;j+=4)go(4);const p=w.p,q=w.hurled,y=w.land.floor(X,Z),sx=Math.cos(p.yaw),sz=-Math.sin(p.yaw),cam=what==='stand'?{eye:v(X+(view==='near'?.5:1.1),y+(view==='near'?1.05:1.25),Z+(view==='near'?1.25:3)),target:v(X,y+(view==='near'?.78:.7),Z),fov:42,subject:null}:town?{eye:v(X+3.1,y+1.75,Z+(what==='crowd'?4.4:3.3)),target:v(X,y+1.1,Z),fov:56,subject:null}:view==='near'?nearHand(w,0):view==='side'?{eye:v(X+3.9,y+1.6,Z-(what==='throw'?5:.6)),target:v(X,y+1,Z-(what==='throw'?5:1)),fov:54,subject:bodySubject(w)}:view==='eye'?null:travellerCamera(w,S.width/S.height);drawWorld(w,r,cam,dark?1:0);g.drawImage(S,(k%3)*cw,Math.floor(k/3)*ch,cw,ch);void q;void sx;void sz}
     return [what,w.hurled?.phase,w.folk.filter(a=>a.marvel?.there).length,r.calls,r.gl.getError()]}
    // Styles and shaders: look_<painted|pixel|retro|saga>_<shader>_<castle|town|night|wood|sword|storm>
    if(n==='look'){const at=name.split('_')[3]||'castle',P={castle:[34,-46,10],town:[2,24,11],night:[2,24,22.5],wood:[-52,24,10],vista:[84,44,10],farm:[40,26,15],storm:[84,44,15]}[at],[x,z,h]=P;w.p.mount=false;w.s.safe=true;w.s.clock=h;w.s.night=h>20;w.s.weather={kind:at==='storm'?'storm':'clear',until:1e9,count:0};w.warp(x,z,at==='vista'||at==='storm'?Math.atan2(-84,-136):at==='farm'?-2.5:at==='castle'?Math.atan2(-34,-46):Math.PI,0);w.p.view=0;w.p.armed=true;w.p.tool=0;for(let i=0;i<70;i++){w.halt=0;w.beasts=[];w.p.hp=100;w.step(1/60)}w.until=0;w.p.pitch=at==='castle'?.1:.03;w.updateLook();for(let i=0;i<5;i++)drawWorld(w,r,null,h>20?1:0);const b=performance.now();drawWorld(w,r,null,h>20?1:0);return [Math.round(performance.now()-b)+' ms',r.calls,r.tris,'-',r.gl.getError()]}
    // Wind in the trees, eight moments: windy_<calm|gust>_<x>_<z>_<to x>_<to z>_<hour>
    if(n==='windy'){const [,how,x,z,X,Z,h=10]=name.split('_').map((q,i)=>i>1?+q:q),S=document.querySelector('canvas'),cw=700,ch=Math.round(700*S.height/S.width);let c=document.getElementById('chart');if(!c){c=document.createElement('canvas');c.id='chart';document.body.appendChild(c)}c.width=cw*2;c.height=ch*3;const g=c.getContext('2d');w.p.mount=false;w.s.safe=true;w.s.clock=h;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(x,z,Math.atan2(-(X-x),-(Z-z)),0);const e={eye:v(x,w.land.floor(x,z)+1.8,z),target:v(X,w.land.floor(X,Z)+3.4,Z),fov:64};const go=k=>{for(let i=0;i<k;i++){w.halt=0;w.beasts=[];w.p.hp=100;w.step(1/60);w.air.wind=how==='gust'?1.25:.2}};go(700);for(let k=0;k<6;k++){go(26);drawWorld(w,r,e);if(!k)drawWorld(w,r,e);g.drawImage(S,(k%2)*cw,Math.floor(k/2)*ch,cw,ch)}return [w.fallen?.l.length,w.fallen?.trees.length,r.calls,'-',r.gl.getError()]}
    // Riders of Karth: raid_side
    if(n==='raid'){const S=document.querySelector('canvas'),cw=700,ch=Math.round(700*S.height/S.width);let c=document.getElementById('chart');if(!c){c=document.createElement('canvas');c.id='chart';document.body.appendChild(c)}c.width=cw*2;c.height=ch*3;const g=c.getContext('2d');w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(4,14,Math.PI,0);for(let i=0;i<60;i++)w.step(1/60);const ok=raid(w,3);for(let k=0;k<6;k++){for(let i=0;i<(k?300:330);i++){w.halt=0;w.p.hp=100;w.step(1/60)}const a=w.folk.find(a=>a.raider&&a.hp>0)||w.p,y=w.land.floor(a.x,a.z);drawWorld(w,r,{eye:v(a.x+2.6,y+1.9,a.z+3.4),target:v(a.x,y+1.1,a.z),fov:58});g.drawImage(S,(k%2)*cw,Math.floor(k/2)*ch,cw,ch)}return [String(ok),w.folk.filter(a=>a.raider).length,w.s.raid?.kills??'-','-',r.gl.getError()]}
    // The traveller's swords beside each other, and the scabbard: swords_<whole|hilt>
    if(n==='swords'){const X=0,Z=40,near=name.includes('hilt');w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.folk=[];w.warp(X,Z,Math.PI,0);w.step(1/60);const y=w.land.floor(X,Z)+1.5,e=v(X,y,Z),old=r.end;for(let k=0;k<3;k++){r.end=function(){for(let i=0;i<4;i++){const q=at(v(X+(i-1.5)*(near?.33:.42),y-(near?.02:.42),Z-(near?.78:1.75)),(i-1.5)*.16+.25,0,near?-.12:-.2);r.draw(i<3?swordMesh(i):prop('scabbard'),q,undefined,4,0,false,1.15)}r.end=old;old.call(r)};drawWorld(w,r,{eye:e,target:v(X,y+(near?.06:.05),Z-2),fov:near?48:46},0)}return [r.calls,r.tris,'-','-',r.gl.getError()]}
    // Over the golden wood: over_<metres above the ground>
    if(n==='over'){const h=+name.split('_')[1],x=-52,z=24,g=w.land.floor(x,z);w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.folk=[];w.warp(x,z,1.2,0);w.step(1/60);const q={eye:v(x,g+h,z),target:v(x+20,g+h+(h<4?1:-2.5),z-9),fov:66};for(let k=0;k<4;k++)drawWorld(w,r,q);return [r.grove.toFixed(2),r.calls,'-','-',r.gl.getError()]}
    // Waves: waves_<beach|lake|sea>_<calm|storm|ring>_<seconds>
    if(n==='waves'){let q;const [,at,how='calm',sec='2']=name.split('_'),P={beach:[shore(62)-7,62,shore(62)+9,66,2.2],lake:[70,-40,61,-60,2.6],sea:[shore(30)+24,30,shore(30)+60,40,2.4]}[at];w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:how==='storm'?'storm':'clear',until:1e9,count:0};if(how==='storm'){w.air.storm=.9;w.air.rain=.5}w.folk=[];w.warp(P[0]-3,P[1]-3,1.5,0);if(how==='ring')(w.rings??=[]).push({x:P[2],z:P[3],born:w.s.time,size:1.6});for(let k=0;k<+sec*60;k++){w.halt=0;w.beasts=[];w.folk=[];w.step(1/60)}
      q={eye:v(P[0],Math.max(-.76,w.land.floor(P[0],P[1]))+P[4],P[1]),target:v(P[2],at==='lake'?1.8:-.9,P[3]),fov:62};w.p.x=P[0]-8;for(let k=0;k<4;k++)drawWorld(w,r,q);return [r.calls,r.tris,'-','-',r.gl.getError()]}
    // The lake fills again from the streams: refill_<metres sunk>_<seconds>_<in|out> (inlet or outlet)
    if(n==='refill'){let q;const [,m,sec,at='out']=name.split('_'),P=at==='in'?[47,-49,44,-58]:[70,-45,63,-46];w.s.lows={lake:+m};w.pondsOn=false;w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.folk=[];w.warp(P[0],P[1],0,0);w.flood&&(w.flood.wish=99);for(let k=0;k<+sec*60;k++){w.halt=0;w.beasts=[];w.folk=[];if(w.flood)w.flood.wish=9;w.step(1/60)}q={eye:v(P[0]+2,w.land.floor(P[0],P[1])+3.6,P[1]+2),target:v(P[2],.8,P[3]),fov:66};w.p.x=P[0]+9;for(let k=0;k<4;k++)drawWorld(w,r,q);let top=0,F=w.flood;for(let k=0;k<F.D.length;k++)if(F.K[k]===1)top=Math.max(top,F.D[k]);return ['deepest loose water '+top.toFixed(2),JSON.stringify(w.s.lows),r.calls,r.tris,r.gl.getError()]}
    // The lake, sunk by so many metres: dry_<metres>
    if(n==='dry'){let q;const m=+name.split('_')[1];w.s.lows=m?{lake:m}:undefined;w.pondsOn=false;w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.folk=[];w.warp(70,-38,-2.9,.12);for(let k=0;k<40;k++){w.halt=0;w.beasts=[];w.folk=[];w.step(1/60)}q={eye:v(70,w.land.floor(70,-41)+2.6,-41),target:v(60,.6,-62),fov:64};w.p.z=-33;for(let k=0;k<4;k++)drawWorld(w,r,q);return [w.s.lows?.lake,r.calls,r.tris,'-',r.gl.getError()]}
    // Animals where they live: under_<kind>_<seconds>_<above|below> puts a shoal before the camera
    if(n==='under'){let q;const [,kind,sec='3',how='below']=name.split('_'),f=water[kind],sea=/coast|deep/.test(f.habitat),big=f.L>1.4,X=kind==='goldfish'?34:sea?(big?250:212):big||/still|lake/.test(f.habitat)?64:6,Z=kind==='goldfish'?74:sea?30:big||/still|lake/.test(f.habitat)?-57:-24.2;w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.folk=[];w.warp(X+3,Z,0,0)
      const s={id:'t',kind,x:X,z:Z,home:{x:X,z:Z},yaw:.6,l:[],until:1e9,start:f.shoal};w.aquatic=true;for(let i=0;i<Math.max(1,f.shoal);i++)s.l.push(makeSwimmer(w,kind,X+(i%6)*f.L*.7,Z+(i/6|0)*f.L*.7,Math.random,s));for(let k=0;k<+sec*60;k++){w.haunts=new Map([['0,0',[s]]]);w.halt=0;w.beasts=[];w.folk=[];w.p.x=X+30;w.p.z=Z+20;w.p.y=2;w.step(1/60)}
      const c=s.l.reduce((a,b)=>a.add(v(b.x,b.y,b.z)),v()).multiplyScalar(1/s.l.length),R=f.L*(1.1+.38*Math.sqrt(s.l.length)),g=w.land.ground(c.x+R*1.6,c.z+R*1.2);q=how==='above'?{eye:v(c.x+R*1.1+.9,(waterNow(c.x,c.z)?.y??0)+1.5+R*.5,c.z+R+.8),target:c,fov:52}:{eye:v(c.x+R*1.7,Math.max(g+.2,c.y+R*.35),c.z+R*1.2),target:c,fov:54};for(let k=0;k<4;k++)drawWorld(w,r,q);return [kind,s.l.length,r.calls,r.tris,r.gl.getError()]}
    // A place on the sea bed: sunken_<id>_<way round in degrees>[_night]
    if(n==='sunken'){let q;const [,id,turn='30',how]=name.split('_'),o=places.find(o=>o.id===id),X=o.x(),Z=o.z,a=+turn*PI/180,D=o.R*1.12+3;w.p.mount=false;w.s.safe=true;w.s.clock=how==='night'?.5:11;w.s.night=how==='night';w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X+sin0(a)*D,Z+Math.cos(a)*D,a+PI,0);w.folk=[];const y=w.land.ground(X,Z);for(let k=0;k<200;k++){w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100;w.p.breath=1;w.p.sunk=3;w.p.y=-4.8;w.p.x=X+sin0(a)*D*1.4;w.p.z=Z+Math.cos(a)*D*1.4;w.step(1/60)}
      q={eye:v(X+sin0(a)*D,Math.min(-1.3,Math.max(y+(id==='door'?5.5:2.2),w.land.ground(X+sin0(a)*D,Z+Math.cos(a)*D)+1.3)),Z+Math.cos(a)*D),target:v(X,y+Math.min(2.2,o.R*.16),Z),fov:66};for(let k=0;k<40;k++)drawWorld(w,r,q);return [o.name,(-.76-y).toFixed(1)+' m deep',r.calls,r.tris,r.gl.getError()]}
    // Under the sea: deep_<metres off the shore>_<z>_<metres above the bed>_<yaw degrees>_<pitch>[_night|_out]
    if(n==='deep'){const [,off,z,up,yaw,pitch=0,how]=name.split('_'),Z=+z,X=shore(Z)+ +off;w.p.mount=false;w.s.safe=true;w.s.clock=how==='night'?.5:11;w.s.night=how==='night';w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X,Z,+yaw*PI/180,0);w.folk=[];w.p.view=how==='out'?1:0;const bed=w.land.ground(X,Z);for(let k=0;k<150;k++){w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100;w.p.breath=1;w.p.swim=true;w.p.x=X;w.p.z=Z;w.p.vx=w.p.vz=0;w.p.sunk=Math.max(0,-.76-1.04-(bed+ +up-1.6));w.p.y=-.76-1.04-w.p.sunk;w.step(1/60)}
      w.p.pitch=+pitch;w.updateLook();for(let k=0;k<40;k++)drawWorld(w,r,how==='out'?travellerCamera(w,r.cam.aspect):null);const b=performance.now();drawWorld(w,r,how==='out'?travellerCamera(w,r.cam.aspect):null);return [w.p.eye.y.toFixed(2),'bed '+bed.toFixed(1),Math.round(performance.now()-b)+' ms',r.calls,r.gl.getError(),r.tris]}
    // One animal of the water in the studio, seen from the side and from the front quarter: swim_<kind>[_far]
    if(n==='swim'){const [,kind,far]=name.split('_'),q=water[kind],c=r.cam,map=r.map;w.p.mount=false;w.s.safe=true;w.s.clock=11;r.skyless=true;r.air={storm:.35,wet:0,flash:0,fog:0,rain:0};r.tone=[1.12,1.12,1.12];r.room=null;r.cut=null;r.stand=3;r.sunWay=v(.35,.8,.55).normalize();r.map=0
      const k=1/q.L,flatOne=['flat','ray','turtle','star','crab'].includes(q.kind),pose=(x,y,z,yaw,pitch,roll,s,beat)=>fishPose(kind,{x,y,z,yaw,pitch,roll,size:k*s,beat,go2:.5,seed:1,speed:.3},1.3),mesh=fishMesh(kind,far?0:1),up=q.kind==='jelly'?.3:0
      try{for(let i=0;i<2;i++){r.begin(v(0,flatOne?.75:.22,2.05),v(0,0,0),30,3,0,0,null);r.enclosed=null;r.grove=0;r.mist=[.3,.44,.5];r.draw(mesh,pose(-.32,.13+up,0,-PI/2+.1,flatOne?.25:0,0,q.kind==='jelly'?.62:.98,1.2),null,2,1,false);r.draw(mesh,pose(.52,-.2+up*.6,.25,-.75,flatOne?.3:.05,0,q.kind==='jelly'?.5:.72,3.6),null,2,1,false);r.end()}}finally{r.skyless=false;r.map=map;r.sunWay=null}return [q.name,mesh.count,r.calls,mesh.i.length/3,r.gl.getError()]}
    // The pressure wave: shock_<small|full|wood>_<ms>
    if(n==='shock'){const [,kind,ms='120']=name.split('_'),wood=kind==='wood',X=wood?-20:33,Z=wood?36:56;w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X,Z+(wood?15:13),PI,wood?-.12:.06);w.folk=[];const g=w.land.floor(X,Z),run=t=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[];w.step(1/60)}};
      for(let i=0;i<9;i++)w.spawnThing(['crate:0.6','barrel','bucket','basket'][i%4],v(X+Math.sin(i*2.4)*(2+i*.75),w.land.floor(X+Math.sin(i*2.4)*(2+i*.75),Z+Math.cos(i*2.4)*(2+i*.75))+.45,Z+Math.cos(i*2.4)*(2+i*.75)));run(.6);explode(w,v(X,g+.4,Z),kind==='small'?.62:1.3);w.p.tool=9;run(+ms/1000);const b=performance.now();for(let k=0;k<3;k++)drawWorld(w,r);return [Math.round(performance.now()-b),w.shocks?.length,r.calls,r.tris,r.gl.getError()]}
    if(n==='boom'){
      const [,kind,ms='100',dark]=name.split('_');w.p.mount=false;w.s.safe=true;w.s.clock=dark?.5:11;w.s.night=!!dark;w.warp(33,67.5,PI,-.06);w.folk=[];const g=w.land.floor(33,56)
      for(let k=0;k<20;k++)w.step(1/60);if(kind==='fire')for(const [x,z] of [[31.8,55.2],[34.4,55.6],[33.4,54.4]])w.spawnThing('crate:0.7',v(x,g+.4,z))
      if(kind==='fire')explode(w,v(33,g+.3,55.5));else burstAt(w,v(33,g+(kind==='small'?.9:1),60.5),kind==='small'?.5:.7,{small:0,frost:1,storm:2}[kind])
      w.p.tool=9;w.wilds.moths=null;      for(let k=0;k<Math.round(+ms*.06);k++){w.halt=0;w.step(1/60)}
      const b=performance.now();drawWorld(w,r,null,dark?1:0);return [Math.round(performance.now()-b),w.blasts?.length,r.calls,r.tris,r.gl.getError()]
    }
    // The broom: fly_<mount|hover|cruise|race|bank|climb|dive|water|roll|off>_<seconds>[_side|_front]
    if(n==='fly'){
      const [,how,sec='1',cam]=name.split('_'),T=+sec,run=(t,i={},f)=>{for(let k=0;k<Math.round(t*60);k++){f?.(k/60);w.step(1/60,i)}}
      w.p.mount=false;w.s.safe=true;w.s.magic=true;w.s.clock=11;w.air.rain=0
      const S={water:[172,16,1.9],off:[2,30,PI],mount:[2,30,PI],hover:[2,30,PI],over:[8,46,-2.9],river:[62,-26,-PI/2]}[how]||[1,72,PI]
      w.warp(S[0],S[1],S[2],.06);w.p.view=1;run(.3);callBroom(w)
      if(how==='mount')run(T);else{run(1.3)
       if(how==='hover')run(T)
       if(how==='cruise')run(T,{z:.9});if(how==='cast'){run(1.2,{z:.9});w.p.tool=9;w.p.mana=100;w.hit();run(T,{z:.9})}
       if(how==='race')run(T,{z:1,run:true})
       if(how==='bank'){run(1.6,{z:1,run:true,up:true});run(T,{z:1,run:true,x:.9})}
       if(how==='climb'){run(.8,{z:1,run:true});w.p.pitch=-.75;run(T,{z:1,run:true})}
       if(how==='dive'||how==='over'){w.p.pitch=-.8;run(2.6,{z:1,run:true});w.p.pitch=how==='over'?.3:.62;run(T,{z:1,run:true})}
       if(how==='water'||how==='river'){w.p.pitch=.1;run(T,{z:1,run:true})}
       if(how==='roll'){run(1.6,{z:1,run:true,up:true});w.dodge({x:1});run(T,{z:1,run:true})}
       if(how==='off'){run(.5);callBroom(w);run(T)}}
      if(name.includes('down')){w.p.pitch=.8;run(.7,{z:.9})}
      if(name.includes('eyes')){w.p.broom.mode=2;w.p.broom.eyes=1;w.p.broom.was.eyes=1}
      w.lead=1;let view=travellerCamera(w,r.cam.aspect)
      if(cam&&cam!=='eyes'){const p=w.p,y=p.broom?.yaw??p.yaw,a=y+(cam==='front'?2.7:PI/2+.25),d=3.1;view={...view,eye:v(p.x+Math.sin(a)*d,p.y+1.35,p.z+Math.cos(a)*d),target:v(p.x,p.y+.95,p.z),fov:52,roll:0,rush:0}}
      const b=performance.now();if(name.includes('night')){w.s.clock=.5;w.s.night=true}drawWorld(w,r,view,w.s.night?1:0)
      return [Math.round(performance.now()-b),[w.p.x,w.p.y,w.p.z].map(Math.round).join(),(w.p.broom?.speed||0).toFixed(1),r.calls+'/'+r.tris,r.gl.getError()]
    }
    if(n==='zoo'){
      // Every species in a row: zoo_<row>_<walk|run|graze|bones|far>
      const rows=[['stag','deer','fawn','wolf','fox'],['bear','boar','goat','badger','hare'],['cow','horse','sheep','pig','dog'],['rabbit','cat','squirrel','fox','hare']],mode=name.split('_')[2],list=mode==='gait'||mode==='race'?Array(5).fill(rows[+t[0]][+t[1]]):rows[+t];w.p.mount=false;w.warp(60,31);w.s.clock=10;const L=w.land,small=+t[0]===3
      const eye=v(62,L.floor(62,26)+(small?.62:1.5),26.6),D=small?1.7:4.9;const t0=performance.now();for(const k of list)critter(k);const t1=performance.now()
      const draw=()=>{list.forEach((k,i)=>{const x=62+(i-2)*(small?.62:1.75),z=26.6-D,a={x,y:L.floor(x,z),z,yaw:mode==='front'?.25:mode==='gait'||mode==='race'?PI/2:1.15,stride:mode==='gait'||mode==='race'?i*.2:.13+i*.2,gait:/walk|run|gait|race/.test(mode)?1:0,run:/run|race/.test(mode)?1:0,graze:mode==='graze'?1:0,seed:i};r.draw(mode==='bones'?bonesOf(k):critter(k,mode==='far'?0:1),critterPose(k,a,2,(x,z)=>L.floor(x,z)),v(x,a.y+.6,z),3,1,true)})}
      const old=r.end;r.end=function(){draw();r.end=old;old.call(r)};drawWorld(w,r,{eye,target:v(62,eye.y-(small?.38:.72),26.6-D),fov:58},0)
      return [Math.round(t1-t0)+' ms to sculpt',list.map(k=>k+' '+critter(k).i.length/3+'/'+critter(k,0).i.length/3).join(', '),r.gl.getError()]
    }
    // Newhollow at any stage: hollow_<view>_<s0>_<s1>_<s2>_<s3>_<seconds>
    if(n==='hollow'){
      const q=name.split('_').slice(2).map(Number);w.s.hollow.stage=[0,1,2,3].map(i=>q[i]||0);w.load();w.s.safe=true;w.p.mount=false
      if(t==='night'){w.s.clock=22;w.s.night=true}if(t==='dusk'){w.s.clock=19;for(const a of w.folk)if(a.x<-34&&a.z>8)Object.assign(a,{x:-52+3*Math.sin(a.seed),z:24+3*Math.cos(a.seed)})}
      if(t.startsWith('in')){const o=w.town.rooms.find(o=>o.id==='new'+t[2]),e=xf(o.mat,v(t[3]==='l'?.9:t[3]==='r'?-.9:.35,1.7,1.9)),g=xf(o.mat,v(t[3]==='l'?-1.9:t[3]==='r'?1.9:0,.95,-.9));w.warp(e.x,e.z);w.p.eye.copy(e);for(let k=0;k<4;k++)w.step(1/60);drawWorld(w,r,{eye:e,target:g,fov:76},0);return [0,r.calls,r.tris,r.gl.getError(),0]}
      const V={night:[[-46.4,1.8,14.8],[-55,1.6,27],64],dusk:[[-47.6,1.7,20.4],[-53,1,25],58],roof:[[-68.4,2.2,28.4],[-63.6,2.3,22.8],60],wide:[[-52,3.6,5.5],[-52,1.4,26],62],a:[[-54.6,1.9,28.5],[-62.5,1.7,23.6],56],b:[[-47.2,1.9,26.2],[-52,2,35],62],c:[[-48.6,1.9,21.6],[-41.8,2,25.5],60],d:[[-54,1.9,18.2],[-62,2,14.2],62],back:[[-70,2.6,31.5],[-62,2,23],56],green:[[-46.4,1.8,20.5],[-57,1.5,27],64],air:[[-40,17,4],[-53,0,25],58]}[t]||[[-52,3,8],[-52,1,24],60]
      const e=v(V[0][0],1.25+V[0][1],V[0][2]);w.warp(e.x,e.z);w.p.eye.copy(e);for(let k=0;k<Math.round(60*(q[4]||.4));k++)w.step(1/60)
      drawWorld(w,r,{eye:e,target:v(V[1][0],1.25+V[1][1],V[1][2]),fov:V[2]},t==='night'?1:t==='dusk'?.4:0)
      return [w.folk.filter(a=>a.x<-34&&a.z>8&&a.z<42).map(a=>a.id+':'+a.task).join(', '),r.calls,r.tris,r.gl.getError(),0]
    }
    // Windows: pane_<house>_<side f|r|l|b|in>_<distance>_<hour>
    if(n==='pane'){
      const [,id,side,far='2.6',h]=name.split('_'),o=w.town.rooms.find(o=>o.id===id),q=w.town.panesOf(o)||[],dir={f:[0,1],b:[0,-1],r:[1,0],l:[-1,0],in:[0,1]}[side]
      const g=q.filter(p=>p.n.x*dir[0]+p.n.z*dir[1]>.9)[0];if(h){w.s.clock=+h;w.s.night=+h>20}
      const D=side==='in'?-(+far):+far,c=g.c,e=xf(o.mat,v(c.x+dir[0]*D+.25,1.62,c.z+dir[1]*D+.25)),a=xf(o.mat,v(c.x-dir[0]*D,side==='in'?1.5:1.3,c.z-dir[1]*D));w.p.mount=false;w.s.safe=true
      w.warp(e.x,e.z);w.p.eye.copy(e);for(let k=0;k<6;k++)w.step(1/60);w.folk=w.folk.filter(q=>Math.hypot(q.x-e.x,q.z-e.z)>4);drawWorld(w,r,{eye:e,target:a,fov:60},+h>20?1:0)
      return [q.length,r.calls,r.tris,r.gl.getError(),0]
    }
    // Upper windows from the street: high_<house>_<side f|r|l|b>_<distance>_<height of the eye>_<hour>
    if(n==='high'){const [,id,side,far='7',up='1.65',h='11']=name.split('_');if(id==='lodge'){w.s.lodge=10;w.town.lodge()}const o=w.town.rooms.find(o=>o.id===id),dir={f:[0,1],b:[0,-1],r:[1,0],l:[-1,0]}[side],q=(w.town.panesOf(o)||[]).filter(p=>p.n.x*dir[0]+p.n.z*dir[1]>.9),R=rooms[o.type],D=+far+(dir[0]?R.w:R.d),l=q.filter(p=>p.loft),c=(l.length?l:q).reduce((a,p)=>a+p.c.y,0)/Math.max(1,(l.length?l:q).length);w.s.clock=+h;w.s.night=+h>20;w.p.mount=false;w.s.safe=true;const e=xf(o.mat,v(dir[0]*D+dir[1]*1.2,+up,dir[1]*D+dir[0]*1.2)),a=xf(o.mat,v(0,c||2,0));w.warp(e.x,e.z);for(let k=0;k<6;k++)w.step(1/60);w.folk=[];for(let k=0;k<4;k++)drawWorld(w,r,{eye:e,target:a,fov:58},+h>20?1:0);return [q.length+'/'+l.length,r.calls,r.tris,r.gl.getError(),0]}
    // Blueprints: plan_<id>_<lay|sites|half|done>   the seal: seal_<rings>_<empty|lit|full>_<high|low>   furniture: goods_<0|1|2>
    if(n==='plan'||n==='seal'||n==='goods'){const [,id,how='lay',view='high']=name.split('_'),X=n==='goods'?57:24,Z=n==='goods'?34:40;w.s.time=5;w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;const dark=how==='lit'||how==='full';w.s.clock=dark?20.6:10.5;w.s.night=dark;w.s.weather={kind:'clear',until:1e9,count:0};w.beasts=[];const run=t=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.p.hp=100;w.step(1/60)}};let q
     if(n==='plan'){w.folk=[];w.warp(X,Z,PI,.12);w.p.view=how==='lay'?0:1;run(.1);layOut(w,id);w.layout.yaw=.5;run(.2);if(how!=='lay'){for(let i=0;i<900&&!layoutSpot(w).ok;i++)w.warp(-130+(i%30)*9,90-(i/30|0)*7,PI,.12);w.use();const s=w.s.sites[0];if(how==='half'&&s.parts){w.s.works??={next:1,list:[]};let k=0;for(const p of s.parts)if(k++<s.parts.length*.55){const i=w.s.works.next++;w.s.works.list.push({...p,i,on:p.on.map(o=>s.ids[o])});s.ids[p.i]=i}}else if(how==='done')siteDeeds[0][1](w);run(1.2);const d=planOf(id).size,o=s;q={eye:v(o.x+d*1.1,o.y+1.4+d*.42,o.z+d*1.75+.8),target:v(o.x,o.y+min2(d*.25,1),o.z),fov:55}}else{for(let k=0;k<4;k++)drawWorld(w,r);return [w.message||'',r.calls,r.tris,r.gl.getError(),0]}}
     else if(n==='seal'){w.folk=[];w.warp(X,Z,PI,0);const R=+id;let C=[X,Z-10];w.layout={id:'circle',yaw:0};for(let i=0;i<1500;i++){const x=-130+(i%50)*5.3,z=80-(i/50|0)*5.5;w.warp(x,z,PI,0);const o=layoutSpot(w);if(o.ok&&!w.space.around(o.x,o.z,[0,5,8,10,13][R]).some(b=>!b.body)){C=[o.x,o.z];break}}w.layout=null;w.warp(C[0],C[1]+10,PI,0);const c=raiseCircle(w,C[0],C[1],.3);for(let i=1;i<R;i++)addRing(w,c);const people=w.s.actors.filter(a=>a.hp>0&&a.zone===0&&!/^kid|wolf|wraith/.test(a.role)&&a.id!=='king').slice(0,how==='empty'?0:w.s.altars.length);w.folk=people;people.forEach((a,i)=>{Object.assign(a,{x:w.p.x,z:w.p.z,y:w.p.y,hp:100});tumble(w,a,v(0,0,1),20,.1);a.fall=a.tumble.s;a.tumble=null;w.hold={a,shoulder:1,born:0};offer(w,w.s.altars[i]);w.hold=null;if(dark)light(w,w.s.altars[i])});for(let k=0;k<150;k++){w.halt=0;w.folk=people;w.step(1/60)}if(how==='full'){c.bowl=4;c.fed=w.s.time}const D=[0,7.5,11,14,17][R];q=view==='low'?{eye:v(c.x+1.5,c.y+1.65,c.z+D),target:v(c.x,c.y+.5,c.z),fov:60}:view==='top'?{eye:v(c.x,c.y+D*1.9,c.z+.5),target:v(c.x,c.y,c.z),fov:55}:{eye:v(c.x+D*.5,c.y+D*.62,c.z+D),target:v(c.x,c.y,c.z),fov:55}}
     else{w.folk=[];w.warp(X,Z,PI,0);const keys=[['oakbed','bookcase2','oakchest','nightstand','oakchair'],['oaktable','oakbench','kegstand','oakstool','lectern2'],['workbench','weaponrack','cabinet2','archshelf','marketstall'],['candelabra','candlestick','bigpot','vase','urn']][+id];let x=X-4;for(const k of keys){const S=specOf(k);x+=S.size[0]/2;const z=Z-6,b=spawn(w,k,v(x,w.land.floor(x,z)+S.mid[1]+.02,z),new Quaternion());b.sleep=false;x+=S.size[0]/2+.35}run(1);q={eye:v(X-.3,w.p.y+1.9,Z-1.2),target:v(X-.3,w.p.y+.7,Z-6),fov:62}}
     for(let k=0;k<5;k++)drawWorld(w,r,q,dark?1:0);return [w.message||'',r.calls,r.tris,r.gl.getError(),0]}
    // Castle windows: keepwin_<n>_<distance>_<hour> from outside, inwin_<bed|library|kitchen|dining>_<hour> from inside
    if(n==='keepwin'||n==='inwin'){const [,a,b='4',c='11']=name.split('_'),h=+(n==='inwin'?b:c),o=w.town.objects.find(o=>o.type==='castle');w.p.mount=false;w.s.safe=true;w.s.clock=h;w.s.night=h>20;w.s.weather={kind:'clear',until:1e9,count:0};let q;if(n==='keepwin'){const g=o.near.panes[+a],C=xf(o.mat,v(g.c.x,g.c.y,g.c.z)),N=xf(o.mat,v(g.c.x+g.n.x,g.c.y,g.c.z+g.n.z)).sub(C);q={eye:C.clone().addScaledVector(N,+b).add(v(.5,.25,0)),target:C,fov:55}}else{const r0=w.town.rooms.find(o=>o.type==='court'),[e,t]={bed:[[11,1.7,-5],[14.5,2,-5.9]],library:[[11.4,1.7,5.4],[14.5,2,4.6]],kitchen:[[-11.4,1.7,6],[-14.5,2,6.85]],dining:[[-10.6,1.7,-1],[-14.2,2.2,-3]]}[a];q={eye:xf(r0.mat,v(...e)),target:xf(r0.mat,v(...t)),fov:66}}w.warp(q.eye.x,q.eye.z);for(let k=0;k<6;k++)w.step(1/60);w.folk=[];if(n==='inwin')w.p.eye.copy(q.eye);for(let k=0;k<5;k++)drawWorld(w,r,q,h>20?1:h>18?.4:0);return [o.near.panes.length,r.calls,r.tris,r.gl.getError(),0]}
    // Old bones: bones_<lying|moved|street|drag>
    if(n==='bones'){const what=name.split('_')[1],X=what==='street'?157:57,Z=what==='street'?4.6:30;w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.s.day=30;w.warp(X,Z+3,PI,.3);const a=w.s.actors.find(a=>a.id==='orr');Object.assign(a,{x:X,z:Z,y:w.land.floor(X,Z),hp:5});const run=(t,i={})=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[a];w.p.hp=100;w.step(1/60,i)}};run(.1);w.damage(a,60,'timber',false,v(a.x,a.y+1.2,a.z),v(0,0,-1));run(4);const old=what==='drag'?0:200;a.fall.died-=old;a.diedAt-=old;w.s.stains=[];for(let k=0;k<3;k++)drawWorld(w,r);let c=v(...a.fall.points[0]);if(what==='moved'||what==='drag'){w.warp(c.x+1,c.z+.6,0,.2);w.p.view=1;drag(w,{type:'corpse',obj:a,part:5,len:1.5,pos:c});run(what==='drag'?2.4:3.2,{z:1});if(what==='moved'){release(w);run(1.5)}else c=v(...a.fall.points[0])}w.folk=[a];const q={eye:v(c.x+(what==='drag'?1.6:.6),c.y+1.7,c.z+(what==='drag'?3.4:2.6)),target:v(c.x+(what==='moved'?.7:0),c.y+(what==='drag'?.4:.1),c.z),fov:60,...(what==='drag'?{subject:travellerCamera(w,1.7).subject}:{})};for(let k=0;k<5;k++)drawWorld(w,r,q,0);return [w.s.patches?.length||0,r.calls,r.tris,r.gl.getError(),0]}
    // Stone and green: quarry_<rock|broken|pick|pick3|sledge|walls>_<swing 0..1>   hoe_<before|after|swing|swing3>_<0..1>
    if(n==='quarry'||n==='hoe'){const [,what,u='.5']=name.split('_'),first=!what.endsWith('3');w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=11;w.s.night=false;w.s.weather={kind:'clear',until:1e9,count:0};const run=(t,i={})=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100;w.step(1/60,i)}};let q=null,X=57,Z=30;
     if(n==='quarry'&&what!=='walls'){let o=null;for(const [x,z] of [[-20,36],[24,44],[40,60],[-30,60],[20,70],[-24,80]]){w.warp(x,z);w.wilds.grow(x,z);w.space.rebuild();o=w.wilds.boulders.filter(o=>o.size>.9&&o.size<1.6&&w.space.free(o.x,o.z+o.rad+.9,.4)&&w.space.free(o.x+1.6,o.z+o.rad+2.4,.4))[0];if(o)break}w.warp(o.x+.25,o.z+o.rad+.85,PI,.5);w.p.view=first?0:1;w.p.tool=16;run(.2);if(what==='broken'||what==='sledge'){breakRock(w,o);run(1.6);if(what==='sledge'){makeSledge(w);Object.assign(w.s.sledge,{x:o.x+1.4,z:o.z+1.5,yaw:.5,stones:26});run(.2)}}else{for(let k=0;k<3;k++)drawWorld(w,r);w.hit();run(1.02*+u)}if(!first||['rock','broken','sledge'].includes(what)){const d=first?0:.6;q={eye:v(o.x+2.6+d,Math.max(w.land.floor(o.x,o.z),w.land.floor(o.x+2.6,o.z+o.rad+2.9))+1.7,o.z+o.rad+2.9),target:v(o.x,w.land.floor(o.x,o.z)+.6,o.z+.3),fov:58,...(first?{}:{subject:travellerCamera(w,1.7).subject})}}}
     else if(n==='quarry'){w.warp(X,Z+6,PI,0);const y=(x,z)=>w.land.floor(x,z);for(const [k,x,z,yaw] of [['drywall',-2.2,0,0],['drywall',.1,0,0],['pillar',1.75,0,0],['stonehearth',-.4,2.6,0]])raiseStones(w,k,{x:X+x,z:Z+z,y:y(X+x,Z+z),yaw});run(.4);q={eye:v(X+1,y(X,Z)+1.9,Z+6.4),target:v(X-.3,y(X,Z)+.6,Z+.6),fov:58}}
     else{let o=null;for(const [x,z] of [[24,44],[40,60],[-30,60],[-20,36]]){o=shrubsNear(w.land,x,z,14)[0];if(o)break}w.warp(o.x,o.z+1.35,PI,.62);w.p.view=first?0:1;w.p.tool=17;run(.2);if(what==='after')for(let i=-2;i<=2;i++)for(let j=-1;j<=2;j++)hoeAt(w,o.x+i*.8,o.z+j*.8);if(what.startsWith('swing')){for(let k=0;k<3;k++)drawWorld(w,r);w.hit();run(.98*+u)}else run(.3);if(!first||!what.startsWith('swing'))q=!first?{eye:v(o.x+2.7,Math.max(w.land.floor(o.x,o.z),w.land.floor(o.x+2.7,o.z+1.4))+1.5,o.z+1.4),target:v(o.x,w.land.floor(o.x,o.z)+.9,o.z+.8),fov:58,subject:travellerCamera(w,1.7).subject}:{eye:v(o.x+2.3,w.land.floor(o.x,o.z)+2,o.z+3.7),target:v(o.x,w.land.floor(o.x,o.z)+.4,o.z+.4),fov:60,...(first?{}:{subject:travellerCamera(w,1.7).subject})}}
     for(let k=0;k<6;k++)drawWorld(w,r,q,0);return [w.message||'',r.calls,r.tris,r.gl.getError(),0]}
    // Wounds: gore_<slash|arm|leg|head|pool>_<seconds>. Lost limbs: maimed_<front|back|walk>, limbs_<closeness>
    // Somebody washes blood off the road: mop_<seconds into the stroke>_<side|front>; blood that the rain takes: washed_<share gone>
    if(n==='mop'||n==='washed'){const [,sec,from='side']=name.split('_');w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=10;let q;const X=0,Z=14;w.warp(3,17,PI,.1);const go=(t,f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.s.weather={kind:n==='washed'&&+sec>0?'storm':'clear',until:1e9,count:0};w.step(1/60);if(f?.())return}};w.s.stains=[[0,0,.34],[.5,.3,.14],[-.4,.5,.2]].map(([x,z,r])=>({zone:0,x:X+x,z:Z+z,r,born:w.s.time-20}))
      let a=null;if(n==='mop'){const o=w.s.actors.find(a=>a.id==='orr');Object.assign(o,{x:1.5,z:16,y:w.land.floor(1.5,16),zone:0,abed:null,asleep:false,within:null,seat:-1,actionLocked:false,route:[]});const only=()=>{w.folk=[o]};only();go(40,()=>{only();a=o.action==='mop'?o:null;return a});if(!a)return ['nobody mops',JSON.stringify(w.s.chores),o.task];go(+sec,only);w.p.view=1;w.p.x=a.x+9;const c=Math.cos(a.yaw),s=Math.sin(a.yaw),k=from==='front'?[.7,2.1]:[1.9,.7];w.folk=[a];q={eye:v(a.x+c*k[0]+s*k[1],w.land.floor(a.x,a.z)+1.15,a.z-s*k[0]+c*k[1]),target:v(a.x+s*.35,a.y+.5,a.z+c*.35),fov:48}}else{for(const s of w.s.stains)s.wash=+sec;w.folk=[];go(.2);w.p.x=9;q={eye:v(X+1.4,w.land.floor(X,Z)+1.5,Z+1.6),target:v(X,w.land.floor(X,Z),Z),fov:52}}
      for(let k=0;k<8;k++)drawWorld(w,r,q);return [a?.id,r.calls,r.tris,r.gl.getError()]}
    if(n==='gore'||n==='maimed'){const [,what,sec='.5']=name.split('_'),X=57,Z=30;w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X,Z+3.4,PI,0);const all=w.folk.filter(a=>['mason','forester','cook','smith','guard'].includes(a.role)||a.id==='una').slice(0,6),y=w.land.floor(X,Z),run=(t,f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=n==='gore'?[all[0]]:all;f?.(k);w.step(1/60)}};let q
     if(n==='gore'){const a=all[0];Object.assign(a,{x:X,z:Z,y,yaw:.35,action:'idle',route:[],hp:100,home:{x:X,z:Z}});run(.1);a.x=X;a.z=Z;const d=v(.3,0,-1).normalize();
      if(what==='slash')w.damage(a,24,'blade',true,v(a.x-.05,a.y+1.25,a.z+.15),d);else if(what==='head'||what==='pool'){a.hp=10;w.damage(a,40,'blade',true,v(a.x,a.y+(what==='head'?1.62:1.2),a.z+.1),d)}else{w.damage(a,12,'blade',true,v(a.x,a.y+1.2,a.z+.1),d);sever(w,a,what==='leg'?'RL':'RA',what,d);tumble(w,a,d,26,.2);gush(w,a,partOfSite[what==='leg'?'RL':'RA'],d,40,{severed:true})}
      run(+sec);const c=a.fall||a.tumble?v(...(a.fall||a.tumble.s).points[0]):v(a.x,a.y+.9,a.z),far=what==='pool'?1.5:1.9;q={eye:v(c.x+.7,Math.max(y+1.3,c.y+.5),c.z+far),target:c,fov:52}}
     else{const set=[['RA','hand','plain'],['LA','arm','fine'],['RL','leg','plain'],['LL','leg','fine'],['RL','leg',null],['RA','arm',null]];all.forEach((a,i)=>{Object.assign(a,{x:X+(i-2.5)*.85,z:Z,y,yaw:0,action:'idle',route:[],hp:100,scared:0});const [k,g,f]=set[i];a.maim={[k]:g,at:{[k]:-50},fix:f?{[k]:f}:{},now:10}});w.step(1/60);all.forEach((a,i)=>{Object.assign(a,{x:X+(i-2.5)*.85,z:Z,y,yaw:what==='back'?PI:what==='walk'?PI/2:0,action:what==='walk'?'walk':'idle',gait:.6+i*.3,run:0,speed:what==='walk'?1.2:0,route:[],actionLocked:false})});w.folk=all;q={eye:v(X,y+1.35,Z+4.1),target:v(X,y+.95,Z),fov:62};if(what==='near')q={eye:v(X-1.3,y+1.1,Z+1.9),target:v(X-1.1,y+.75,Z),fov:62};if(what==='near2')q={eye:v(X+1.3,y+1.1,Z+1.9),target:v(X+1.1,y+.75,Z),fov:62}}
     for(let k=0;k<5;k++)drawWorld(w,r,q,0);return [w.gore?.n||0,r.calls,r.tris,r.gl.getError(),0]}
    // A burial at any step: mort_<phase>_<seconds into it>. kids: a family.
    if(n==='mort'||n==='kids'){
      w.p.mount=false;w.s.safe=true;w.s.clock=10;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(56,2);const get=id=>w.s.actors.find(a=>a.id===id),put=(a,x,z,yaw)=>Object.assign(a,{x,z,yaw,y:w.land.floor(x,z),route:[],action:'idle',actionLocked:false})
      if(n==='kids'){
        const m=get('maud'),f=get('wat');for(let i=0;i<5;i++){const a=w.s.actors.length;birth(w,m,f)}const l=w.s.actors.filter(a=>a.born!=null),now=(w.s.day||0)*24+w.s.clock;l.forEach((a,i)=>a.born=now-[2,34,62,95,135][i]);w.growUp();for(let i=0;i<70;i++)w.step(1/60)
        const row=[f,m,...l.slice(1),get('robin')];w.folk=row;row.forEach((a,i)=>{put(a,53+i*.86,1.2,Math.PI);a.task='';a.look=null;a.gait=0});if(t==='play')for(let i=0;i<200;i++)w.step(1/60)
        const h=w.land.floor(55.6,-2);drawWorld(w,r,t==='close'?{eye:v(53.9,h+1.5,-.5),target:v(54.1,h+1.1,1.2),fov:50}:{eye:v(55.6,h+1.35,-2.6),target:v(55.6,h+.95,1.2),fov:58},0);return [l.map(a=>a.name+' '+a.size?.toFixed(2)).join(),r.calls,r.tris,r.gl.getError(),0]
      }
      const a=get('maud');put(a,56,9,0);put(get('wat'),56,4.5,0);w.damage(a,300,'timber',false,v(56,2.6,9),v(0,0,1));let q,i=0,at=null
      for(;i<60*230;i++){w.step(1/60);q=w.s.burials?.find(q=>q.id==='maud');if(t==='done'?w.s.graves?.length:q?.phase===t){at??=w.s.time;if(w.s.time-at>+(name.split('_')[2]||1))break}}
      const o=t==='done'||['dig','gather','speak','fill','lay'].includes(t)?{x:38.2,z:12.6}:q.phase==='check'||q.phase==='wrap'?{x:a.fall.points[0][0],z:a.fall.points[0][2]}:q,h=w.land.floor(o.x,o.z)
      const e=t==='done'||['dig','lay','speak','fill'].includes(t)?v(o.x-2.6,h+1.75,o.z+2.6):q?.phase!=='carry'?v(o.x+2.2,h+1.6,o.z+2.9):v(o.x+4.6,h+1.6,o.z+3.4);w.warp(e.x,e.z);drawWorld(w,r,{eye:e,target:v(o.x-(t==='done'?2:0),h+.6,o.z-(t==='done'?2:1)),fov:60},0)
      return [q?.phase,w.folk.filter(b=>b.duty).map(b=>b.name+': '+b.task).join(', '),r.tris,r.gl.getError(),0]
    }
    // The school: school_<view>_<hour>
    if(n==='school'){
      const h=+(name.split('_')[2]||11),V={far:[[1,1.7,64],[50,30,62],60],road:[[16,15.4,52.4],[47,24,62],66],front:[[27,19.3,56],[46,23,63],70],yard:[[37.5,19.4,53.5],[31,18.4,63],66],pond:[[38.4,19.2,68.6],[33,17.6,75],60],hall:[[43.6,19.3,62.4],[57,20.4,61.6],74],left:[[49,19.2,56.8],[52,18.4,52.6],76],right:[[48.4,19.2,66.8],[54,18.6,70],76],back:[[58,19.4,79],[50,24,64],72],stones:[[-77,3,1],[-87,2,-7],62],isle:[[70,3.9,-57],[57,3.4,-60],52],duel:[[48.6,19.2,63],[54,19,61.6],72],ice:[[76,4.2,-58],[60,2.6,-60],58]}[t]
      w.p.mount=false;w.s.safe=true;w.s.clock=h;w.s.night=h>20||h<5.7;const e=v(...V[0]);w.warp(e.x,e.z);if(t==='far'||t==='stones')e.y+=w.land.floor(e.x,e.z)-(t==='stones'?1.1:0);w.s.school={step:'shards',shards:['king'],lit:{0:1e9,1:1e9,2:1e9},end:null}
      if(t==='duel'){startDuel(w);const a=w.folk.find(a=>a.id==='pale');w.warp(e.x,e.z);for(let i=0;i<60*4;i++){w.step(1/60);a.next=1e9}a.ward='fire';a.act='volley';a.actAt=w.s.time-.8;a.done=0;for(let i=0;i<34;i++)w.step(1/60)}
      else if(t==='ice'){for(let i=0;i<8;i++)freeze(w,v(73-i*1.9,0,-58.6-i*.12))}
      else if(t==='stones'){w.s.school.woken=null;w.warp(-79,-2);w.p.eye.copy(e)}
      w.p.eye.copy(e);if(t==='hall'&&h<20)w.doors.find(d=>d.room.id==='school').held=0;for(let i=0;i<(t==='yard'?60*7:40);i++)w.step(1/60);drawWorld(w,r,{eye:e,target:v(...V[1]),fov:V[2]},h>20.5||h<5?1:0)
      return [w.folk.filter(a=>Math.hypot(a.x-e.x,a.z-e.z)<26).map(a=>a.name+': '+a.task).join(', ').slice(0,200),r.calls,r.tris,r.gl.getError(),0]
    }
    // Fire of every size: fire_<camp|brazier|grass|crate|torch|hearth|tree|great|person>_<hour>
    if(n==='fire'){
      const h=+(name.split('_')[2]||20),at0=(x,z,dx,dy,dz,ty=.6)=>{w.warp(x+dx,z+dz);const g=w.land.floor(x,z);return {eye:v(x+dx,g+dy,z+dz),target:v(x,g+ty,z),fov:52}};w.p.mount=false;w.s.safe=true;w.s.clock=h;w.s.night=h>20||h<5.7;w.folk=[]
      let q;if(t==='camp')q=at0(-52,24,1.6,1.5,2.6,.6);else if(t==='brazier'){w.s.school={step:'done',shards:[],lit:{0:1e9,1:1e9,2:1e9,3:1e9},end:'freed'};q=at0(36.5,64.5,2,1.7,2.4,1.3)}else if(t==='great')q=at0(-128,-128,3.4,1.7,4.4,1)
      else if(t==='grass'){w.warp(53,36);for(const [x,z] of [[53,31],[54,31],[52,30],[53,29],[55,30]])w.igniteAt(x,z,'x');for(let i=0;i<150;i++)w.step(1/60);q=at0(53.5,30.5,1.5,1.7,4.6,.5)}
      else if(t==='crate'){w.warp(33,63);const b=w.spawnThing('crate:0.8',v(33,w.land.floor(33,61)+.42,61));w.kindleThing(b,'x');for(let i=0;i<130;i++)w.step(1/60);q=at0(33,61,1.3,1.5,3.1,.7)}
      else if(t==='tree'){w.warp(40,36);const o=[...w.wilds.trees.values()].filter(o=>!o.felled&&o.size>.8&&o.x>-40&&o.x<-10&&o.z>26&&o.z<60&&Math.abs(w.land.floor(o.x+5,o.z+9)-o.y)<1.2)[0];w.warp(o.x+6,o.z+9);for(let i=0;i<9;i++)w.igniteAt(o.x+(i%3-1),o.z+(i/3|0)-1,'x');for(let i=0;i<60*11;i++)w.step(1/60);q=at0(o.x,o.z,5,2,9,3.4)}
      else if(t==='hearth'){const o=w.town.rooms.find(o=>o.id==='farm'),e=xf(o.mat,v(.5,1.45,-.6));w.warp(e.x,e.z);q={eye:e,target:xf(o.mat,v(0,.75,-3)),fov:58}}
      else if(t==='torch'){const o=w.town.rooms.find(o=>o.id==='royal'),e=xf(o.mat,v(-2.4,2.5,8.4));w.warp(e.x,e.z);q={eye:e,target:xf(o.mat,v(-4.4,3.2,7.2)),fov:48}}
      else if(t==='house'||t==='inside'){const o=w.town.objects.find(o=>o.id==='farm'),Q=rooms.farm,X=p=>p.clone().applyMatrix4(o.mat),e=t==='house'?X(v(Q.w+5,3,Q.d+11)):X(v(.6,1.5,Q.d-.7));w.warp(e.x,e.z);if(t==='house'){torch(w,o,X(v(.8,1,Q.d)),'x');torch(w,o,X(v(.8,1,Q.d)),'x');o.blaze.spots.push(v(1.6,1.4,Q.d),v(.2,2.2,Q.d))}else{const b=w.spawnThing('crate:0.8',X(v(-.4,o.floor??.5,-.6)));w.step(1/60);w.kindleThing(b,'x')}q={eye:e,target:t==='house'?X(v(0,2.6,0)):X(v(-.3,1.25,-1)),fov:t==='house'?64:70}}
      w.p.eye.copy(q.eye);w.air.rain=0;w.s.weather={kind:'clear',until:1e9,count:0};{const s=name.split('_')[3];for(let i=0;i<(s?+s*60:9);i++){if(i%20===0)drawWorld(w,r,q,h>20.5||h<5?1:0);if(t==='grass'&&i%90===0)for(const [x,z] of [[53,31],[54,31],[52,30],[53,29],[55,30]])w.igniteAt(x,z,'x');for(const b of w.loose.bodies)if(b.fire)b.fire.life=14;w.halt=0;w.p.hp=100;w.folk=[];w.beasts=[];w.step(1/60)}}const b=performance.now();drawWorld(w,r,q,h>20.5||h<5?1:0);const px=new Uint8Array(4);r.gl.readPixels(0,0,1,1,r.gl.RGBA,r.gl.UNSIGNED_BYTE,px)
      return [Math.round(performance.now()-b)+' ms',r.calls,r.tris,r.gl.getError(),0]
    }
    // First person with the bow: bow_<seconds held>[_out]   the hunt: chase_<step>_<seconds>
    if(n==='bow'){const h=+name.split('_')[1],out=name.includes('out'),shot=/_s([.\d]+)/.exec(name);w.p.mount=false;w.s.safe=true;w.s.clock=10;w.warp(33,67.5,PI,.02);w.folk=[];w.p.view=out?1:0;w.equip(13);const go=(n,i)=>{for(let k=0;k<n;k++){w.step(1/60,i);if(out&&k%5===0||w.arrows?.length)drawWorld(w,r)}};go(20,{});go(h*60,{cast:true});if(shot)go(Math.max(1,shot[1]*60),{})
      w.until=0;let V=null;const side={side:[2.1,1.5,.5],front:[1.4,1.55,2.2],back:[-1.3,1.7,-1.9],left:[-2.2,1.5,.4]}[name.split('_').pop()];if(side){const p=w.p,W=(x,z)=>[p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),p.z-x*Math.sin(p.yaw)+z*Math.cos(p.yaw)],[ex,ez]=W(side[0],side[2]),S=travellerCamera(w,1.7);V={...S,follow:false,eye:v(ex,p.y+side[1],ez),target:v(p.x,p.y+1.15,p.z),fov:52}}
      drawWorld(w,r,V);return [w.p.bow?.draw,w.arrows?.length,r.calls,r.tris,r.gl.getError()]}
    if(n==='chase'){const [,step,sec='1']=name.split('_'),g=w.s.actors.find(a=>a.id==='garrick'),h=w.s.actors.find(a=>a.id==='hollis');w.p.mount=false;w.s.safe=true;w.s.clock=9;w.s.weather={kind:'clear',until:1e9,count:0};w.wild=true;w.warp(-58,-2,PI,0);let left=null
      for(let k=0;k<60*200;k++){w.step(1/60);if(w.s.clock>15)w.s.clock=9;if(left==null&&(step==='table'?h.cutting>.5:g.prey?.step===step))left=+sec*60;if(left!=null&&left--<=0)break}
      const c=step==='table'?h:g,e=c.yaw+(step==='table'?.55:.9),D=step==='table'?2.9:3,ey=c.y+1.75;w.p.y=ey;drawWorld(w,r,{eye:v(c.x+Math.sin(e)*D,ey,c.z+Math.cos(e)*D),target:v(c.x,c.y+1.05,c.z),fov:58});return [c.task,g.prey?.step,r.calls,r.tris,r.gl.getError()]}
    // The ragdoll: doll_<id>_<blow|blade|run|push|stairs|table>_<seconds>[_near]
    if(n==='doll'){
      const [,id,how,sec]=name.split('_');w.p.mount=false;w.s.safe=true;w.s.clock=10;w.warp(33,66.5,PI);w.folk=[];const a=w.s.actors.find(a=>a.id===id),X=33,Z=62,g=w.land.floor(X,Z);Object.assign(a,{zone:0,x:X,z:Z,y:g,yaw:how==='run'?-PI/2:.5,speed:how==='run'?4.6:0,action:how==='run'?'walk':'idle',gait:how==='run'?1:0,stride:.3});w.folk=[a];a.hp=0;if(how==='blade')a.injury={part:'left leg'}
      if(how==='table')w.spawnThing('table:1.6,0.8,0.78,'+0x7a5232,v(X+.75,g+.39,Z-.3));let seed=7;const R=Math.random;Math.random=()=>(seed=(seed*16807)%2147483647)/2147483647
      beginFall(w,a,how==='run'?v(-1,0,0):how==='table'?v(1,0,-.25):v(.35,0,-.94),how==='push'?60:how==='run'?16:22,how==='blade'?'blade':'blow');for(let k=0;k<+sec*60;k++){w.halt=0;w.beasts=[];w.step(1/60)}Math.random=R
      const p=a.fall.points[0],f=name.includes('near')?2.1:3.2,V={eye:v(p[0]+f*.55,g+1.45,p[2]+f*.85),target:v(p[0],g+.42,p[2]),fov:50};w.fxList=[];drawWorld(w,r,V);drawWorld(w,r,V);return [a.fall.rest,r.calls,r.tris,r.gl.getError(),0]
    }
    // Knocked over and up again: tumble_<id>_<seconds>
    if(n==='tumble'){
      const [,id,sec]=name.split('_');w.p.mount=false;w.s.safe=true;w.s.clock=10;w.warp(33,66.5,PI);const a=w.s.actors.find(a=>a.id===id),g=w.land.floor(33,62);Object.assign(a,{zone:0,x:33,z:62,y:g,yaw:.5});w.folk=[a];let seed=5;const R=Math.random;Math.random=()=>(seed=(seed*16807)%2147483647)/2147483647
      tumble(w,a,v(-.3,0,-.95),44,.9);for(let k=0;k<+sec*60;k++){w.halt=0;w.beasts=[];w.step(1/60)}Math.random=R;const V={eye:v(a.x+1.8,g+1.5,a.z+2.9),target:v(a.x,g+.62,a.z),fov:50};w.fxList=[];drawWorld(w,r,V);drawWorld(w,r,V);return [!!a.tumble,r.calls,r.tris,r.gl.getError(),0]
    }
    // Matter: matter_<earth|water|air|nature>_<seconds held>[_thrown][_out]
    if(n==='matter'){
      const [,id,sec]=name.split('_'),water=id==='water';w.p.mount=false;w.s.safe=true;w.s.magic=true;w.s.clock=11;w.warp(water?9:id==='air'?33:id==='nature'?1:0,water?-18.5:id==='air'?67:id==='nature'?31:33,PI,id==='air'?.12:id==='nature'?.5:.32);w.p.view=name.includes('out')?1:0;w.folk=[];const a=w.s.actors.find(a=>a.id==='crow');if(id==='air'){Object.assign(a,{zone:0,x:32.4,z:59,y:w.land.floor(32.4,59),hp:100})}
      if(id==='air')for(let i=0;i<4;i++)spawn(w,i%2?'crate:0.5':'bucket',v(32+i*.5,w.land.floor(33,60)+.4,59.6+i%2*.7))
      w.s.matter=['earth','water','air','nature'].indexOf(id);w.equip(14);w.pressed=true;const hold=()=>{w.halt=0;w.beasts=[];w.p.mana=100;w.folk=id==='air'?[a]:[]}
      for(let k=0;k<+sec*60;k++){hold();w.step(1/60,{cast:true})}if(name.includes("thrown"))for(let k=0;k<13;k++){hold();w.step(1/60)}for(let k=0;k<12;k++)drawWorld(w,r);return [w.p.tool,w.cast?.load?.toFixed(2),r.calls,r.tris,r.gl.getError()]
    }
    // The great flood: deluge_<street|roof|raft|refuge|bank>_<seconds after it began>
    if(n==='deluge'){const [,what,sec]=name.split('_');w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'storm',until:1e9,count:0};w.air.rain=1;w.air.storm=.8;w.warp(0,14,PI,.3);for(let k=0;k<30;k++)w.step(1/60);w.flood.soak=1;w.flood.rise=.28;w.flood.rush=1.9;const keep=()=>{w.halt=0;w.beasts=[];w.p.hp=100;w.p.x=0;w.p.z=14;w.p.y=w.land.floor(0,14);w.p.vx=w.p.vz=0};for(let k=0;k<+sec*30;k++){keep();w.step(1/30)}const stage=name.split('_')[3];if(what==='raft'&&stage)for(let k=0;k<3600;k++){keep();w.step(1/30);const a=w.folk.find(a=>a.id===w.s.deluge.raft?.boarding),l=a?.board?.legs[a.board.i],u=l?.T?(w.s.time-a.board.at)/l.T:0;if(stage==='land'?w.s.deluge.raft?.landing&&w.folk.some(a=>a.flood?.leaving&&a.board):stage==='full'?w.s.deluge.raft?.riders.length>1&&!a:l?.k===stage&&u>.4)break}w.flood.hurry=w.flood.whole=1;w.flood.beat+=99;const D=w.s.deluge,f=D.raft,up=w.s.actors.find(a=>a.flood?.high),V={street:{eye:v(1,3.2,13),target:v(0,1,-4),fov:66},roof:{eye:v((up?.x||0)-6,(up?.y||4)+1.2,(up?.z||0)+7),target:v(up?.x||0,up?.y||4,up?.z||0),fov:55},raft:{eye:v((f?.x||0)+4.2,3.4,(f?.z||0)+4.4),target:v(f?.x||0,1.6,f?.z||0),fov:58},refuge:{eye:v(3,4.4,27),target:v(0,2.6,35),fov:62},bank:{eye:v(-9,4,-12),target:v(4,.5,-22),fov:66}}[what];const T=what==='roof'&&up?v(up.x,up.y+.9,up.z):what==='raft'&&f?v(f.x,f.y+.7,f.z):null;if(T)for(let i=0;i<24;i++){const q=i*.262+2.2,E=v(T.x+Math.sin(q)*5.6,T.y+(what==='roof'?1.8:2.2),T.z+Math.cos(q)*5.6);if(w.space.line(E,T,.3,null,true)&&![...w.wilds.trees.values()].some(o=>!o.felled&&Math.hypot(o.x-E.x,o.z-E.z)<4.5)){V.eye=E;V.target=T;break}}drawWorld(w,r,V);drawWorld(w,r,V);return [w.flood.rise.toFixed(2),D.stage,f?.built,f?.goal?.kind,r.gl.getError(),f?.riders.length,w.s.actors.filter(a=>a.flood).map(a=>a.id+':'+(a.flood.safe?'safe':a.swim?'swim':a.flood.job)).join(' '),r.gl.getError()]}
    // Drains: drain_<street|mouth|wheel>_<seconds>[_shut]
    if(n==='drain'){const calm=name.includes('mouth')&&!name.includes('storm');const [,what,sec]=name.split('_');w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'storm',until:1e9,count:0};w.air.rain=1;w.air.storm=.8;w.warp(1.2,-14,PI,.4);w.folk=[];w.s.drains={open:!name.includes('shut'),held:name.includes('shut')?5.2:calm?4:1.2,ran:0};if(calm){w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=w.air.storm=0};stepFlood(w,.05);w.flood.soak=1;w.flood.ensure(1,-14);
     for(let k=0;k<+sec*20;k++){w.number+=3;stepFlood(w,1/20)}for(let k=0;k<70;k++){w.halt=0;w.beasts=[];w.folk=[];w.step(1/60)}w.flood.hurry=w.flood.whole=1;w.flood.beat+=99;const V={street:{eye:v(-.2,1.6,1.6),target:v(.2,.1,-6),fov:62},mouth:{eye:v(4.9,.5,-23.4),target:v(2.7,-.55,-21),fov:58},wheel:{eye:v(1.6,1.6,-17.6),target:v(4,.7,-19.2),fov:55}}[what];drawWorld(w,r,V);drawWorld(w,r,V);return [w.drops.n,w.s.drains.held.toFixed(2),w.s.drains.ran.toFixed(2),r.calls,r.gl.getError()]}
    // The land for the map, obliquely from the south and without perspective, so that
    // all pictures fit together: survey_<x>_<z>_<metres high>. A point lies at
    // right = x, up = y cos T - z sin T (metres), T = .93.
    if(n==='survey'){const [,x,z,high=40.5]=name.split('_').map(Number),T=.93,d=120;w.p.mount=false;w.s.safe=true;w.s.clock=10.5;w.s.night=false;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=w.air.storm=w.air.fog=0;w.warp(x,z,PI,0);w.folk=[];w.beasts=[];w.step(1/60);w.folk=[]
     const c=r.cam,own=c.updateProjectionMatrix,begin=r.begin;c.updateProjectionMatrix=function(){const a=this.aspect,h=high/2;this.projectionMatrix.makeOrthographic(-h*a,h*a,h,-h,-60,420);this.projectionMatrixInverse.copy(this.projectionMatrix).invert()};r.begin=function(...a){this.stand=d-30;this.loft=.35;begin.apply(this,a);this.grove=0}
     const V={eye:v(x,Math.sin(T)*d,z+Math.cos(T)*d),target:v(x,0,z),fov:30,above:null,subject:{x,y:0,z},draw(){}};r.flying=true;try{for(let k=0;k<6;k++){w.warp(x,z,PI,0);w.folk=[];w.beasts=[];drawWorld(w,r,V,0)}}finally{c.updateProjectionMatrix=own;r.begin=begin}return [w.p.y.toFixed(1),r.calls,r.tris,0,r.gl.getError()]}
    // Dug earth after some hours: green_<hours>. People clearing the way: chore_<log|raft|hole>_<seconds of work>
    if(n==='green'||n==='chore'){const [,a,b='0']=name.split('_'),G=n==='green',Z=G?24:12;w.p.mount=false;w.s.safe=true;w.s.clock=9;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=w.air.storm=0;w.s.cheats={haste:1};w.warp(G?-19:2.6,Z+5,PI,-.1);const go=n=>{for(let i=0;i<n;i++){w.halt=0;w.beasts=[];w.p.hp=100;w.step(1/60)}};go(5)
     const d=w.land.dirt;if(G){const X=118,Y=64;w.warp(X,Y+5,PI,-.1);go(5);for(let i=0;i<4;i++)d.scoop(X-1+.6*i,Y,1.05,.15);for(const [x,z] of [[X-2.7,Y+.3],[X+2.6,Y-.2],[X,Y-1.9]])d.pour(x,z,.35,.7);go(200);for(let h=0;h<+a;h+=4){w.s.clock+=4;if(w.s.clock>=24){w.s.clock-=24;w.s.day=(w.s.day||0)+1}go(130)}w.s.clock=9;w.s.night=false;const now=w.s.day*24+9;for(const q of d.chunks.values())q.at=now;go(10)}
     else{if(a==='log')w.timber.spawnLoad(v(0,w.land.floor(0,Z)+.3,Z),{axis:v(1,0,.1).normalize(),len:6.4,rad:.17},'player');if(a==='raft')w.s.deluge={stage:0,bags:[],raft:{x:0,z:Z-1,yaw:2.8,y:w.land.base(0,Z-1)+.3,built:1,crew:[],riders:[],vx:0,vz:0,trips:1},saved:1};if(a==='hole')for(let i=0;i<7;i++)d.scoop(.3*Math.sin(i),Z+.3*Math.cos(i),.95,.16);let k=0;while(k++<9000&&!w.folk.some(a=>a.chore&&hypot2(a,Z)<4))go(1);go(+b*60)}
     w.p.posing=true;const f=w.folk.find(a=>a.chore),V=G?{eye:v(119.6,w.land.base(119.6,69)+2.3,69.4),target:v(118,w.land.base(118,64)-.2,64),fov:60}:{eye:v(4.4,w.land.floor(4.4,Z+5)+2.5,Z+5.4),target:v(f?f.x*.5:0,.5,f?(f.z+Z)/2:Z),fov:58};drawWorld(w,r,V);drawWorld(w,r,V);return [f?.name,f?.task,r.calls,d.chunks.size,r.gl.getError()]}
    // The lasso: lasso_<swing|fly|on|tied|carry|horse|deer>[_first]
    if(n==='lasso'){const what=name.split('_')[1],first=name.includes('first');w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(0,90,PI,.02);w.p.view=first?0:1;w.equip(LASSO);const get=id=>w.s.actors.find(a=>a.id===id),a=get('jonas');Object.assign(a,{x:.4,z:84,y:w.land.floor(.4,84),zone:0,route:[]});w.folk=[a];w.fauned=true;w.beasts=[];const q=what==='deer'?{id:'d9',kind:'stag',x:.6,z:83.6,y:w.land.floor(.6,83.6),yaw:1.9,hp:70,state:'graze',until:0,home:{x:0,z:84,r:9},seed:3,gait:0,speed:0,stride:0,size:1}:null,o=q||a;if(q){w.beasts=[q];w.folk=[]}
     const aim=()=>{const e=w.p.eye,c=chestOf(o);w.p.yaw=Math.atan2(c.x-e.x,c.z-e.z);w.p.pitch=Math.atan2(e.y-c.y,Math.hypot(c.x-e.x,c.z-e.z));w.updateLook?.()},go=(t,i={})=>{for(let k=0;k<t*60;k++){w.halt=0;w.folk=q?[]:[a];w.step(1/60,i)}};aim();go(what==='swing'?.72:.7,{cast:true});if(what!=='swing'){aim();go(.05,{cast:true});go(what==='fly'?.2:what==='snare'?.62:1.1);if(what==='tying'){go(1,{cast:true});w.p.x=chestOf(o).x+.3;w.p.z=chestOf(o).z+1.1;aim();tieUp(w,a);go(+name.split('_')[2]||1)}else if(what!=='fly'&&what!=='snare'){go(what==='deer'?1.2:1,{cast:true});if(what!=='on'&&what!=='deer'){w.p.x=chestOf(o).x;w.p.z=chestOf(o).z+1.25;aim();tieUp(w,a);go(4);if(what!=='tied'){go(1.5);liftTied(w,a);go(2);if(what==='horse'){w.ride();go(1.4,{z:1})}}}}}
     const S=travellerCamera(w,r.cam.aspect),y=w.land.floor(w.p.x,w.p.z),m=what==='tied'?chestOf(o):v((w.p.x+chestOf(o).x)/2,y,(w.p.z+chestOf(o).z)/2);w.p.posing=!first;drawWorld(w,r,first?undefined:what==='tying'?{eye:v(w.p.x+2.1,y+1.35,w.p.z-1.5),target:v((w.p.x+chestOf(o).x)/2,y+.5,(w.p.z+chestOf(o).z)/2),fov:52,subject:S?.subject}:what==='tied'?{eye:v(m.x+1.7,m.y+1.3,m.z+1.4),target:v(m.x,m.y-.05,m.z),fov:56,subject:null}:what==='carry'?{eye:v(w.p.x+1.7,y+1.7,w.p.z-2.4),target:v(w.p.x,y+1.15,w.p.z),fov:50,subject:S?.subject}:what==='horse'?{eye:v(w.p.x+3.4,y+2.1,w.p.z+1.6),target:v(w.p.x,y+1.3,w.p.z),fov:56,subject:S?.subject}:{eye:v(w.p.x+3,y+1.9,w.p.z-2.6),target:v(w.p.x-.1,y+1.25,w.p.z-1),fov:66,subject:S?.subject},0);return [w.rope?.phase||'-',a.tied||0,w.ropeMark?1:0,r.calls,r.gl.getError()]}
    // A new village after so many hours: village_<hours>[_night]
    if(n==='village'){const hrs=+name.split('_')[1],night=name.includes('night');w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=9;w.s.weather={kind:'clear',until:1e9,count:0};const q=found(w);w.s.growAt=1e9;const pass=h=>{let n=w.s.clock+h;while(n>=24){n-=24;w.s.day=(w.s.day||0)+1}w.s.clock=n};for(let i=0;i<hrs;i++){pass(1);w.number=w.number-w.number%120+42;w.step(1/60)}w.s.clock=night?20.6:10;w.s.night=night;w.warp(q.x+9,q.z+13,PI+.5,.1);for(let k=0;k<60*14;k++){w.halt=0;w.beasts=[];w.p.hp=100;w.step(1/60)}w.p.posing=true;const y=w.land.base(q.x,q.z);const V=(e=>({eye:v(q.x-e.x*1.05,y+5.6,q.z-e.z*1.05),target:v(q.x+e.x*.35,y+.6,q.z+e.z*.35),fov:72}))((b=>{const x=b.reduce((s,b)=>s+b.x-q.x,0)/b.length,z=b.reduce((s,b)=>s+b.z-q.z,0)/b.length,l=Math.hypot(x,z)||1;return {x:x/l*13,z:z/l*13}})(w.s.built));drawWorld(w,r,V);drawWorld(w,r,V);return [q.name+' '+q.x+' '+q.z,w.folk.filter(a=>a.village).length,(w.s.built||[]).map(b=>b.stage).join(),r.calls,r.gl.getError()]}
    // A wedding: wedding_<vows|feast>
    if(n==='wedding'){const feast=name.includes('feast');w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=12.6;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(-83.2,43.6,0,.05);const go=t=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.p.hp=100;w.step(1/60)}},get=id=>w.s.actors.find(a=>a.id===id);go(1.2);const a=get('jonas'),b=get('lisbet');for(const q of [a,b])q.dob=gameHours(w.s)-250;w.s.wedDay=0;w.s.wedding={a:a.id,b:b.id,at:gameHours(w.s)+1,phase:'set'};go(1.2);for(const q of w.folk)if(q.wedding){const P=[[-84.6,49.75],[-81.8,49.75],[-85.2,50.5],[-81.2,50.5],[-83.6,48.3],[-82.8,48.3],[-83.6,47.4],[-82.8,47.4],[-83.6,46.5],[-82.8,46.5],[-83.6,45.6],[-82.8,45.6]][q.wedding.i]||{priest:[-83.2,50.75],groom:[-83.62,49.75],bride:[-82.78,49.75]}[q.wedding.as];Object.assign(q,{x:P[0],z:P[1],route:[],seat:-1})}go(feast?46:10);const y=w.land.floor(-83.2,feast?38:46);drawWorld(w,r,feast?{eye:v(-81.6,y+2.5,32.6),target:v(-83.2,y+1.1,39.4),fov:62}:{eye:v(-83.9,y+2.5,45.4),target:v(-83.1,y+1.05,50),fov:62},0);return [w.s.wedding?.phase,w.folk.filter(q=>q.wedding).length,r.gl.getError()]}
    // Evening prayer: prayer_<seconds>
    if(n==='prayer'){w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=16.1;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(-83.2,44.6,0,.05);const go=t=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.p.hp=100;w.step(1/60)}};go(2);const F=w.s.faith,P=[[-84.6,49.75],[-81.8,49.75],[-83.75,49.55],[-82.65,49.55],[-85.2,50.5],[-81.2,50.5],[-83.2,48.75],[-83.2,47.95],[-83.2,47.15],[-83.2,46.35],[-83.2,45.55],[-83.2,44.75]];F.list.forEach((id,i)=>{const a=w.folk.find(a=>a.id===id);if(a)Object.assign(a,{x:P[i][0],z:P[i][1],route:[],seat:-1,abed:null,indoors:null})});const f=w.folk.find(a=>a.id==='aldous');Object.assign(f,{x:-83.2,z:50.75,route:[]});w.s.clock=17;go(+name.split('_')[1]);const y=w.land.floor(-83.2,46);drawWorld(w,r,{eye:v(-83.7,y+2.3,44.2),target:v(-83.1,y+.9,50),fov:66},0);return [F.list.length,F.line,F.begun>0,f.task,r.gl.getError()]}
    // The traveller in seven outfits: outfits_<degrees>
    if(n==='outfits'){w.p.mount=false;w.s.safe=true;w.s.clock=11;w.folk=[];w.warp(33,66);const deg=+(name.split('_')[1]||0),gy=w.land.floor(33,61),q={eye:v(33,gy+1.25,65.1),target:v(33,gy+.95,61),fov:62},U=(o,d={})=>({cape:1,scarf:1,gloves:1,shirt:1,fur:0,helm:0,outer:'jerkin',...o,dye:{cape:0,shirt:0,outer:1,legs:7,...d}}),l=[U({}),U({},{cape:2,shirt:9,outer:6}),U({outer:'robe',scarf:0},{outer:2}),U({outer:'plate',helm:1,scarf:0}),U({outer:'none',scarf:0},{shirt:9}),U({fur:1,scarf:0,gloves:0},{shirt:3,outer:8}),U({outer:'none',shirt:0,scarf:0,gloves:0})]
     const roles=l.map(c=>wearRole({wear:c})),old=r.end;r.end=function(){roles.forEach((role,i)=>{const x=33+(i-3)*.86,a={id:'x'+i,role,x,z:61,y:gy,yaw:deg*PI/180,hp:100,seed:1,action:'idle',gait:0,duration:1,start:0},k=pose(a,2,()=>gy);r.draw(buildBody(role,2),skinFor(a,k.bones,looks[role].build),v(x,gy+1,61),2,1)});r.end=old;old.call(r)};drawWorld(w,r,q,0);return [roles.length,r.gl.getError()]}
    // A model sheet: model_<role>_<degrees>[_<metres high>_<middle>]: one person, straight on, no perspective, plain light and ground.
    if(n==='model'){const [,role,deg='0',high='2.05',mid='.95',fine='2']=name.split('_'),H=+high,a=+deg*PI/180,s=looks[role]||looks.mason,d=6;w.p.mount=false;w.s.safe=true;w.s.clock=11;const c=r.cam,own=c.updateProjectionMatrix,begin=r.begin;c.updateProjectionMatrix=function(){const q=this.aspect,h=H/2;this.projectionMatrix.makeOrthographic(-h*q,h*q,h,-h,-20,40);this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}
     const bones=restPose(s.build).bones,skin=skinFor({role,id:role},bones,s.build),mesh=buildBody(role,+fine),eye=v(0,+mid,d);r.skyless=true;r.air={storm:.35,wet:0,flash:0,fog:0,rain:0};r.tone=[1.12,1.12,1.12];r.room=null;r.cut=null;r.stand=5.5;r.sunWay=v(.35,.75,.62).normalize();const map=r.map;r.map=0
     try{for(let k=0;k<2;k++){r.begin(eye,v(0,+mid,0),30,3,0,0,null);r.enclosed=null;r.grove=0;r.mist=[.62,.62,.62];const turned=skin.map(m=>at(v(),a).multiply(m));r.draw(mesh,turned,null,2,1,false);r.end()}}finally{c.updateProjectionMatrix=own;r.begin=begin;r.skyless=false;r.map=map;r.sunWay=null}return [mesh.count,mesh.i.length/3,r.calls,0,r.gl.getError()]}
    // The template for the painter: sheet_<role>[_<points per metre>_<depth>]: front, side, back, side without arm (see wear.js). 1536 x 1024.
    if(n==='sheet'){const [,role,sc='468',deep='.5']=name.split('_'),P=plan(+sc,+deep),s=looks[role]||looks.mason,c=r.cam,own=c.updateProjectionMatrix,H=HIGH/P.scale,mid=(P.foot-HIGH/2)/P.scale;w.p.mount=false;w.s.safe=true;w.s.clock=11;c.updateProjectionMatrix=function(){const q=WIDE/HIGH,h=H/2;this.projectionMatrix.makeOrthographic(-h*q,h*q,h,-h,-20,40);this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}
     const bones=restPose(s.build).bones,skin=()=>skinFor({role},bones,s.build),fresh=()=>{bodyDetails.delete(role+2);return buildBody(role,2)},own2={...s};if(name.includes('pale'))for(const k of ['tunic','vest','trouser','apron','hood','fur'])if(typeof s[k]==='number'||k==='apron'&&s[k])s[k]=k==='vest'?0xb9b4aa:0xd6d1c6;draft.raw=true;const mesh=fresh();draft.bare=true;const plain=fresh();draft.bare=draft.raw=false;bodyDetails.delete(role+2);Object.assign(s,own2)
     const cut=new Mesh();cut.v=plain.v;cut.i=[];for(let i=0;i<plain.i.length;i+=3){const t=[0,1,2].map(k=>plain.i[i+k]*12);if(!t.some(o=>isArm(plain.v[o],plain.v[o+1],s.build)))cut.i.push(plain.i[i],plain.i[i+1],plain.i[i+2])}cut.i=new Uint32Array(cut.i)
     const place=(k,a)=>skin().map(q=>at(v((P.x[k]-WIDE/2)/P.scale,0,0),a).multiply(q)),map=r.map;r.skyless=true;r.air={storm:.35,wet:0,flash:0,fog:0,rain:0};r.tone=[1.12,1.12,1.12];r.room=null;r.cut=null;r.stand=5.5;r.sunWay=v(.35,.75,.62).normalize();r.map=0;r.sitter={W:WIDE,H:HIGH,share:1};r.resize()
     try{for(let k=0;k<2;k++){r.begin(v(0,mid,6),v(0,mid,0),30,3,0,0,null);r.enclosed=null;r.grove=0;r.mist=name.endsWith('mask')?[1,0,1]:[.62,.62,.62];r.draw(mesh,place(0,0),null,2,1,false);r.draw(mesh,place(1,-Math.PI/2),null,2,1,false);r.draw(mesh,place(2,Math.PI),null,2,1,false);r.draw(cut,place(3,-Math.PI/2),null,2,1,false);r.end()}}finally{c.updateProjectionMatrix=own;r.skyless=false;r.map=map;r.sunWay=null}return [r.canvas.width,r.canvas.height,r.calls,0,r.gl.getError()]}
    // The templates for the weapons: arms_a, arms_b, with _mask on a magenta ground (see arms.js).
    if(n==='arms'){const c=r.cam,own=c.updateProjectionMatrix,which=name.split('_')[1],D=1000;w.p.mount=false;w.s.safe=true;w.s.clock=11;c.updateProjectionMatrix=function(){const h=HIGH/D/2;this.projectionMatrix.makeOrthographic(-h*1.5,h*1.5,h,-h,-20,40);this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}
     const map=r.map;r.skyless=true;r.air={storm:.35,wet:0,flash:0,fog:0,rain:0};r.tone=[1.12,1.12,1.12];r.room=null;r.cut=null;r.stand=5.5;r.sunWay=v(.35,.75,.62).normalize();r.map=0;r.sitter={W:WIDE,H:HIGH,share:1};r.resize()
     const list=Object.values(ARMS).filter(q=>q.sheet===which).map(q=>{const [X,Y,S]=q.draft,k=S/(q.scale||STRIP.scale),o=spot(q,0,0,0),m=new Matrix4(),f=S/D;if(q.up)m.makeScale(f,f,f);else if(q.side)m.makeBasis(v(0,0,f),v(f,0,0),v(0,f,0));else m.makeBasis(v(0,f,0),v(f,0,0),v(0,0,-f));m.setPosition((X+o[0]*k-WIDE/2)/D,-(Y+o[1]*k-HIGH/2)/D,0);const mesh=new Mesh();mesh.append(plainOf(q.of));mesh.pack();return [mesh,m]})
     try{for(let k=0;k<2;k++){r.begin(v(0,0,6),v(0,0,0),30,3,0,0,null);r.enclosed=null;r.grove=0;r.mist=name.endsWith('mask')?[1,0,1]:[.62,.62,.62];for(const [mesh,m] of list)r.draw(mesh,m,null,2,1,false);r.end()}}finally{c.updateProjectionMatrix=own;r.skyless=false;r.map=map;r.sunWay=null}return [r.calls,r.gl.getError()]}
    // From any place to any other, heights above the ground: see_<x>_<y>_<z>_<to x>_<y>_<z>_<hour>_<fov>
    if(n==='see'){const [,x,y,z,X,Y,Z,h=11,fov=60]=name.split('_').map(Number);w.p.mount=false;w.s.safe=true;w.s.clock=h;w.s.night=h>20.3||h<5.4;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=w.air.storm=w.air.fog=0;w.warp(x,z,Math.atan2(-(X-x),-(Z-z)),0);for(let k=0;k<40;k++){w.halt=0;w.step(1/60)}const q={eye:v(x,w.land.floor(x,z)+y,z),target:v(X,w.land.floor(X,Z)+Y,Z),fov};drawWorld(w,r,q);const a=performance.now();drawWorld(w,r,q);return [r.calls,r.tris,Math.round(performance.now()-a),w.land.name||'',r.gl.getError()]}
    // What the traveller sees: view_<x>_<z>_<yaw degrees>_<hour>[_<pitch>]
    if(n==='view'){const [,x,z,yaw,h=9,pitch=.03]=name.split('_').map(Number);w.p.mount=false;w.s.safe=true;w.s.clock=h;w.s.night=h>20.3||h<5.4;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=w.air.storm=w.air.fog=0;w.warp(x,z,yaw*PI/180,pitch);w.p.posing=true;for(let k=0;k<40;k++){w.halt=0;w.step(1/60)}drawWorld(w,r);return [r.calls,r.tris,w.p.x.toFixed(1),w.p.z.toFixed(1),r.gl.getError()]}
    // White water on the crag of the school, seen as the owner did: froth_<seconds>. A flooded room: indoors_<yaw degrees>
    if(n==='froth'||n==='indoors'){const [,t,b='0']=name.split('_').map(Number),I=n==='indoors',X=I?9.3:31,Z=I?3.6:79;w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=w.air.storm=0;w.warp(X,Z,I?t*PI/180:PI*.93,.35);w.folk=[];const hold=()=>{w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100};for(let k=0;k<30;k++){hold();w.step(1/60)}const F=w.flood;F.soak=1;F.awake=true;F.wish=9;if(I)F.rise=1.75;F.ox=F.oz=1e9;F.K.fill(0);F.D.fill(0);F.todo.length=0;F.follow(X,Z);for(let q=0;q<9;q++)F.ensure(X,Z)
     let ms=0,most=0,white=0,wet=0;const T=I?4:t;for(let k=0;k<T*20;k++){w.number+=3;F.wish=9;if(!I)F.pour(34,80,.45,2.6);const a=performance.now();stepFlood(w,1/20);const d=performance.now()-a;ms+=d;most=Math.max(most,d)}for(let k=0;k<128*128;k++)if(F.K[k]===1&&F.D[k]>.012){wet++;white+=F.F[k]>.2}
     F.hurry=F.whole=true;w.until=0;const V=I?undefined:{eye:v(X,w.p.y+3.4,Z+3),target:v(34,17.2,74),fov:62};drawWorld(w,r,V);drawWorld(w,r,V);return [r.enclosed?'shut':'open',wet+' wet '+white+' white',w.drops.n+' drops',(ms/T/20).toFixed(1)+' ms, most '+most.toFixed(1),r.gl.getError()]}
    // Looks of water: water_<river|falls|lake|pit|deep|rush>_<seconds>[_storm]
    if(n==='water'){const [,what,sec]=name.split('_'),S=name.includes('storm')||what==='deep'||what==='pit';w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:S?'storm':'clear',until:1e9,count:0};w.air.rain=S?1:0;w.air.storm=S?.8:0
     const P={river:[-8,-17,2.4],falls:[41,-52,PI],lake:[LAKE.x,LAKE.z+LAKE.rz+3,PI],pit:[0,2,PI],deep:[0,6,PI],rush:[0,2,PI]}[what];w.warp(P[0],P[1],P[2],.3);w.folk=[];const dig=()=>{for(let i=0;i<4;i++)for(const [a,b] of [[0,0],[.6,.2],[-.5,.3],[.1,-.6]])w.land.dirt.scoop(P[0]+a,P[1]-3+b,.9,.12)};if(what==='pit')dig()
     const hold=()=>{w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100};for(let k=0;k<30;k++){hold();w.step(1/60)}const F=w.flood;if(what==='deep'){F.soak=1;F.rise=1.3}if(what==='pit')F.soak=.9;if(what==='deep'||what==='rush'){F.ox=F.oz=1e9;F.K.fill(0);F.D.fill(0);F.todo.length=0;F.awake=true;F.follow(P[0],P[1]);for(let q=0;q<9;q++)F.ensure(P[0],P[1])}
     for(let k=0;k<+sec*20;k++){w.number+=3;if(what==='pit'){F.wish=2;if(k<200)F.pour(0,-1,.02,.7)}if(what==='rush'){F.wish=2;F.pour(-1,-6,.09,1.1,0,1.2)}stepFlood(w,1/20)}F.whole=true
     const V={river:{eye:v(-9,2.1,-18),target:v(2,-.6,-25),fov:62},falls:{eye:v(40.5,6.2,-53.6),target:v(35.4,3,-58),fov:62},lake:{eye:v(LAKE.x+3,LAKE.level+3.4,LAKE.z+LAKE.rz+2),target:v(LAKE.x,LAKE.level-1,LAKE.z),fov:62},pit:{eye:v(.6,2.3,1.4),target:v(0,-.2,-1.3),fov:62},deep:{eye:v(0,3,9),target:v(0,.6,-6),fov:66},rush:{eye:v(3.4,2.6,6),target:v(0,.1,0),fov:62}}[what];drawWorld(w,r,V);drawWorld(w,r,V);return [F.rise.toFixed(2),F.sum.toFixed(1),r.calls,r.tris,r.gl.getError()]}
    // Building: works_<cabin|porch|inside|night|post|beam|wall|floor|trim|open|stack|sledge|young|fall>[_first]
    if(n==='works'){const what=name.split('_')[1],first=name.includes('first'),X=57,Z=30,dark=what==='night';w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=dark?20.5:10.5;w.s.night=dark;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X,Z+4,PI,.2);w.p.view=first?0:1;const go=(t,i={})=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100;w.step(1/60,i);if(k%24===0)drawWorld(w,r)}},look=(x,y,z)=>{const e=w.p.eye;w.p.yaw=Math.atan2(x-e.x,z-e.z);w.p.pitch=Math.atan2(e.y-y,Math.hypot(x-e.x,z-e.z));w.updateLook()},log=(part=1)=>{const b=w.timber.spawnLoad(v(w.p.x,w.p.y+1.4,w.p.z),{len:1.95,rad:part<1?.08:.15,axis:v(1,0,0)},'player');if(part<1){b.part=part;b.R=.16}w.timber.hold(b);w.timber.lift.born-=2;return b},g=w.land.floor(X,Z);let V=null
     const post=(i,j,h=U)=>{const W=worksOf(w.s),x=X+i*U,z=Z-j*U,y=w.land.floor(x,z)-.12,q={i:W.next++,k:'post',a:[x,y,z],b:[x,g-.12+h,z],r:.155,on:[],g:1,t:i+j*2};W.list.push(q);return q},beam=(p,q)=>{const W=worksOf(w.s),b={i:W.next++,k:'beam',a:[p.b[0],p.b[1]+.155,p.b[2]],b:[q.b[0],q.b[1]+.155,q.b[2]],r:.155,on:[p.i,q.i],t:W.next%7};W.list.push(b);return b}
     if(['cabin','porch','inside','night','fall'].includes(what)){w.warp(X-4,Z+4,PI,0);cabin(w,X-U,Z-6,0);go(.3);const c=v(X,g+1.6,Z-2.6);V=what==='cabin'||what==='night'?{eye:v(X+7.4,g+3.4,Z-10.6),target:c,fov:52}:what==='porch'?{eye:v(X-3.6,g+2.1,Z-11),target:v(X+.4,g+1.6,Z-4),fov:58}:what==='inside'?{eye:v(X+1.5,g+2.4,Z-.2),target:v(X-1.6,g+1.6,Z-4.4),fov:72}:{eye:v(X+8,g+3.4,Z-9),target:c,fov:56};if(what==='fall'){for(const q of w.s.works.list.filter(q=>q.k==='post'&&q.g).slice(3,6))for(let i=0;i<6;i++)chopWork(w,{obj:q,u:.05,pos:v(...q.a)},1,1);go(+name.split('_')[2]||.7)}}
     else if(what==='stack'){w.warp(X,Z+3,PI,0);log();if(name.includes('back'))w.timber.held.axis.set(-Math.sin(w.p.yaw),0,-Math.cos(w.p.yaw)),w.timber.lift.axis.copy(w.timber.held.axis);w.p.stack=[{len:1.95,rad:.15},{len:1.95,rad:.145}];go(.5,{z:1})}
     else if(what==='sledge'){w.warp(X,Z+2,0,0);makeSledge(w);w.s.sledge.logs=Array.from({length:11},()=>({len:1.95,rad:.15}));useSledge(w,{sledge:w.s.sledge,end:'rope'});go(3,{z:1});V={eye:v(w.p.x+3.6,w.p.y+2,w.p.z+1.2),target:v(w.p.x,w.p.y+.7,w.p.z-1.2),fov:54}}
     else if(what==='young'){const o=[...w.wilds.trees.values()].filter(o=>!o.felled&&Math.hypot(o.x-w.p.x,o.z-w.p.z)>6&&w.space.line(w.p.eye,v(o.x,o.y+1,o.z),.05,o,true)).sort((a,b)=>Math.hypot(a.x-w.p.x,a.z-w.p.z)-Math.hypot(b.x-w.p.x,b.z-w.p.z))[0];w.timber.fall(o,w.p,v(1,0,0),o.p);go(3);w.timber.bodies=[];w.s.regrow[o.id]-=+name.split('_')[2]||18;const d=Math.atan2(w.p.x-o.x,w.p.z-o.z);V={eye:v(o.x+Math.sin(d)*4.4,o.y+2,o.z+Math.cos(d)*4.4),target:v(o.x,o.y+1.3,o.z),fov:56}}
     else{const P=[post(0,0),post(1,0),post(1,1),post(0,1)];if(what!=='post'){beam(P[0],P[1]);beam(P[2],P[3]);if(what!=='beam'){beam(P[0],P[3]);beam(P[1],P[2])}}if(what==='wall'||what==='open')for(let k=0;k<4;k++){const W=worksOf(w.s),y=g+.14+k*.338;W.list.push({i:W.next++,k:'wall',a:[P[0].a[0],y,Z],b:[P[1].a[0],y,Z],r:.175,on:[P[0].i,P[1].i,...(k?[W.next-2]:[])],t:k})}
      w.s.works.dirty=true;w.warp(X+U/2-.4,Z+2.6,PI,0);if(what==='trim'||what==='open'){w.p.tool=1;w.p.armed=true;go(.3);look(...(what==='trim'?[P[1].a[0],g+1.05,Z]:[X+U/2,g+.8,Z]))}else{log(what==='floor'?.5:1);w.p.buildMode=0;if(what==='post'){w.s.works.list.splice(2);w.p.buildMode=1}go(.2);look(...{post:[X+U+.05,g,Z-U+.05],beam:[X+U,g+U,Z-U/2],wall:[X+U/2,g+1.45,Z],floor:[X+U/2,g+U+.2,Z-U*.4]}[what])}go(.08);const e=name.split('_').find(q=>q.startsWith('at'));if(e){w.use();go(+e.slice(2))}}
     w.p.posing=!first&&!!V;drawWorld(w,r,first?undefined:V||undefined,dark?1:0);drawWorld(w,r,first?undefined:V||undefined,dark?1:0);return [w.ghost?.name||'-',w.focus?.type||'-',w.s.works?.list.length||0,r.calls,r.gl.getError()]}
    // Hunger: thin_<role>[_bare]: five stages side by side. Sacrifice: altar_<empty|bound|lit|end|blood>. Magic: loft_<air|build>
    if(n==='thin'){const [,role]=name.split('_'),bare=name.includes('bare');w.p.mount=false;w.s.safe=true;w.s.clock=11;w.folk=[];w.warp(33,66);const gy=w.land.floor(33,61),q={eye:v(33,gy+1.35,64.2),target:v(33,gy+.95,61),fov:bare?58:62},old=r.end;r.end=function(){for(let i=0;i<5;i++){const a={id:'x'+i,role,x:33+(i-2)*.85,z:61,y:gy,yaw:.25,hp:100,seed:3,action:'idle',gait:0,duration:1,start:0,thin:i/4,frail:i,...(bare?{garb:'rags',dirt:.3}:{})},c=v(a.x,gy+1,61),k=pose(a,2,()=>gy);drawLiving(r,a,skinFor(a,k.bones,looks[role].build),c,1,0,1.5,null,1)}r.end=old;old.call(r)};drawWorld(w,r,q,0);return [r.calls,r.gl.getError()]}
    if(n==='altar'){const what=name.split('_')[1],X=57,Z=30,dark=what==='lit'||what==='end';w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=dark?20.4:10.5;w.s.night=dark;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X,Z+3.4,PI,.2);w.p.view=1;let a=null;const go=t=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=a?[a]:[];w.step(1/60)}};makeAltar(w);const A=w.s.altars[0];A.born=-9;go(.2);if(what!=='empty'){a=w.s.actors.find(q=>q.id==='jonas');Object.assign(a,{x:A.x,z:A.z,y:A.y+.9,zone:0,yaw:0,abed:null,asleep:false});beginFall(w,a,v(0,0,-1),6,'blow');a.altar=A.i;A.who=a.id;A.laid=w.s.time;A.from=a.fall.points.map(q=>[...q]);go(3);if(what==='lit'){a.thin=.5;a.frail=2;light(w,A);go(1.5)}if(what==='end'){a.thin=1;a.frail=4;go(.5)}if(what==='blood'){sacrifice(w,A);go(7)}}
     let V;w.p.posing=true;V=name.includes('close')?{eye:v(A.x+1.1,A.y+2.1,A.z+.5),target:v(A.x-.1,A.y+.95,A.z),fov:58}:{eye:v(A.x+2.6,A.y+2.3,A.z+2.7),target:v(A.x,A.y+.75,A.z),fov:58};drawWorld(w,r,V,dark?1:0);drawWorld(w,r,V,dark?1:0);return [a?.hp,A.lit?1:0,r.calls,r.gl.getError()]}
    if(n==='loft'){const X=57,Z=30,build=name.includes('build');w.p.mount=false;w.s.magic=true;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=10.5;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(X,Z+4,PI,0);w.equip(6);w.p.view=1;const go=(t,i={})=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[];w.p.mana=100;w.step(1/60,i)}},g=w.land.floor(X,Z-4),W=worksOf(w.s);for(const [i,j] of [[0,0],[1,0],[1,1],[0,1]])W.list.push({i:W.next++,k:'post',a:[X+i*U,g-.12,Z-4-j*U],b:[X+i*U,g-.12+U,Z-4-j*U],r:.155,on:[],g:1,t:i+j});W.dirty=true;const l=[];for(let i=0;i<6;i++)l.push(w.timber.spawnLoad(v(X-2+(i%3)*.5,w.land.floor(X-2,Z+1)+.2+(i/3|0)*.35,Z+1),{len:1.95,rad:.15,axis:v(0,0,1)},'player'));go(1);w.loft={l,next:null};go(2.5);const e=w.p.eye,c=v(X+U/2,g+.35,Z-4);w.p.yaw=Math.atan2(c.x-e.x,c.z-e.z);w.p.pitch=Math.atan2(e.y-c.y,Math.hypot(c.x-e.x,c.z-e.z));w.updateLook?.();go(.3);if(build){w.hit();go(.45)}const V={eye:v(w.p.x+3.4,w.p.y+2.2,w.p.z+3.6),target:v(X+.6,w.p.y+1.5,Z),fov:66};w.p.posing=true;drawWorld(w,r,V);drawWorld(w,r,V);return [w.loft.l.length,w.flying?1:0,w.ghost?.name,r.gl.getError()]}
    // Water: flood_<x>_<z>_<seconds of storm>_<yaw degrees>[_pit][_dry]
    if(n==='flood'){
      const [,x,z,sec,yaw='180']=name.split('_').map(Number),X=x,Z=z;w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'storm',until:1e9,count:0};w.air.rain=1;w.air.storm=.8;w.warp(X,Z,yaw*PI/180,name.includes('far')?.1:.35);w.folk=[];if(name.includes('pit')){const s=Math.sin(yaw*PI/180),c=Math.cos(yaw*PI/180);for(let i=0;i<3;i++)for(const [a,b] of [[0,0],[.5,.2],[-.4,.3],[.1,-.5]])w.land.dirt.scoop(X+s*3+a,Z+c*3+b,.9,.12)}
      for(let k=0;k<30;k++){w.beasts=[];w.folk=[];w.step(1/60)}if(name.includes('full'))w.flood.soak=1;if(name.includes('film')){const F=w.flood;F.far.film=.034;F.far.step(.01,0,0);F.soak=1;F.K.fill(0);F.D.fill(0);F.ox=F.oz=1e9;F.todo.length=0;F.follow(w.p.x,w.p.z);for(let q=0;q<9;q++)F.ensure(w.p.x,w.p.z)}for(let k=0;k<sec*20;k++){w.number+=3;w.air.rain=1;w.air.storm=.8;stepFlood(w,1/20)}if(name.includes('dry')){w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=0;w.air.storm=0;for(let k=0;k<200;k++)w.step(1/60)}w.until=0
      w.flood.hurry=w.flood.whole=1;w.flood.beat+=99;drawWorld(w,r);drawWorld(w,r);return [w.flood?.rise.toFixed(2),w.flood?.sum.toFixed(1),r.calls,r.tris,r.gl.getError()]
    }
    // Carrying: carry_<log|body|deer>_<seconds since the lift>[_in|side|front|back|left]
    if(n==='carry'){
      const [,kind,sec,cam='back']=name.split('_');w.p.mount=false;w.s.safe=true;w.s.clock=10;w.warp(33,64,PI,cam==='in'?.12:.3);w.folk=[];w.p.armed=false;w.p.tool=0;w.p.view=cam==='in'?0:1;const p=w.p,go=(n,i={})=>{for(let k=0;k<n;k++){w.halt=0;w.beasts=[];w.step(1/60,i);if((n-k)%5===0&&n-k<26&&cam!=='in')drawWorld(w,r)}},X=33,Z=62.8,g=w.land.floor(X,Z)
      if(kind==='log'){const b=w.timber.spawnLoad(v(X,g+.2,Z),{len:1.9,rad:.15,axis:v(1,0,0)},'player');b.r0=.16;b.r1=.14;go(50);w.timber.hold(b)}
      else if(kind==='body'){const a=w.s.actors.find(a=>a.id==='crow');Object.assign(a,{zone:0,x:X,z:Z,y:g,yaw:1});w.folk=[a];a.hp=0;beginFall(w,a,v(0,0,-1),20,'blow');go(150);grab(w,{type:'corpse',obj:a,part:0,len:1})}
      else{const b=w.dropCarcass({kind:'deer',x:X,z:Z-.1,y:g,yaw:1.2,id:'d1'},.1);go(100);grab(w,{type:'thing',obj:b,pos:b.c,len:1})}
      go(+sec*60);if(name.includes('walk'))go(70,{z:1});w.until=0;let V=null;const S={side:[2.3,1.5,.6],front:[-1.1,1.55,2.4],back:[-1.2,1.75,-2.3],left:[-2.3,1.5,.4]}[cam];if(S){const W=(x,z)=>[p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),p.z-x*Math.sin(p.yaw)+z*Math.cos(p.yaw)],[ex,ez]=W(S[0],S[2]);V={...travellerCamera(w,1.7),follow:false,eye:v(ex,p.y+S[1],ez),target:v(p.x,p.y+1,p.z),fov:54}}
      drawWorld(w,r,V);const hb=w.hold?.b||w.loose.bodies.find(b=>b.spec.carcass);return [w.hold?.shoulder,hb&&[hb.c.x-w.p.x,hb.c.y-w.p.y,hb.c.z-w.p.z].map(q=>q.toFixed(2)).join(' '),hb&&hb.spec.mass,w.message,r.gl.getError()]
    }
    // Woodwork: wood_notch<hits> wood_round wood_stump wood_fallen wood_logs wood_split
    if(n==='wood'){
      w.p.mount=false;w.s.safe=true;w.s.clock=10.5;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=0;w.folk=[];w.p.tool=1;w.p.armed=true;const X=33,Z=60,g=w.land.floor(X,Z);w.warp(X,Z+6,PI);let V
      const run=n=>{for(let k=0;k<n;k++){w.halt=0;w.beasts=[];w.step(1/60)}}
      if(/^(notch|round|stump|fallen)/.test(t)){const o=[...w.wilds.trees.values()].filter(o=>!o.felled&&o.size>1&&o.size<1.7&&o.kind===(name.includes('oak')?1:0)&&!w.space.around(o.x,o.z,6.5).some(b=>b!==o&&!(b.rad&&!b.stone))&&![...w.wilds.trees.values()].some(b=>b!==o&&Math.hypot(b.x-o.x,b.z-o.z)<3.6)&&!w.wilds.rocks.some(b=>Math.hypot(b.p.x-o.x,b.p.z-o.z)<b.r+5)&&Math.abs(w.land.floor(o.x+3,o.z)-w.land.floor(o.x-3,o.z))<1&&Math.abs(w.land.floor(o.x,o.z+3)-w.land.floor(o.x,o.z-3))<1).sort((a,b)=>Math.hypot(a.x-X,a.z-Z)-Math.hypot(b.x-X,b.z-Z))[0],a=.5,hits=+t.replace(/\D/g,'')||30,sp=(a,d)=>({x:o.x+Math.sin(a)*d,z:o.z+Math.cos(a)*d})
        const turn=t.startsWith('round')?1:0;let q=sp(a,2);w.warp(q.x,q.z,a+PI);for(let i=0;i<(t.startsWith('round')?9:hits)&&!o.felled;i++){const b=a+(turn?i*.62:0);q=sp(b,2);w.p.x=q.x;w.p.z=q.z;w.p.yaw=b+PI;w.updateLook();w.timber.chop(o,w.p,turn?.62:.62)}
        if(t.startsWith('fallen')||t.startsWith('stump')){const e=sp(a+1.2,7);w.warp(e.x,e.z,a+1.2+PI);run(540)}
        w.fxList=[];const e=sp(a+(turn?.4:.25),t.startsWith('fallen')?4:2.1),b=w.timber.bodies[0],c=b?b.c:v(o.x,o.y+.7*o.size,o.z);V=t.startsWith('fallen')?{eye:v(c.x+3.2+b.axis.z*3,g+3.2+(c.y-g),c.z+4.4-b.axis.x*3),target:c,fov:66}:{eye:v(o.x+(e.x-o.x)*.8,o.y+1.75,o.z+(e.z-o.z)*.8),target:v(o.x,o.y+.66*o.size,o.z),fov:52}
        if(t.startsWith('fallen')){const s=v(-b.axis.z,0,b.axis.x),top=c.clone().addScaledVector(b.axis,1.4),E=top.clone().addScaledVector(s,4.4);V.eye=v(E.x,w.land.floor(E.x,E.z)+2.6,E.z);V.fov=74;V.target=top}
      }else{const b=w.timber.spawnLoad(v(X,g+.3,Z),{len:7.6,rad:.2,axis:v(1,0,0)},'player');b.r0=.25;b.r1=.1;b.kind=0;b.butt={d:Array.from({length:24},(_,k)=>k<12?88:30),hits:9};run(80);const T=w.timber
        if(t==='line'){w.warp(X-1.6,Z+1.6,PI,.5);w.focus={type:'log',obj:b,pos:v(X-1.8,g+.3,Z)};T.bodies=[b];b.mark=null}
        else{const [p,q]=T.sever(b,-1.9,w.p),[q1,q2]=T.sever(q,.0,w.p);run(70);q1.c.z-=.9;const [h1,h2]=T.rive(q1,w.p);run(50);if(t==='split'){h2.c.z-=.7;const [k1,k2]=T.rive(h2,w.p);run(40);T.rive(k2,w.p);run(60);p.mark=['across',0,2]}else{p.mark=['along',0,1];w.focus={type:'log',obj:q2,pos:q2.c.clone()}}}
        V={eye:v(X+(t==='line'?-1.6:-.3),g+(t==='line'?1.62:1.75),Z+(t==='line'?1.6:1.25)),target:v(X-(t==='line'?1.8:.3),g+.1,Z-(t==='line'?0:.75)),fov:t==='line'?62:78}}
      const f=w.focus;w.warp(w.p.x,w.p.z,w.p.yaw);w.focus=f;drawWorld(w,r,V);drawWorld(w,r,V);return [0,r.calls,r.tris,r.gl.getError(),0]
    }
    // What money builds: estate_<house>_<level>[_side]   crops   newhouse_<stage>
    if(n==='estate'||n==='crops'||n==='newhouse'){
      w.p.mount=false;w.s.safe=true;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=0;w.wild=true;w.builtUp=true;w.s.farms=[];w.s.built=[];w.s.estateDay=1e9;let V
      if(n==='estate'){const [,id,l]=name.split('_'),o=w.town.objects.find(o=>o.id===id),R=rooms[o.type]||{w:3,d:3},p=(x,y,z)=>xf(o.mat,v(x,y,z)),side=name.includes('side');w.s.estates={[id]:{level:+l,work:0}};V={eye:side?p(R.w+6,2.4,R.d+4):p(-2.4,2,R.d+7.6),target:side?p(R.w*.6,1.2,0):p(.3,1.1,R.d),fov:62}}
      else{const a=w.s.actors.find(a=>a.id===(n==='crops'?'osgood':'brannoc'));w.warp(-80,26);for(const o of w.s.actors)o.coins=5;for(let d=0;d<9&&!(n==='crops'?w.s.farms:w.s.built).length;d++){a.coins=n==='crops'?200:900;w.s.estateDay=-1;w.s.day++;w.s.clock=11;for(let k=0;k<240;k++)w.step(1/60)}w.s.estateDay=1e9
       const q=n==='crops'?w.s.farms[0]:w.s.built[0];if(!q)return ['no place',0,0,0,0];q.stage=+t;q.at=1e9;q.work=-99;const e=n==='crops'?[4.5,2.9,6.6]:[6.5,2.6,10],c=n==='crops'?0:q.angle,X=q.x+e[0]*Math.cos(c)+e[2]*Math.sin(c),Z=q.z-e[0]*Math.sin(c)+e[2]*Math.cos(c);V={eye:v(X,w.land.floor(X,Z)+e[1],Z),target:v(q.x,w.land.floor(q.x,q.z)+(n==='crops'?.3:1.6),q.z),fov:62}}
      w.warp(V.eye.x,V.eye.z);for(let k=0;k<20;k++)w.step(1/60);drawWorld(w,r,V);drawWorld(w,r,V);return [0,r.calls,r.tris,r.gl.getError(),0]
    }
    // Clothes on the dead at six ages: ragged_<who>
    if(n==='ragged'){
      const who=name.split('_')[1];w.p.mount=false;w.s.safe=true;w.s.clock=11;w.folk=[];w.warp(33,66);const gy=w.land.floor(33,61),q={eye:v(33,gy+1.7,64.6),target:v(33,gy+.95,61),fov:74},old=r.end
      r.end=function(){[24,48,90,140,190,300].forEach((h,i)=>{const x=33+(i-2.5)*1.2,a={id:'x'+i,role:who,x,z:61,y:gy,yaw:Math.PI*(name.includes('back')?1:0)+.35,hp:100,seed:3,action:'ascend',gait:0,duration:1,start:0,bare:/guard|soldier/.test(who)};drawDead(r,a,skinFor(a,pose(a,2,()=>gy).bones,looks[who].build),v(x,gy+1,61),rotOf(h),growOf(h),{near:1,hours:h})});r.end=old;old.call(r)};drawWorld(w,r,q,0);return [0,r.calls,r.tris,r.gl.getError(),0]
    }
    // True life in eight steps: heal_<who>_<from>_<to>_<hours dead>[_close]
    if(n==='heal'){
      const [,who,a0,a1,hrs='300']=name.split('_'),close=name.includes('close'),nigh=name.includes('nigh');w.p.mount=false;w.s.safe=true;w.s.clock=11;w.folk=[];w.warp(33,66);const N=nigh?3:close?4:8,h=+hrs,q={eye:v(33,19.1,close?63.5:65.4),target:v(33,close?19.05:18.75,61),fov:close?74:84},gy=w.land.floor(33,61)
      if(nigh){q.eye.z=62.25;q.fov=58}q.eye.y=gy+(close?1.75:1.5);q.target.y=gy+(close?1.7:1.35)
      const old=r.end;r.end=function(){for(let i=0;i<N;i++){const u=+a0/100+(+a1-+a0)/100*i/(N-1),x=33+(i-(N-1)/2)*(nigh?.62:close?1.0:1.35),a={id:'x'+i,role:who,x,z:61,y:gy,yaw:0,hp:100,seed:3,garb:'rags',bare:true,lost:true,dirt:1,action:'idle',gait:0,duration:1,start:0};drawMended(w,r,a,{heal:9,rot:rotOf(h),grow:growOf(h),bones:null},u,2+i*.3,(x,z)=>gy,v(x,gy+1.4,61),4)}r.end=old;old.call(r)};drawWorld(w,r,q,0)
      return [0,r.calls,r.tris,r.gl.getError(),0]
    }
    // One move in eight steps: move_<who>_<walk|jog|sprint|idle|talk|kneel|practise|roll|slide|swim|land|air>_<side|front>
    if(n==='move'){
      const [,who,kind,side='side']=name.split('_');w.p.mount=false;w.s.safe=true;w.s.clock=11;w.folk=[];w.warp(33,66);const sp={walk:1.35,jog:3.4,sprint:6,carry:1.1}[kind]||0,q=side==='front'?{eye:v(33,19,65.8),target:v(33,18.4,61),fov:84}:{eye:v(33,18.9,65.6),target:v(33,18.35,61),fov:84}
      const old=r.end;r.end=function(){for(let i=0;i<8;i++){const u=i/8,role=who==='me'?'wayfarer':who,x=33+(i-3.5)*1.5,a={id:'x'+i,role,x,z:61,y:w.land.floor(x,61),yaw:side==='front'?0:PI/2,hp:100,seed:1,action:['idle','talk'].includes(kind)?'idle':sp?'walk':['kneel','practise','mourn'].includes(kind)?kind:'walk',gait:sp?1:0,stride:u,speed:sp,run:Math.max(0,Math.min(1,(sp-1.57)/2.05)),stepLength:cycle(sp),duration:1,start:0,drawn:1,talking:kind==='talk'?1:0};if(kind==='roll')a.roll=.04+u*.94;if(kind==='slide')a.slide=1;if(kind==='bow'){a.wield=13;a.action='walk';a.raised=Math.min(1,u*3.2);a.draw=Math.max(0,Math.min(1,(u-.25)*1.7));a.aim=-.1;a.robe=false}if(kind==='creep'){a.wield=13;a.sneak=1;a.gait=1;a.speed=1.05;a.stepLength=cycle(1.05);a.action='walk'}if(kind==='yoke'){a.gait=1;a.speed=1.2;a.stepLength=cycle(1.2)}if(kind==='draw'){a.wield=0;a.drawn=Math.min(1,u*8/7);a.action='walk'}if(kind==='sheathed'){a.wield=0;a.drawn=0;a.action='walk';a.gait=1;a.speed=3.4;a.run=.6;a.stepLength=cycle(3.4)}if(/^(shoulder|pails|gather|errand)$/.test(kind)){a.gait=1;a.speed=1.2;a.stepLength=cycle(1.2)}if(kind==='habits'){a.action='idle';a.seed=i}if(kind==='wave'){a.action='idle';a.wave=2-.2-i*.24}if(kind==='weave'){a.action='weave';a.wield=2;a.duration=.68;a.gait=0};if(kind.startsWith('own')){a.action='swing';a.wield=0;a.move=kind.slice(3);a.duration=.6;a.gait=0};if(kind.startsWith('strike')){a.action='strike';a.duration=1.236;a.seed=+kind[6]||0;a.start=0;a.target=v(x+1.2,19,61)};if(kind==='swim'){a.swim=true;a.speed=1.6;a.gait=1}if(kind==='land')a.landed=1-u;if(kind==='air'){a.air=true;a.vy=3-u*6}if(clips[kind.slice(5)]&&kind.startsWith('clip-'))a.action='clip:'+kind.slice(5);if(tasks[kind]){a.action=kind;const S=tasks[kind].at;if(S)r.draw(station(S),at(v(x,a.y,61),a.yaw),v(x,a.y+1,61),2,1)}
        const k=pose(a,kind==='habits'?habitAt(i):kind.startsWith('clip-')?u*clips[kind.slice(5)].t*.999:tasks[kind]?u*tasks[kind].t:kind==='weave'?u*.68:kind.startsWith('own')?u*.6*1.1:kind.startsWith('strike')?(.12+u*.8)*1.236:2+(sp?0:u*(kind==='idle'?9:2.4)),(x,z)=>w.land.floor(x,z));r.draw(bodyAt(role,1,k.hold),skinFor(a,k.bones,looks[role].build),v(x,a.y+1,61),2,1);for(const it of k.items)r.draw(it.mesh,it.matrix,v(x,a.y+1,61),2)}r.end=old;old.call(r)};drawWorld(w,r,q,0)
      return [0,r.calls,r.tris,r.gl.getError(),0]
    }
    // The law at work: law_<hall|crowd|drop|cell|empty>
    if(n==='law'){const what=name.split('_')[1];w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=what==='hall'||what==='cell'?11:15.6;w.s.weather={kind:'clear',until:1e9,count:0};const J=JUDGE,get=id=>w.s.actors.find(a=>a.id===id),a=get('jonas'),b=get('crow'),go=t=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.p.hp=100;w.step(1/60)}};w.warp(J.x+11,J.z+7,PI,.1);w.p.view=0;go(.2)
     const c={id:1,kind:'murder',by:'jonas',victim:'crow',at:0,x:0,z:0,seen:['sera','dob','iva'],phase:'x',t:w.s.time,step:0,spot:0,bounty:120,dieAt:1e9,trialAt:0};w.s.cases=[c];a.law={id:1,as:'prisoner'};a.bound=1;a.zone=0
     const put=()=>{for(const q of w.folk)if(q.law&&q!==a){q.route=[]}};let V
     if(what==='hall'){w.warp(3.4,-94,PI,.1);go(.1);Object.assign(a,{x:-.2,z:-97.2});w.s.cases[0].phase='cell';go(.4);const S=w.folk.filter(q=>q!==a&&!['king','wolf','bandit'].includes(q.role));go(6);const L=w.hallSeats||[];w.p.posing=true;for(const q of w.folk)if(q.law?.i!=null&&w.hallSeats){const p=w.hallSeats[q.law.i%w.hallSeats.length];q.x=p[0];q.z=p[1];q.route=[]}for(const q of w.folk)if(q.law?.as==='officer')Object.assign(q,{x:-1.25,z:-97.1,route:[]});else if(q.law?.as==='herald')Object.assign(q,{x:-1.5,z:-99.2,route:[]});Object.assign(a,{x:-.2,z:-97.2,route:[]});c.met='summon';go(3);V={eye:v(3.2,w.land.floor(0,-93)+3.1,-91.5),target:v(-.4,w.land.floor(0,-93)+.8,-98.4),fov:66}}
     else if(what==='cell'){w.warp(-9,-103.4,-PI/2,.1);go(.1);Object.assign(a,{x:-12.4,z:-104});c.phase='jail';c.until=1e9;go(2);V={eye:v(-9.4,w.land.floor(-10,-103.6)+1.75,-103.2),target:v(-12.6,w.land.floor(-10,-103.6)+1.0,-103.9),fov:62}}
     else{if(what!=='empty'){c.phase='march';c.dieAt=gameHours(w.s);const p=onScaffold(w.land,.35,0);Object.assign(a,{x:p.x,z:p.z,y:p.y});go(.6);c.met='march';c.t=-1e4+w.s.time;go(.5);for(const q of w.folk)if(q.law?.i!=null){const per=9,ring=Math.floor(q.law.i/per),u=((q.law.i%per+.5)/per-.5)*2.5,R=3.9+ring*1.15;Object.assign(q,{x:J.x+1.2+Math.cos(u)*R,z:J.z+Math.sin(u)*R*1.15,route:[]})}else if(q.law&&q!==a){const p=onScaffold(w.land,...({priest:[-.35,1.25],herald:[-.7,-1.2]}[q.law.as]||[-.55,.6]));Object.assign(q,{x:p.x,z:p.z,route:[]})}go(what==='drop'?42:9)}else{w.s.cases=[];a.law=null;a.bound=0}const y=w.land.base(J.x,J.z);V=what==='empty'?{eye:v(J.x+6.5,y+2.6,J.z+6),target:v(J.x,y+1.9,J.z),fov:56}:{eye:v(J.x+8.2,y+3.0,J.z-6.4),target:v(J.x+.4,y+1.6,J.z+.2),fov:62}}
     drawWorld(w,r,V);drawWorld(w,r,V);return [c.phase,w.folk.filter(q=>q.law).length,a.hp,r.calls,r.gl.getError()]}
    // Painted arms in use: steel_<0 sword, 1 axe, 2 soldier>: held by people, and lying about.
    if(n==='steel'){w.p.mount=false;w.s.safe=true;w.s.clock=11;w.folk=[];w.warp(33,66);const gy=w.land.floor(33,61),q={eye:v(33,gy+1.5,64.3),target:v(33,gy+1.0,61),fov:62},who=[['wayfarer',0,0],['wayfarer',0,1],['wayfarer',0,2],['wayfarer',1,0],['soldier',0,0]]
     const old=r.end;r.end=function(){who.forEach(([role,wield,tier],i)=>{const x=33+(i-2)*.92,a={id:'x'+i,role,x,z:61,y:gy,yaw:.35,hp:100,seed:1,action:role==='soldier'?'idle':'walk',gait:0,stride:0,speed:0,stepLength:0,duration:1,start:0,drawn:1,wield:role==='soldier'?null:wield,blade:tier?swordMesh(tier):null,foe:1},k=pose(a,2,()=>gy);r.draw(bodyAt(role,2,k.hold),skinFor(a,k.bones,looks[role].build),v(x,gy+1,61),2,1);for(const it of k.items)r.draw(it.mesh,it.matrix,v(x,gy+1,61),2)})
      for(const [m,x,z] of [[swordMesh(0),31.6,62.6],[swordMesh(2),32.5,62.7]])r.draw(m,at(v(x,gy+.04,z),0,0,-1.57).multiply(at(v(),1.57)),v(x,gy,z),2);r.end=old;old.call(r)};drawWorld(w,r,q,0);return [r.calls,r.gl.getError()]}
    // Places outside the villages: spot_<name>_<hour>
    // The serpent of Saltmere: nerith_<act>_<part 0-9>_<me|wide>
    if(n==='nerith'){
      const [,act,part,from='me']=name.split('_'),X=165;w.p.mount=false;w.s.clock=22;w.s.night=true;w.s.nerith='sworn';w.warp(docks[2].x0+1.6,4,PI/2,-.12);w.p.hp=1e6;let b=null
      for(let k=0;k<900&&!(b=nerithOf(w));k++)w.step(1/60);const go=u=>{b.act=act;b.from=b.head.clone();b.actAt=w.s.time;b.actTill=w.s.time+3;b.done=false;b.dir=1;b.shots=0;if(act==='held')b.wood=true}
      for(let k=0;k<200;k++)w.step(1/60);b.next=1e9;for(let k=0;k<120;k++)w.step(1/60);if(act!=='sway'){go();for(let k=0;k<180*(+part/10);k++){w.p.hp=1e6;w.step(1/60)}}
      const q=from==='wide'?{eye:v(docks[2].x0-7,3.4,-7.5),target:v(docks[2].x1+1,2.4,4),fov:44}:null
      drawWorld(w,r,q,1);return [+b.head.y.toFixed(1),r.calls,r.tris,r.gl.getError(),0]
    }
    if(n==='spot'){
      const S={muster:[[8.6,1.8,-66.4],[-1,1.2,-77]],anvil:[[-81.2,1.75,7.6],[-87.4,1.1,13]],butcher:[[-80.6,1.75,24.6],[-86,1.1,21]],sky:[[60,1.7,7],[75,16,-20]],woodE:[[-62,1.6,2],[-40,3.6,1]],woodNW:[[-60,1.6,8],[-76,3.4,-8]],woodNE:[[-58,1.6,12],[-44,4,-6]],sky2:[[60,1.7,7],[40,14,30]],lake:[[76.3,1.7,-66.5],[56,1.6,-52]],lakelow:[[74,0,-53],[58,2.2,-54]],falls:[[67.5,1.75,-27.6],[61.5,1.3,-39]],fallslow:[[66.8,.9,-31],[61,1.6,-39]],farm:[[60,2.8,7],[44,2.7,12]],barn:[[58,2,19.5],[45,3.6,24]],mill:[[59,1.6,21],[64,5.4,33]],field:[[56.5,1.6,3],[74,2.6,14]],hut:[[-45.5,1.6,-5.4],[-50,2.7,-15]],mere:[[74,2.2,-49],[86,4,-56]],watch:[[93.5,2,56],[98,20.5,46]],hill:[[78,3,30],[98,16,46]],river:[[79,1.9,-18.5],[60,-.6,-25.6]],ford:[[84,1.7,-24],[60,.4,-28]],valley:[[92.5,2.4,40.5],[60,1.6,14]],meadow:[[34,1.5,36],[52,1.6,46]],birch:[[31,1.6,-9],[36,3,-17]],heath:[[84,1.8,52],[98,12,46]],garden:[[53.5,1.6,15],[44,1.8,9]],bank:[[70,1.5,-45.5],[58,2.5,-52]],court:[[0,1.7,-87.6],[0,2.6,-104]],court2:[[-1.6,2.6,-102.6],[1.6,2.4,-88]],court3:[[-3.9,2.3,-88.4],[2.6,3.4,-103]],court4:[[-1.6,1.7,-96.4],[4.6,2.6,-95.4]],court5:[[0,1.7,-98.6],[0,2.9,-104.3]],court6:[[6.9,7,-88.6],[-2,3.2,-102]],court7:[[-.9,1.7,-94],[.6,9.6,-99]],court8:[[1.4,1.8,-100.4],[-5.4,3.6,-104]],kitchen:[[-6.6,1.7,-94.6],[-11.5,1.1,-88]],dining:[[-6.5,1.75,-100.2],[-12.6,1.5,-95.2]],dining2:[[-7.3,1.7,-93.2],[-10.6,1.35,-98.6]],dining3:[[-12.6,1.7,-93.2],[-7.4,1.7,-99]],cook:[[-7.6,1.7,-91.4],[-12.5,1.4,-88]],guard:[[-7,1.7,-102.2],[-12.5,1.2,-103.4]],library:[[13.4,1.7,-94.4],[8,1.4,-88.5]],chamber:[[6.7,1.75,-102.4],[12.6,1.3,-97.3]],chamber2:[[13.6,1.75,-96.4],[9.2,1.2,-104.4]],library2:[[6.7,1.75,-87],[12.4,1.5,-93.4]],library3:[[12.6,1.75,-87.6],[7.2,1.5,-93.4]],cook2:[[-6.6,1.75,-91.6],[-12.2,1.6,-86.8]],cook3:[[-13.6,1.75,-87.4],[-8,1.5,-88]],arch:[[-1,1.7,-93],[-5.7,2,-90.5]],lane:[[-81.4,1.7,6],[-82.6,3,30]],lane2:[[-79.6,1.8,31],[-90,3,12]],lane3:[[-82.5,1.7,30],[-83.4,4.5,48]],forge:[[-83.5,1.7,5],[-90,2,9.5]],inn1:[[-1.5,1.8,9],[8,3.2,2]],inn2:[[1.5,1.7,-4],[8,3,3.5]],hall1:[[6.6,1.7,5.6],[13,1.1,1]],hall2:[[13.2,1.7,3.6],[8,1,3]],hall3:[[9.4,1.7,-1.5],[14,1.2,6.4]],cellar:[[18.2,1.7,8.2],[14.8,-1.5,4.8]],west:[[1.5,1.8,14],[-10,1.8,14]],south:[[-1,2.2,9],[8,2.4,22]],nave1:[[-83.2,1.7,44.4],[-83.2,1.6,52]],cosy1:[[-86.8,1.7,24.6],[-91,1,22.6]],joan:[[-9,1.7,-91.4],[-10.7,1.2,-88.5]],lucan:[[11.6,1.7,-90.4],[9.9,1.2,-92.6]],hugh:[[.6,1.7,-91],[2,1.3,-88.4]],high:[[-50,2.6,-91],[-70,2.5,-104]],high2:[[-58,1.7,-103],[-78,3.4,-102]],high3:[[-72,1.7,-104.5],[-64,3,-117]],high4:[[-73,1.8,-99],[-66.5,2.6,-88]],highpath:[[-23,1.8,-70.8],[-36,7,-79]],hightop:[[-46,14,-84],[-68,0,-103]],gate:[[1.5,1.7,-74],[0,5,-90]],sea1:[[141.5,1.6,5.4],[138.4,2.4,-2.7]]}[t.startsWith('in-')?'':t]
      const [h,...rest]=name.split('_').slice(2);w.p.mount=false;w.s.safe=true;if(h&&+h){w.s.clock=+h;w.s.night=+h>20||+h<5.7}
      let e=S?v(...S[0]):null,g=S?v(...S[1]):null;if(e){const q=w.land.wet(e.x,e.z);e.y=q&&S[0][1]===0?q.y+.55:e.y+w.land.floor(e.x,e.z);if(/^(court\d?|dining.*|cook\d?|kitchen|guard|library\d?|chamber\d?|lane\d?|muster|anvil|butcher|forge|gate|arch|joan|lucan|hugh|high.*)$/.test(t))g.y+=w.land.floor(e.x,e.z)}
      if(!S){const o=w.town.rooms.find(o=>o.id===t.replace('in-',''));e=xf(o.mat,v(.35,1.66,o.type==='barn'?3.3:o.type==='mill'?1.6:1.85));g=xf(o.mat,v(rest[0]==='l'?-1.6:rest[0]==='r'?1.6:0,.95,-1.2))}
      w.warp(e.x,e.z);w.p.eye.copy(e);if(!S){for(let k=0;k<4;k++)w.step(1/60)}else {const q=/^(court\d?|dining.*|cook\d?|kitchen|guard|library\d?|chamber\d?|arch)/.test(t)?'royal':0;if(t==='gate'){const d=w.doors.find(d=>d.room.id==='royal');d.held=-1}for(let k=0;k<(t==='gate'?90:/^(muster|anvil|butcher|library3|cook2|court)$/.test(t)?420:30);k++)w.step(1/60,{},t==='gate'||k<29)}
      const t0=performance.now();drawWorld(w,r,shown={eye:e,target:g,fov:S?62:76},S?(+h>20||+h<5?1:0):0)
      return [Math.round(t0-a),Math.round(performance.now()-t0),r.calls,r.tris,r.gl.getError()]
    }
    // Scenes of force, fire and falling bodies. act_<scene>_<seconds>
    if(n==='act'){
      const kind=t,sec=+(name.split('_')[2]||1),look=p=>{const e=w.p.eye;w.p.yaw=Math.atan2(p.x-e.x,p.z-e.z);w.p.pitch=-Math.atan2(p.y-e.y,Math.hypot(p.x-e.x,p.z-e.z));w.updateLook()},run=(s,i={})=>{for(let k=0;k<s*60;k++)w.step(1/60,i)}
      w.p.mount=false;w.s.safe=true;w.s.magic=true;w.s.chimed=true;w.p.view=0;let night=0
      const inn=w.town.rooms.find(o=>o.id==='inn'),into=(a,b)=>{const p=xf(inn.mat,v(...a));w.warp(p.x,p.z);look(xf(inn.mat,v(...b)))}
      if(kind.startsWith('burn')){
        w.warp(10,33,PI*.8,.06);w.p.tool=2;const L=w.land,f=(x,z)=>L.floor(x,z)
        for(const [k,x,z] of [['barrel',13,28],['barrel',13.8,28.4],['crate:0.7',12.2,27.5],['crate:0.8',14.4,27.6]])spawn(w,k,v(x,f(x,z)+(k==='barrel'?.5:.36),z))
        if(kind==='burnnight'){w.s.clock=.02;w.s.night=true;night=1}
        look(v(12.6,f(12.6,28.6)+.4,28.6));w.p.swing={born:w.s.time,length:.68,tool:2,hit:false};run(sec)
      }
      if(kind==='force'){into([.4,0,1.7],[-1.5,.75,-1]);w.p.tool=4;w.hit();run(sec)}
      if(kind==='rot'){
        // act_rot_<hours>: a man and a stag, that long dead.
        w.warp(37.5,34);w.s.clock=10;const L=w.land,a=w.folk.find(a=>a.id==='bram');Object.assign(a,{x:36.2,z:31.4,y:L.floor(36.2,31.4),yaw:.6});w.damage(a,300,'timber',false,v(a.x,a.y+1.2,a.z),v(1,0,-1))
        w.beasts=[];const b={kind:'stag',x:38.6,z:31.2,yaw:1.4,y:L.floor(38.6,31.2)};const o=w.dropCarcass(b,.1);o.wx=3;o.wz=1.5;run(3);a.fall.died-=sec;o.died-=sec;w.warp(37.4,33.9);look(v(37.4,L.floor(37.4,31.2)+.15,31.2));w.beasts=[]
      }
      if(kind==='wreck'){into([.3,0,1.6],[.2,.4,-.4]);const bits=['barrel','chair','jug','crate:0.7'].map((k,i)=>spawn(w,k,xf(inn.mat,v(-.75+i*.5,.6,-.35+.2*(i%2)))));for(const b of bits)shatter(w,b,v(.4,.2,0));run(sec)}
      if(kind==='door'){const o=w.town.rooms.find(o=>o.id==='farm'),d=w.doors.find(d=>d.room===o),p=xf(o.mat,v(.3,0,6.1));w.warp(p.x,p.z);look(xf(o.mat,v(0,1.2,0)));d.held=-1;run(sec)}
      if(kind.startsWith('house')){
        // act_house-<id>_<n>: n wounds in the front wall, or fire, or a ruin.
        const id=kind.split('-')[1],how=kind.split('-')[2],o=w.town.objects.find(o=>o.id===id),R=rooms[o.type],p=xf(o.mat,how==='in'?v(0,0,-.2):how==='close'?v(R.w*.5,0,R.d+3):v(1.2,0,R.d+7.5));w.warp(p.x,p.z);look(xf(o.mat,v(0,2.4,0)))
        if(how==='fire'){torch(w,o,xf(o.mat,v(1.5,1,R.d)),'x');torch(w,o,xf(o.mat,v(1.5,1,R.d)),'x')}else if(how==='ruin')collapse(w,o,v(0,0,1));else{breach(w,o,v(R.w*.62,1,R.d),.95,null,w.forward.clone().multiplyScalar(1));breach(w,o,v(-R.w*.55,2.5,R.d),.6,null,w.forward)}
        run(sec);look(xf(o.mat,how==='in'||how==='close'?v(R.w*.62,1.15,R.d):v(0,how==='ruin'?.8:2,0)));if(+(name.split('_')[3]||0)>0){w.s.clock=22;w.s.night=true;night=1}
      }
      if(kind==='charge'){into([.4,0,1.7],[-1.5,.75,-1]);w.p.tool=4;w.hit();run(.18)}
      if(kind==='grasp'){into([.2,0,1.5],[.4,.9,-1]);const b=spawn(w,'barrel',xf(inn.mat,v(.5,.56,-.6)));w.p.tool=6;look(b.c);w.step(1/60);w.impact(6);w.p.pitch=-.02;run(sec)}
      if(kind==='aim'){into([-.7,0,-.6],[-2.2,.9,-2.1]);w.p.tool=0;run(.1)}
      if(kind.startsWith('storm')){
        const all=['edric','tomas','hale'].map(id=>w.folk.find(a=>a.id===id));w.s.clock=11;if(kind==='stormnight'){w.s.clock=.02;w.s.night=true;night=1}
        w.warp(.7,13,PI,.03);w.folk=all;all.forEach((a,i)=>Object.assign(a,{x:[.4,3.2,-1.6][i],z:[7.4,5.6,3.4][i],yaw:0}));for(const a of all)a.y=w.land.floor(a.x,a.z);w.p.tool=7;w.p.mana=100
        for(let k=0;k<20;k++){w.step(1/60);all.forEach((a,i)=>Object.assign(a,{x:[.4,3.2,-1.6][i],z:[7.4,5.6,3.4][i],yaw:0}))}
        w.s.law=1;w.hit();for(let k=0;k<sec;k++){w.halt=0;w.step(1/60)}
      }
      if(kind.startsWith('tree')){
        w.warp(...(kind==='treeopen'?[1.5,57]:[-38,33]),-2.4,-.05);w.s.clock=11;if(kind==='treenight'){w.s.clock=.02;w.s.night=true;night=1}w.step(1/60);w.air.rain=0
        const o=[...w.wilds.trees.values()].filter(o=>!o.felled&&Math.hypot(o.x-w.p.x,o.z-w.p.z)>8).sort((a,b)=>Math.hypot(a.x-w.p.x,a.z-w.p.z)-Math.hypot(b.x-w.p.x,b.z-w.p.z))[0]
        kindleTree(w,o,null);look(v(o.x,o.y+3.4,o.z));run(sec);look(v(o.x,o.y+3.4,o.z))
      }
      // act_grave-<clear|level|fence|dig|march|tribute|speak|after>_<seconds*10>
      if(kind.startsWith('grave')){
        const what=kind.split('-')[1];w.s.graves=w.s.graves.filter(g=>!g.early);w.p.mount=false;w.s.safe=true;w.p.armed=false;w.p.tool=0;w.warp(0,30);w.s.clock=9;w.s.weather={kind:'clear',until:1e9,count:0}
        const get=id=>w.s.actors.find(a=>a.id===id),a=get('edric')||get('maud'),b=w.folk.filter(b=>b!==a&&b.hp>0&&Math.hypot(b.x-a.x,b.z-a.z)<40)[0]||get('wat'),put=(a,x,z,y0)=>Object.assign(a,{x,z,yaw:y0,y:w.land.floor(x,z),route:[],action:'idle',actionLocked:false,seat:-1});put(a,.6,9,0);put(b,.6,4.5,0);w.damage(a,300,'timber',false,v(a.x,a.y+1.2,a.z),v(0,0,1))
        const is=(q,f)=>({clear:f?.stage===0&&q.phase==='clear'||f?.stage===1,level:f?.stage===2&&f.k>.35,fence:f?.stage===3&&f.k>.5,dig:q.phase==='dig'&&q.depth>.6,march:q.leave!=null&&w.s.time-q.leave>14,tribute:q.flowers>4,speak:q.phase==='speak'}[what])
        let q=null;for(let t=0;t<60*900;t++){w.step(1/60);w.s.clock=Math.min(w.s.clock,15);q=w.s.burials?.[0]||q;const f=q&&w.s.fields?.[q.yard];if(q&&is(q,f)||w.s.graves.some(g=>g.id===a.id))break}for(let t=0;t<sec*60;t++)w.step(1/60)
        const f=w.s.fields[q.yard],m=w.folk.filter(b=>b.duty===q.id),c=what==='march'&&m.length?{x:m.reduce((s,b)=>s+b.x,0)/m.length,z:m.reduce((s,b)=>s+b.z,0)/m.length}:what==='dig'||what==='speak'||what==='after'?{x:f.x-1,z:f.z-1}:{x:f.x,z:f.z},R=what==='dig'||what==='speak'?6:what==='march'?9:11
        let P=null;for(let i=0;i<24&&!P;i++){const e=.6+i*.7,x=c.x+Math.sin(e)*R,z=c.z+Math.cos(e)*R;if(w.space.free(x,z,.5)&&w.space.line(v(x,w.land.floor(x,z)+1.7,z),v(c.x,w.land.floor(c.x,c.z)+1.3,c.z),.1,null,true))P=[x,z]}P??=[c.x,c.z+R];w.warp(P[0],P[1]);w.step=()=>{};look(v(c.x,w.land.floor(c.x,c.z)+.6,c.z))
      }
      // act_corpse-<body|half|bones|walls>_<hours since death>
      if(kind.startsWith('corpse')){
        const what=kind.split('-')[1],a=w.s.actors.find(a=>a.id==='orr');w.warp(0,30);w.folk=[];w.s.clock=11;const p=plot(w,'salt'),f=w.s.fields[p.yard];finish(w,f);a.hp=0;a.buried=true;a.diedAt=gameHours(w.s)-(+name.split('_')[2]||0);w.s.graves.push({...p,id:a.id,name:a.name,day:1,flowers:0,kin:[]});mound(w,p.yard,p.slot);const k=graveSpot(p.yard,p.slot)
        w.warp(k.x+1.1,k.z+1.9,PI+.4,.5);w.p.armed=false;w.p.tool=0;if(what==='walls'){w.s.graves=[];trench(w,p.yard,p.slot,1)}else for(let i=0;i<(what==='half'?14:26);i++){spadeful(w,k.x,k.z-.7+.35*(i%5),PI/2*(i%2?1:-1)+PI/2);for(let j=0;j<30;j++){w.beasts=[];w.step(1/60)}}
        w.step=()=>{};look(v(k.x,f.y-.7,k.z-.1))
      }
      // act_wear-<usual|robe|plate|shirt|bare|fur>[-front]_<n>, act_coat_<s*10>
      if(kind.startsWith('wear')||kind==='coat'){
        const [,what,front]=kind.split('-');w.warp(57,33.4,PI,.1);w.s.clock=10;w.folk=[];w.beasts=[];w.p.mount=false;w.p.armed=false;w.p.tool=0;w.p.view=1;const c=wearing(w.s)
        if(what==='robe')Object.assign(c,{outer:'robe',scarf:0,gloves:0,dye:{cape:2,shirt:9,outer:4,legs:7}});if(what==='plate')Object.assign(c,{outer:'plate',dye:{cape:2,shirt:2,outer:2,legs:7}});if(what==='shirt')Object.assign(c,{outer:'none',cape:0,scarf:0,gloves:0,dye:{cape:0,shirt:9,outer:1,legs:6}});if(what==='bare')Object.assign(c,{outer:'none',cape:0,scarf:0,gloves:0,shirt:0});if(what==='fur')Object.assign(c,{fur:1,scarf:0,dye:{cape:3,shirt:6,outer:6,legs:8}})
        const go=n=>{for(let k=0;k<n;k++){w.halt=0;w.beasts=[];w.step(1/60)}};go(5);if(kind==='coat'){toggle(w,'cape');go(sec*60|0);const y=w.land.floor(w.s.coat.x,w.s.coat.z);w.coatSheet=null;for(let k=0;k<30;k++){drawCoat(w,{cam:{position:v(w.s.coat.x,y+2,w.s.coat.z)},draw(){}});w.s.time+=.05}w.step=()=>{};drawWorld(w,r,{eye:v(w.s.coat.x+1.4,y+1.5,w.s.coat.z+1.6),target:v(w.s.coat.x,y+.1,w.s.coat.z),fov:50},0)}
        else{buildBody(wearRole(w.s),2);w.step=()=>{};const e=front?w.p.yaw+.5:w.p.yaw+PI-.5,y=w.p.y,sub=travellerCamera(w,1.77)?.subject;drawWorld(w,r,{eye:v(w.p.x+Math.sin(e)*2.6,y+1.35,w.p.z+Math.cos(e)*2.6),target:v(w.p.x,y+.95,w.p.z),fov:46,subject:sub},0)}
        return [0,0,r.calls,r.tris,r.gl.getError()]
      }
      // act_shovel-<carry|dig|load|toss|push>[-out]_<seconds*10>
      if(kind.startsWith('shovel')){
        const [,what,out]=kind.split('-');w.warp(57,33.4,PI,.42);w.s.clock=10;w.folk=[];w.beasts=[];w.p.mount=false;w.equip(12);if(out)w.p.view=1;const go=(n,i={})=>{for(let k=0;k<n;k++){w.halt=0;w.beasts=[];w.step(1/60,i)}};go(20)
        if(what!=='carry'){w.hit();go(what==='dig'?sec*60|0:80,{cast:what!=='dig'})}
        if(what==='toss')go(sec*60|0);if(what==='push'){go(60);go(sec*60|0,{z:1,guard:true})}
        w.step=()=>{}
      }
      // act_soil-<what>_<seconds*10>: spade holes, a crater, a pit, mud.
      if(kind.startsWith('soil')){
        const what=kind.split('-')[1],X=57,Z=30.4;w.warp(X,Z+3.1,PI,-.3);w.s.clock=10;w.folk=[];w.p.armed=false;w.p.tool=0;const go=n=>{for(let k=0;k<n;k++){w.halt=0;w.beasts=[];w.step(1/60)}};go(4);const d=w.land.dirt
        if(what==='dig'){for(let k=0;k<9;k++){spadeful(w,X-.5+.35*(k%4),Z-.3*(k>>2),PI);go(40)}go(160);spadeful(w,X,Z-.3,PI);go(sec*60|0)}
        if(what==='crater'){crater(w,X,Z-.5,1.7,.55);go(sec*60|0)}
        if(what==='trail'||what==='mud'){for(let k=0;k<16;k++)d.pour(X-1.4+k*.2,Z-.6+.25*Math.sin(k),.05,.5);go(200);if(what==='mud'){w.air.rain=1;w.air.wet=1;w.s.weather&&(w.s.weather.kind='rain');go(260)}for(let k=0;k<9;k++)d.press(X-1.3+k*.33,Z-.5+(k%2?.12:-.12),.15,.09);for(let k=0;k<30;k++)d.plough(X-1.2+k*.05,Z-.9,1,0,.35,-.05,.06);go(120)}
        w.step=()=>{};look(v(X+.3,w.land.floor(X,Z)+.1,Z+.1))
      }
      // act_decay-<set>_<hours>: the dead, that many hours later.
      if(kind.startsWith('decay')){
        const row={a:['stag','wolf','hen','fox'],b:['cow','sheep','bear','rooster'],c:['horse','boar','crow','moose']}[kind.split('-')[1]];w.warp(57,33.5,PI,.02);w.s.clock=10;w.folk=[];w.beasts=[];for(let k=0;k<4;k++)w.step(1/60);w.beasts=[]
        const all=row.map((k,i)=>{const x=54.2+i%2*4.6+(i>1?1:0),z=i<2?26.6:30;const o=w.dropCarcass({kind:k,x,z,y:w.land.floor(x,z),yaw:1.2+i,id:'d'+i},.1);o.wz=2.6;o.wx=1.4;return o});for(let k=0;k<200;k++){w.halt=0;w.beasts=[];w.step(1/60)}for(const o of all){o.died-=+name.split('_')[2];o.pose=null}w.beasts=[]
        w.step=()=>{};w.p.armed=false;w.p.tool=0;look(v(57,w.land.floor(57,28.3)+.2,28.3))
      }
      // act_herd-<set>_<seconds*10>: animals in the open, each doing one thing.
      if(kind.startsWith('herd')){
        const row={wild:[['stag'],['deer','graze'],['elk','walk'],['moose'],['bear','walk'],['fawn']],farm:[['cow','graze'],['cow','walk'],['sheep'],['sheep','graze'],['sheep','lie'],['pig','walk'],['boar','run'],['hen'],['hen','graze'],['rooster','walk'],['dog','walk'],['cat']],
         run:[['stag','run'],['deer','trot'],['horse','run'],['wolf','run'],['fox','trot'],['bear','run']],rest:[['wolf','lie'],['deer','lie'],['horse','graze'],['cow','lie'],['bear','rear'],['fox'],['dog','sit'],['wolf','howl']]}[kind.split('-')[1]]
        w.warp(57,33.5,PI,.02);w.s.clock=10;w.folk=[];for(let k=0;k<4;k++)w.step(1/60);const per=Math.ceil(row.length/2);w.beasts=row.map(([k,d='idle'],i)=>{const x=53+(i%per)*(8/(per-1||1))+(i>=per?.6:0),z=i<per?26:29.4;return {id:'x'+i,kind:k,x,z,y:w.land.floor(x,z),yaw:1.25+.25*Math.sin(i*3),home:{x,z,r:9},hp:9,seed:i*1.7,stride:sec*(d==='run'?2:1)+i*.13,gait:d==='walk'||d==='run'||d==='trot'?1:0,run:d==='run'?1:d==='trot'?.42:0,graze:d==='graze'?1:0,lie:d==='lie'?1:0,sit:d==='sit'?1:0,rear:d==='rear'?-.92:0,howlAt:d==='howl'?w.s.time-2:0,speed:0,size:1,bird:k==='hen'||k==='rooster'}})
        w.step=()=>{};w.p.armed=false;w.p.tool=0;w.s.time+=sec;look(v(57,w.land.floor(57,27.5)+.7,27.5))
      }
      // act_hrim-<act>_<percent>
      if(kind.startsWith('hrim')){
        const [,does]=kind.split('-');w.s.clock=11;w.warp(-147,-138.5,PI,.02);for(let k=0;k<20;k++)w.step(1/60);const b=w.beasts.find(b=>b.kind==='hrim');w.s.safe=true
        if(does!=='sleep'){Object.assign(b,{x:-148.2,z:-144.4+(does==='aim'?-2:0),yaw:.25,act:does,lie:0,actAt:w.s.time,actTill:w.s.time+1.5,done:false,next:1e9,way:.25});w.s.safe=false;w.p.hp=1e9;for(let k=0;k<sec*.9;k++){w.halt=0;w.step(1/60);w.p.x=-85;w.p.z=-112.5}}
        look(v(b.x,b.y+1.3,b.z));w.p.hp=100
      }
      // act_duel-<move>[-out|-block]_<percent of the swing>
      if(kind.startsWith('duel')){
        const [,move,mode]=kind.split('-'),g=w.folk.find(a=>a.id==='tomas');w.s.clock=11;w.warp(.7,13,PI,.02);w.folk=[g];w.s.law=1;Object.assign(g,{x:.72,z:11.5,yaw:0,nextStrike:1e9,guardUntil:mode==='block'?1e9:0});w.p.armed=true
        for(let k=0;k<30;k++){w.step(1/60);g.x=.72;g.z=11.5;g.yaw=0}
        w.p.swing={born:w.s.time,length:.6,tool:0,hit:mode!=='hit',move};if(mode==='out')w.p.view=1
        for(let k=0;k<sec*.36;k++){w.halt=0;w.step(1/60);g.x=.72;g.z=11.5;g.yaw=0;g.walked=false}
        if(mode==='out'){const y=w.p.y;w.halt=0;let b=performance.now();drawWorld(w,r,shown={eye:v(3.3,y+1.5,13.9),target:v(.6,y+1.05,12.4),fov:50,subject:travellerCamera(w,1.7).subject},0);return [0,Math.round(performance.now()-b),r.calls,r.tris,r.gl.getError()]}
      }
      if(kind==='flop'){const a=w.folk.find(a=>a.id==='edric');Object.assign(a,{x:4.15,z:9.7,y:w.land.floor(4.15,9.7),yaw:0});w.warp(5.9,11.2,PI*1.2);w.damage(a,200,'timber',true,v(a.x,a.y+1.3,a.z),v(0,0,-5));run(sec);look(v(4.15,.7,8.6));w.step(1/60)}
      if(kind==='hand'){w.warp(-74,4,PI/2,.05);w.p.tool=+(name.split('_')[2]||2);run(.2);if(name.split('_')[3]){w.hit();run(+name.split('_')[3])}}
      const t0=performance.now();drawWorld(w,r,null,night)
      return [Math.round(t0-a),Math.round(performance.now()-t0),r.calls,r.tris,r.gl.getError(),w.fires.size]
    }
    if(['gale','bloom','bloomcam','gust'].includes(n)){
      w.p.mount=false;w.warp(-74,4,PI/2,.347)
      w.s.safe=true;w.s.magic=true;w.s.chimed=true
      const wind=n==='gust'||n==='gale'
      w.p.view=n==='bloomcam'||n==='gust'?1:0
      w.p.tool=wind?4:5
      if(wind){
       const q=w.land.standing(-70.9,4);q.y+=.163
       w.timber.spawnLoad(q,{axis:v(0,0,1),rad:.129,len:1.81},'unclaimed')
      }
      w.hit()
      for(let i=0;i<Math.round(60*+t);i++)w.step(1/60)
      const t0=performance.now();drawWorld(w,r)
      return [Math.round(t0-a),Math.round(performance.now()-t0),r.calls,r.tris,r.gl.getError()]
    }
    if(['dig','spade','digcam','slash','hew','ember','lift','swipe','equip','gait','sprint','jog','bend','guard','guardeye','roll','banking','slide','leap','climbing','drawing','hipped','drawneye'].includes(n)){
     w.p.mount=false;w.warp(n==='bend'?-66:-74,4,Math.PI/2,.147)
     w.s.safe=true;w.s.magic=true;w.p.view=1;w.p.walkYaw=w.p.yaw
     w.p.tool=n==='hew'?1:n==='ember'?2:0
     w.p.stroll=n==='gait'||n==='bend'
     if(n==='lift'){
       let b=w.timber.spawnLoad(v(w.p.x+.784,w.p.y+.187,w.p.z),{len:1.82,rad:.126,axis:v(0,0,1)},'player')
       w.timber.hold(b)
     }
     if(['slash','hew','swipe','ember'].includes(n))w.hit()
     if(n==='spade'||n==='dig'||n==='digcam'){w.p.view=n==='dig'?0:1;w.startDig()}
     for(let j=0;j<(Math.round(60*+t)||1);j++)w.step(1/60,n==='sprint'||n==='jog'?{z:1,run:n==='sprint'}:n.startsWith('guard')?{guard:true}:n==='banking'?{z:1,run:true,lookX:j>60?1:0}:{})
     if(n==='guardeye'){const t0=performance.now();w.p.view=0;drawWorld(w,r);return [0,Math.round(performance.now()-t0),r.calls,r.tris,r.gl.getError()]}
     if(n==='roll'){const d=Math.round(60*+t);w.dodge({z:1});for(let j=0;j<d;j++)w.step(1/60)}
     if(n==='slide'){for(let j=0;j<70;j++)w.step(1/60,{z:1,run:true});w.dodge({z:1});for(let j=0;j<18;j++)w.step(1/60,{z:1,run:true})}
     if(n==='leap'){for(let j=0;j<60;j++)w.step(1/60,{z:1,run:true});w.jump();for(let j=0;j<Math.round(60*+t);j++)w.step(1/60,{z:1,run:true})}
     if(n==='drawing'||n==='hipped'||n==='drawneye'){w.p.armed=false;w.p.drawing=null;if(n!=='hipped')w.sheathe();for(let j=0;j<Math.round(60*+t);j++)w.step(1/60)}
     if(n==='climbing'){w.space.insert({id:'t',x:w.p.x+.75,z:4,minX:w.p.x+.5,maxX:w.p.x+1.6,minZ:3,maxZ:5,y0:-9,y1:w.p.y+1.35});w.jump();for(let j=0;j<Math.round(60*+t);j++)w.step(1/60)}
     if(n==='drawneye'){const t0=performance.now();w.p.view=0;drawWorld(w,r);return [0,Math.round(performance.now()-t0),r.calls,r.tris,r.gl.getError()]}
     const p=w.p
     q=travellerCamera(w,r.cam.aspect)
     if(q&&n==='jog'){const g=w.p;q.eye=v(g.x+1.5,g.y+1.72,g.z+.62);q.target=v(g.x+.1,g.y+1.42,g.z);q.fov=44}
     else if(q&&n!=='digcam'&&n!=='swipe'&&n!=='equip'&&n!=='bend'){
       q.eye=v(p.x+1.491,p.y+1.286,p.z+2.734)
       q.target=v(p.x+.264,p.y+1.119,p.z)
       q.fov=46
     }
     if(n==='gait'&&q){q.subject.wield=null}
     const t0=performance.now();drawWorld(w,r,q)
     return [Math.round(t0-a),Math.round(performance.now()-t0),r.calls,r.tris,r.gl.getError()]
    }
    if(n==='walk'||n==='cover'){
     let x=+t||-74
     w.p.mount=false;w.warp(x,4,Math.PI/2,.01)
     w.s.time=(x+74)/.956
     if(n==='cover')q=titleCamera(w,r.cam.aspect,w.s.time)
     else q=lowCamera(w,x,4,r.cam.aspect,0,{x,z:4,yaw:Math.PI/2,gait:1,stride:(x+74)/1.087,speed:.956})
    }
    if(n==='grove'||n==='glade'||n==='flowers'||n==='weald'){
      const x=+t||-74,z=4
      w.p.mount=false;w.warp(x,z,PI/2,-.051);w.s.safe=true
      const h=w.land.floor(x,z)
      if(n==='glade')q={eye:v(x,Math.max(h+.72,w.land.floor(x,z+8.19)+.596),z+8.19),target:v(x,h+3.61,z),fov:58}
      if(n==='grove')q={eye:v(x,h+1.47,z+2),target:v(x+1.7,h+3.02,z-5),fov:61}
      if(n==='flowers')q={eye:v(x,h+.286,z+.751),target:v(x+1.16,h+.237,z-2.12),fov:61}
    }
    if(['tavern','cottage','hall','home','innview','collegeview','clinicview','lodgeview','detail','meals','library','bed'].includes(n)){
     const id={innview:'inn',clinicview:'healer',collegeview:'college',detail:'inn',meals:'inn',library:'college',bed:'healer'}[n]
     let b=villageBuildings.find(o=>id?id===o.id:o.type===n)
     if(!b){b={x:site.x,z:site.z,angle:half};w.s.lodge=10;w.town.lodge()}
     let m=at(v(b.x,w.land.ground(b.x,b.z)-.011,b.z),b.angle),side=+t||0
     let out=n.endsWith('view'),lodge=n==='home'||n==='lodgeview'
     let [from,to,fov]=({
       meals:[[.52,1.433,1.77],[-1.433,.888,-.619],57],
       library:[[-.299,1.58,1.351],[1.542,1.14,-1.57],61],
       bed:[[.192,1.39,1.101],[-1.43,1.01,-.78],61],
       detail:[[-2.78,1.562,5.144],[-.1,1.76,2.446],62]
     })[n]||(out?[[side,lodge?1.69:1.832,lodge?7.6:10.2],[0,lodge?1.93:n==='collegeview'?3.266:2.786,0],51]:
       [[.133*side,1.61,lodge?1.375:n==='tavern'?2.3:2.015],[side,1.241,-.97],73])
     q={eye:xf(m,v(...from)),target:xf(m,v(...to)),fov}
     w.p.mount=false;w.warp(q.eye.x,q.eye.z);w.s.safe=true
    }
    if(n==='lane'||n==='cross'||n==='innroad'||n==='cracked'||n==='bank'){
      w.p.mount=false
      let a={lane:[[.716,1.68,9.07],[-.719,1.817,1.1]],innroad:[[-1.47,1.564,7.5],[7.96,2.45,2.44]],cross:[[-.202,1.517,-.762],[.254,2.9,-10.31]],cracked:[[.092,1.422,4.57],[0,.3,2.05]],bank:[[-1.281,.627,6.74],[-5.153,1.408,3.831]]}[n]
      q={eye:v(...a[0]),target:v(...a[1]),fov:62}
      w.warp(q.eye.x,q.eye.z,PI,.52);w.s.safe=true
      if(n==='bank'){w.s.lodge=10;w.town.lodge()}
      if(n==='cracked'){w.land.dig(0,3);w.land.dig(0,3)}
    }
    if(n==='notch'||n==='stump'){
      const tree=w.wilds.trees.get('grove4')
      w.p.mount=false;w.warp(tree.x,tree.z+1.46,PI,.228)
      const hits=n==='stump'?6:+t||1
      for(let i=0;i<hits;i++)w.timber.chop(tree,w.p)
      w.fxList.length=0
      if(n==='stump'){
        for(let i=0;i<194;i++)w.step(1/60,{},true)
      }
      q={eye:v(tree.x+.926,tree.y+(n==='stump'?1.745:1.031),tree.z+1.084),target:v(tree.x,tree.y+.633,tree.z),fov:43}
    }
    if(['wings','flyby','perch','folded','snout'].includes(n)){
      w.changeZone(2)
      const T=+t||0
      w.s.time=T
      const fly=n==='flyby'||n==='wings'
      const a=w.dragon={x:6.64,y:fly?8.49:1.065,z:-10.482,yaw:fly?1.183:-.886,flight:fly?1:0,bank:fly?.17:0,pitch:0,cry:n==='snout'?.88:.026,phase:T*4.177,beat:fly?.87:0,flinch:0,fallen:0}
      const from={flyby:[4.1,7,10.62],wings:[-6.881,.92,8.069],perch:[-4.774,1.08,3.93],folded:[-1.61,1.299,6.343],snout:[-3.39,1.406,2.517]}[n]
      const eye=v(a.x+from[0],a.y+from[1],a.z+from[2])
      const target=n==='snout'?v(a.x-1.518,a.y+.688,a.z+1.39):v(a.x-.246,a.y+.19,a.z+.117)
      q={eye,target,fov:fly?52:49}
      w.warp(eye.x,eye.z,PI,.019)
      let b=performance.now();drawWorld(w,r,q)
      return [0,Math.round(performance.now()-b),r.calls,r.tris,r.gl.getError()]
    }
    if(n==='cast'||n==='face'||n==='bust'){
      // Every character lined up on the village street, or one close up.
      const list=['orr','vale','iva','una','rin','ansel','edric','mael','bram','sera','tomas','corvin','isolde','wren','crow','marrow','tamsin','odessa','hob','jory','pip','grete']
      w.s.safe=true;w.p.mount=false
      const near=n!=='cast',spin=(+name.split('_')[2]||0)*PI/180
      const pick=near?[name.split('_')[1]]:list.slice(5*+t,5*+t+5)
      w.folk=pick.map((id,i)=>{
        const a=w.s.actors.find(q=>q.id===id)
        Object.assign(a,{zone:0,x:(i-(pick.length-1)/2)*.98,z:13.2,yaw:.14*(i-2),action:'idle',actionLocked:false,gait:0,look:null,seat:-1,carry:null,dish:null})
        if(near)a.yaw=.32+spin
        a.y=w.land.floor(a.x,a.z);return a
      })
      const h=w.land.floor(0,13.2)
      q=n==='bust'?{eye:v(.1,h+1.5,14.75),target:v(0,h+1.22,13.2),fov:46}:n==='face'?{eye:v(.12,h+1.66,14.02),target:v(0,h+1.57,13.2),fov:36}:{eye:v(0,h+1.32,17.1),target:v(0,h+.98,13.2),fov:44}
      w.warp(2,17.4,PI,0);w.s.time=.9
      let b=performance.now();drawWorld(w,r,q)
      return [0,Math.round(performance.now()-b),r.calls,r.tris,r.gl.getError()]
    }
    if(n==='evening'||n==='robbers'||n==='yard'){
      w.p.mount=false;w.s.safe=true;w.warp(-30,14);w.s.clock=n==='evening'?18.6:n==='robbers'?22:15
      w.s.night=w.s.clock>20
      for(let i=0;i<60*(n==='evening'?38:3);i++)w.step(1/60)
      const a={evening:[-.9,1.75,7.3,3.4,1.15,4.6,52],robbers:[3.4,1.9,56.2,8.4,1.2,59.3,50],yard:[-1.1,1.7,-60.2,-3.4,1.1,-62.7,46]}[n],h=w.land.floor(a[0],a[2]),g=w.land.floor(a[3],a[5])
      q={eye:v(a[0],a[1]+h,a[2]),target:v(a[3],a[4]+g,a[5]),fov:a[6]}
      const k=w.s.clock,b=performance.now();drawWorld(w,r,q,n==='robbers'?1:n==='evening'?.35:0)
      return [k,Math.round(performance.now()-b),r.calls,r.tris,r.gl.getError()]
    }
    if(['saltday','saltpier','saltnight','saltlight'].includes(n)){
      const night=n==='saltnight'||n==='saltlight';w.s.beacon=night
      w.p.mount=false;w.s.safe=true;w.warp(120,14);w.s.clock=night?20.4:11;w.s.night=night
      for(let i=0;i<60*(night?30:9);i++)w.step(1/60)
      const a={saltday:[143.4,2.7,4.6,156,1.9,5.2,60],saltpier:[186,2.1,6.3,190,1.5,2.4,56],saltnight:[156.2,2.75,4.7,150.8,1.95,.3,56],saltlight:[172,2.4,30,162,8,-50,62]}[n]
      q={eye:v(a[0],a[1],a[2]),target:v(a[3],a[4],a[5]),fov:a[6]}
      const b=performance.now();drawWorld(w,r,q,night?.92:0)
      return [w.s.clock,Math.round(performance.now()-b),r.calls,r.tris,r.gl.getError()]
    }
    if(['meadow','hill','docks2','port','quayside','beach','lamp','square2','riverroad','offshore','pier'].includes(n)){
      w.p.mount=false;w.s.safe=true
      const a={port:[124,3.4,3,150,2.2,4.4,62],meadow:[112,3.3,14,150,1.4,2,62],hill:[100,9,30,150,2,0,62],docks2:[160,2.9,-9,166,.6,2,62],quayside:[159,3.1,-1.6,186,.4,9,64],beach:[166,2.2,40,182,1.2,10,62],lamp:[149,9,-36,160,13,-60,60],square2:[160.6,2.9,3.2,146,2.3,3.4,62],riverroad:[60,3.4,-9,84,1.6,-12,62],offshore:[204,2.6,22,160,4.4,0,58],pier:[180,2.35,4.4,204,1.4,6,60]}[n]
      const h=Math.max(0,w.land.floor(a[0],a[2])-1.15),g=n==='riverroad'?w.land.floor(a[3],a[5]):0
      q={eye:v(a[0],n==='riverroad'||n==='meadow'||n==='hill'?w.land.floor(a[0],a[2])+(n==='hill'?3.2:1.7):n==='lamp'?w.land.floor(a[0],a[2])+2:a[1]+(n==='port'?h:0),a[2]),target:v(a[3],a[4]+g,a[5]),fov:a[6]}
      w.warp(a[0]-1,a[2])
    }
    if(n==='crypt')w.changeZone(1)
    if(['nave','gate','aisle'].includes(n)){
      w.changeZone(1);w.s.safe=true
      const a={nave:[.3,1.7,2.4,0,3.1,-14,66],gate:[.9,1.65,-16.4,-.2,3.5,-25.6,62],aisle:[-8.4,2.2,-3,2.4,2.7,-15,64]}[n]
      q={eye:v(a[0],a[1],a[2]),target:v(a[3],a[4],a[5]),fov:a[6]}
    }
    if(n==='clouds')w.changeZone(2)
    if(['skyline','summon','flight','windmill','arrival','tempest','skyhome'].includes(n)){
      w.changeZone(2)
      let a={skyline:[9.4,6.9,-19.5,34,7.4,-41,62],windmill:[-9,2.384,-18,-27,9.66,-35,56],flight:[-1.24,2.35,-1.28,1.077,8.331,-21.712,54],arrival:[.164,1.632,.889,0,4.77,-13.21,64],summon:[1.493,1.812,-6.95,7.4,3.431,-11,59],tempest:[1.172,1.741,-8.96,5.714,1.375,-9.884,58],skyhome:[6.898,4.846,-19.036,-2.217,2.281,-6.23,60]}[n]
      q={eye:v(a[0],a[1],a[2]),target:v(a[3],a[4],a[5]),fov:a[6]}
      w.warp(q.eye.x,q.eye.z);w.s.safe=true
      if(n==='summon'||n==='tempest')w.s.chimed=true
      if(n==='tempest')Object.assign(w.s.roost,{state:'hostile',windup:.923})
      for(let i=0;i<Math.round(+t*60);i++)w.step(1/60,{},true)
    }
    if(n==='sword'||n==='wolf'||n==='square'||n==='night'){w.p.mount=false;w.warp(0,n==='wolf'?-41.2:n==='square'?11.6:28,PI,n==='wolf'?.141:.012)}
    if(n==='night'||name.includes('moon'))w.s.night=true
    if(['fall','shock','head','leg','torso','drop'].includes(n)){
      const a=w.folk.find(b=>b.id==='edric');a.yaw=0
      w.p.mount=false;w.warp(a.x-(n==='head'||n==='torso'?0:n==='leg'?.127:.293),a.z+2,PI,n==='leg'?.493:n==='head'?.002:.24)
      if(n!=='shock')a.hp=24
      w.s.safe=true
      if(n==='drop')w.damage(a,56,'timber',false)
      else w.impact(n==='leg'?1:0)
      for(let i=0;i<Math.round(60*+t);i++)w.step(1/60,{},true)
      q={eye:v(2.1,2.63,4.1),target:v(.3,n==='shock'||+t<.38?1:.365,1.13),fov:55}
    }else for(let i=0;i<36;i++)w.step(1/60,{},true)
  }
  for(const k of ['rain','storm','fog','cloud'])if(name.split('_').includes(k)){const [st,ra,fo]={rain:[.68,.62,.3],storm:[1,1,.38],fog:[.3,0,1],cloud:[.42,0,.12]}[k];Object.assign(w.air,{storm:st,rain:ra,fog:fo,wet:ra?1:0,flash:name.includes('flash')?.8:0})}
  for(const [k,h] of [['dawn',6.6],['noon',12],['dusk',18.6]])if(name.includes(k))w.s.clock=h
  let b=performance.now()
  shown=q;drawWorld(w,r,q)
  return [Math.round(b-a),Math.round(performance.now()-b),r.calls,r.tris,r.gl.getError()]
 }
}).catch(e=>window.errorMessage=e.stack)
