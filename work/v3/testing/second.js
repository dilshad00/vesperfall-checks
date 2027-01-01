// The second processor core of the phone, played by the test: plans of houses come back only
// after a while, as in the real game. Call the returned function once a step, outside any clock.
import {lendPlans,cutPlan,planBack} from '../shards'
export function lend(w,wait=.5){
 const jobs=[];lendPlans((key,job)=>jobs.push({key,job,at:w.s.time+wait}))
 return ()=>{while(jobs.length&&jobs[0].at<=w.s.time){const q=jobs.shift();planBack(q.key,cutPlan(q.key,q.job).out)}}
}
