import {Mill} from './mill'
import {cutPlan} from './shards'
// The page script of the core that moves the wreckage, and of the one that cuts houses into pieces. build.mjs puts it into the game as text.
const mill=new Mill()
self.onmessage=e=>{
 if(e.data.plan){let q=null;try{q=cutPlan(e.data.plan,e.data.job)}catch{}self.postMessage({plan:e.data.plan,out:q?.out||null},q?.give||[]);return}
 const out=mill.run(e.data);self.postMessage({age:e.data.age,out},out.map(q=>q.state.buffer))}
self.postMessage({hello:1})
