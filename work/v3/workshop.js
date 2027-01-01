import {Mesh} from './mesh'
import {looks,buildBody,naked,bodyDetails,employ,waiting} from './body'
import {muscles,eyeballs,adopt} from './flesh'
import {critter,lendBeasts,keepBeast,beastsToMake} from './critters'
import {brokenParts,lendPieces} from './things'
import {keepPieces} from './fracture'
import {cutPlan,planBack,lendPlans} from './shards'
import {report} from './crashlog'
import {cutting} from './millhand'
// People are modelled on a second thread, so the picture never waits for them.
// That thread runs the same page script, notices that it has no document, and
// only makes bodies. What is asked for on screen goes first. Until a model
// arrives, a coarser or plainer one of the same person stands in.
const work={beast:(k,detail)=>critter(k,detail,true),body:(role,detail)=>buildBody(role,detail),naked:(role,detail)=>naked(role,detail),muscles:(role,detail)=>muscles(looks[role],detail),eyes:role=>eyeballs(looks[role])}
export function serve(){
 const urgent=[],queue=[];let busy=false
 const next=()=>{const q=urgent.pop()||queue.shift();if(!q){busy=false;return}
  try{if(q.kind==='plan'){const {out,give}=cutPlan(q.role,q.job);self.postMessage({key:q.key,kind:q.kind,role:q.role,out},give);setTimeout(next,0);return}
   if(q.kind==='parts'){const l=brokenParts(q.role).map(p=>({...p,mesh:null,v:new Float32Array(p.mesh.v),i:p.mesh.i.slice()}));self.postMessage({key:q.key,kind:q.kind,role:q.role,list:l},l.flatMap(p=>[p.v.buffer,p.i.buffer]));setTimeout(next,0);return}
   if(q.look)looks[q.role]=q.look;const m=work[q.kind](q.role,q.detail);const v=new Float32Array(m.v),i=m.i.slice();bodyDetails.clear();self.postMessage({key:q.key,kind:q.kind,role:q.role,detail:q.detail,v,i,hands:m.hands||null},[v.buffer,i.buffer])}catch(e){self.postMessage({key:q.key,failed:String(e?.stack||e)})}
  setTimeout(next,0)}
 self.onmessage=e=>{for(const q of e.data.jobs)(e.data.urgent?urgent:queue).push(q);if(!busy){busy=true;setTimeout(next,0)}}
 self.postMessage({hello:1})
}
const asked=new Map(),empty=new Mesh().pack()
export let hands=null
export function open(source,lost){
 if(!source||typeof Worker==='undefined')return lost()
 let w,alive=false
 const give=()=>{if(hands){hands=null;employ(null);adopt(null);lendBeasts(null);lendPieces(null);if(!cutting())lendPlans(null)}w?.terminate();URL.revokeObjectURL(url);lost()},url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
 try{w=new Worker(url)}catch{return give()}
 const quiet=setTimeout(()=>{if(!alive)give()},15000)
 w.onerror=e=>{e.preventDefault?.();report('fault',e.message||'The workshop closed');clearTimeout(quiet);give()}
 w.onmessage=e=>{
  const q=e.data
  if(q.hello){alive=true;clearTimeout(quiet);URL.revokeObjectURL(url);hands=w;const ask=(kind,role,detail,urgent)=>{const key=kind+':'+role+detail,old=asked.get(key);if(old===2||old===1&&!urgent||old===3)return empty;asked.set(key,urgent?2:1);w.postMessage({urgent,jobs:[{key,kind,role,detail,look:looks[role]}]});return empty}
   employ(ask);adopt(ask);for(const [role,detail] of waiting())ask('body',role,detail,false)
   lendBeasts((k,d)=>ask('beast',k,d,true));lendPieces(k=>ask('parts',k,'',false));if(!cutting())lendPlans((key,job,give)=>w.postMessage({urgent:true,jobs:[{key:'plan:'+key,kind:'plan',role:key,job}]},give));for(const [k,d] of beastsToMake())ask('beast',k,d,false);return}
  if(q.key.startsWith('plan:')){planBack(q.key.slice(5),q.failed?null:q.out);return}
  if(q.failed&&q.key.startsWith('parts:')){asked.set(q.key,3);return}
  if(q.failed){asked.set(q.key,3);report('fault',Error(q.failed),{doing:'modelling '+q.key});return}
  if(q.kind==='parts'){asked.delete(q.key);keepPieces(q.role,q.list.map(({v,i,...p})=>{const m=new Mesh();m.v=v;m.i=i;return {...p,mesh:m}}));return}
  const m=new Mesh();m.v=q.v;m.i=q.i;if(q.kind==='beast'){asked.delete(q.key);keepBeast(q.role+q.detail,m);return}
  if(q.hands)m.hands=q.hands;
  asked.delete(q.key);const id=(q.kind==='naked'?'skin:':q.kind==='body'?'':q.kind+':')+q.role+(q.kind==='eyes'?'':q.detail);if(!bodyDetails.has(id))bodyDetails.set(id,m)
 }
}
