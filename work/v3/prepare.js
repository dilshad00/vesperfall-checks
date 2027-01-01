import {hypot,sin,cos,PI,v} from './core'
import {drawWorld} from './view'
import {planned,plan,sendPlan} from './shards'
import {prepareParts} from './things'
// Everything that can be made before the first step is made while the start screen is shown:
// the journey itself, every shader with its rare variants, the land and the houses all round
// the traveller as the graphics chip wants them, and then, on the second thread, how every house
// comes apart and into what the furniture breaks. Nothing of it has to be built while playing.
// The first part must be done before the journey begins; the rest goes on quietly in the back.
export class Prepare{
 constructor(game){this.game=game;this.share=0;this.word='';this.ready=false;this.done=false;this.work=this.run()}
 // Goes on for some milliseconds. Returns true when the title must be drawn again.
 step(ms){
  if(this.done)return false;const t=performance.now();let any=false
  while(performance.now()-t<ms){const q=this.work.next();any=true;if(q.done){this.done=this.ready=true;this.share=1;break}if(q.value==='wait')break}
  return any
 }
 tell(share,word){this.share=share;this.word=word}
 *run(){
  const G=this.game,r=G.r;this.tell(.02,'The Vale is woken');yield 'wait';yield 'wait'
  G.wake();this.tell(.22,'Light and shade');yield 'wait'
  const all=r.warm();let n=0,q;while(!(q=all.next()).done){n++;this.tell(.22+.2*Math.min(1,n/q.value),'Light and shade');yield}
  // Once round, by day as it is now: what is seen first is on the graphics chip.
  const w=G.game,p=w.p;r.hoard=true
  if(w)for(let i=0;i<10;i++){this.tell(.42+.4*i/10,'Land and houses');const a=p.yaw+i*PI/5,e=v(p.x,p.eye.y+.2,p.z);if(!r.lost)drawWorld(w,r,{eye:e,target:v(e.x+sin(a)*10,e.y-.4,e.z+cos(a)*10),fov:70},G.night);yield 'wait'}
  this.tell(.82,'Houses and their beams');this.ready=true;yield 'wait'
  // All fifty houses would take 330 MB of memory: only the nearest are done now, others when one comes near.
  // From here on nothing is needed at once. The second thread does it, one house after the other.
  const far=o=>hypot(o.mid.x-p.x,o.mid.z-p.z),keys=[...new Set(w.town.objects.filter(o=>o.key).sort((a,b)=>far(a)-far(b)).map(o=>o.key))].slice(0,12)
  for(let i=0;i<keys.length;i++){const k=keys[i];let turns=0;while(!planned(k)&&turns++<900){if(!sendPlan(k)){if(G.mode==='play')break;plan(k,8)}yield 'wait'}this.tell(.82+.13*i/keys.length,'Houses and their beams')}
  const kinds=[...new Set((w.loose?.bodies||[]).filter(b=>!b.spec.scrap&&!b.spec.carcass).sort((a,b)=>hypot(a.c.x-p.x,a.c.z-p.z)-hypot(b.c.x-p.x,b.c.z-p.z)).map(b=>b.kind))]
  for(let i=0;i<kinds.length;i++){if(!(w.warmed??=new Set()).has(kinds[i])){w.warmed.add(kinds[i]);prepareParts(kinds[i])}this.tell(.95+.05*i/kinds.length,'Chairs, barrels and jugs');for(let k=0;k<(G.mode==='play'?20:3);k++)yield 'wait'}
 }
}
