import {clamp,max,min,hypot,abs} from './core'
import {FALLS,beckAt,streamAt,snowAt,lakeR,HIGHFIRE,HOLLOW} from './places'
import {shore,river} from './layout'
import data from '../art/sounds.bin'
import {waterNow} from './flood'
import {dryness} from './ponds'
// Every sound is a recording (CC0, see art/SOUNDS-LICENSE.txt). The file starts
// with a table: for each cue its loudness and where its takes lie, then the beds
// (long recordings of wind, water, birds) and the music.
const size=new DataView(data.buffer,data.byteOffset).getUint32(0,true),table=JSON.parse(new TextDecoder().decode(data.subarray(4,4+size))),base=4+size
const bytes=([at,n])=>data.slice(base+at,base+at+n)
export const cues=table.cues
// How far the loud ones carry, in metres. Everything else fades within thirty.
const reach={kishot:110,kiblink:60,kifire:400,kibeam:200,thunder:900,boom:260,rumble:220,bell:240,howl:240,roar:190,bearroar:130,strain:80,land:80,pop:90,shatter:60,clang:60,chop:60,split:60,moo:55,baa:50,caw:80,growl:50,raise:60,zap:70,curse:140,heart:26,anvil:70,arrowhit:170,arrowsoil:130,bowloose:90,clink:60}
const FADE=2.5
// What lies underfoot.
export function tread(w,r){
 const p=w.p,s=w.s,q=!s.zone&&waterNow(p.x,p.z);if(q&&p.y<q.y-.04)return 'stepwater'
 if(s.zone)return 'stepstone'
 const o=r?.room;if(o&&abs(p.x-o.mid.x)<o.hx&&abs(p.z-o.mid.z)<o.hz)return ['court','keep','tower','school'].includes(o.type)||o.id==='royal'?'stepstone':'stepwood'
 const deck=w.land.deck(p.x,p.z);if(deck!=null&&p.y>deck-.3)return p.x<0&&p.z<-60?'stepstone':'stepwood'
 return snowAt(p.x,p.z)>.4?'stepsnow':'step'
}
// What can be heard at this place, for the beds and the music.
export function scene(w,r){
 const p=w.p.eye||w.p,z=w.s.zone,inside=!!r.enclosed,near=(q,f)=>max(0,1-hypot(p.x-q.x,p.z-q.z)/f)
 if(z)return {inside:false,cold:0,town:false}
 const s=streamAt(p.x,p.z),b=beckAt(p.x,p.z),brook=min(s?s.d-1:99,b?b.e:99),bank=abs(p.z-river(p.x))-4.6
 return {inside,cold:snowAt(p.x,p.z),storm:w.air?.storm||0,high:clamp((p.y-28)/60),
  brook:max(clamp(1-max(0,brook)/11)*.9*(1-dryness('beck')),clamp(1-max(0,bank)/16)*.5*clamp(1-max(0,p.y-8)/14)*(1-dryness('river'))),
  sea:max(clamp((p.x-shore(p.z)+38)/38)*.9,clamp(1.5-lakeR(p.x,p.z))*.25)*clamp(1-max(0,p.y-20)/50),
  fire:max(near(HIGHFIRE,13),near(HOLLOW,9),inside?.3:0),
  town:hypot(p.x,p.z)<30||hypot(p.x-150,p.z)<42||hypot(p.x+52,p.z-24)<22||hypot(p.x-HIGHFIRE.x,p.z-HIGHFIRE.z)<24}
}
export class Sound{
 constructor(enabled,tunes=true){this.enabled=enabled;this.tunes=tunes;this.eye=null;this.takes={};this.last={};this.beds={};this.voices=0}
 get now(){return this.offline?this.captureTime:this.ctx.currentTime}
 start(offline=null){
  if(!this.enabled||!window.AudioContext)return
  if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});if(this.player&&this.playing)this.player.play().catch(()=>{});return}
  try{
   this.offline=!!offline;const c=this.ctx=offline||new AudioContext(),bus=this.bus=c.createGain(),soft=c.createDynamicsCompressor()
   // A gentle limiter: a falling tower may be loud, never harsh.
   soft.threshold.value=-9;soft.knee.value=8;soft.ratio.value=8;soft.attack.value=.003;soft.release.value=.2
   bus.gain.value=.8;bus.connect(soft);soft.connect(c.destination);this.soft=soft
   this.ready=this.unpack()
  }catch(e){this.enabled=false}
 }
 // Short recordings are decoded a few at a time, the most common ones first.
 async unpack(){
  const c=this.ctx,first=['step','hoof','select','swish','chop','thump','creak'],order=[...first,...Object.keys(cues).filter(k=>!first.includes(k))]
  const work=order.flatMap(k=>cues[k][1].map(q=>[k,q])),one=async()=>{while(work.length){const [k,q]=work.shift();try{const b=await c.decodeAudioData(bytes(q).buffer);(this.takes[k]??=[]).push(b)}catch(e){}}}
  await Promise.all([one(),one(),one()])
 }
 // A second way out for what is heard, for the recorder (recorder.js).
 tap(){if(!this.ctx||this.offline||!this.soft)return null;this.out??=this.ctx.createMediaStreamDestination();this.soft.connect(this.out);return this.out.stream}
 untap(){try{this.out&&this.soft.disconnect(this.out)}catch{}}
 quiet(){if(this.ctx)this.ctx.suspend().catch(()=>{});this.player?.pause()}
 toggle(){this.enabled=!this.enabled;if(this.enabled)this.start();else this.quiet()}
 fx(type,where){
  const c=this.ctx,takes=this.takes[type];if(!this.enabled||!c||!takes?.length||!this.offline&&c.state!=='running')return
  const t=this.now,old=this.last[type];if(old&&t-old.t<.045||this.voices>26)return
  let range=1,pan=0,d=0
  if(this.eye&&where){
   const dx=where.x-this.eye.x,dy=where.y-this.eye.y,dz=where.z-this.eye.z,far=reach[type]||29;d=hypot(dx,dy,dz);if(d>far)return
   range=1/(1+(d/max(4.77,far/6))**2);if(d>.9)pan=clamp((dx*this.right.x+dy*this.right.y+dz*this.right.z)/d,-.85,.85)
  }
  // Never the same take twice running, and never quite the same pitch.
  let n=Math.random()*takes.length|0;if(takes.length>1&&n===old?.n)n=(n+1)%takes.length;this.last[type]={t,n}
  const s=c.createBufferSource(),g=c.createGain();let out=g;s.buffer=takes[n];s.playbackRate.value=.95+.1*Math.random();g.gain.value=cues[type][0]*range*(.9+.2*Math.random())
  s.connect(g)
  if(d>14){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=15000/(1+(d-14)/28);out.connect(f);out=f}
  if(pan&&c.createStereoPanner){const q=c.createStereoPanner();q.pan.value=pan;out.connect(q);out=q}
  out.connect(this.bus);this.voices++;s.onended=()=>{this.voices--;s.disconnect();g.disconnect();if(out!==g)out.disconnect()};s.start(t)
 }
 // A bed repeats without a seam: each run fades in while the one before fades out.
 bed(name,level,t){
  const c=this.ctx,q=this.beds[name]??={gain:null,buffer:null,next:0,idle:0};level=clamp(level)
  if(level>.012&&!q.buffer&&!q.busy){q.busy=true;c.decodeAudioData(bytes(table.beds[name][1]).buffer).then(b=>{q.buffer=b;q.busy=false;q.next=0}).catch(()=>{})}
  if(!q.buffer)return
  if(!q.gain){q.gain=c.createGain();q.gain.gain.value=0;q.gain.connect(this.bus)}
  if(abs((q.level??-1)-level)>.004){q.level=level;q.gain.gain.setTargetAtTime(level,t,.5)}
  if(level>.012){q.idle=t
   if(t>=q.next-.25){const at=max(t,q.next),D=q.buffer.duration,s=c.createBufferSource(),e=c.createGain();s.buffer=q.buffer;s.connect(e);e.connect(q.gain)
    const up=Float32Array.from({length:24},(_,i)=>Math.sin(i/23*Math.PI/2));e.gain.setValueCurveAtTime(up,at,FADE);e.gain.setValueCurveAtTime(up.slice().reverse(),at+D-FADE-.02,FADE);s.start(at);s.onended=()=>{s.disconnect();e.disconnect()};q.next=at+D-FADE-.02}
  }else if(t-q.idle>25){q.gain.disconnect();delete this.beds[name]}
 }
 // A sound that lasts as long as its cause: the great beam, and what it does where it strikes. It is there at
 // once, follows every change, and has no seam: the piece that is repeated was closed to a ring when it was made.
 sustain(name,level,where,far=90){
  const c=this.ctx,t=this.now,L=table.loops?.[name];if(!L||!c)return;const q=(this.lasting??={})[name]??={level:0}
  if(level>.01&&!q.buffer&&!q.busy){q.busy=true;c.decodeAudioData(bytes(L[1]).buffer).then(b=>{q.buffer=b;q.busy=false}).catch(()=>{})}
  if(where&&this.eye){const d=hypot(where.x-this.eye.x,where.y-this.eye.y,where.z-this.eye.z);level*=d>far?0:1/(1+(d/(far*.3))**1.6)}
  if(!q.buffer)return;if(!q.gain){if(level<=.01)return;q.gain=c.createGain();q.gain.gain.value=0;q.gain.connect(this.bus)}
  if(level>.01&&!q.source){const s=q.source=c.createBufferSource();s.buffer=q.buffer;s.loop=true;s.loopStart=.12;s.loopEnd=.12+L[0];s.connect(q.gain);s.start(t,.12+Math.random()*L[0]*.8)}
  if(abs(level-q.level)>.01){q.gain.gain.cancelScheduledValues(t);q.gain.gain.setTargetAtTime(level,t,level>q.level?.03:.11);q.level=level}
  if(level<=.01){q.off??=t;if(q.source&&t-q.off>1){q.source.stop();q.source.disconnect();q.source=null}}else q.off=null
 }
 // Music comes and goes: a piece, then a while of nothing but the country.
 music(want,t){
  if(this.offline)return
  if(!this.player){
   const a=this.player=new Audio();this.volume=this.ctx.createGain();this.volume.gain.value=0;this.ctx.createMediaElementSource(a).connect(this.volume);this.volume.connect(this.bus)
   a.onended=()=>{this.playing=null;this.rest=this.ctx.currentTime+45+50*Math.random()};this.rest=t+7
  }
  if(!this.tunes)want=null
  if(this.playing&&want!==this.playing){
   this.wrong??=t;if(t-this.wrong>(this.tunes?5:.1)&&!this.fading){this.fading=t;this.volume.gain.setTargetAtTime(0,t,1.1)}
  }else if(!this.fading)this.wrong=null
  if(this.fading&&t-this.fading>4.5){this.player.pause();this.playing=this.fading=this.wrong=null;this.rest=t+4}
  if(!this.playing&&want&&t>this.rest){
   this.playing=want;this.wrong=null;if(this.url)URL.revokeObjectURL(this.url);this.url=this.player.src=URL.createObjectURL(new Blob([bytes(table.music[want][1])],{type:'audio/ogg'}))
   this.volume.gain.setTargetAtTime(want==='hearth'?.3:.24,t,1.2);this.player.play().catch(()=>{this.playing=null;this.rest=t+20})
  }
 }
 update(cam,zone,night,rain=0,rush=0,at={}){
  const c=this.ctx,p=this.eye=cam.position,e=cam.matrixWorld.elements;this.right={x:e[0],y:e[1],z:e[2]}
  if(!this.enabled||!c||!this.offline&&c.state!=='running')return
  const ray=at.ray;this.sustain('beamrun',ray?.72:0,ray?.a);this.sustain('beamhit',ray?.hit?1:0,ray?.b,130)
  const t=this.now;if(t<(this.due||0))return;this.due=t+.12
  let near=0;if(!zone&&!(dryness('beck')>.5))for(const f of FALLS){const d=hypot(p.x-f.x-f.dx*f.out,p.y-clamp(p.y,f.foot,f.top),p.z-f.z-f.dz*f.out);near=max(near,f.size/(1+(d/8)**1.7)-.03)}
  const {inside,cold=0,storm=0,high=0,brook=0,sea=0,fire=0,town}=at,shut=inside?.25:1,day=night?0:1
  this.bed('wind',zone===1?0:(zone===2?.4:.28+.2*high+.3*storm)*shut*(1-.6*cold),t)
  this.bed('gusts',zone?0:(.5*cold+.35*storm*(1-cold))*shut,t)
  this.bed('birds',zone||rain>.15?0:day*.5*(1-cold)*shut*(town?.7:1),t);this.bed('night',zone||rain>.15?0:(1-day)*.38*(1-cold)*shut,t)
  this.bed('rain',rain*.75,t);this.bed('fall',near*.8*(inside?.3:1),t);this.bed('beck',max(0,brook-near*.5)*.55*shut,t);this.bed('sea',sea*.55*shut,t)
  this.bed('flight',.8*rush*rush,t);this.bed('cave',zone===1?.42:0,t);this.bed('fire',fire*.6,t)
  this.music(zone===1?null:zone===2?'road':inside?'hearth':night?'night':town?'town':'road',t)
 }
}
