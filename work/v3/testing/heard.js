// In a browser: every recording decodes, is heard at once and at a sane level; beds and music run.
import {World} from '../world'
import {Sound,cues,tread,scene} from '../sound'
import {FALLS} from '../places'
window.heard=async()=>{
 const out=[],c=new OfflineAudioContext(1,48000,48000),s=new Sound(true);s.ctx=c;await s.unpack()
 for(const k in cues){const l=s.takes[k]||[];if(l.length!==cues[k][1].length)out.push(k+': '+l.length+' of '+cues[k][1].length+' takes decode');for(const b of l){const a=b.getChannelData(0);let p=0,on=-1;for(let i=0;i<a.length;i++)p=Math.max(p,Math.abs(a[i]));for(let i=0;i<a.length&&on<0;i++)if(Math.abs(a[i])>p*.3)on=i/b.sampleRate;const heard=p*cues[k][0]*.8;if(p<.12||heard>1.05)out.push(k+' peak '+heard.toFixed(2));window.late=(window.late||[]);if(on>.12)window.late.push(k+' '+(on*1000|0)+' ms')}}
 // The live engine, moved through the world.
 const w=new World(),live=new Sound(true);live.start();await live.ready;await live.ctx.resume();const cam=(x,y,z)=>({position:{x,y,z},matrixWorld:{elements:[1,0,0,0]}}),r={},probe=live.ctx.createAnalyser();probe.fftSize=8192;live.bus.connect(probe)
 const loud=async ms=>{let sum=0,n=0;const f=new Float32Array(8192);for(let t=0;t<ms;t+=170){await new Promise(q=>setTimeout(q,170));probe.getFloatTimeDomainData(f);for(const x of f)sum+=x*x;n+=f.length}return Math.sqrt(sum/n)}
 const res={}
 for(const [name,x,y,z,zone,night,rain,rush,inside] of [['village',0,1.6,4,0,0,0,0],['night wood',-60,2,-5,0,1,0,0],['by the fall',21.4,16,-55,0,0,0,0],['lake',52,4,-45,0,0,0,0],['sea',174,3,0,0,0,0,0],['Frosthold',-128,57,-124,0,0,0,0],['rain',0,1.6,4,0,0,1,0],['broom',0,60,0,0,0,0,1],['cave',0,2,0,1,0,0,0],['inside',2,2,4,0,0,0,0,1]]){
  Object.assign(w.p,{x,z,eye:{x,y,z}});w.s.zone=zone;const T=performance.now();let at;while(performance.now()-T<2300){at=scene(w,{enclosed:inside?{}:null});live.update(cam(x,y,z),zone,night,rain,rush,at);await new Promise(q=>setTimeout(q,60))}
  res[name]=(20*Math.log10(await loud(700))).toFixed(1)+' dB: '+Object.entries(live.beds).filter(([,q])=>q.level>.02).map(([k,q])=>k+' '+q.level.toFixed(2)).join(', ')}
 w.s.zone=0;live.rest=0;const T=performance.now();while(performance.now()-T<3500){live.update(cam(0,1.6,4),0,0,0,0,scene(w,{}));await new Promise(q=>setTimeout(q,60))}
 res.music=live.playing+' at '+live.player?.currentTime.toFixed(1)+' s';if(!(live.player?.currentTime>.5))out.push('music does not play')
 const bang=live.voices;for(let i=0;i<60;i++)live.fx(['chop','tap','crack','swish'][i%4],{x:1,y:1,z:1});if(live.voices>28)out.push('too many voices')
 return {bad:out,late:window.late,res,voices:live.voices-bang}
}
